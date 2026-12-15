import { expect, test } from "bun:test";
import {
  ORIGIN_LOAD,
  createDoc,
  initRundown,
  insertRows,
  loadDoc,
  readRundown,
  removeRows,
  scriptBody,
  writePrompterState,
} from "@manent/crdt";
import { SHOW_COLUMNS } from "@manent/schema";
import { createMemoryStorage } from "@manent/storage/testing";
import type {
  Message,
  PrompterFeed,
  PrompterPatch,
} from "@manent/sync-protocol";
import {
  DEFAULT_LIMITS,
  createAirWindows,
  createHistoryService,
  createPrompterService,
  createSyncService,
} from "../src/index.ts";
import type { PrompterService, SyncService } from "../src/index.ts";
import { fakeClock, fakePeer } from "../src/testing/index.ts";
import type { FakeClock } from "../src/testing/index.ts";

import { appendAll } from "./seed.ts";
import { push, subscribe } from "./service-world.ts";
import { PROMPTER_OPERATOR_TTL_MS } from "@manent/sync-protocol";
import { readRundownSnapshot } from "../src/prompter/projection.ts";

const PROJECT = "11111111-1111-7111-8111-111111111111";
const RUNDOWN = "22222222-2222-7222-8222-222222222222";
const STORY = "33333333-3333-7333-8333-333333333333";
const CONFIDENTIAL = "44444444-4444-7444-8444-444444444444";
const ROW_MAIN = "row-main-0000001";
const ROW_SECRET = "row-secr-0000001";
const BLK_DIAL = "blk-dial-0000001";
const V1 = { protocol: 1, schema: 1, engine: 0, table: 0 };

const keyOf = (n: number): string => n.toString(16).padStart(32, "0");

const decodePayload = <T>(bytes: Uint8Array): T =>
  JSON.parse(new TextDecoder().decode(bytes)) as T;

async function flushAll(fc: FakeClock): Promise<void> {
  for (let i = 0; i < 8; i++) {
    fc.runDeferred();
    await new Promise((resolve) => setImmediate(resolve));
  }
}

interface PrompterServer {
  readonly storage: ReturnType<typeof createMemoryStorage>;
  readonly sync: SyncService;
  readonly prompter: PrompterService;
}

function createPrompterServer(
  fc: FakeClock,
  options: { withSubscribe?: boolean; hold?: boolean } = {},
): PrompterServer {
  const storage = createMemoryStorage({ now: () => fc.clock.now() });
  let seq = 0;
  const ids = (): string => `ver-${++seq}`;
  let sync!: SyncService;
  const airWindows = createAirWindows({ clock: fc.clock, storage });
  const history = createHistoryService({
    sync: () => sync,
    storage,
    clock: fc.clock,
    ids,
  });
  const prompter = createPrompterService({
    storage,
    sync: () => sync,
    history,
    clock: fc.clock,
    ids,
    airWindows,
  });
  sync = createSyncService({
    storage,
    clock: fc.clock,
    defer: fc.defer,
    ids,
    versions: { current: V1, min: V1 },
    ...(options.hold ? { fullDisk: "hold" } : {}),
    hooks: [history, airWindows.hooks, prompter.hooks],
    airWindow: airWindows.isInside,
    airWindowOf: airWindows.windowOf,
    ...(options.withSubscribe === false
      ? {}
      : { prompterSubscribe: prompter.subscribePrompter }),
  });
  return { storage, sync, prompter };
}

