import { expect, test } from "bun:test";
import {
  applyRemote,
  createDoc,
  loadDoc,
  rebuildDoc,
  scriptBody,
} from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import { CODE, isReplayKey } from "@manent/sync-protocol";
import { blockText, blockView } from "@manent/schema";
import type { ReplayResponse } from "@manent/sync-protocol";
import { ConnectError, OVERLAP_WINDOW_MS } from "../src/index.ts";
import type {
  DocHandle,
  DocMeta,
  StoredEntry,
  StoredUpdate,
  SyncClient,
  SyncClientPorts,
} from "../src/index.ts";
import { LOCAL_CHECKPOINT_EVERY } from "../src/ports/defaults.ts";
import { Move } from "../src/move/move.ts";
import type { MoveHost } from "../src/move/move.ts";
import { freshMeta } from "../src/session/journal-meta.ts";
import type { Journal } from "../src/session/journal.ts";
import type { LocalCopy } from "../src/session/local-copy.ts";
import {
  B1,
  B2,
  DOC,
  listen,
  setup,
  subscribed,
  textOf,
  typeIn,
} from "./scripted-server.ts";
import type { World } from "./scripted-server.ts";

/** The Yjs client ID a rebuild writes the new generation under. */
const REBUILT_BY = 2;
const NO_CHANGE: ReplayResponse = {
  docId: DOC,
  generation: 2,
  serverSeq: 3,
  applied: 2,
  overlaps: [],
  setAside: [],
};
/** The server's copy, rebuilt for the next generation, with `updates` applied first. */
function rebuilt(w: World, updates: readonly Uint8Array[] = []): Uint8Array {
  const doc = loadDoc(w.server.doc(DOC).encodeState());
  for (const update of updates) doc.applyUpdate(update);
  const built = rebuildDoc(doc, { clientId: REBUILT_BY });
  if (!built.ok) throw new RangeError(`no rebuild: ${built.code}`);
  return built.doc.encodeState();
}

/** Open and synced at server sequence 7, with "draft" in B1 acknowledged. */
async function opened(): Promise<{
  w: World;
  client: SyncClient;
  h: DocHandle;
}> {
  const w = await setup();
  w.server.head = 7;
  const client = w.makeClient();
  const h = await client.open(DOC);
  await w.online();
  typeIn(h, B1, "draft");
  await w.settle();
  const push = w.server.got("PUSH").at(-1)!;
  w.server.doc(DOC).applyUpdate(push.update);
  w.server.ack(DOC, push.clientSeq, 7);
  await w.settle();
  return { w, client, h };
}

/** Typed offline, then back online with the subscription not yet answered. */
async function waitingEdits(): Promise<{
  w: World;
  client: SyncClient;
  h: DocHandle;
}> {
  const made = await opened();
  const { w, client, h } = made;
  client.setOnline(false);
  await w.settle();
  typeIn(h, B1, "x");
  typeIn(h, B2, "y");
  await w.settle();
  w.server.answer.subscribe = false;
  client.setOnline(true);
  await w.settle();
  return made;
}

/** The server's copy with `updates` applied. */
function textWith(w: World, updates: readonly Uint8Array[]): string {
  const doc = loadDoc(w.server.doc(DOC).encodeState());
  for (const update of updates) doc.applyUpdate(update);
  return textOf(doc);
}

async function waitingEntries(w: World): Promise<StoredUpdate[]> {
  return (await w.store.load(DOC))!.entries.filter(
    (e): e is StoredUpdate => e.kind === "update" && e.own && !e.acked,
  );
}

async function waitingUpdates(w: World): Promise<Uint8Array[]> {
  return (await waitingEntries(w)).map((e) => e.update);
}

const editSubscribes = (w: World) =>
  w.server.got("SUBSCRIBE").filter((m) => m.mode === "edit");

const versionsOf = async (w: World) =>
  (await w.store.versions(DOC)).map((v) => [v.kind, v.label]);

test("with nothing waiting, a move reloads the one document under a new client id", async () => {
  const { w, h } = await opened();
  const { server, store } = w;
  const first = h.doc();
  const before = textOf(first);
  const events = listen(h);
  server.answer.subscribe = false;
  server.moved(DOC, 1, 2);
  await w.settle();
  expect(editSubscribes(w).at(-1)).toMatchObject({
    generation: 2,
    lastServerSeq: 0,
  });
  expect(server.replays()).toEqual([]);
  server.subscribedWithState(DOC, rebuilt(w), { generation: 2, headSeq: 1 });
  await w.settle();
  expect(h.doc().clientId).not.toBe(first.clientId);
  expect(textOf(h.doc())).toBe(before);
  expect(events).toEqual([
    { type: "replaced", reason: "generation" },
    { type: "rebuilt", applied: 0, overlaps: 0, setAside: 0 },
  ]);
  expect((await store.load(DOC))!.meta).toMatchObject({
    generation: 2,
    lastServerSeq: 1,
    moving: null,
  });
});

