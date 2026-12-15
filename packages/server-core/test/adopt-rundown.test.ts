import { expect, test } from "bun:test";
import {
  createDoc,
  initRundown,
  insertRows,
  scriptBody,
  writeDurations,
  writeApprovalRequired,
} from "@manent/crdt";
import { SHOW_COLUMNS } from "@manent/schema";
import { createMemoryStorage } from "@manent/storage/testing";
import {
  createAirWindows,
  createHistoryService,
  createPrompterService,
  createRundownDurations,
  createServer,
} from "../src/index.ts";
import type { SyncService } from "../src/index.ts";
import { readRundownSnapshot } from "../src/prompter/projection.ts";
import { fakeClock, fakePeer } from "../src/testing/index.ts";
import { makeConfig } from "./config.ts";
import { BLOCK, DOC as STORY, DOC2 as SHOW, HOME, PROJECT } from "./seed.ts";
import { subscribe } from "./service-world.ts";

const ROW = "row-main-0000001";
const KEY = "0193b1f4-2c1e-7a00-8000-00000000000a";
const OWNER = { userId: "ana", name: "Ana" };

function incoming(singleRoom = false, requireApproval = false) {
  const clock = fakeClock(1_000);
  const storage = createMemoryStorage({ now: clock.clock.now });
  let service: SyncService;
  const durations = createRundownDurations({
    clock: clock.clock,
    storage,
    sync: () => service,
    readRateOf: () => 11.25,
  });
  const air = createAirWindows({ clock: clock.clock, storage });
  const wiring = {
    storage,
    clock: clock.clock,
    sync: () => service,
    ids: () => crypto.randomUUID(),
  };
  const prompter = requireApproval
    ? createPrompterService({
        ...wiring,
        history: createHistoryService(wiring),
        airWindows: air,
      })
    : null;
  const config = makeConfig({
    sync: {
      storage,
      clock: clock.clock,
      defer: clock.defer,
      hooks: [durations, air.hooks, ...(prompter ? [prompter.hooks] : [])],
      ...(singleRoom ? { limits: { maxLoadedRooms: 1 } } : {}),
      airWindowOf: air.windowOf,
      airWindow: air.isInside,
    },
  });
  const server = createServer(config);
  service = server.sync!;
  const token = config.auth.sessions.issue(OWNER.userId);
  const story = createDoc({ clientId: 1001 });
  scriptBody(story).write((w) =>
    w.insertBlocks(null, [
      {
        type: "block",
        attrs: { id: BLOCK, type: "dialogue" },
        content: [
          { type: "text", text: "And there. Entering now. A wave breaks." },
        ],
      },
    ]),
  );
  const rundown = createDoc({ clientId: 1002 });
  initRundown(
    rundown,
    {
      airDate: "2026-12-13",
      airAt: 95_000,
      windowLeadMs: 65_000,
      targetMs: 60_000,
    },
    SHOW_COLUMNS,
  );
  insertRows(
    rundown,
    [{ id: ROW, kind: "script", docId: STORY, blockId: null }],
    null,
  );
  writeDurations(rundown, new Map([[ROW, 2000]]));
  if (requireApproval) writeApprovalRequired(rundown, true);
  const showBytes = rundown.encodeState();
  const storyBytes = story.encodeState();
  rundown.destroy();
  story.destroy();
  const show = { docId: SHOW, kind: "rundown", home: "project:" + PROJECT };
  async function adopt(id: string) {
    const details =
      id === STORY
        ? { docId: STORY, kind: "script", home: show.home }
        : { ...show, docId: id };
    const response = await server.fetch(
      new Request("http://127.0.0.1:4747/api/docs/adopt", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        body: JSON.stringify({
          ...details,
          key: id === SHOW ? KEY : id,
          workspaceId: null,
          state: (id === STORY ? storyBytes : showBytes).toBase64(),
        }),
      }),
      { remoteAddress: "127.0.0.1", upgrade: () => false },
    );
    if (!response) throw new Error("unexpected upgrade");
    return [response.status, await response.json()];
  }
  function editor(clientId: number) {
    expect(service.access.create(OWNER.userId, show).ok).toBe(true);
    const peer = fakePeer(OWNER);
    expect(service.attach(peer).ok).toBe(true);
    service.receive(peer, subscribe(SHOW, "edit", [clientId]));
    expect(peer.take()[0]?.type).toBe("SUBSCRIBED");
    return peer;
  }
  const head = () => storage.open(HOME).log.get(SHOW)?.headSeq;
  const duration = () =>
    readRundownSnapshot(storage, SHOW, null)?.rundown.rows[0]?.durationMs;
  return {
    adopt,
    editor,
    head,
    clock,
    duration,
    service,
    showBytes,
    prompter,
    air,
    storage,
    file: storage.open(HOME),
  };
}
for (const first of [SHOW, STORY])
  test(
    "retime a linked story after the second adoption, " +
      (first === SHOW ? "rundown first" : "story first"),
    async () => {
      const { adopt, clock, duration, head, service } = incoming();
      try {
        expect(await adopt(first)).toMatchObject([
          200,
          { adoptedSeq: 1, created: true },
        ]);
        clock.advance(501);
        clock.runDeferred();
        expect(await adopt(first === SHOW ? STORY : SHOW)).toMatchObject([
          200,
          { adoptedSeq: 1, created: true },
        ]);
        clock.advance(499);
        clock.runDeferred();
        expect(duration()).toBe(2000);
        clock.advance(1);
        clock.runDeferred();
        expect(duration()).toBe(3000);
        expect(head()).toBe(2);
        expect(await adopt(SHOW)).toMatchObject([
          200,
          { adoptedSeq: 1, created: false },
        ]);
        clock.advance(501);
        clock.runDeferred();
        expect(head()).toBe(2);
      } finally {
        await service.shutdown();
      }
    },
  );