async function seedRundownAndStory(
  srv: PrompterServer,
  fc: FakeClock,
  dialogueText: string,
  extraRows: { id: string; docId: string }[] = [],
): Promise<void> {
  const { sync } = srv;
  sync.access.create("sam", {
    docId: RUNDOWN,
    kind: "rundown",
    home: `project:${PROJECT}`,
  });
  sync.access.create("sam", {
    docId: STORY,
    kind: "script",
    home: `project:${PROJECT}`,
  });
  const sam = fakePeer({ userId: "sam", name: "Sam" });
  sync.attach(sam);

  const storyDoc = createDoc({ clientId: 101 });
  scriptBody(storyDoc).write((w) =>
    w.insertBlocks(null, [
      {
        type: "block",
        attrs: { id: BLK_DIAL, type: "dialogue" },
        content: [{ type: "text", text: dialogueText }],
      },
    ]),
  );
  sync.receive(sam, {
    type: "SUBSCRIBE",
    docId: STORY,
    generation: 0,
    mode: "edit",
    clientIds: [101],
    lastServerSeq: 0,
  });
  sync.receive(sam, {
    type: "PUSH",
    docId: STORY,
    generation: 1,
    clientSeq: 1,
    update: storyDoc.encodeState(),
    heal: false,
  });

  const rdDoc = createDoc({ clientId: 102 });
  initRundown(
    rdDoc,
    {
      airDate: "2026-11-24",
      airAt: fc.clock.now() + 60_000,
      windowLeadMs: 65_000,
      targetMs: 60_000,
    },
    SHOW_COLUMNS,
  );
  insertRows(
    rdDoc,
    [
      { id: ROW_MAIN, kind: "script", docId: STORY, blockId: null },
      ...extraRows.map((row) => ({
        id: row.id,
        kind: "script" as const,
        docId: row.docId,
        blockId: null,
      })),
    ],
    null,
  );
  sync.receive(sam, {
    type: "SUBSCRIBE",
    docId: RUNDOWN,
    generation: 0,
    mode: "edit",
    clientIds: [102],
    lastServerSeq: 0,
  });
  sync.receive(sam, {
    type: "PUSH",
    docId: RUNDOWN,
    generation: 1,
    clientSeq: 1,
    update: rdDoc.encodeState(),
    heal: false,
  });
  await flushAll(fc);
  sync.detach(sam);
}

test("two servers sharing one clock isolate their prompter feeds completely", async () => {
  const fc = fakeClock(10_000);
  const srvA = createPrompterServer(fc);
  const srvB = createPrompterServer(fc);
  const srvPlain = createPrompterServer(fc, { withSubscribe: false });

  await seedRundownAndStory(srvA, fc, "Server A line");
  await seedRundownAndStory(srvB, fc, "Server B secret");
  await seedRundownAndStory(srvPlain, fc, "Unwired server");

  const sendA = srvA.prompter.send("sam", {
    docId: RUNDOWN,
    rowId: ROW_MAIN,
    key: keyOf(1),
  });
  const sendB = srvB.prompter.send("sam", {
    docId: RUNDOWN,
    rowId: ROW_MAIN,
    key: keyOf(1),
  });
  await flushAll(fc);
  expect((await sendA).ok).toBe(true);
  expect((await sendB).ok).toBe(true);

  const peerA = fakePeer({ userId: "sam", name: "Sam" });
  srvA.sync.attach(peerA);
  srvA.sync.receive(peerA, {
    type: "SUBSCRIBE",
    docId: RUNDOWN,
    generation: 0,
    mode: "prompter",
    clientIds: [],
    lastServerSeq: 0,
  });
  const msgsA = peerA.take();
  const snapA = msgsA.find(
    (m): m is Extract<Message, { type: "VIEW_SNAPSHOT" }> =>
      m.type === "VIEW_SNAPSHOT",
  );
  expect(snapA).toBeDefined();
  const feedA = decodePayload<PrompterFeed>(snapA!.content);
  expect(feedA.stories).toEqual([
    {
      storyId: ROW_MAIN,
      blocks: [
        {
          type: "block",
          attrs: { id: BLK_DIAL, type: "dialogue", dual: null },
          content: [{ type: "text", text: "Server A line" }],
        },
      ],
    },
  ]);

  // Stopping Server B must not break Server A's prompter feed or heartbeats
  srvB.prompter.stop();
  fc.advance(1_000);
  const hbA = peerA.take();
  expect(hbA).toHaveLength(1);
  expect(hbA[0]!.type).toBe("VIEW_PATCH");
  expect(
    decodePayload<PrompterPatch>(
      (hbA[0] as Extract<Message, { type: "VIEW_PATCH" }>).patch,
    ),
  ).toEqual({ v: 1, runOrder: null, stories: [], removed: [] });

  // A sync service without prompterSubscribe keeps refusing with 4403 prompter_unavailable
  const peerPlain = fakePeer({ userId: "sam", name: "Sam" });
  srvPlain.sync.attach(peerPlain);
  srvPlain.sync.receive(peerPlain, {
    type: "SUBSCRIBE",
    docId: RUNDOWN,
    generation: 0,
    mode: "prompter",
    clientIds: [],
    lastServerSeq: 0,
  });
  expect(peerPlain.take()).toEqual([
    {
      type: "ERROR",
      code: 4403,
      message: "prompter_unavailable",
      retryAfterMs: null,
      permanent: false,
      doc: { docId: RUNDOWN, generation: 0 },
      clientSeq: null,
    },
  ]);

  srvA.prompter.stop();
  srvPlain.prompter.stop();
});