test("waiting edits are replayed once, under one key, then the new document is loaded", async () => {
  const { w, h } = await waitingEdits();
  const { server } = w;
  const events = listen(h);
  const waiting = await waitingUpdates(w);
  const pushed = server.got("PUSH").length;
  server.moved(DOC, 1, 2);
  await w.settle();
  const [request] = server.replays();
  expect(request).toMatchObject({
    docId: DOC,
    generation: 1,
    lastServerSeq: 7,
  });
  expect(isReplayKey(request!.key)).toBe(true);
  expect(request!.updates).toEqual(waiting);
  expect(waiting).toHaveLength(2);
  expect(await versionsOf(w)).toEqual([["device", "before_reconnect"]]);
  expect(h.status.get()).toMatchObject({ docSync: "syncing", waiting: 2 });
  server.answerReplay({ ok: true, response: NO_CHANGE });
  await w.settle();
  server.subscribedWithState(DOC, rebuilt(w, waiting), {
    generation: 2,
    headSeq: 3,
  });
  server.answer.subscribe = true;
  await w.settle();
  expect(events).toEqual([
    { type: "replaced", reason: "generation" },
    { type: "rebuilt", applied: 2, overlaps: 0, setAside: 0 },
  ]);
  expect(textOf(h.doc())).toBe("draftx\ny");
  expect(h.status.get()).toMatchObject({ synced: true, waiting: 0 });
  expect(server.replays()).toHaveLength(1);
  expect(server.got("PUSH").slice(pushed)).toEqual([]);
});

test("a replay whose answer was lost is sent again under the same key, also after a reload", async () => {
  const { w, client } = await waitingEdits();
  const { server, store, fake } = w;
  const through = Math.max(...(await waitingEntries(w)).map((e) => e.localSeq));
  server.moved(DOC, 1, 2);
  await w.settle();
  server.answerReplay(new ConnectError("unreachable"));
  await w.settle();
  expect(server.replays()).toHaveLength(1);
  fake.advance(30_000);
  await w.settle();
  const [first, second] = server.replays();
  expect(second).toEqual(first!);
  await client.close();
  expect((await store.load(DOC))!.meta.moving).toEqual({
    from: 1,
    to: 2,
    key: first!.key,
    throughLocalSeq: through,
  });
  const again = w.makeClient();
  await again.open(DOC);
  await w.online();
  expect(server.replays()).toHaveLength(3);
  expect(server.replays()[2]).toEqual(first!);
  // the closed client's request is answered first, and nothing hears it
  server.answerReplay(NO_CHANGE_ANSWER);
  server.answerReplay(NO_CHANGE_ANSWER);
  fake.advance(1);
  await w.settle();
  expect((await store.load(DOC))!.meta).toMatchObject({
    lastSyncedAt: fake.clock.now(),
    moving: { from: 1, to: 2, key: first!.key },
  });
  expect(editSubscribes(w).at(-1)).toMatchObject({ generation: 2 });
});

const NO_CHANGE_ANSWER = { ok: true, response: NO_CHANGE } as const;

test("a move whose key cannot be stored waits and sends nothing", async () => {
  const { w, h } = await waitingEdits();
  const { server, store, fake } = w;
  const doc = h.doc();
  store.refuseWrites("quota");
  server.answer.subscribe = true;
  server.moved(DOC, 1, 2);
  await w.settle();
  expect(server.replays()).toEqual([]);
  typeIn(h, B2, "z");
  expect([h.doc(), h.status.get().docSync]).toEqual([doc, "local"]);
  const subscribes = editSubscribes(w).length;
  store.refuseWrites(null);
  fake.advance(1_000);
  await w.settle();
  expect(
    editSubscribes(w)
      .slice(subscribes)
      .map((m) => m.generation),
  ).toEqual([1]);
  const [request] = server.replays();
  expect(server.replays()).toHaveLength(1);
  expect((await store.load(DOC))!.meta.moving?.key).toBe(request!.key);
  // what was typed while the store refused is replayed with the rest
  expect(textWith(w, request!.updates)).toBe("draftx\nyz");
});

test("a composition in the previous document preserves the original insertion position", async () => {
  const { w, h } = await opened();
  const old = h.doc();
  const base = rebuilt(w);
  h.holdRemote();
  w.server.answer.subscribe = false;
  w.server.moved(DOC, 1, 2);
  await w.settle();
  w.server.subscribedWithState(DOC, base, { generation: 2, headSeq: 1 });
  await w.settle();
  scriptBody(old).write((writer) => writer.insertText(B1, 0, "draft "));
  h.releaseRemote();
  await w.settle();
  expect(textOf(h.doc())).toBe("draft draft\n");
  expect(unseenDeletion(base, h)).toEqual(["draft "]);
});

test("a second move does not claim earlier replayed text as new typing", async () => {
  const { w, h } = await opened();
  w.server.answer.subscribe = false;
  w.server.moved(DOC, 1, 2);
  await w.settle();
  // A replay in an earlier generation can have written with this device's old ID.
  w.server.subscribedWithState(DOC, w.server.doc(DOC).encodeState(), {
    generation: 2,
    headSeq: 1,
  });
  await w.settle();
  w.server.moved(DOC, 2, 3);
  await w.settle();
  scriptBody(h.doc()).write((writer) => writer.insertText(B1, 0, "new "));
  const base = rebuilt(w);
  w.server.subscribedWithState(DOC, base, { generation: 3, headSeq: 1 });
  await w.settle();
  expect(textOf(h.doc())).toBe("new draft\n");
  expect(unseenDeletion(base, h)).toEqual(["new "]);
});

function unseenDeletion(base: Uint8Array, h: DocHandle) {
  const check = loadDoc(h.doc().encodeState());
  const peer = loadDoc(base);
  scriptBody(peer).write((writer) => writer.deleteBlock(B1));
  const kept = applyRemote(
    check,
    peer.diff(check.encodeStateVector()),
    new Set([h.doc().clientId]),
  );
  peer.destroy();
  check.destroy();
  return kept.map((item) => item.text);
}

