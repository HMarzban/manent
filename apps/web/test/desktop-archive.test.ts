import { expect, test } from "bun:test";
import { createDoc, jsonMap, scriptBody } from "@manent/crdt";
import type { DocStatus } from "@manent/sync-client";
import { readZipEntry } from "@manent/testkit";
import { readArchiveIndex } from "../src/archive/backup-projects.ts";
import { writeProjectArchive } from "../src/archive/project-archive.ts";
import { fakeApi } from "./services.fixtures.ts";
import { SYNCED_STATUS, fakeHandle, turn } from "./sync.fixtures.ts";

const NOW = Date.UTC(2026, 11, 12);
const SCRIPT = "5d6e7f80-9123-4456-8789-9abcdef01234";
const ready: DocStatus = {
  ...SYNCED_STATUS,
  link: "offline",
  synced: false,
  docSync: "syncing",
  neverSynced: true,
  waiting: 0,
  nodeReady: true,
};

function desktopProject() {
  const index = fakeHandle("index", createDoc());
  const script = fakeHandle(SCRIPT, createDoc());
  const loadIndex = (): void => {
    jsonMap(index.doc(), "projects").set("film", {
      title: "Horizon",
      kind: "film",
      createdAt: 1,
      createdByUserId: "you",
    });
    jsonMap(index.doc(), "documents").set(SCRIPT, {
      projectId: "film",
      title: "Pilot",
      kind: "script",
      createdAt: 1,
      editedAt: null,
      editedByUserId: null,
    });
    index.status.set(ready);
  };
  const loadScript = (): void => {
    scriptBody(script.doc()).write((writer) =>
      writer.insertBlocks(null, [
        {
          type: "block",
          attrs: { id: "b000000000000001", type: "action" },
          content: [{ type: "text", text: "Written entirely offline." }],
        },
      ]),
    );
    script.status.set(ready);
  };
  const services = {
    userId: "you",
    personSignedIn: true,
    api: fakeApi(),
    openHandle: async (id: string) => (id === SCRIPT ? script : index),
    history: { archiveDrafts: async () => [], content: async () => null },
  };
  return {
    index,
    script,
    loadIndex,
    loadScript,
    services,
    write: () => writeProjectArchive(services, SCRIPT, () => NOW, "you"),
  };
}

test("a cold desktop window waits for the local index and script before reporting success, even on a retry", async () => {
  const { index, script, loadIndex, loadScript, write } = desktopProject();
  index.status.set({ ...ready, nodeReady: false });
  script.status.set({ ...ready, nodeReady: false });
  const first = write().catch(() => null);
  await turn();
  expect(index.closes()).toBe(0);
  loadIndex();
  await turn();
  expect([index.closes(), script.closes()]).toEqual([1, 0]);
  loadScript();
  const archive = await first;
  if (archive === null) throw new Error("No archive");
  const text = readZipEntry(archive.bytes, "Pilot/Pilot.fountain");
  expect(new TextDecoder().decode(text)).toBe(
    "Title: Pilot\n\nWritten entirely offline.\n",
  );
  expect(await write()).toEqual(archive);
  expect([index.closes(), script.closes()]).toEqual([2, 2]);
});

test("a revoked desktop index or script never becomes a readable snapshot", async () => {
  const { index, script, loadIndex, loadScript, services, write } =
    desktopProject();
  loadIndex();
  loadScript();
  index.status.set({ ...ready, nodeReady: false });
  const pending = readArchiveIndex(services, "you");
  await turn();
  index.status.set({ ...ready, nodeReady: false, side: ["access_removed"] });
  await expect(pending).rejects.toThrow("Unavailable project index");
  index.status.set(ready);
  for (const side of ["access_removed", "deleted", "not_saved"] as const) {
    script.status.set({ ...ready, nodeReady: false, side: [side] });
    await expect(write()).rejects.toThrow(
      `${SCRIPT} cannot be read whole on this device`,
    );
  }
  expect([index.closes(), script.closes()]).toEqual([4, 3]);
});

test("an uninitialised desktop script is never exported as a blank document", async () => {
  const { script, loadIndex, write } = desktopProject();
  loadIndex();
  script.status.set(ready);
  await expect(write()).rejects.toThrow(
    `${SCRIPT} cannot be read whole on this device`,
  );
});