test("revoking send_to_prompter while a send is queued refuses the queued send", async () => {
  const fc = fakeClock(10_000);
  const srv = createPrompterServer(fc);
  await seedRundownAndStory(srv, fc, "Opening line");
  srv.storage.directory.setRole(RUNDOWN, "dana", "edit", [
    "edit_rundowns",
    "send_to_prompter",
  ]);
  srv.storage.directory.setRole(STORY, "dana", "edit", []);

  // First send enters inChain and waits on authorityWrite defer; Dana queues behind it
  const firstSend = srv.prompter.send("sam", {
    docId: RUNDOWN,
    rowId: ROW_MAIN,
    key: keyOf(10),
  });
  const queuedSend = srv.prompter.send("dana", {
    docId: RUNDOWN,
    rowId: ROW_MAIN,
    key: keyOf(11),
  });

  // Revoke Dana's send_to_prompter before the first send commits
  srv.storage.directory.setRole(RUNDOWN, "dana", "edit", ["edit_rundowns"]);
  await flushAll(fc);

  const firstResult = await firstSend;
  expect(firstResult.ok).toBe(true);
  expect(await queuedSend).toEqual({ ok: false, code: "forbidden" });

  // Confirm Dana's queued send did not create a version or record a send
  const file = srv.storage.open({ kind: "project", id: PROJECT });
  const prompterVersions = file.versions
    .list(STORY)
    .filter((v) => v.kind === "prompter");
  expect(prompterVersions).toHaveLength(1);
  expect(file.prompter.latest(RUNDOWN, ROW_MAIN)?.senderUserId).toBe("sam");

  // Same TOCTOU protection for sendPrevious queued behind another operation
  srv.storage.directory.setRole(RUNDOWN, "dana", "edit", [
    "edit_rundowns",
    "send_to_prompter",
  ]);
  const secondSend = srv.prompter.send("sam", {
    docId: RUNDOWN,
    rowId: ROW_MAIN,
    key: keyOf(12),
  });
  const queuedPrev = srv.prompter.sendPrevious("dana", {
    docId: RUNDOWN,
    rowId: ROW_MAIN,
    key: keyOf(13),
  });
  srv.storage.directory.setRole(RUNDOWN, "dana", "edit", ["edit_rundowns"]);
  await flushAll(fc);

  expect((await secondSend).ok).toBe(true);
  expect(await queuedPrev).toEqual({ ok: false, code: "forbidden" });
  expect(file.prompter.latest(RUNDOWN, ROW_MAIN)?.senderUserId).toBe("sam");

  srv.prompter.stop();
});

test("sending a same-home story without access to that story is refused", async () => {
  const fc = fakeClock(10_000);
  const srv = createPrompterServer(fc);
  srv.sync.access.create("sam", {
    docId: CONFIDENTIAL,
    kind: "script",
    home: `project:${PROJECT}`,
  });
  await seedRundownAndStory(srv, fc, "Public line", [
    { id: ROW_SECRET, docId: CONFIDENTIAL },
  ]);

  // Dana has send_to_prompter on the rundown and access to STORY, but NO role on CONFIDENTIAL
  srv.storage.directory.setRole(RUNDOWN, "dana", "edit", [
    "edit_rundowns",
    "send_to_prompter",
  ]);
  srv.storage.directory.setRole(STORY, "dana", "edit", []);

  const refused = srv.prompter.send("dana", {
    docId: RUNDOWN,
    rowId: ROW_SECRET,
    key: keyOf(20),
  });
  await flushAll(fc);
  expect(await refused).toEqual({ ok: false, code: "forbidden" });

  const file = srv.storage.open({ kind: "project", id: PROJECT });
  expect(file.prompter.latest(RUNDOWN, ROW_SECRET)).toBeNull();
  expect(file.versions.list(CONFIDENTIAL)).toEqual([]);

  // Send and Send previous keep separate idempotency key namespaces
  const s1 = srv.prompter.send("dana", {
    docId: RUNDOWN,
    rowId: ROW_MAIN,
    key: keyOf(21),
  });
  await flushAll(fc);
  const r1 = await s1;
  expect(r1.ok).toBe(true);
  const s2 = srv.prompter.send("dana", {
    docId: RUNDOWN,
    rowId: ROW_MAIN,
    key: keyOf(22),
  });
  await flushAll(fc);
  const r2 = await s2;
  expect(r2.ok).toBe(true);

  const prevSameKey = srv.prompter.sendPrevious("dana", {
    docId: RUNDOWN,
    rowId: ROW_MAIN,
    key: keyOf(22),
  });
  await flushAll(fc);
  const rPrev = await prevSameKey;
  expect(rPrev.ok).toBe(true);
  if (r1.ok && rPrev.ok) {
    expect(rPrev.value.versionId).toBe(r1.value.versionId);
  }

  srv.prompter.stop();
});