test("a replay of typing in flight keeps the exact insertion after an unseen deletion", async () => {
  const { w, h } = await waitingEdits();
  const { server } = w;
  server.moved(DOC, 1, 2);
  await w.settle();
  const first = rebuilt(w, server.replays()[0]!.updates);
  scriptBody(h.doc()).write((writer) => writer.insertText(B1, 0, "draft "));
  await w.settle();
  server.answerReplay(NO_CHANGE_ANSWER);
  await w.settle();
  server.subscribedWithState(DOC, first, { generation: 2, headSeq: 3 });
  await w.settle();
  const pushes = server.got("PUSH").filter((p) => p.generation === 2);
  expect(pushes).toHaveLength(1);
  const check = loadDoc(first);
  check.applyUpdate(pushes[0]!.update);
  expect(textOf(check)).toBe("draft draftx\ny");
  const peer = loadDoc(first);
  scriptBody(peer).write((writer) => writer.deleteBlock(B1));
  const gone = peer.diff(check.encodeStateVector());
  const kept = applyRemote(check, gone, new Set([h.doc().clientId]));
  expect(kept.map((item) => item.text)).toEqual(["draft "]);
  peer.destroy();
  check.destroy();
});

test("typing while the replay is in flight is merged into the new document", async () => {
  const { w, h } = await waitingEdits();
  const { server } = w;
  server.moved(DOC, 1, 2);
  await w.settle();
  const waiting = server.replays()[0]!.updates;
  typeIn(h, B2, " later");
  await w.settle();
  server.answerReplay(NO_CHANGE_ANSWER);
  await w.settle();
  server.answer.subscribe = true;
  server.subscribedWithState(DOC, rebuilt(w, waiting), {
    generation: 2,
    headSeq: 3,
  });
  await w.settle();
  expect(textOf(h.doc())).toBe("draftx\ny later");
  const pushes = server.got("PUSH").filter((p) => p.generation === 2);
  expect(pushes).toHaveLength(1);
  const check = loadDoc(rebuilt(w, waiting));
  check.applyUpdate(pushes[0]!.update);
  expect(textOf(check)).toBe("draftx\ny later");
});

test("text an input method was composing when the document was replaced is carried into the new one", async () => {
  const { w, h } = await opened();
  const { server } = w;
  const old: CrdtDoc = h.doc();
  const heard: Uint8Array[] = [];
  old.subscribe((update) => heard.push(update));
  h.holdRemote();
  server.answer.subscribe = false;
  server.moved(DOC, 1, 2);
  await w.settle();
  server.subscribedWithState(DOC, rebuilt(w), { generation: 2, headSeq: 1 });
  await w.settle();
  scriptBody(old).write((writer) => writer.insertText(B1, 5, "é"));
  h.releaseRemote();
  await w.settle();
  expect(textOf(h.doc())).toBe("drafté\n");
  const pushes = server.got("PUSH").filter((p) => p.generation === 2);
  expect(pushes).toHaveLength(1);
  // destroyed: what is written into it now is heard by nobody
  const before = heard.length;
  scriptBody(old).write((writer) => writer.insertText(B1, 0, "?"));
  expect(heard.length).toBe(before);
});

test("overlaps and text that could not be placed become Recovered text and are counted", async () => {
  const { w, client, h } = await waitingEdits();
  const { server, store } = w;
  const events = listen(h);
  server.moved(DOC, 1, 2);
  await w.settle();
  const waiting = server.replays()[0]!.updates;
  server.answerReplay({
    ok: true,
    response: {
      ...NO_CHANGE,
      applied: 1,
      overlaps: [{ blockId: B1, text: "mine" }],
      setAside: [
        { blockId: "block-4-00000004", nearBlockId: B2, text: "gone" },
      ],
    },
  });
  await w.settle();
  server.subscribedWithState(DOC, rebuilt(w, waiting), {
    generation: 2,
    headSeq: 3,
  });
  await w.settle();
  const filed = h.recovered
    .get()
    .map((r) => [r.blockId, r.nearBlockId, r.text, r.cause]);
  expect(filed).toEqual([
    [B1, null, "mine", "overlap"],
    ["block-4-00000004", B2, "gone", "merge"],
  ]);
  expect(events.at(-1)).toEqual({
    type: "rebuilt",
    applied: 1,
    overlaps: 1,
    setAside: 1,
  });
  expect(h.status.get().recovered).toBe(2);
  await client.close();
  const g = await w.makeClient().open(DOC);
  expect(
    g.recovered.get().map((r) => [r.blockId, r.nearBlockId, r.text, r.cause]),
  ).toEqual(filed);
  expect(await store.recovered(DOC)).toHaveLength(2);
});

test("a block the replay wrote and someone removed before the new document loaded is kept in Recovered text", async () => {
  const { w, h } = await waitingEdits();
  const { server } = w;
  server.moved(DOC, 1, 2);
  await w.settle();
  server.answerReplay({ ok: true, response: NO_CHANGE });
  await w.settle();
  // the replay wrote under this device's old client id, then someone removed B2 without seeing it
  const replayed = loadDoc(rebuilt(w), { clientId: h.doc().clientId });
  scriptBody(replayed).write((writer) => {
    writer.insertText(B1, 5, "x");
    writer.insertText(B2, 0, "y");
  });
  const theirs = loadDoc(replayed.encodeState());
  scriptBody(theirs).write((writer) => writer.deleteBlock(B2));
  server.subscribedWithState(DOC, theirs.encodeState(), {
    generation: 2,
    headSeq: 4,
  });
  await w.settle();
  expect(
    h.recovered.get().map((r) => [r.blockId, r.nearBlockId, r.text, r.cause]),
  ).toEqual([[B2, B1, "y", "merge"]]);
  expect(textOf(h.doc())).toBe("draftx");
});

