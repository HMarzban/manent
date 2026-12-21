import { expect, test } from "bun:test";
import {
  ORIGIN_LOAD,
  createDoc,
  initRundown,
  insertRows,
  isApprovalRequired,
  jsonMap,
  readRundown,
  scriptBody,
} from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import { SHOW_COLUMNS } from "@manent/schema";
import type { BlockJSON, RundownJSON, RundownRowJSON } from "@manent/schema";
import { createMemoryStorage } from "@manent/storage/testing";
import type { Identity, PrompterFeed } from "@manent/sync-protocol";
import {
  answerPrompterRequest,
  createAirWindows,
  createHistoryService,
  createPrompterService,
  createSyncService,
} from "../src/index.ts";
import type { PrompterService, SyncService } from "../src/index.ts";
import { fakeClock, fakePeer } from "../src/testing/index.ts";
import type { FakeClock } from "../src/testing/index.ts";
import {
  EMPTY_VECTOR,
  push,
  step1,
  stepTwoOf,
  subscribe,
} from "./service-world.ts";

const PROJECT = "11111111-1111-7111-8111-111111111111";
const RUNDOWN = "22222222-2222-7222-8222-222222222222";
const HARBOUR = "33333333-3333-7333-8333-333333333333";
const WEATHER = "44444444-4444-7444-8444-444444444444";
const NEXT_DAY = "55555555-5555-7555-8555-555555555555";
const ROW = "row-main-0000001";
const V1 = { protocol: 1, schema: 1, engine: 0, table: 0 };
const START = 10_000;
/** Far enough ahead that the air window is shut until a test moves the clock. */
const AIR_AT = START + 3_600_000;
const QUIET_MS = 2_000;

const block = (id: string, type: string, text: string): BlockJSON => ({
  type: "block",
  attrs: { id, type },
  content: [{ type: "text", text }],
});

const HARBOUR_BLOCKS: BlockJSON[] = [
  block("slg-open-0000001", "slug", "HARBOUR OPENING"),
  block("dlg-open-0000001", "dialogue", "The harbour opens at dawn."),
  block("act-open-0000001", "action", "Wide shot of the quay."),
  block("slg-tide-0000001", "slug", "HARBOUR TIDES"),
  block("dlg-tide-0000001", "dialogue", "The tide turns at noon."),
];
const WEATHER_BLOCKS: BlockJSON[] = [
  block("slg-rain-0000001", "slug", "WEATHER"),
  block("dlg-rain-0000001", "dialogue", "Rain by evening."),
];

interface Editor {
  readonly doc: CrdtDoc;
  /** Pushes what changed in `doc` since the last push; true when the server kept it. */
  push(): Promise<boolean>;
}

interface Newsroom {
  readonly fc: FakeClock;
  readonly storage: ReturnType<typeof createMemoryStorage>;
  readonly sync: SyncService;
  readonly prompter: PrompterService;
  readonly history: ReturnType<typeof createHistoryService>;
  readonly rundown: Editor;
  readonly harbour: Editor;
  readonly weather: Editor;
  settle(): Promise<void>;
  /** The rundown as the server holds it. */
  held(): RundownJSON;
  /** What a prompter opened now shows: the spoken lines of each row that carries a story. */
  shown(): Record<string, string[]>;
  /** Drop the services' pending work and open the same store again. */
  reopen(): Promise<void>;
  row(): RundownRowJSON;
  /** Makes the next day's rundown in the same project; whether it requires approval once it has reached the server. */
  nextDayRequires(): Promise<boolean>;
  approve(userId?: string): ReturnType<PrompterService["send"]>;
  require(
    required: boolean,
    userId?: string,
  ): ReturnType<PrompterService["setApproval"]>;
}