test("a window-end timer firing after a backwards clock jump never auto-sends changed rows", async () => {
  const fc = fakeClock(10_000);
  let now = 10_000;
  const timers: { at: number; fn: () => void }[] = [];
  const stepClock = {
    now: () => now,
    schedule(fn: () => void, delayMs: number): () => void {
      const entry = { at: now + delayMs, fn };
      timers.push(entry);
      return () => {
        const index = timers.indexOf(entry);
        if (index !== -1) timers.splice(index, 1);
      };
    },
  };
  const storage = createMemoryStorage({ now: () => stepClock.now() });
  let seq = 0;
  const ids = (): string => `ver-${++seq}`;
  let sync!: SyncService;
  const airWindows = createAirWindows({ clock: stepClock, storage });
  const history = createHistoryService({
    sync: () => sync,
    storage,
    clock: stepClock,
    ids,
  });
  const prompter = createPrompterService({
    storage,
    sync: () => sync,
    history,
    clock: stepClock,
    ids,
    airWindows,
  });
  sync = createSyncService({
    storage,
    clock: stepClock,
    defer: fc.defer,
    ids,
    versions: { current: V1, min: V1 },
    hooks: [history, airWindows.hooks, prompter.hooks],
    airWindow: airWindows.isInside,
    airWindowOf: airWindows.windowOf,
    prompterSubscribe: prompter.subscribePrompter,
  });

  // Air window is [5_000, 130_000]; now = 10_000 is inside it.
  await seedRundownAndStory({ storage, sync, prompter }, fc, "First wording");
  const sent = prompter.send("sam", {
    docId: RUNDOWN,
    rowId: ROW_MAIN,
    key: keyOf(30),
  });
  await flushAll(fc);
  expect((await sent).ok).toBe(true);

  const file = storage.open({ kind: "project", id: PROJECT });
  const loadFromFile = (docId: string, clientId?: number) => {
    const row = file.log.get(docId)!;
    const checkpoint = file.checkpoints.newest(docId, row.generation);
    const doc =
      checkpoint === null
        ? createDoc({ clientId })
        : loadDoc(checkpoint.state, { clientId });
    for (const entry of file.log.tail(
      docId,
      row.generation,
      checkpoint?.seq ?? 0,
    ).rows)
      doc.applyUpdate(entry.update, ORIGIN_LOAD);
    return doc;
  };

  // Edit story while inside the air window so the row becomes changed and schedules windowEndTimers.
  const sam = fakePeer({ userId: "sam", name: "Sam" });
  sync.attach(sam);
  sync.receive(sam, {
    type: "SUBSCRIBE",
    docId: STORY,
    generation: 0,
    mode: "edit",
    clientIds: [201],
    lastServerSeq: 0,
  });
  const liveStory = loadFromFile(STORY, 201);
  const updates: Uint8Array[] = [];
  const stop = liveStory.subscribe((u) => updates.push(u));
  scriptBody(liveStory).write((w) => {
    w.deleteText(BLK_DIAL, 0, "First wording".length);
    w.insertText(BLK_DIAL, 0, "Corrected wording");
  });
  stop();
  sync.receive(sam, {
    type: "PUSH",
    docId: STORY,
    generation: 1,
    clientSeq: 1,
    update: updates[0]!,
    heal: false,
  });
  await flushAll(fc);
  sync.detach(sam);

  // Confirm row is now changed and a window-end timer was scheduled.
  expect(timers.length).toBeGreaterThan(0);
  const rdBefore = loadFromFile(RUNDOWN);
  expect(readRundown(rdBefore).rows[0]?.prompter?.state).toBe("changed");
  rdBefore.destroy();

  // Simulate a backwards clock jump to before startsAt (5_000) and fire the shifted timer at t = 4_000.
  now = 4_000;
  for (const timer of timers.splice(0, timers.length)) timer.fn();
  await flushAll(fc);

  expect(file.prompter.latest(RUNDOWN, ROW_MAIN)?.senderUserId).toBe("sam");
  const rdAfter = loadFromFile(RUNDOWN);
  expect(readRundown(rdAfter).rows[0]?.prompter?.state).toBe("changed");
  rdAfter.destroy();
  liveStory.destroy();
  prompter.stop();
});