test("an open rundown receives its adopted state before the new timing", async () => {
  const { adopt, clock, editor, showBytes, duration, service, file } =
    incoming();
  try {
    const peer = editor(9008);
    expect(await adopt(STORY)).toMatchObject([200, { created: true }]);
    expect(await adopt(SHOW)).toMatchObject([200, { created: true }]);
    expect(peer.take()).toMatchObject([
      { type: "SYNC", step: "update", data: showBytes },
    ]);
    clock.advance(500);
    clock.runDeferred();
    expect(duration()).toBe(3000);
    const stored = file.log.tail(SHOW, 1, 1).rows;
    expect(stored).toMatchObject([
      { seq: 2, origin: "system", userId: "_system" },
    ]);
    expect(peer.take()).toMatchObject([
      {
        type: "SYNC",
        step: "update",
        docId: SHOW,
        generation: 1,
        data: stored[0]!.update,
      },
    ]);
  } finally {
    await service.shutdown();
  }
});
test("a rundown on another device keeps its reserved editor clock", async () => {
  const { adopt, editor, head, service } = incoming();
  try {
    const peer = editor(1002);
    expect(await adopt(SHOW)).toEqual([409, { error: "exists_elsewhere" }]);
    expect(head()).toBe(0);
    expect(peer.take()).toEqual([]);
  } finally {
    await service.shutdown();
  }
});

test("a previously empty rundown observes the adopted air window immediately", async () => {
  const { editor, air, adopt, service } = incoming();
  try {
    editor(9008);
    expect(air.isInside(SHOW, 31_000)).toBe(false);
    expect(await adopt(STORY)).toMatchObject([200, { created: true }]);
    expect(air.isInside(STORY, 31_000)).toBe(false);
    expect(await adopt(SHOW)).toMatchObject([200, { created: true }]);
    expect(air.isInside(SHOW, 31_000)).toBe(true);
    expect(air.isInside(STORY, 31_000)).toBe(true);
  } finally {
    await service.shutdown();
  }
});

for (const id of [SHOW, STORY])
  test(
    "closing a reader during adoption still applies the pending timing to " +
      (id === SHOW ? "the rundown" : "the linked story"),
    async () => {
      const { service, adopt, clock, duration, head } = incoming();
      try {
        expect(await adopt(STORY)).toMatchObject([200, { created: true }]);
        expect(await adopt(SHOW)).toMatchObject([200, { created: true }]);
        const peer = fakePeer(OWNER);
        expect(service.attach(peer).ok).toBe(true);
        service.receive(peer, subscribe(id, "view", []));
        expect(peer.take()[0]?.type).toBe("SUBSCRIBED");
        clock.advance(200);
        service.detach(peer);
        clock.advance(300);
        clock.runDeferred();
        expect(duration()).toBe(3000);
        expect(head()).toBe(2);
      } finally {
        await service.shutdown();
      }
    },
  );