async function openNewsroom(): Promise<Newsroom> {
  const fc = fakeClock(START);
  const storage = createMemoryStorage({ now: () => fc.clock.now() });
  let made = 0;
  const ids = (): string => `ver-${++made}`;
  let sync!: SyncService;
  let prompter!: PrompterService;
  let history!: ReturnType<typeof createHistoryService>;
  function start() {
    const airWindows = createAirWindows({ clock: fc.clock, storage });
    history = createHistoryService({
      sync: () => sync,
      storage,
      clock: fc.clock,
      ids,
    });
    prompter = createPrompterService({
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
      hooks: [history, airWindows.hooks, prompter.hooks],
      airWindow: airWindows.isInside,
      airWindowOf: airWindows.windowOf,
      prompterSubscribe: prompter.subscribePrompter,
    });
  }
  start();
  const settle = async (): Promise<void> => {
    for (let i = 0; i < 8; i += 1) {
      fc.runDeferred();
      await new Promise((resolve) => setImmediate(resolve));
    }
  };

  const sam = fakePeer({ userId: "sam", name: "Sam" });
  const open = (
    docId: string,
    kind: "rundown" | "script",
    clientId: number,
  ): Editor => {
    sync.access.create("sam", { docId, kind, home: `project:${PROJECT}` });
    const doc = createDoc({ clientId });
    let pushed = doc.encodeStateVector();
    let clientSeq = 0;
    sync.receive(sam, subscribe(docId, "edit", [clientId]));
    return {
      doc,
      async push() {
        sam.take();
        clientSeq += 1;
        sync.receive(sam, push(docId, clientSeq, doc.diff(pushed)));
        pushed = doc.encodeStateVector();
        await settle();
        return sam.take().some((message) => message.type === "ACK");
      },
    };
  };

  sync.attach(sam);
  const harbour = open(HARBOUR, "script", 101);
  const weather = open(WEATHER, "script", 102);
  const rundown = open(RUNDOWN, "rundown", 103);
  scriptBody(harbour.doc).write((w) => w.insertBlocks(null, HARBOUR_BLOCKS));
  scriptBody(weather.doc).write((w) => w.insertBlocks(null, WEATHER_BLOCKS));
  initRundown(
    rundown.doc,
    {
      airDate: "2026-12-15",
      airAt: AIR_AT,
      windowLeadMs: 60_000,
      targetMs: 600_000,
    },
    SHOW_COLUMNS,
  );
  await harbour.push();
  await weather.push();

  const read = (docId: string): CrdtDoc => {
    const reader = fakePeer({ userId: "sam", name: "Sam" });
    sync.attach(reader);
    sync.receive(reader, subscribe(docId, "edit", [900]));
    sync.receive(reader, step1(docId, EMPTY_VECTOR));
    const doc = createDoc({ clientId: 900 });
    doc.applyUpdate(stepTwoOf(reader.take()), ORIGIN_LOAD);
    sync.detach(reader);
    return doc;
  };
  const held = (): RundownJSON => readRundown(read(RUNDOWN));

  return {
    fc,
    storage,
    get sync() {
      return sync;
    },
    get history() {
      return history;
    },
    get prompter() {
      return prompter;
    },
    rundown,
    harbour,
    weather,
    settle,
    held,
    async reopen() {
      prompter.stop();
      await sync.shutdown();
      start();
    },
    shown() {
      const peer = fakePeer({ userId: "sam", name: "Sam" });
      sync.attach(peer);
      sync.receive(peer, subscribe(RUNDOWN, "prompter", []));
      const snapshot = peer
        .take()
        .find((message) => message.type === "VIEW_SNAPSHOT");
      sync.detach(peer);
      if (snapshot?.type !== "VIEW_SNAPSHOT")
        throw new RangeError("the prompter got no snapshot");
      const feed: PrompterFeed = JSON.parse(
        new TextDecoder().decode(snapshot.content),
      );
      return Object.fromEntries(
        feed.stories.map(({ storyId, blocks }) => [
          storyId,
          blocks.map((b) => (b.content ?? []).map((run) => run.text).join("")),
        ]),
      );
    },
    row: () => held().rows.find((row) => row.id === ROW)!,
    async nextDayRequires() {
      const nextDay = open(NEXT_DAY, "rundown", 104);
      initRundown(
        nextDay.doc,
        {
          airDate: "2026-12-16",
          airAt: null,
          windowLeadMs: 60_000,
          targetMs: 600_000,
        },
        SHOW_COLUMNS,
      );
      await nextDay.push();
      return isApprovalRequired(read(NEXT_DAY));
    },
    async approve(userId = "sam") {
      const sent = prompter.send(userId, {
        docId: RUNDOWN,
        rowId: ROW,
        key: (++made).toString(16).padStart(32, "0"),
      });
      await settle();
      return sent;
    },
    async require(required, userId = "sam") {
      const set = prompter.setApproval(userId, { docId: RUNDOWN, required });
      await settle();
      return set;
    },
  };
}

