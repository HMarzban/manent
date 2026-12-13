import { withDom } from "@manent/testkit/dom";
import { openIdbStore } from "@manent/client-web";
import { createDoc, jsonMap, scriptBody } from "@manent/crdt";
import type { DocStatus } from "@manent/sync-client";
import { blankMeta } from "@manent/sync-client/testing";
import { indexDocId, projectHome } from "@manent/sync-protocol";
import { readZipEntry } from "@manent/testkit";
import { expect, spyOn, test } from "bun:test";
import { IDBFactory } from "fake-indexeddb";
import { writeProjectArchive } from "../src/archive/project-archive.ts";
import { PERSONAL_SEED_KEY } from "../src/session.ts";
import * as memory from "../src/services/sync/device-memory.ts";
import { fakeApi } from "./services.fixtures.ts";
import { SYNCED_STATUS, fakeHandle } from "./sync.fixtures.ts";

withDom();
const id = "5d6e7f80-9123-4456-8789-9abcdef01234";
const project = "0193b1f4-2c1e-7a00-8000-00000000000c";

test("an offline recovery export reads only a known, complete script created in the personal desk", async () => {
  const local = window.localStorage;
  const indexedDb = new IDBFactory();
  const browser = spyOn(memory, "browserStores").mockReturnValue({
    local,
    indexedDb,
    session: null,
  });
  const db = await openIdbStore({ indexedDb, userId: "you" });
  const index = createDoc();
  const script = createDoc();
  scriptBody(script).write((w) =>
    w.insertBlocks(null, [
      {
        type: "block",
        attrs: { id: "b000000000000001", type: "action" },
        content: [{ type: "text", text: "The final sentence." }],
      },
    ]),
  );
  const original = {
    ...blankMeta(id),
    generation: 1,
    lastServerSeq: 1,
    neverSynced: false,
    create: { kind: "script", home: projectHome(project), workspaceId: "you" },
  };
  await db.create(original);
  await db.checkpoint(id, script.encodeState(), 1, true);
  const handle = fakeHandle(id, script);
  const held: DocStatus = {
    ...SYNCED_STATUS,
    link: "offline",
    docSync: "local",
    synced: false,
    side: ["sign_in"],
    waiting: 1,
  };
  handle.status.set(held);
  const author = (userId: string) =>
    jsonMap(index, "projects").set(project, {
      title: "Tidewater",
      kind: "film",
      createdByUserId: userId,
      createdAt: 1,
    });
  author("you");
  jsonMap(index, "documents").set(id, {
    projectId: project,
    kind: "script",
    title: "Low Water",
    createdAt: 1,
    editedAt: null,
    editedByUserId: null,
  });
  const backup = (
    userId = "you",
    personSignedIn = false,
    workspaceId = "you",
  ) =>
    writeProjectArchive(
      {
        userId,
        personSignedIn,
        api: fakeApi(),
        history: { archiveDrafts: async () => [], content: async () => null },
        openHandle: async (key) =>
          key === indexDocId("workspace", workspaceId)
            ? fakeHandle(key, index)
            : handle,
      },
      id,
      () => Date.UTC(2026, 10, 27),
      workspaceId,
    );
  const refused = id + " cannot be read whole on this device";
  try {
    await expect(backup()).rejects.toThrow(refused);
    local.setItem(PERSONAL_SEED_KEY, "");
    const refreshed = spyOn(handle.status, "get").mockImplementation(() => ({
      ...held,
      side: [...held.side],
    }));
    const zip = await backup();
    refreshed.mockRestore();
    const revoked = spyOn(handle.status, "get")
      .mockReturnValueOnce(held)
      .mockReturnValue({ ...held, side: ["access_removed"] });
    await expect(backup()).rejects.toThrow(refused);
    revoked.mockRestore();
    const text = new TextDecoder().decode(
      readZipEntry(zip.bytes, "Low Water/Low Water.fountain"),
    );
    expect(text).toContain("The final sentence.");
    await expect(backup("you", true)).rejects.toThrow(refused);
    await expect(backup("sam")).rejects.toThrow(refused);
    await expect(backup("you", false, "team")).rejects.toThrow(refused);
    handle.status.set({ ...held, side: [] });
    await expect(backup("you", true)).rejects.toThrow(refused);
    handle.status.set(held);
    author("sam");
    await expect(backup()).rejects.toThrow(refused);
    author("you");
    for (const status of [
      { ...held, saved: false },
      { ...held, side: ["sign_in", "access_removed"] as const },
      { ...held, side: ["sign_in", "deleted"] as const },
      { ...held, nodeReady: true },
    ]) {
      handle.status.set(status);
      await expect(backup()).rejects.toThrow(refused);
    }
    handle.status.set(held);
    for (const create of [
      null,
      { ...original.create, home: projectHome("foreign") },
      { ...original.create, workspaceId: "other" },
    ]) {
      await db.patchMeta(id, { create });
      await expect(backup()).rejects.toThrow(refused);
    }
    await db.patchMeta(id, {
      create: original.create,
      parked: { reason: "deleted", parkedAt: 0 },
    });
    await expect(backup()).rejects.toThrow(refused);
    await db.patchMeta(id, { parked: null });
    handle.status.set({ ...held, neverSynced: true, waiting: 0 });
    await db.patchMeta(id, { neverSynced: true });
    await expect(backup()).rejects.toThrow(refused);
    await db.patchMeta(id, { neverSynced: false });
    handle.status.set(held);
    await db.checkpoint(id, new Uint8Array([255]), 2, true);
    await expect(backup()).rejects.toThrow(refused);
  } finally {
    await db.close();
    browser.mockRestore();
    local.clear();
    script.destroy();
    index.destroy();
  }
});