test("a relayed rundown does not arm local synthetic heartbeats", async () => {
  const fc = fakeClock(10_000);
  const storage = createMemoryStorage({ now: () => fc.clock.now() });
  let seq = 0;
  const ids = (): string => `rel-${++seq}`;
  let sync!: SyncService;
  const airWindows = createAirWindows({ clock: fc.clock, storage });
  const history = createHistoryService({
    sync: () => sync,
    storage,
    clock: fc.clock,
    ids,
  });
  let upstreamSink: {
    snapshot(feed: PrompterFeed): void;
    patch(patch: PrompterPatch): void;
    error(code: "prompter_unavailable" | "forbidden" | "deleted"): void;
  } | null = null;
  const prompter = createPrompterService({
    storage,
    sync: () => sync,
    history,
    clock: fc.clock,
    ids,
    airWindows,
    upstreamFeed: {
      isRelayed: (docId) => docId === RUNDOWN,
      subscribe(_docId, _userId, sink) {
        upstreamSink = sink;
        return () => {
          upstreamSink = null;
        };
      },
    },
  });
  sync = createSyncService({
    storage,
    clock: fc.clock,
    defer: fc.defer,
    ids,
    versions: { current: V1, min: V1 },
    hooks: [history, airWindows.hooks, prompter.hooks],
    airWindow: airWindows.isInside,
    airWindowOf: airWindows.windowOf,
    prompterSubscribe: prompter.subscribePrompter,
  });
  await seedRundownAndStory({ storage, sync, prompter }, fc, "Relayed line");

  const peer = fakePeer({ userId: "sam", name: "Sam" });
  sync.attach(peer);
  sync.receive(peer, {
    type: "SUBSCRIBE",
    docId: RUNDOWN,
    generation: 0,
    mode: "prompter",
    clientIds: [],
    lastServerSeq: 0,
  });
  expect(peer.take().map((m) => m.type)).toEqual(["SUBSCRIBED"]);

  // Advancing 3 s with a silent upstream must emit zero synthetic local heartbeats
  fc.advance(3_000);
  expect(peer.take()).toEqual([]);

  // Upstream snapshot and patch still flow through cleanly
  upstreamSink!.snapshot({ v: 1, runOrder: [], stories: [] });
  expect(peer.take().map((m) => m.type)).toEqual(["VIEW_SNAPSHOT"]);
  upstreamSink!.patch({ v: 1, runOrder: null, stories: [], removed: [] });
  expect(peer.take().map((m) => m.type)).toEqual(["VIEW_PATCH"]);

  prompter.stop();
});

const operator = { userId: "sam", name: "Sam" };
const claim = { deviceId: "desk-1", expectedUserId: null };
const asOperator = (srv: PrompterServer) =>
  srv.prompter.control.take(operator, RUNDOWN, claim);