test("an overlap a move filed stays the one listed when its block overlaps again online", async () => {
  const { w, h } = await waitingEdits();
  const { server } = w;
  server.write(DOC, (writer) => writer.insertText(B1, 0, "first "));
  server.moved(DOC, 1, 2);
  await w.settle();
  server.answerReplay({
    ok: true,
    response: { ...NO_CHANGE, overlaps: [{ blockId: B1, text: "draftx" }] },
  });
  await w.settle();
  server.subscribedWithState(DOC, rebuilt(w), { generation: 2, headSeq: 3 });
  await w.settle();
  typeIn(h, B1, "!");
  const update = server.writeAs(DOC, 77, (writer) =>
    writer.insertText(B1, 0, "z"),
  );
  server.syncUpdate(DOC, update);
  await w.settle();
  w.frames.fire();
  await w.settle();
  expect(
    h.recovered
      .get()
      .map((r) => [r.cause, r.mine && blockText(blockView(r.mine))]),
  ).toEqual([["overlap", "draftx"]]);
});

test("an update of the new generation that comes before its step 2 leaves the old document as it was", async () => {
  const { w, h } = await waitingEdits();
  const { server } = w;
  server.moved(DOC, 1, 2);
  await w.settle();
  const waiting = server.replays()[0]!.updates;
  server.answerReplay({ ok: true, response: NO_CHANGE });
  await w.settle();
  // the replay wrote under this device's old client id, and someone deleted what it wrote
  const { clientId } = h.doc();
  const next = loadDoc(rebuilt(w, waiting), { clientId });
  scriptBody(next).write((writer) => writer.insertText(B1, 0, "zzzzz"));
  const replayed = next.encodeStateVector();
  scriptBody(next).write((writer) => writer.deleteText(B1, 0, 5));
  const at = { docId: DOC, generation: 2 };
  server.send(subscribed(DOC, 4, 2));
  server.send({
    type: "SYNC",
    ...at,
    step: "update",
    data: next.diff(replayed),
  });
  await w.settle();
  server.send({
    type: "SYNC",
    ...at,
    step: "step1",
    data: next.encodeStateVector(),
  });
  server.send({ type: "SYNC", ...at, step: "step2", data: next.encodeState() });
  await w.settle();
  expect(textOf(h.doc())).toBe("draftx\ny");
  expect(h.recovered.get()).toEqual([]);
});

test("after a move an overlap keeps both wordings", async () => {
  const { w, h } = await waitingEdits();
  const { server } = w;
  server.write(DOC, (writer) => writer.insertText(B1, 0, "first "));
  server.moved(DOC, 1, 2);
  await w.settle();
  server.answerReplay({
    ok: true,
    response: { ...NO_CHANGE, overlaps: [{ blockId: B1, text: "draftx" }] },
  });
  await w.settle();
  server.subscribedWithState(DOC, rebuilt(w), { generation: 2, headSeq: 3 });
  await w.settle();
  expect(
    h.recovered
      .get()
      .map((r) => [
        r.cause,
        r.mine && blockText(blockView(r.mine)),
        r.theirs && blockText(blockView(r.theirs)),
      ]),
  ).toEqual([["overlap", "draftx", "first draft"]]);
});

test("a waiting setting is sent again as it is after the move", async () => {
  const { w, h } = await opened();
  const { server } = w;
  h.setSetting("script.paper", "a4");
  await w.settle();
  const [set] = server.got("SET");
  server.moved(DOC, 1, 2);
  await w.settle();
  expect(server.replays()).toEqual([]);
  const sets = server.got("SET");
  expect(sets).toHaveLength(2);
  expect(sets[1]).toEqual({ ...set!, generation: 2 });
});

test("past the window the changes are kept as a recovered version and the script reloads", async () => {
  const { w, h } = await waitingEdits();
  const { server, store } = w;
  const mine = scriptBody(h.doc()).materialize();
  const events = listen(h);
  server.moved(DOC, 1, 2);
  await w.settle();
  server.answerReplay({ ok: false, code: "past_window" });
  await w.settle();
  const versions = await store.versions(DOC);
  expect(versions.map((v) => [v.kind, v.label])).toEqual([
    ["device", "before_reconnect"],
    ["recovered", "past_window"],
  ]);
  expect(versions[1]!.content).toEqual(mine);
  expect(events).toEqual([{ type: "past_window", versionId: versions[1]!.id }]);
  server.subscribedWithState(DOC, rebuilt(w), { generation: 2, headSeq: 1 });
  await w.settle();
  expect(textOf(h.doc())).toBe("draft\n");
  expect(h.status.get().waiting).toBe(0);
  expect(server.replays()).toHaveLength(1);
});

test("a replay the server cannot accept is kept as a recovered version", async () => {
  const refusals = [
    ["invalid", 422],
    ["incomplete", 422],
    ["unknown_generation", 409],
  ] as const;
  for (const [code, status] of refusals) {
    const { w, h } = await waitingEdits();
    const events = listen(h);
    w.server.moved(DOC, 1, 2);
    await w.settle();
    w.server.answerReplay({ ok: false, code });
    await w.settle();
    w.fake.advance(60_000);
    await w.settle();
    expect([code, await versionsOf(w)]).toEqual([
      code,
      [
        ["device", "before_reconnect"],
        ["recovered", "rejected"],
      ],
    ]);
    expect([code, events[0]]).toEqual([
      code,
      { type: "rejected", code: status, replayed: 0, setAside: 0 },
    ]);
    expect([code, w.server.replays().length]).toEqual([code, 1]);
  }
});

