import { expect, test } from "bun:test";
import { createMemoryStorage } from "@manent/storage/testing";
import { createDriverService, createServer } from "../src/index.ts";
import type { SyncService } from "../src/index.ts";
import { fakeClock, fakePeer } from "../src/testing/index.ts";
import { makeConfig } from "./config.ts";
import { BLOCK, DOC, DOC2, HOME, PROJECT, createTypist } from "./seed.ts";
import { EMPTY_VECTOR, push, step1, subscribe } from "./service-world.ts";

const ANA = { userId: "ana", name: "Ana" };
const KEY = "0193b1f4-2c1e-7a00-8000-00000000000a";
const KEY2 = "0193b1f4-2c1e-7a00-8000-00000000000b";

function target() {
  const clock = fakeClock(1_000);
  const storage = createMemoryStorage({ now: clock.clock.now });
  let service: SyncService;
  const driver = createDriverService({
    storage,
    sync: () => service,
    now: clock.clock.now,
  });
  const config = makeConfig({
    sync: {
      storage,
      clock: clock.clock,
      defer: clock.defer,
      fullDisk: "hold",
      hooks: [driver],
    },
    driver,
  });
  const server = createServer(config);
  service = server.sync!;
  const script = { docId: DOC, kind: "script", home: "project:" + PROJECT };
  expect(service.access.create("ana", script).ok).toBe(true);
  const token = config.auth.sessions.issue("ana");
  const bytes = createTypist(6006).insertBlock(BLOCK, null, "Dawn");
  const body = {
    ...script,
    key: KEY,
    workspaceId: null,
    state: bytes.toBase64(),
  };
  async function adopt(extra: object = {}) {
    const r = await server.fetch(
      new Request("http://127.0.0.1:4747/api/docs/adopt", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        body: JSON.stringify({ ...body, ...extra }),
      }),
      { remoteAddress: "127.0.0.1", upgrade: () => false },
    );
    if (!r) throw new Error("the adoption was upgraded");
    return [r.status, await r.json()];
  }
  const read = () => {
    const reader = fakePeer(ANA);
    service.attach(reader);
    service.receive(reader, subscribe(DOC, "view", []));
    return reader;
  };
  const edit = () => {
    const editor = fakePeer(ANA);
    service.attach(editor);
    service.receive(editor, subscribe(DOC, "edit", [8111]));
    service.receive(editor, step1(DOC, EMPTY_VECTOR));
    editor.take();
    return editor;
  };
  return {
    service,
    clock,
    driver,
    storage,
    file: storage.open(HOME),
    adopt,
    read,
    edit,
    bytes,
  };
}

test("an imported script refreshes the open room, keeps its driver and can be reorganised before the desktop connects", async () => {
  const { service, clock, driver, file, adopt, read, edit, bytes } = target();
  const editor = edit();
  const reader = read();
  expect(reader.take()).toMatchObject([
    { type: "SUBSCRIBED", headSeq: 0 },
    { type: "VIEW_SNAPSHOT", viewSeq: 0 },
  ]);
  expect(driver.take(ANA, DOC, null)).toEqual({ ok: true, driver: ANA });
  editor.take();
  reader.take();
  expect(await adopt()).toMatchObject([200, { adoptedSeq: 1, created: true }]);
  expect(driver.current("ana", DOC)).toEqual({ ok: true, driver: ANA });
  const snapshot = reader.take();
  expect(snapshot).toMatchObject([{ type: "VIEW_SNAPSHOT", viewSeq: 1 }]);
  expect(editor.take()).toMatchObject([
    { type: "SYNC", step: "update", data: bytes },
  ]);
  expect(read().take().slice(1)).toEqual(snapshot);
  expect(await adopt()).toMatchObject([200, { adoptedSeq: 1, created: false }]);
  expect(await adopt({ key: KEY2 })).toEqual([
    409,
    { error: "exists_elsewhere" },
  ]);
  expect([editor.take(), reader.take()]).toEqual([[], []]);

  const writer = createTypist(8111);
  writer.doc.applyUpdate(bytes);
  service.receive(editor, push(DOC, 1, writer.type(BLOCK, " later")));
  clock.runDeferred();
  expect(editor.take()).toMatchObject([{ type: "ACK", serverSeq: 2 }]);
  service.requestRebuild(DOC);
  clock.advance(10_000);
  clock.runDeferred();
  expect(file.log.get(DOC)?.generation).toBe(2);
  const moved = read()
    .take()
    .find((m) => m.type === "VIEW_SNAPSHOT");
  if (moved?.type !== "VIEW_SNAPSHOT") throw new Error("no snapshot");
  expect(JSON.parse(new TextDecoder().decode(moved.content))).toMatchObject({
    blocks: [{ content: [{ text: "Dawn later" }] }],
  });
});

test("a viewer-only adoption stays unloaded and only sends the public projection", async () => {
  const { service, adopt, read } = target();
  const reader = read();
  reader.take();
  expect((await adopt())[0]).toBe(200);
  const sent = reader.take();
  expect(sent).toMatchObject([{ type: "VIEW_SNAPSHOT", viewSeq: 1 }]);
  expect(service.stats().loadedRooms).toBe(0);
  expect(read().take().slice(1)).toEqual(sent);
});