async function quietRundown(hold = false, leave = false, begins = 3_600_000) {
  const fc = fakeClock(10_000);
  const srv = createPrompterServer(fc, { hold });
  const { sync, storage } = srv;
  const home = { kind: "project", id: PROJECT } as const;
  for (const [docId, kind] of [
    [RUNDOWN, "rundown"],
    [STORY, "script"],
  ] as const)
    sync.access.create("sam", { docId, kind, home: `project:${PROJECT}` });
  const rundown = createDoc({ clientId: 102 });
  initRundown(
    rundown,
    {
      airDate: "2026-11-24",
      airAt: fc.clock.now() + begins + 65_000,
      windowLeadMs: 65_000,
      targetMs: 60_000,
    },
    SHOW_COLUMNS,
  );
  insertRows(
    rundown,
    [{ id: ROW_MAIN, kind: "script", docId: STORY, blockId: null }],
    null,
  );
  appendAll(storage, [rundown.encodeState()], { docId: RUNDOWN, home });
  rundown.destroy();
  const editor = fakePeer();
  const feed = fakePeer();
  sync.attach(feed);
  sync.attach(editor);
  sync.receive(feed, subscribe(RUNDOWN, "prompter", []));
  const story = createDoc({ clientId: 101 });
  scriptBody(story).write((w) =>
    w.insertBlocks(null, [
      {
        type: "block",
        attrs: { id: BLK_DIAL, type: "dialogue" },
        content: [{ type: "text", text: "A wave breaks." }],
      },
    ]),
  );
  sync.receive(editor, subscribe(STORY, "edit", [101]));
  sync.receive(editor, push(STORY, 1, story.encodeState()));
  await flushAll(fc);
  if (leave) {
    sync.detach(editor);
    await flushAll(fc);
  }
  fc.advance(2000);
  await flushAll(fc);
  const rowState = () =>
    readRundownSnapshot(storage, RUNDOWN, null)?.rundown.rows[0]?.prompter
      ?.state;
  expect(rowState()).toBe("on");
  const join = (mode: "view" | "prompter") => {
    const peer = fakePeer();
    sync.attach(peer);
    sync.receive(peer, subscribe(RUNDOWN, mode, []));
    expect(
      peer
        .take()
        .map((m) => m.type)
        .slice(0, 2),
    ).toEqual(["SUBSCRIBED", "VIEW_SNAPSHOT"]);
    return peer;
  };
  const close = async () => {
    story.destroy();
    srv.prompter.stop();
    await sync.shutdown();
  };
  return { srv, fc, sync, storage, editor, story, rowState, join, close };
}

test("an unattended automatic send uses the original story activity for idle expiry", async () => {
  const { fc, sync, editor, storage, join, close } = await quietRundown();
  const file = storage.open({ kind: "project", id: PROJECT });
  expect(file.prompter.latest(RUNDOWN, ROW_MAIN)?.seq).toBe(1);
  expect(sync.stats().loadedRooms).toBe(2);
  fc.advance(DEFAULT_LIMITS.roomIdleMs - 2_001);
  expect(sync.stats().loadedRooms).toBe(2);
  fc.advance(1);
  await flushAll(fc);
  expect(sync.stats().loadedRooms).toBe(1);
  expect(file.checkpoints.newest(RUNDOWN, 1)?.seq).toBe(
    file.log.get(RUNDOWN)?.headSeq,
  );
  const late = join("prompter");
  sync.detach(late);
  sync.detach(editor);
  await close();
});

test("a renewed operator keeps their full lease across a delayed send's idle expiry", async () => {
  const { srv, fc, close } = await quietRundown();
  expect((await asOperator(srv)).ok).toBe(true);
  fc.advance(10_800);
  expect((await asOperator(srv)).ok).toBe(true);
  fc.advance(PROMPTER_OPERATOR_TTL_MS - 1);
  expect(await srv.prompter.control.status("sam", RUNDOWN)).toMatchObject({
    ok: true,
    value: { operator: { deviceId: "desk-1" } },
  });
  fc.advance(1);
  expect(await srv.prompter.control.status("sam", RUNDOWN)).toMatchObject({
    ok: true,
    value: { operator: null },
  });
  await close();
});

test("a late ordinary viewer receives operator and scroll controls after only the document unloads", async () => {
  const { fc, sync, join, srv, close } = await quietRundown();
  fc.advance(28_000);
  await flushAll(fc);
  expect(sync.stats().loadedRooms).toBe(1);
  const viewer = join("view");
  expect((await asOperator(srv)).ok).toBe(true);
  expect(
    (
      await srv.prompter.control.command("sam", RUNDOWN, {
        action: "play",
        deviceId: "desk-1",
        linesPerSecond: 4,
      })
    ).ok,
  ).toBe(true);
  expect(
    viewer.take().flatMap((m) => (m.type === "CONTROL" ? [m.kind] : [])),
  ).toEqual(["prompter_operator_changed", "prompter_scroll"]);
  await close();
});