test("a second move during the first goes to the newest generation", async () => {
  const { w } = await opened();
  const { server } = w;
  server.answer.subscribe = false;
  server.moved(DOC, 1, 2);
  await w.settle();
  server.moved(DOC, 2, 3);
  await w.settle();
  expect(
    editSubscribes(w)
      .slice(-2)
      .map((m) => m.generation),
  ).toEqual([2, 3]);
  server.subscribedWithState(DOC, rebuilt(w), { generation: 3, headSeq: 1 });
  await w.settle();
  expect((await w.store.load(DOC))!.meta).toMatchObject({
    generation: 3,
    moving: null,
  });
});

test("a refusal of the old generation during a move changes nothing", async () => {
  const { w } = await waitingEdits();
  const { server } = w;
  server.moved(DOC, 1, 2);
  await w.settle();
  const subscribes = editSubscribes(w).length;
  server.error(DOC, {
    code: CODE.GENERATION_MISMATCH,
    message: "generation_moved",
    permanent: false,
    clientSeq: 2,
  });
  await w.settle();
  w.fake.advance(1_000);
  await w.settle();
  expect([editSubscribes(w).length, server.replays().length]).toEqual([
    subscribes,
    1,
  ]);
});

test("access lost during a move keeps the edits as a parked copy", async () => {
  const { w, h } = await waitingEdits();
  const { server, store, fake } = w;
  server.moved(DOC, 1, 2);
  await w.settle();
  const waiting = await waitingUpdates(w);
  const parkedAt = fake.clock.now();
  server.answerReplay({ ok: false, code: "forbidden" });
  await w.settle();
  fake.advance(60_000);
  await w.settle();
  const { meta } = (await store.load(DOC))!;
  expect(meta.parked).toEqual({ reason: "access_removed", parkedAt });
  expect(meta.moving).toMatchObject({ from: 1, to: 2 });
  expect(await waitingUpdates(w)).toEqual(waiting);
  expect(h.status.get().side).toEqual(["access_removed"]);
  expect(server.replays()).toHaveLength(1);
});

test("a move during the recovery of a rejected push continues the recovery in the new generation", async () => {
  const { w, h } = await opened();
  const { server, store } = w;
  typeIn(h, B2, "kept");
  await w.settle();
  server.answer.subscribe = false;
  server.error(DOC, {
    code: CODE.VALIDATION_FAILED,
    message: "invalid",
    permanent: true,
    clientSeq: server.got("PUSH").at(-1)!.clientSeq,
  });
  await w.settle();
  expect((await store.load(DOC))!.meta.recovering).toMatchObject({
    replaying: false,
  });
  server.moved(DOC, 1, 2);
  await w.settle();
  const last = editSubscribes(w).at(-1)!;
  expect(last).toMatchObject({ generation: 2, lastServerSeq: 0 });
  expect(server.got("SYNC").at(-1)!.data).toEqual(
    createDoc().encodeStateVector(),
  );
  expect(server.replays()).toEqual([]);
  server.subscribedWithState(DOC, rebuilt(w), { generation: 2, headSeq: 1 });
  await w.settle();
  expect(textOf(h.doc())).toBe("draft\nkept");
  const push = server.got("PUSH").at(-1)!;
  expect(push).toMatchObject({ generation: 2 });
  const { meta } = (await store.load(DOC))!;
  expect(meta).toMatchObject({
    generation: 2,
    lastServerSeq: 1,
    recovering: { replaying: true },
  });
  expect(meta.ackedClocks).toEqual({});
  server.ack(DOC, push.clientSeq, 2);
  await w.settle();
  expect((await store.load(DOC))!.meta.recovering).toBeNull();
});

test("seed 2: a push rejected after a move is merged against the new generation, with what reached it live", async () => {
  const { w, h } = await opened();
  const { server } = w;
  server.answer.subscribe = false;
  server.moved(DOC, 1, 2);
  await w.settle();
  server.subscribedWithState(DOC, rebuilt(w), { generation: 2, headSeq: 1 });
  await w.settle();
  // "draft" was typed long enough ago that the change to its block is no overlap online
  w.fake.advance(OVERLAP_WINDOW_MS + 1);
  const live = server.writeAs(DOC, 99, (writer) =>
    writer.insertText(B1, 0, "new "),
  );
  server.syncUpdate(DOC, live);
  await w.settle();
  w.frames.fire();
  typeIn(h, B2, "mine");
  await w.settle();
  server.writeAs(DOC, 99, (writer) => writer.insertText(B1, 0, "more "));
  server.error(DOC, {
    code: CODE.VALIDATION_FAILED,
    message: "invalid",
    permanent: true,
    clientSeq: server.got("PUSH").at(-1)!.clientSeq,
  });
  await w.settle();
  server.subscribedWithState(DOC, server.doc(DOC).encodeState(), {
    generation: 2,
    headSeq: 3,
  });
  await w.settle();
  expect([textOf(h.doc()), h.recovered.get()]).toEqual([
    "more new draft\nmine",
    [],
  ]);
});