/** Adds the one row, linked to `docId` (to one slug of it when `blockId` is given), and lets the quiet time pass. */
async function addRow(
  room: Newsroom,
  docId: string,
  blockId: string | null = null,
): Promise<void> {
  insertRows(
    room.rundown.doc,
    [{ id: ROW, kind: "script", docId, blockId }],
    null,
  );
  await room.rundown.push();
  await quiet(room);
}

async function quiet(room: Newsroom): Promise<void> {
  room.fc.advance(QUIET_MS);
  await room.settle();
}

async function rewrite(
  editor: Editor,
  blockId: string,
  text: string,
): Promise<void> {
  scriptBody(editor.doc).write((w) => {
    w.deleteText(blockId, 0, Number.MAX_SAFE_INTEGER);
    w.insertText(blockId, 0, text);
  });
  await editor.push();
}

/** Rewrites the row's link in place, which only an altered client does. */
async function relink(
  room: Newsroom,
  docId: string,
  blockId: string | null,
): Promise<void> {
  const row = jsonMap(room.rundown.doc, "rows").get(ROW) as Map<
    string,
    unknown
  >;
  row.set("docId", docId);
  row.set("blockId", blockId);
  await room.rundown.push();
  await quiet(room);
}

test("no story reaches the prompter by itself while approval is required", async () => {
  const room = await openNewsroom();
  expect(await room.require(true)).toEqual({
    ok: true,
    value: { required: true },
  });
  await addRow(room, HARBOUR);

  expect(room.shown()).toEqual({});
  expect(room.row().prompter).toBeNull();
});

test("an approved story stays on the prompter as approved until it is approved again", async () => {
  const room = await openNewsroom();
  await room.require(true);
  await addRow(room, HARBOUR);
  const approved = await room.approve();
  if (!approved.ok) throw new Error(approved.code);

  const opening = ["The harbour opens at dawn.", "The tide turns at noon."];
  expect(room.shown()).toEqual({ [ROW]: opening });
  expect(room.row().prompter).toEqual({
    state: "on",
    versionId: approved.value.versionId,
    sentAt: approved.value.sentAt,
    sentByUserId: "sam",
  });

  await rewrite(room.harbour, "dlg-open-0000001", "The harbour is closed.");
  await quiet(room);
  expect(room.shown()).toEqual({ [ROW]: opening });
  expect(room.row().prompter?.state).toBe("changed");

  await room.approve();
  expect(room.shown()).toEqual({
    [ROW]: ["The harbour is closed.", "The tide turns at noon."],
  });
  expect(room.row().prompter?.state).toBe("on");
});

test("a change the presenter never reads keeps the approval", async () => {
  const room = await openNewsroom();
  await room.require(true);
  await addRow(room, HARBOUR);
  await room.approve();

  await rewrite(room.harbour, "act-open-0000001", "Close shot of the quay.");
  await quiet(room);

  expect(room.row().prompter?.state).toBe("on");
});