for (const held of [false, true])
  test(
    "a queued metadata action owns its IDs before import, including when held " +
      held,
    async () => {
      const { service, adopt, clock, storage, file } = target();
      const named = {
        id: "kept",
        kind: "named" as const,
        name: "Before",
        createdByUserId: "ana",
        createdAt: 1_000,
        deviceId: null,
      };
      const pending = service.authorityWrite(DOC, {
        userId: "ana",
        origin: "system",
        edit: () => ({ ok: true }),
        inTransaction(heldFile) {
          heldFile.versions.add({
            ...named,
            docId: DOC,
            generation: 1,
            seq: 0,
          });
        },
      });
      if (held) {
        storage.fillDisk(true);
        clock.runDeferred();
        storage.fillDisk(false);
      }
      expect(await adopt()).toEqual([429, { error: "busy" }]);
      expect(file.log.get(DOC)?.headSeq).toBe(0);
      expect(file.adoptions.get(DOC)).toBeNull();
      const version = {
        ...named,
        content: {
          v: 1,
          blocks: [],
          settings: {},
          authors: {},
          locks: null,
          schemaVersion: 1,
          engineVersion: null,
        },
        summary: null,
      };
      const other = { docId: DOC2, key: KEY2 };
      expect(await adopt({ ...other, versions: [version] })).toEqual([
        429,
        { error: "busy" },
      ]);
      expect(storage.directory.placeOf(DOC2)).toBeNull();
      expect((await adopt(other))[0]).toBe(200);
      clock.advance(5000);
      clock.runDeferred();
      expect(await pending).toEqual({ ok: true, generation: 1, seq: null });
      expect((await adopt())[0]).toBe(200);
      expect(file.history.get("kept")?.docId).toBe(DOC);
    },
  );

test("another device of the owner can have an unacknowledged edit under the same reserved client clock", async () => {
  const { service, clock, file, adopt, read } = target();
  const browser = fakePeer({ ...ANA, deviceId: "other-device" });
  service.attach(browser);
  service.receive(browser, subscribe(DOC, "edit", [6006]));
  service.receive(browser, step1(DOC, EMPTY_VECTOR));
  browser.take();
  const inFlight = createTypist(6006).insertBlock(
    "b000000000000020",
    null,
    "Dusk",
  );
  const result = await adopt();
  service.receive(browser, push(DOC, 1, inFlight));
  clock.runDeferred();
  const snapshot = read()
    .take()
    .find((m) => m.type === "VIEW_SNAPSHOT");
  if (snapshot?.type !== "VIEW_SNAPSHOT") throw new Error("no snapshot");
  expect(JSON.parse(new TextDecoder().decode(snapshot.content))).toMatchObject({
    blocks: [{ content: [{ text: "Dusk" }] }],
  });
  expect(browser.take()).toMatchObject([
    { type: "ACK", clientSeq: 1, serverSeq: 1 },
  ]);
  expect(file.log.tail(DOC, 1, 0).rows.map((r) => r.origin)).toEqual(["edit"]);
  expect(file.adoptions.get(DOC)).toBeNull();
  expect(result).toEqual([409, { error: "exists_elsewhere" }]);
  expect(await adopt()).toEqual([409, { error: "exists_elsewhere" }]);
});

test("a version hand-off refreshes open lists once, after it publishes the script", async () => {
  const { read, edit, file, adopt } = target();
  const editor = edit();
  const viewer = read();
  viewer.take();
  const version = {
    id: "adopted-v1",
    kind: "named",
    name: "From laptop",
    createdByUserId: "ana",
    createdAt: 1_000,
    deviceId: null,
    summary: null,
    content: {
      v: 1,
      blocks: [],
      settings: {},
      authors: {},
      locks: null,
      schemaVersion: 1,
      engineVersion: null,
    },
  };
  const versions = [version, { ...version, id: "earlier", createdAt: 900 }];
  expect((await adopt({ versions }))[0]).toBe(200);
  expect(file.versions.list(DOC).map((v) => v.id)).toEqual([
    "adopted-v1",
    "earlier",
  ]);
  const notice = { type: "CONTROL", kind: "version_created", seq: 1 };
  expect(editor.take()).toMatchObject([
    { type: "SYNC", step: "update" },
    notice,
  ]);
  const sent = viewer.take();
  expect(sent).toMatchObject([{ type: "VIEW_SNAPSHOT", viewSeq: 1 }, notice]);
  if (sent[1]?.type !== "CONTROL") throw new Error("missing history event");
  expect(JSON.parse(new TextDecoder().decode(sent[1].data))).toEqual({
    kind: "version_created",
    versionId: "adopted-v1",
    userId: "ana",
    at: 1_000,
    name: "From laptop",
    versionAt: 1_000,
    scene: null,
    beforeVersionId: null,
  });
  expect(await adopt({ versions })).toMatchObject([
    200,
    { created: false, adoptedSeq: 1 },
  ]);
  expect([editor.take(), viewer.take()]).toEqual([[], []]);
});