test("a recovery closed between the new generation's SUBSCRIBED and its step 2 starts that generation from its head when reopened", async () => {
  const { w, client, h } = await opened();
  const { server, store } = w;
  typeIn(h, B2, "kept");
  await w.settle();
  server.answer.subscribe = false;
  server.error(DOC, {
    code: CODE.VALIDATION_FAILED,
    message: "invalid",
    permanent: true,
    clientSeq: server.got("PUSH").at(-1)!.clientSeq,
  });
  await w.settle();
  server.moved(DOC, 1, 2);
  await w.settle();
  server.send(subscribed(DOC, 1, 2));
  await w.settle();
  await client.close();
  const g = await w.makeClient().open(DOC);
  await w.online();
  expect(editSubscribes(w).at(-1)).toMatchObject({ generation: 1 });
  server.moved(DOC, 1, 2);
  await w.settle();
  expect(editSubscribes(w).at(-1)).toMatchObject({
    generation: 2,
    lastServerSeq: 0,
  });
  server.subscribedWithState(DOC, rebuilt(w), { generation: 2, headSeq: 1 });
  await w.settle();
  expect(textOf(g.doc())).toBe("draft\nkept");
  const { meta } = (await store.load(DOC))!;
  expect(meta).toMatchObject({ generation: 2, lastServerSeq: 1 });
  expect(meta.ackedClocks).toEqual({});
});

test("a move with nothing waiting is taken up again after a reload", async () => {
  const { w, client } = await opened();
  const { server, store } = w;
  server.answer.subscribe = false;
  server.moved(DOC, 1, 2);
  await w.settle();
  await client.close();
  expect((await store.load(DOC))!.meta.moving).toMatchObject({
    from: 1,
    to: 2,
    key: null,
  });
  const g = await w.makeClient().open(DOC);
  await w.online();
  expect(editSubscribes(w).at(-1)).toMatchObject({
    generation: 2,
    lastServerSeq: 0,
  });
  server.subscribedWithState(DOC, rebuilt(w), { generation: 2, headSeq: 1 });
  await w.settle();
  expect([textOf(g.doc()), server.replays()]).toEqual(["draft\n", []]);
  expect((await store.load(DOC))!.meta).toMatchObject({
    generation: 2,
    moving: null,
  });
});

test("starting a move scales past spread argument limits for journal entries and waiting updates", async () => {
  const large = 700_000;
  const empty = new Uint8Array();
  const entries: StoredEntry[] = [];
  const waiting: StoredUpdate[] = [];
  for (let seq = 1; seq <= large; seq++) {
    const item: StoredUpdate = {
      kind: "update",
      localSeq: seq,
      update: empty,
      own: true,
      acked: false,
      applied: true,
      elements: [],
    };
    entries.push(item);
    waiting.push(item);
  }
  const makeHost = (withWaiting: StoredUpdate[]) => {
    const patched: unknown[] = [];
    const committed: unknown[] = [];
    const host: MoveHost = {
      docId: DOC,
      ports: {
        random: {
          bytes: () => new Uint8Array(16).fill(1),
          clientId: () => 42,
          next: () => 0.5,
        },
        clock: {
          now: () => 0,
          schedule: () => () => {},
        },
        transport: {
          replay: () => new Promise(() => {}),
        },
      } as unknown as SyncClientPorts,
      journal: {
        meta: freshMeta(DOC, null),
        entries,
        waitingUpdates: () => withWaiting,
        freshClientId: () => 42,
        patch(patch: Partial<DocMeta>) {
          patched.push(patch);
        },
        async commit(patch: Partial<DocMeta>) {
          committed.push(patch);
          return true;
        },
      } as unknown as Journal,
      copy: {
        mine: () => ({ type: "doc", content: [] }),
        recordVersion: () => ({ id: "v1" }),
      } as unknown as LocalCopy,
      connected: () => false,
      changed() {},
      subscribe() {},
      park() {},
      ended() {},
      followers: () => [],
      syncedAt: () => null,
      leave() {},
    };
    return { host, patched, committed };
  };

  const idle = makeHost([]);
  const moveIdle = new Move(idle.host, {
    from: 1,
    to: 2,
    key: null,
    throughLocalSeq: 0,
  });
  await moveIdle.begin();
  expect(idle.patched[0]).toEqual({
    moving: { from: 1, to: 2, key: null, throughLocalSeq: large },
  });

  const busy = makeHost(waiting);
  const moveBusy = new Move(busy.host, {
    from: 1,
    to: 2,
    key: null,
    throughLocalSeq: 0,
  });
  await moveBusy.begin();
  expect(busy.committed).toEqual([
    {
      moving: {
        from: 1,
        to: 2,
        key: "01".repeat(16),
        throughLocalSeq: large,
      },
    },
  ]);
});