for (const full of [false, true])
  test(`the room stays available while an authority write crosses the idle deadline, full disk ${full}`, async () => {
    const { fc, sync, storage, close } = await quietRundown(full);
    const file = storage.open({ kind: "project", id: PROJECT });
    const start = file.log.get(RUNDOWN)!.headSeq;
    fc.advance(27_999);
    const pending = sync.authorityWrite(RUNDOWN, {
      userId: "sam",
      origin: "system",
      edit(doc) {
        const row = readRundown(doc).rows[0]!;
        writePrompterState(doc, row.id, { ...row.prompter!, state: "changed" });
        return { ok: true };
      },
      inTransaction() {},
    });
    if (full) {
      storage.fillDisk(true);
      fc.runDeferred();
    }
    fc.advance(2_002);
    expect(sync.stats().loadedRooms).toBe(2);
    expect(file.log.get(RUNDOWN)?.headSeq).toBe(start);
    if (full) {
      storage.fillDisk(false);
      fc.advance(5_000);
    }
    await flushAll(fc);
    expect(await pending).toEqual({ ok: true, generation: 1, seq: start + 1 });
    expect(file.log.get(RUNDOWN)?.headSeq).toBe(start + 1);
    fc.advance(DEFAULT_LIMITS.roomIdleMs);
    await flushAll(fc);
    expect(file.checkpoints.newest(RUNDOWN, 1)?.seq).toBe(start + 1);
    await close();
  });

test("an editor who returns while the send is due keeps a full idle period after leaving", async () => {
  const { fc, sync, close } = await quietRundown();
  fc.advance(10_000);
  const editor = fakePeer();
  sync.attach(editor);
  sync.receive(editor, subscribe(RUNDOWN, "edit", [864]));
  expect(editor.take()[0]?.type).toBe("SUBSCRIBED");
  fc.advance(30_000);
  expect(sync.stats().loadedRooms).toBe(2);
  sync.detach(editor);
  fc.advance(29_999);
  expect(sync.stats().loadedRooms).toBe(2);
  fc.advance(1);
  expect(sync.stats().loadedRooms).toBe(1);
  await close();
});

test("after the last story editor leaves, a live prompter does not keep its rundown loaded", async () => {
  const { fc, sync, storage, close } = await quietRundown(false, true);
  const file = storage.open({ kind: "project", id: PROJECT });
  expect(file.prompter.latest(RUNDOWN, ROW_MAIN)?.seq).toBe(1);
  fc.advance(DEFAULT_LIMITS.roomIdleMs - 2001);
  expect(sync.stats().loadedRooms).toBe(2);
  fc.advance(1);
  await flushAll(fc);
  expect(sync.stats().loadedRooms).toBe(0);
  expect(file.checkpoints.newest(RUNDOWN, 1)?.seq).toBe(2);
  await close();
});

test("a returning editor who switches directly to viewing starts a new idle period", async () => {
  const { fc, sync, close } = await quietRundown();
  fc.advance(27_900);
  const peer = fakePeer({ deviceId: "returning" });
  sync.attach(peer);
  sync.receive(peer, subscribe(RUNDOWN, "edit", [8081]));
  expect(peer.take()[0]?.type).toBe("SUBSCRIBED");
  fc.advance(200);
  sync.receive(peer, subscribe(RUNDOWN, "view", []));
  expect(peer.take()[0]?.type).toBe("SUBSCRIBED");
  fc.advance(29_999);
  expect(sync.stats().loadedRooms).toBe(2);
  fc.advance(1);
  expect(sync.stats().loadedRooms).toBe(1);
  await close();
});

test("the last viewing socket of the operator's device releases the lease even with the document unloaded", async () => {
  const { fc, sync, srv, close } = await quietRundown();
  fc.advance(31_000);
  await flushAll(fc);
  expect(sync.stats().loadedRooms).toBe(1);
  const view = (deviceId: string) => {
    const peer = fakePeer({ deviceId });
    sync.attach(peer);
    sync.receive(peer, subscribe(RUNDOWN, "view", []));
    expect(peer.take()[0]?.type).toBe("SUBSCRIBED");
    return peer;
  };
  const first = view("desk-1"),
    second = view("desk-1"),
    other = view("phone");
  expect((await asOperator(srv)).ok).toBe(true);
  for (const peer of [other, first]) {
    sync.detach(peer);
    expect(await srv.prompter.control.status("sam", RUNDOWN)).toMatchObject({
      ok: true,
      value: { operator: { deviceId: "desk-1" } },
    });
  }
  sync.detach(second);
  expect(await srv.prompter.control.status("sam", RUNDOWN)).toMatchObject({
    ok: true,
    value: { operator: null },
  });
  await close();
});