test("requiring approval keeps what a person sent and takes off what went by itself", async () => {
  const byHand = await openNewsroom();
  await addRow(byHand, HARBOUR);
  await byHand.approve();
  const before = byHand.shown();
  await byHand.require(true);
  expect(byHand.shown()).toEqual(before);
  expect(byHand.row().prompter?.state).toBe("on");

  const byItself = await openNewsroom();
  await addRow(byItself, HARBOUR);
  expect(Object.keys(byItself.shown())).toEqual([ROW]);
  await byItself.require(true);
  expect(byItself.shown()).toEqual({});
  expect(byItself.row().prompter).toBeNull();
});

test("an automatic send already waiting never replaces what was approved", async () => {
  const room = await openNewsroom();
  await addRow(room, WEATHER);
  await room.approve();
  await rewrite(room.weather, "dlg-rain-0000001", "Sun by evening.");

  await room.require(true);
  await quiet(room);

  expect(room.shown()).toEqual({ [ROW]: ["Rain by evening."] });
  expect(room.row().prompter).toMatchObject({
    state: "changed",
    sentByUserId: "sam",
  });
});

test("stories go to the prompter by themselves again once approval is no longer required", async () => {
  const room = await openNewsroom();
  await room.require(true);
  await addRow(room, WEATHER);
  expect(room.shown()).toEqual({});

  expect(await room.require(false)).toEqual({
    ok: true,
    value: { required: false },
  });
  await quiet(room);

  expect(room.shown()).toEqual({ [ROW]: ["Rain by evening."] });
  expect(room.row().prompter?.state).toBe("on");
});

test("a row linked to another part or another story needs approval again", async () => {
  for (const [docId, blockId] of [
    [HARBOUR, "slg-tide-0000001"],
    [HARBOUR, null],
    [WEATHER, null],
  ] as const) {
    const room = await openNewsroom();
    await room.require(true);
    await addRow(room, HARBOUR, "slg-open-0000001");
    await room.approve();
    expect(room.shown()).toEqual({ [ROW]: ["The harbour opens at dawn."] });

    await relink(room, docId, blockId);

    expect(room.shown()).toEqual({});
    expect(room.row().prompter).toBeNull();
  }
});

test("Send previous never brings back the approval of another story", async () => {
  const room = await openNewsroom();
  await room.require(true);
  await addRow(room, HARBOUR);
  await room.approve();
  await relink(room, WEATHER, null);
  await room.approve();

  const previous = room.prompter.sendPrevious("sam", {
    docId: RUNDOWN,
    rowId: ROW,
    key: "f".repeat(32),
  });
  await room.settle();

  expect(await previous).toEqual({ ok: false, code: "cannot_send" });
  expect(room.shown()).toEqual({ [ROW]: ["Rain by evening."] });
});

test("Send previous never brings back a text that went by itself", async () => {
  const room = await openNewsroom();
  await addRow(room, HARBOUR);
  await room.require(true);
  await rewrite(room.harbour, "dlg-open-0000001", "The harbour opens at nine.");
  await room.approve();
  const approved = room.shown();

  const previous = room.prompter.sendPrevious("sam", {
    docId: RUNDOWN,
    rowId: ROW,
    key: "f".repeat(32),
  });
  await room.settle();

  expect(await previous).toEqual({ ok: false, code: "cannot_send" });
  expect(room.shown()).toEqual(approved);
});

test("a part nobody approved does not show, even when its old approval cannot be taken back", async () => {
  const room = await openNewsroom();
  await room.require(true);
  await addRow(room, HARBOUR, "slg-open-0000001");
  await room.approve();
  Object.assign(room.sync, {
    authorityWrite: () => Promise.resolve({ ok: false, code: "busy" }),
  });

  await relink(room, HARBOUR, "slg-tide-0000001");

  expect(room.row().prompter?.state).toBe("on");
  expect(room.shown()).toEqual({});
});