for (const replay of [false, true])
  test(`seed 234: after a restart, typing past the stored move boundary survives with ${replay ? "a replay key" : "no replay"}`, async () => {
    const { w, client, h } = await (replay ? waitingEdits() : opened());
    const { server, store } = w;
    server.answer.subscribe = false;
    server.moved(DOC, 1, 2);
    await w.settle();
    const first = server.replays()[0];
    const boundary = (await store.load(DOC))!.meta.moving!;
    expect(boundary.key).toBe(first?.key ?? null);
    typeIn(h, B1, " after");
    await w.settle();
    const later = (await waitingEntries(w)).at(-1)!;
    expect(later.localSeq > boundary.throughLocalSeq).toBe(true);
    await client.close();
    const client2 = w.makeClient();
    const reopened = await client2.open(DOC);
    const expected = replay ? "draftx after\ny" : "draft after\n";
    expect(textOf(reopened.doc())).toBe(expected);
    await w.online();
    expect(server.replays()).toEqual(first ? [first, first] : []);
    if (first) {
      server.answerReplay(NO_CHANGE_ANSWER);
      server.answerReplay(NO_CHANGE_ANSWER);
      await w.settle();
    }
    const state = rebuilt(w, first?.updates);
    server.subscribedWithState(DOC, state, { generation: 2, headSeq: 3 });
    await w.settle();
    expect(textOf(reopened.doc())).toBe(expected);
    const pushes = server.got("PUSH").filter((p) => p.generation === 2);
    expect(pushes).toHaveLength(1);
    const check = loadDoc(state);
    check.applyUpdate(pushes[0]!.update);
    expect(textOf(check)).toBe(expected);
    server.ack(DOC, pushes[0]!.clientSeq, 4);
    await w.settle();
    expect((await store.load(DOC))!.meta.moving).toBeNull();
    expect(reopened.recovered.get()).toEqual([]);
  });

test("a late checkpoint without a complete move base preserves later wording for review", async () => {
  const { w, client, h } = await opened();
  const { server, store } = w;
  server.answer.subscribe = false;
  server.moved(DOC, 1, 2);
  await w.settle();
  typeIn(h, B1, " after");
  await w.settle();
  const late = (await waitingEntries(w)).at(-1)!;
  // The older synced snapshot now lacks the acknowledged prefix of this line.
  await store.checkpoint(DOC, h.doc().encodeState(), late.localSeq, false);
  await client.close();
  const reopened = await w.makeClient().open(DOC);
  await w.online();
  server.subscribedWithState(DOC, rebuilt(w), { generation: 2, headSeq: 1 });
  await w.settle();
  expect(reopened.recovered.get().map((i) => [i.cause, i.text])).toEqual([
    ["merge", "draft after"],
  ]);
  expect(textOf(reopened.doc())).toBe("draft\n");
  expect(server.got("PUSH").filter((p) => p.generation === 2)).toEqual([]);
});

test("restarting after a refused replay never publishes words kept only in the recovered draft", async () => {
  const { w, client, h } = await waitingEdits();
  const { server, store } = w;
  server.moved(DOC, 1, 2);
  await w.settle();
  typeIn(h, B1, " before refusal");
  await w.settle();
  const kept = scriptBody(h.doc()).materialize();
  server.answerReplay({ ok: false, code: "past_window" });
  await w.settle();
  expect((await store.versions(DOC)).at(-1)!.content).toEqual(kept);
  await client.close();
  const reopened = await w.makeClient().open(DOC);
  await w.online();
  server.subscribedWithState(DOC, rebuilt(w), { generation: 2, headSeq: 1 });
  await w.settle();
  expect(textOf(reopened.doc())).toBe("draft\n");
  expect(server.got("PUSH").filter((p) => p.generation === 2)).toEqual([]);
  expect(reopened.recovered.get()).toEqual([]);
});

for (const another of [false, true])
  test(`a checkpoint can save later typing while an append is refused and ${another ? "another edit" : "only a setting"} reaches the journal`, async () => {
    const { w, client, h } = await opened();
    const { store, server } = w;
    // The first edit is already in the log. Leave two writes before the next checkpoint.
    for (let i = 0; i < LOCAL_CHECKPOINT_EVERY - 3; i++)
      h.setSetting("script.paper", i % 2 ? "a4" : "letter");
    await w.settle();
    server.answer.subscribe = false;
    server.moved(DOC, 1, 2);
    await w.settle();
    store.refuseWrites("quota");
    typeIn(h, B1, " visible");
    store.refuseWrites(null);
    // The next write starts in this same turn, before the rejected append can be retried.
    if (another) typeIn(h, B2, "other");
    else h.setSetting("script.moresAtBreaks", false);
    await w.settle();
    expect(h.status.get().saved).toBe(false);
    await client.close();
    const saved = (await store.load(DOC))!;
    expect(saved.checkpoint?.throughLocalSeq).toBe(LOCAL_CHECKPOINT_EVERY);
    expect((await waitingEntries(w)).map((e) => e.elements)).toEqual(
      another ? [[B2]] : [],
    );
    const reopened = await w.makeClient().open(DOC);
    await w.online();
    expect(reopened.status.get().saved).toBe(true);
    expect(textOf(reopened.doc())).toBe(
      another ? "draft visible\nother" : "draft visible\n",
    );
    server.subscribedWithState(DOC, rebuilt(w), { generation: 2, headSeq: 2 });
    await w.settle();
    expect(textOf(reopened.doc())).toBe("draft\n");
    const kept = another ? ["draft visible", "other"] : ["draft visible"];
    expect(reopened.recovered.get().map((i) => i.text)).toEqual(kept);
    expect((await store.recovered(DOC)).map((i) => i.text)).toEqual(kept);
    expect(server.got("PUSH").filter((p) => p.generation === 2)).toEqual([]);
  });