test("a burst beyond the room admission limit retimes every linked rundown", async () => {
  const { service, adopt, clock, storage } = incoming();
  try {
    expect(await adopt(STORY)).toMatchObject([200, { created: true }]);
    const shows = Array.from(
      { length: 31 },
      (_, n) => "88888888-8888-7888-8888-" + String(n).padStart(12, "0"),
    );
    for (const id of shows)
      expect(await adopt(id)).toMatchObject([200, { created: true }]);
    const values = () =>
      shows.map(
        (id) =>
          readRundownSnapshot(storage, id, null)?.rundown.rows[0]?.durationMs,
      );
    expect(values()).toEqual(shows.map(() => 2000));
    for (let i = 0; i < 4; i++) {
      clock.advance(500);
      clock.runDeferred();
      await new Promise<void>((done) => setImmediate(done));
    }
    expect(values()).toEqual(shows.map(() => 3000));
    expect(shows.filter((id) => service.pendingForHandoff(id))).toEqual([]);
  } finally {
    await service.shutdown();
  }
});

test("shutdown cancels scheduled timings for rooms that nobody opened", async () => {
  const { service, adopt, clock, head } = incoming();
  expect(await adopt(STORY)).toMatchObject([200, { created: true }]);
  expect(await adopt(SHOW)).toMatchObject([200, { created: true }]);
  expect(service.pendingForHandoff(SHOW)).toBe(true);
  await service.shutdown();
  expect(service.pendingForHandoff(SHOW)).toBe(false);
  clock.advance(2000);
  clock.runDeferred();
  expect(head()).toBe(1);
  expect(service.stats().loadedRooms).toBe(0);
});

test("the last pending timing survives a long spell without a free editor slot", async () => {
  const { service, adopt, clock, duration, head } = incoming(true);
  try {
    expect(await adopt(STORY)).toMatchObject([200, { created: true }]);
    const peer = fakePeer(OWNER);
    expect(service.attach(peer).ok).toBe(true);
    service.receive(peer, subscribe(STORY, "edit", [9007]));
    expect(peer.take()[0]?.type).toBe("SUBSCRIBED");
    expect(await adopt(SHOW)).toMatchObject([200, { created: true }]);
    for (let i = 0; i < 62; i++) {
      clock.advance(1000);
      clock.runDeferred();
      await new Promise<void>((resolve) => setImmediate(resolve));
    }
    expect(duration()).toBe(2000);
    expect(service.pendingForHandoff(SHOW)).toBe(true);
    service.detach(peer);
    clock.advance(5_000);
    clock.runDeferred();
    expect(duration()).toBe(3000);
    expect(head()).toBe(2);
    expect(service.pendingForHandoff(SHOW)).toBe(false);
  } finally {
    await service.shutdown();
  }
});

for (const first of [STORY, SHOW])
  test(
    "adoption preserves approval without sending a story, first " + first,
    async () => {
      const { adopt, service, clock, duration, file, storage, prompter } =
        incoming(false, true);
      try {
        for (const id of [first, first === SHOW ? STORY : SHOW])
          expect(await adopt(id)).toMatchObject([200, { created: true }]);
        for (const created of [true, false]) {
          if (!created)
            expect(await adopt(SHOW)).toMatchObject([
              200,
              { adoptedSeq: 1, created: false },
            ]);
          clock.advance(501);
          clock.runDeferred();
          await new Promise((resolve) => setImmediate(resolve));
          clock.advance(2_001);
          clock.runDeferred();
          await new Promise((resolve) => setImmediate(resolve));
          expect(duration()).toBe(3000);
          expect(
            readRundownSnapshot(storage, SHOW, null)?.rundown.approvalRequired,
          ).toBe(true);
          expect(file.prompter.latest(SHOW, ROW)).toBeNull();
        }
      } finally {
        prompter?.stop();
        await service.shutdown();
      }
    },
  );