test("an approval taken back does not return when the rule is turned off and on", async () => {
  const room = await openNewsroom();
  await room.require(true);
  await addRow(room, HARBOUR, "slg-open-0000001");
  await room.approve();
  await relink(room, HARBOUR, null);
  await room.require(false);
  await room.require(true);

  expect(room.shown()).toEqual({});
  expect(room.row().prompter).toBeNull();
});

test("a new rundown starts with the rule of the project's latest one", async () => {
  for (const required of [true, false]) {
    const room = await openNewsroom();
    await addRow(room, HARBOUR);
    await room.require(required);
    expect(await room.nextDayRequires()).toBe(required);
  }
});

test("only someone who may edit the rundown and send to the prompter changes the rule", async () => {
  const room = await openNewsroom();
  const { directory } = room.storage;
  directory.setRole(RUNDOWN, "dana", "edit", ["edit_rundowns"]);
  directory.setRole(RUNDOWN, "ana", "edit", ["send_to_prompter"]);
  directory.setRole(RUNDOWN, "priya", "edit", [
    "edit_rundowns",
    "send_to_prompter",
  ]);

  directory.setRole(RUNDOWN, "leo", "view", [
    "edit_rundowns",
    "send_to_prompter",
  ]);

  for (const userId of ["dana", "ana", "leo", "stranger"])
    expect(await room.require(true, userId)).toEqual({
      ok: false,
      code: "forbidden",
    });
  expect(await room.require(true, "priya")).toEqual({
    ok: true,
    value: { required: true },
  });
});