for (const code of ["past_window", "invalid"] as const)
  test(`typing in the ${code} replay listener comes after the saved version and survives restart`, async () => {
    const { w, client, h } = await waitingEdits();
    const { server, store } = w;
    const kept = scriptBody(h.doc()).materialize();
    h.on((event) => {
      if (event.type === (code === "past_window" ? "past_window" : "rejected"))
        typeIn(h, B1, " after");
    });
    server.moved(DOC, 1, 2);
    await w.settle();
    server.answerReplay({ ok: false, code });
    await w.settle();
    expect((await store.versions(DOC)).at(-1)!.content).toEqual(kept);
    expect(textOf(h.doc())).toBe("draftx after\ny");
    await client.close();
    const reopened = await w.makeClient().open(DOC);
    await w.online();
    expect(textOf(reopened.doc())).toBe("draftx after\ny");
    server.subscribedWithState(DOC, rebuilt(w), { generation: 2, headSeq: 2 });
    await w.settle();
    expect(textOf(reopened.doc())).toBe("draft\n");
    expect(server.got("PUSH").filter((p) => p.generation === 2)).toEqual([]);
    expect(reopened.recovered.get().map((i) => i.text)).toEqual([
      "draftx after",
    ]);
  });

test("more typing after a restart and another reconnect arrives once", async () => {
  const { w, client, h } = await opened();
  const { server } = w;
  server.answer.subscribe = false;
  server.moved(DOC, 1, 2);
  await w.settle();
  typeIn(h, B1, " late");
  await w.settle();
  await client.close();
  const next = w.makeClient();
  const reopened = await next.open(DOC);
  await w.online();
  next.setOnline(false);
  typeIn(reopened, B1, " later");
  await w.settle();
  next.setOnline(true);
  await w.online();
  server.subscribedWithState(DOC, rebuilt(w), { generation: 2, headSeq: 2 });
  await w.settle();
  expect(textOf(reopened.doc())).toBe("draft late later\n");
  expect(reopened.recovered.get()).toEqual([]);
  expect(server.got("PUSH").filter((p) => p.generation === 2)).toHaveLength(1);
});

test("a refused version write leaves the move durable for a later restart", async () => {
  const { w, client, h } = await waitingEdits();
  const { server, store } = w;
  server.moved(DOC, 1, 2);
  await w.settle();
  const first = server.replays()[0]!;
  typeIn(h, B1, " after");
  await w.settle();
  const kept = scriptBody(h.doc()).materialize();
  const events = listen(h);
  store.refuseWrites("quota");
  server.answerReplay({ ok: false, code: "past_window" });
  await w.settle();
  store.refuseWrites(null);
  expect(h.status.get().side).toEqual(["not_saved"]);
  expect(events).toEqual([]);
  expect(editSubscribes(w).at(-1)?.generation).toBe(1);
  expect((await store.load(DOC))!.meta.moving?.key).toBe(first.key);
  await client.close();
  const reopened = await w.makeClient().open(DOC);
  await w.online();
  expect(server.replays()).toEqual([first, first]);
  expect(scriptBody(reopened.doc()).materialize()).toEqual(kept);
  server.answerReplay({ ok: false, code: "past_window" });
  await w.settle();
  expect((await store.versions(DOC)).at(-1)!.content).toEqual(kept);
  expect(editSubscribes(w).at(-1)?.generation).toBe(2);
  server.subscribedWithState(DOC, rebuilt(w), { generation: 2, headSeq: 2 });
  await w.settle();
  expect(textOf(reopened.doc())).toBe("draft\n");
  expect((await store.load(DOC))!.meta.moving).toBeNull();
});

test("a held version delays the refusal event and keeps typing before it is stored", async () => {
  const { w, h } = await waitingEdits();
  const { server, store } = w;
  server.moved(DOC, 1, 2);
  await w.settle();
  const events = listen(h);
  store.holdWrites();
  server.answerReplay({ ok: false, code: "past_window" });
  await w.settle();
  expect(events).toEqual([]);
  const prior = editSubscribes(w).length;
  typeIn(h, B1, " MORE");
  await w.settle();
  expect(editSubscribes(w)).toHaveLength(prior);
  store.releaseWrites();
  await w.settle();
  expect(events.map((e) => e.type)).toEqual(["past_window"]);
  expect(editSubscribes(w).at(-1)?.generation).toBe(2);
  server.subscribedWithState(DOC, rebuilt(w), { generation: 2, headSeq: 2 });
  await w.settle();
  // The suffix touches the same character the replay could not place. Keep both readings.
  expect(textOf(h.doc())).toBe("draft\n");
  expect(h.recovered.get().map((item) => [item.cause, item.text])).toEqual([
    ["overlap", "draftx MORE"],
  ]);
  expect((await store.recovered(DOC)).map((item) => item.text)).toEqual([
    "draftx MORE",
  ]);
  expect(server.got("PUSH").filter((p) => p.generation === 2)).toEqual([]);
});

test("a distinct insertion while the version waits is applied once, without the refused ending", async () => {
  const { w, h } = await waitingEdits();
  const { server, store } = w;
  server.moved(DOC, 1, 2);
  await w.settle();
  store.holdWrites();
  server.answerReplay({ ok: false, code: "past_window" });
  await w.settle();
  scriptBody(h.doc()).write((writer) => writer.insertText(B1, 0, "MORE "));
  await w.settle();
  store.releaseWrites();
  await w.settle();
  const state = rebuilt(w);
  server.subscribedWithState(DOC, state, { generation: 2, headSeq: 2 });
  await w.settle();
  expect(textOf(h.doc())).toBe("MORE draft\n");
  expect(h.recovered.get()).toEqual([]);
  const pushed = server.got("PUSH").filter((p) => p.generation === 2);
  expect(pushed).toHaveLength(1);
  const check = loadDoc(state);
  check.applyUpdate(pushed[0]!.update);
  expect(textOf(check)).toBe("MORE draft\n");
  check.destroy();
});