for (const action of [
  "burst",
  "manual",
  "undo",
  "remove",
  "stop",
  "full",
] as const)
  test(`a busy rundown refresh respects current on-air state after ${action}`, async () => {
    const { fc, sync, storage, editor, story, rowState, close, srv } =
      await quietRundown(false, false, 30_000);
    try {
      fc.advance(28_100);
      await flushAll(fc);
      const count = DEFAULT_LIMITS.roomLoadsPerSecond;
      const peer = fakePeer({ deviceId: "other" });
      sync.attach(peer);
      function openOne(i: number) {
        const id = "88888888-8888-7888-8888-" + String(i).padStart(12, "0");
        sync.access.create("sam", {
          docId: id,
          kind: "script",
          home: "project:" + PROJECT,
        });
        sync.receive(peer, subscribe(id, "edit", [8080 + i]));
        expect(peer.take().find((m) => m.type === "SUBSCRIBED")?.type).toBe(
          "SUBSCRIBED",
        );
      }
      for (let i = 0; i < count; i++) openOne(i);
      if (action === "full") {
        // Fill each refill before the next status attempt. The editor of the
        // story keeps one slot, the other editors keep the rest for a minute.
        for (let i = count; i < DEFAULT_LIMITS.maxLoadedRooms - 1; i++)
          fc.clock.schedule(() => openOne(i), 1_000 * Math.floor(i / count));
      }
      const edit = async (seq: number, undo = false) => {
        editor.take();
        const updates: Uint8Array[] = [];
        const stop = story.subscribe((u) => updates.push(u));
        const text = "Entering now. ";
        scriptBody(story).write((w) =>
          undo
            ? w.deleteText(BLK_DIAL, 0, text.length)
            : w.insertText(BLK_DIAL, 0, text),
        );
        stop();
        sync.receive(editor, push(STORY, seq, updates[0]!));
        await flushAll(fc);
        expect(editor.take().find((m) => m.type === "ACK")).toMatchObject({
          clientSeq: seq,
        });
      };
      await edit(2);
      const file = storage.open({ kind: "project", id: PROJECT });
      expect(file.log.get(STORY)?.headSeq).toBe(2);
      expect(file.prompter.latest(RUNDOWN, ROW_MAIN)?.seq).toBe(1);
      if (action === "burst") {
        await edit(3);
        await edit(4);
      }
      if (action === "undo") await edit(3, true);
      if (action === "stop") srv.prompter.stop();
      if (action === "manual" || action === "remove") {
        fc.advance(60);
        const operation =
          action === "manual"
            ? srv.prompter.send("sam", {
                docId: RUNDOWN,
                rowId: ROW_MAIN,
                key: keyOf(44),
              })
            : sync.authorityWrite(RUNDOWN, {
                userId: "sam",
                origin: "system",
                edit(doc) {
                  removeRows(doc, [ROW_MAIN]);
                  return { ok: true };
                },
                inTransaction() {},
              });
        await flushAll(fc);
        expect((await operation).ok).toBe(true);
      }
      if (action === "full") {
        for (let step = 0; step < 62; step++) {
          fc.advance(1_000);
          await flushAll(fc);
        }
        expect(sync.stats().loadedRooms).toBe(DEFAULT_LIMITS.maxLoadedRooms);
        expect(sync.pendingForHandoff(RUNDOWN)).toBe(true);
        sync.detach(peer);
      }
      const changed = action === "burst" || action === "full";
      const before = file.log.get(RUNDOWN)!.headSeq;
      fc.advance(5_000);
      await flushAll(fc);
      if (action === "remove") expect(rowState()).toBeUndefined();
      else {
        expect(rowState()).toBe(changed ? "changed" : "on");
        expect(file.prompter.latest(RUNDOWN, ROW_MAIN)?.seq).toBe(
          action === "manual" ? 2 : 1,
        );
      }
      expect(file.log.get(RUNDOWN)!.headSeq).toBe(before + (changed ? 1 : 0));
    } finally {
      await close();
    }
  });