test("the approval rule is changed by a signed-in request with a whole body", async () => {
  const room = await openNewsroom();
  await addRow(room, HARBOUR);
  const ask = async (
    body: unknown,
    user: Identity | null = { userId: "sam", name: "Sam" },
  ): Promise<{ status: number; body: unknown }> => {
    const answered = answerPrompterRequest(
      new Request("http://localhost/api/prompter/approval", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
      { service: room.prompter, user: () => user },
    );
    // the body is read before the write is queued
    await new Promise((resolve) => setImmediate(resolve));
    await room.settle();
    const response = await answered;
    return { status: response!.status, body: await response!.json() };
  };

  expect(await ask({ docId: RUNDOWN, required: true })).toEqual({
    status: 200,
    body: { required: true },
  });
  expect(await ask({ docId: RUNDOWN, required: "yes" })).toEqual({
    status: 400,
    body: { error: "bad_request" },
  });
  expect(await ask({ docId: RUNDOWN, required: false }, null)).toEqual({
    status: 401,
    body: { error: "unauthenticated" },
  });
  room.fc.advance(AIR_AT - room.fc.clock.now());
  expect(await ask({ docId: RUNDOWN, required: false })).toEqual({
    status: 409,
    body: { error: "in_air_window" },
  });
  expect(room.held().approvalRequired).toBe(true);
});

test("an altered client cannot switch approval off", async () => {
  const room = await openNewsroom();
  await room.require(true);
  await addRow(room, HARBOUR);

  jsonMap(room.rundown.doc, "approval").set("required", false);

  expect(await room.rundown.push()).toBe(false);
  await quiet(room);
  expect(room.held().approvalRequired).toBe(true);
  expect(room.shown()).toEqual({});
});

test("the rule cannot change while the show is on air", async () => {
  const room = await openNewsroom();
  await addRow(room, HARBOUR);
  const before = room.shown();
  room.fc.advance(AIR_AT - room.fc.clock.now());
  await room.settle();

  expect(await room.require(true)).toEqual({
    ok: false,
    code: "in_air_window",
  });
  expect(room.shown()).toEqual(before);
});

test("the end of the show sends nothing that was not approved", async () => {
  const room = await openNewsroom();
  await room.require(true);
  await addRow(room, HARBOUR);
  await room.approve();
  const approved = room.shown();
  room.fc.advance(AIR_AT - room.fc.clock.now());
  await room.settle();
  await rewrite(room.harbour, "dlg-tide-0000001", "The tide never turned.");

  room.fc.advance(3_600_000);
  await room.settle();
  await quiet(room);

  expect(room.shown()).toEqual(approved);
});

test("a prompter already open loses an unapproved story the moment approval is required", async () => {
  const room = await openNewsroom();
  await addRow(room, HARBOUR);
  const prompter = fakePeer({ userId: "sam", name: "Sam" });
  room.sync.attach(prompter);
  room.sync.receive(prompter, subscribe(RUNDOWN, "prompter", []));
  prompter.take();

  await room.require(true);

  const removed = prompter
    .take()
    .flatMap((message) =>
      message.type === "VIEW_PATCH"
        ? [JSON.parse(new TextDecoder().decode(message.patch)).removed]
        : [],
    );
  expect(removed).toEqual([[ROW]]);
});

test("a viewer of the rundown is told when approval is required", async () => {
  const room = await openNewsroom();
  await addRow(room, HARBOUR);
  room.storage.directory.setRole(RUNDOWN, "leo", "view", []);
  const leo = fakePeer({ userId: "leo", name: "Leo Marsh" });
  room.sync.attach(leo);
  room.sync.receive(leo, subscribe(RUNDOWN, "view", []));
  leo.take();

  await room.require(true);

  const told = leo
    .take()
    .flatMap((message) =>
      message.type === "VIEW_PATCH"
        ? [JSON.parse(new TextDecoder().decode(message.patch)).approvalRequired]
        : [],
    );
  expect(told).toEqual([true]);
});

test("a busy status refresh keeps approved words until the next manual send", async () => {
  const room = await openNewsroom();
  await room.require(true);
  await addRow(room, HARBOUR);
  await room.approve();
  const before = room.row().prompter;
  if (!before) throw new Error("missing approval");
  const words = room.shown();
  const write = room.sync.authorityWrite;
  Object.assign(room.sync, {
    authorityWrite: () => Promise.resolve({ ok: false, code: "busy" }),
  });
  await rewrite(room.harbour, "dlg-open-0000001", "The harbour is closed.");
  expect(room.row().prompter).toEqual(before);
  expect(room.shown()).toEqual(words);
  const blocked = room.prompter.hooks.pendingForHandoff?.(RUNDOWN);
  room.sync.authorityWrite = write;
  room.fc.advance(1_000);
  await room.settle();
  expect(room.row().prompter).toEqual({ ...before, state: "changed" });
  expect(blocked).toBe(true);
  expect(room.sync.pendingForHandoff(RUNDOWN)).toBe(false);
  await quiet(room);
  expect(room.shown()).toEqual(words);
  await room.approve();
  expect(room.shown()).toEqual({
    [ROW]: ["The harbour is closed.", "The tide turns at noon."],
  });
});

for (const approveAgain of [false, true]) {
  test(
    "a deferred withdrawal respects a new approval, reapproved " + approveAgain,
    async () => {
      const room = await openNewsroom();
      await room.require(true);
      await addRow(room, HARBOUR, "slg-open-0000001");
      await room.approve();
      const write = room.sync.authorityWrite;
      Object.assign(room.sync, {
        authorityWrite: () => Promise.resolve({ ok: false, code: "busy" }),
      });
      await relink(room, HARBOUR, "slg-tide-0000001");
      expect(room.shown()).toEqual({});
      room.sync.authorityWrite = write;
      if (approveAgain) expect((await room.approve()).ok).toBe(true);
      const latest = room.row().prompter;
      room.fc.advance(4_000);
      await room.settle();
      expect(room.row().prompter).toEqual(approveAgain ? latest : null);
      expect(room.shown()).toEqual(
        approveAgain ? { [ROW]: ["The tide turns at noon."] } : {},
      );
      expect(room.sync.pendingForHandoff(RUNDOWN)).toBe(false);
    },
  );
}

test("relinking back while a withdrawal is busy never restores approval", async () => {
  const room = await openNewsroom();
  await room.require(true);
  await addRow(room, HARBOUR, "slg-open-0000001");
  await room.approve();
  const write = room.sync.authorityWrite;
  Object.assign(room.sync, {
    authorityWrite: () => Promise.resolve({ ok: false, code: "busy" }),
  });
  await relink(room, HARBOUR, "slg-tide-0000001");
  expect(room.shown()).toEqual({});
  await relink(room, HARBOUR, "slg-open-0000001");
  expect(room.shown()).toEqual({});
  room.sync.authorityWrite = write;
  await room.approve();
  room.fc.advance(4_000);
  await room.settle();
  expect(room.shown()).toEqual({ [ROW]: ["The harbour opens at dawn."] });
  expect(room.row().prompter?.state).toBe("on");
});

test("a relink committed before an interrupted withdrawal stays off the prompter on restart", async () => {
  const room = await openNewsroom();
  await room.require(true);
  await addRow(room, HARBOUR, "slg-open-0000001");
  await room.approve();
  expect(room.shown()).toEqual({ [ROW]: ["The harbour opens at dawn."] });
  Object.assign(room.sync, {
    authorityWrite: () => Promise.resolve({ ok: false, code: "busy" }),
  });
  await relink(room, HARBOUR, "slg-tide-0000001");
  await relink(room, HARBOUR, "slg-open-0000001");
  expect(room.row().blockId).toBe("slg-open-0000001");
  expect(room.sync.pendingForHandoff(RUNDOWN)).toBe(true);
  expect(room.shown()).toEqual({});
  await room.reopen();
  expect(room.shown()).toEqual({});
  // Opening the rundown also finishes clearing its visible marker.
  room.held();
  await room.settle();
  expect(room.row().prompter).toBeNull();
  expect(room.sync.pendingForHandoff(RUNDOWN)).toBe(false);
  expect((await room.approve()).ok).toBe(true);
  await room.reopen();
  expect(room.shown()).toEqual({ [ROW]: ["The harbour opens at dawn."] });
});

test("a replacement approved in the same commit as the link change remains approved", async () => {
  const room = await openNewsroom();
  await room.require(true);
  await addRow(room, HARBOUR, "slg-open-0000001");
  await room.approve();
  const flush = room.fc.runDeferred;
  room.fc.runDeferred = () => {};
  const linked = relink(room, HARBOUR, "slg-tide-0000001");
  room.fc.runDeferred = flush;
  expect((await room.approve()).ok).toBe(true);
  await linked;
  expect(room.shown()).toEqual({ [ROW]: ["The tide turns at noon."] });
  await room.reopen();
  expect(room.shown()).toEqual({ [ROW]: ["The tide turns at noon."] });
});

test("restoring an earlier link cannot revive an approval after a restart", async () => {
  const room = await openNewsroom();
  await room.require(true);
  await addRow(room, HARBOUR, "slg-open-0000001");
  const saving = room.history.save("sam", {
    docId: RUNDOWN,
    key: "a".repeat(32),
    kind: "saved",
  });
  await room.settle();
  const saved = await saving;
  if (!saved.ok) throw new Error(saved.code);
  await relink(room, HARBOUR, "slg-tide-0000001");
  expect((await room.approve()).ok).toBe(true);
  const write = room.sync.authorityWrite;
  room.sync.authorityWrite = (id, request) =>
    request.origin === "restore"
      ? write(id, request)
      : Promise.resolve({ ok: false, code: "busy" });
  let versionId = saved.value.version.id;
  for (const [key, blockId] of [
    ["b", "slg-open-0000001"],
    ["c", "slg-tide-0000001"],
  ] as const) {
    const restoring = room.history.restore("sam", {
      docId: RUNDOWN,
      scope: { kind: "row", rowId: ROW },
      versionId,
      clientId: null,
      key: key.repeat(32),
    });
    await room.settle();
    const restored = await restoring;
    if (!restored.ok) throw new Error(restored.code);
    expect(room.row().blockId).toBe(blockId);
    versionId = restored.value.beforeVersionId;
  }
  await room.reopen();
  expect(room.shown()).toEqual({});
  expect((await room.require(false)).ok).toBe(true);
  expect((await room.require(true)).ok).toBe(true);
  expect(room.shown()).toEqual({});
});

test("a rejected withdrawal append rolls back its link change and sends no acknowledgement", async () => {
  const room = await openNewsroom();
  await room.require(true);
  await addRow(room, HARBOUR, "slg-open-0000001");
  expect((await room.approve()).ok).toBe(true);
  const approved = room.row();
  const file = room.storage.open(room.storage.directory.placeOf(RUNDOWN)!.home);
  const before = file.log.get(RUNDOWN);
  const append = file.log.append;
  const origins: string[] = [];
  file.log.append = (item) => {
    if (item.docId === RUNDOWN) {
      origins.push(item.origin);
      if (item.origin === "system") throw new Error("interrupt the revocation");
    }
    return append(item);
  };
  const row = jsonMap(room.rundown.doc, "rows").get(ROW) as Map<
    string,
    unknown
  >;
  row.set("blockId", "slg-tide-0000001");
  const acknowledged = await room.rundown.push();
  file.log.append = append;
  expect(origins).toEqual(["edit", "system"]);
  expect(acknowledged).toBe(false);
  expect(file.log.get(RUNDOWN)).toEqual(before);
  await room.reopen();
  expect(room.row()).toEqual(approved);
  expect(room.shown()).toEqual({ [ROW]: ["The harbour opens at dawn."] });
});

test("an automatic send that finishes after stop cannot arm another timer", async () => {
  const room = await openNewsroom();
  await addRow(room, HARBOUR);
  const write = room.sync.authorityWrite;
  const held = Promise.withResolvers<{ ok: false; code: "busy" }>();
  let count = 0;
  Object.assign(room.sync, {
    authorityWrite: () => {
      count++;
      return held.promise;
    },
  });
  await rewrite(room.harbour, "act-open-0000001", "A closer view.");
  await quiet(room);
  expect(count).toBe(1);
  room.prompter.stop();
  held.resolve({ ok: false, code: "busy" });
  await room.settle();
  room.sync.authorityWrite = write;
  expect(room.sync.pendingForHandoff(RUNDOWN)).toBe(false);
});

test("a refused commit of a withdrawal can finish after storage recovers", async () => {
  const room = await openNewsroom();
  await room.require(true);
  await addRow(room, HARBOUR, "slg-open-0000001");
  await room.approve();
  const write = room.sync.authorityWrite;
  Object.assign(room.sync, {
    authorityWrite: () => Promise.resolve({ ok: false, code: "commit_failed" }),
  });
  await relink(room, HARBOUR, "slg-tide-0000001");
  expect(room.shown()).toEqual({});
  expect(room.sync.pendingForHandoff(RUNDOWN)).toBe(true);
  room.sync.authorityWrite = write;
  room.fc.advance(4_000);
  await room.settle();
  expect(room.row().prompter).toBeNull();
  expect(room.sync.pendingForHandoff(RUNDOWN)).toBe(false);
  expect(room.shown()).toEqual({});
});

test("opening a rundown beside a new approval cannot clear that approval", async () => {
  const room = await openNewsroom();
  await room.require(true);
  await addRow(room, HARBOUR, "slg-open-0000001");
  await room.approve();
  Object.assign(room.sync, {
    authorityWrite: () => Promise.resolve({ ok: false, code: "busy" }),
  });
  await relink(room, HARBOUR, "slg-tide-0000001");
  await room.reopen();
  const flush = room.fc.runDeferred;
  room.fc.runDeferred = () => {};
  const approval = room.approve();
  room.held();
  room.fc.runDeferred = flush;
  expect((await approval).ok).toBe(true);
  await room.settle();
  expect(room.shown()).toEqual({ [ROW]: ["The tide turns at noon."] });
});
