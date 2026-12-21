import { expect, test } from "bun:test";
import { deletionsOf } from "@manent/crdt";
import type { BlockWriter } from "@manent/crdt";
import { blockText, blockView, blocksOf } from "@manent/schema";
import type { BlockJSON, DocJSON } from "@manent/schema";
import { findOverlaps } from "../src/index.ts";
import type { DocHandle, RecoveredItem } from "../src/index.ts";
import { blankMeta, createMemoryStore } from "../src/testing/index.ts";
import {
  B1,
  B2,
  DOC,
  block,
  listen,
  setup,
  subscribed,
  textOf as docTextOf,
  typeIn,
} from "./scripted-server.ts";
import type { World } from "./scripted-server.ts";

const A = "block-A-0000000";
const B = "block-B-0000000";
const C = "block-C-0000000";
const D = "block-D-0000000";
/** The Yjs client ID of Dana's device. */
const DANA = 77;
/** The Yjs client ID of this person's other device. */
const OTHER_DEVICE = 78;
/** A Yjs client ID another tab of this device brings. */
const OTHER_TAB = 79;

const b = block;

function doc(...blocks: BlockJSON[]): DocJSON {
  return { type: "doc", content: [{ type: "section", content: blocks }] };
}

const textOf = (wording: BlockJSON | null): string =>
  wording === null ? "" : blockText(blockView(wording));

/** Back online, with a change to the server's copy made while this device was away, on the device whose client ID is `by` (Dana's unless given). */
async function reconnectWithServerChange(
  w: World,
  change: (writer: BlockWriter) => void,
  by = DANA,
): Promise<void> {
  w.server.writeAs(DOC, by, change);
  w.fake.advance(30_000);
  await w.settle();
}

/** Open and synced, then offline with `typed` done, and back online. */
async function typedOffline(typed: (h: DocHandle) => void) {
  const w = await setup();
  const client = w.makeClient();
  const h = await client.open(DOC);
  await w.settle();
  w.server.ackAll(DOC);
  await w.settle();
  const events = listen(h);
  client.setOnline(false);
  typed(h);
  client.setOnline(true);
  return { w, h, events };
}

/** Typed offline into a script this device has never synced, then back online. */
async function typedBeforeFirstSync(typed: (h: DocHandle) => void) {
  const w = await setup();
  await w.store.patchMeta(DOC, { neverSynced: true });
  const client = w.makeClient();
  const h = await client.open(DOC);
  client.setOnline(false);
  const events = listen(h);
  typed(h);
  await w.settle();
  client.setOnline(true);
  return { w, h, events };
}

test("a block both sides changed differently is an overlap; one changed alike, or on one side, is not", () => {
  const base = doc(b(A, "one"), b(B, "two"), b(C, "three"), b(D, "four"));
  expect(
    findOverlaps(
      base,
      doc(b(A, "ONE"), b(B, "TWO"), b(C, "three"), b(D, "four!")),
      doc(b(A, "One"), b(B, "TWO"), b(C, "3"), b(D, "four")),
    ),
  ).toEqual([{ blockId: A, mine: b(A, "ONE"), theirs: b(A, "One") }]);
  // gone from one side: set-aside text, not an overlap
  expect(findOverlaps(base, doc(b(A, "ONE")), doc(b(B, "two")))).toEqual([]);
});

test("overlaps are listed in this device's order, and an attribute spelt out as its default is no change", () => {
  const base = doc(b(A, "one"), b(B, "two"));
  const spelt = {
    ...b(B, "two"),
    attrs: { id: B, type: "action", omitted: false },
  };
  expect(
    findOverlaps(
      base,
      doc(b(B, "TWO"), b(A, "ONE")),
      doc(b(A, "One"), b(B, "Two")),
    ).map((o) => o.blockId),
  ).toEqual([B, A]);
  expect(findOverlaps(base, doc(b(A, "one"), spelt), doc(b(B, "Two")))).toEqual(
    [],
  );
});

test("offline rewrites of one speech by two people are listed with both wordings and named", async () => {
  const { w, h, events } = await typedOffline((typing) =>
    typeIn(typing, B1, " — mine"),
  );
  await reconnectWithServerChange(w, (writer) =>
    writer.insertText(B1, 0, " — Dana's"),
  );
  w.server.ackAll(DOC);
  await w.settle();
  expect(h.recovered.get()).toMatchObject([
    { cause: "overlap", blockId: B1, otherClientIds: [DANA] },
  ]);
  const [item] = h.recovered.get();
  expect(textOf(item!.mine)).toContain("— mine");
  expect(textOf(item!.theirs)).toContain("— Dana's");
  expect(events).toContainEqual({
    type: "receipt",
    sent: 1,
    setAside: 0,
    overlaps: 1,
  });
});

test("a reconnect within seconds of the typing lists each overlap once", async () => {
  const { w, h } = await typedOffline((typing) =>
    typeIn(typing, B1, " — mine"),
  );
  w.server.writeAs(DOC, DANA, (writer) =>
    writer.insertText(B1, 0, " — Dana's"),
  );
  await w.settle();
  expect(h.recovered.get().map((item) => [item.cause, item.blockId])).toEqual([
    ["overlap", B1],
  ]);
});

test("changes that land in different blocks overlap nothing", async () => {
  const { w, h, events } = await typedOffline((typing) =>
    typeIn(typing, B1, "mine"),
  );
  await reconnectWithServerChange(w, (writer) =>
    writer.insertText(B2, 0, "Dana's"),
  );
  w.server.ackAll(DOC);
  await w.settle();
  expect(h.recovered.get()).toEqual([]);
  expect(events).toContainEqual({
    type: "receipt",
    sent: 1,
    setAside: 0,
    overlaps: 0,
  });
});

test("a receipt still owed when another tab subscribes again before the push is acknowledged counts the overlap", async () => {
  const { w, h, events } = await typedOffline((typing) =>
    typeIn(typing, B1, " — mine"),
  );
  await reconnectWithServerChange(w, (writer) =>
    writer.insertText(B1, 0, " — Dana's"),
  );
  h.adoptClientIds([OTHER_TAB]);
  await w.settle();
  w.server.ackAll(DOC);
  await w.settle();
  expect(h.recovered.get()).toMatchObject([
    { cause: "overlap", blockId: B1, otherClientIds: [DANA] },
  ]);
  expect(events.filter((event) => event.type === "receipt")).toEqual([
    { type: "receipt", sent: 1, setAside: 0, overlaps: 1 },
  ]);
});

test("a speech the person's other device wrote, seen on an earlier visit, is an overlap when both devices then rewrite it apart", async () => {
  // a store whose synced base predates the visit, and one that first holds the script on that visit
  for (const synced of [true, false]) {
    const w = await setup();
    const store = synced ? w.store : createMemoryStore("dana");
    const earlier = w.makeClient({ store });
    await earlier.open(DOC);
    await w.settle();
    const written = w.server.writeAs(DOC, OTHER_DEVICE, (writer) =>
      writer.insertBlocks(B2, [b(A, "The boats are in")]),
    );
    w.server.syncUpdate(DOC, written);
    await w.settle();
    w.frames.fire();
    await w.settle();
    await earlier.close();
    const client = w.makeClient({ store });
    const h = await client.open(DOC);
    await w.settle();
    const events = listen(h);
    client.setOnline(false);
    typeIn(h, A, " and the tide");
    client.setOnline(true);
    await reconnectWithServerChange(
      w,
      (writer) => writer.insertText(A, 16, " before the storm"),
      OTHER_DEVICE,
    );
    w.server.ackAll(DOC);
    await w.settle();
    const [item] = h.recovered.get();
    expect([
      synced,
      item?.cause,
      textOf(item?.mine ?? null),
      textOf(item?.theirs ?? null),
    ]).toEqual([
      synced,
      "overlap",
      "The boats are in and the tide",
      "The boats are in before the storm",
    ]);
    expect(events.filter((event) => event.type === "receipt")).toEqual([
      { type: "receipt", sent: 1, setAside: 0, overlaps: 1 },
    ]);
  }
});

test("a block only this device changed since the last synced state overlaps nothing", async () => {
  const w = await setup();
  const client = w.makeClient();
  const h = await client.open(DOC);
  await w.settle();
  typeIn(h, B1, "draft");
  await w.settle();
  w.server.ackAll(DOC);
  await w.settle();
  client.setOnline(false);
  typeIn(h, B1, "x");
  client.setOnline(true);
  await reconnectWithServerChange(w, (writer) =>
    writer.insertText(B2, 0, "Dana's"),
  );
  expect(h.recovered.get()).toEqual([]);
});

test("a change seen online before going offline is not an overlap at the reconnect", async () => {
  const w = await setup();
  const client = w.makeClient();
  const h = await client.open(DOC);
  await w.settle();
  const seen = w.server.writeAs(DOC, DANA, (writer) =>
    writer.insertText(B1, 0, "Dana's"),
  );
  w.server.syncUpdate(DOC, seen);
  await w.settle();
  w.frames.fire();
  await w.settle();
  client.setOnline(false);
  typeIn(h, B1, " mine");
  client.setOnline(true);
  await reconnectWithServerChange(w, (writer) =>
    writer.insertText(B2, 0, "Dana's"),
  );
  w.server.ackAll(DOC);
  await w.settle();
  expect(h.recovered.get()).toEqual([]);
});

test("a change seen online before going offline is not an overlap when the reconnect lands during a composition", async () => {
  const w = await setup();
  const client = w.makeClient();
  const h = await client.open(DOC);
  await w.settle();
  const seen = w.server.writeAs(DOC, DANA, (writer) =>
    writer.insertText(B1, 0, "Dana's"),
  );
  w.server.syncUpdate(DOC, seen);
  await w.settle();
  w.frames.fire();
  await w.settle();
  client.setOnline(false);
  typeIn(h, B1, " mine");
  h.holdRemote();
  client.setOnline(true);
  await reconnectWithServerChange(w, (writer) =>
    writer.insertText(B2, 0, "Dana's"),
  );
  typeIn(h, B1, " composed");
  h.releaseRemote();
  w.server.ackAll(DOC);
  await w.settle();
  expect(h.recovered.get()).toEqual([]);
});

test("a deletion by someone else in a block typed offline is an overlap with nobody named", async () => {
  const w = await setup();
  const client = w.makeClient();
  const h = await client.open(DOC);
  await w.settle();
  typeIn(h, B1, "draft");
  await w.settle();
  w.server.ackAll(DOC);
  await w.settle();
  client.setOnline(false);
  typeIn(h, B1, "x");
  client.setOnline(true);
  await reconnectWithServerChange(w, (writer) => writer.deleteText(B1, 0, 3));
  w.server.ackAll(DOC);
  await w.settle();
  expect(
    h.recovered
      .get()
      .map((item) => [
        item.cause,
        item.blockId,
        textOf(item.mine),
        textOf(item.theirs),
        item.otherClientIds,
      ]),
  ).toEqual([["overlap", B1, "draftx", "ft", []]]);
});

test("text typed offline into a block someone deleted is Recovered text, not an overlap", async () => {
  const { w, h, events } = await typedOffline((typing) =>
    typeIn(typing, B1, "mine"),
  );
  await reconnectWithServerChange(w, (writer) => writer.deleteBlock(B1));
  w.server.ackAll(DOC);
  await w.settle();
  expect(h.recovered.get()).toMatchObject([
    { cause: "merge", text: "mine", mine: null, theirs: null },
  ]);
  expect(events).toContainEqual({
    type: "receipt",
    sent: 1,
    setAside: 1,
    overlaps: 0,
  });
});

test("work typed before a script first synced is told by no receipt", async () => {
  const { w, h, events } = await typedBeforeFirstSync((typing) =>
    typeIn(typing, B1, "mine"),
  );
  await reconnectWithServerChange(w, (writer) =>
    writer.insertText(B2, 0, "Dana's"),
  );
  w.server.ackAll(DOC);
  await w.settle();
  expect([h.status.get().waiting, h.recovered.get(), events]).toEqual([
    0,
    [],
    [],
  ]);
});

test("a script's first sync that sets typed text aside still tells it in a receipt", async () => {
  const { w, h, events } = await typedBeforeFirstSync((typing) =>
    typeIn(typing, B1, "mine"),
  );
  await reconnectWithServerChange(w, (writer) => writer.deleteBlock(B1));
  w.server.ackAll(DOC);
  await w.settle();
  expect(h.recovered.get()).toMatchObject([
    { cause: "merge", text: "mine", mine: null, theirs: null },
  ]);
  expect(events.filter((event) => event.type === "receipt")).toEqual([
    { type: "receipt", sent: 1, setAside: 1, overlaps: 0 },
  ]);
});

test("a recovered item stored before overlaps carried wordings reads with none", async () => {
  const store = createMemoryStore("dana");
  await store.create(blankMeta(DOC));
  const {
    mine: _m,
    theirs: _t,
    otherClientIds: _o,
    ...older
  }: RecoveredItem = {
    id: "item-1",
    docId: DOC,
    blockId: B1,
    nearBlockId: null,
    text: "kept",
    recoveredAt: 5,
    cause: "merge",
    mine: null,
    theirs: null,
    otherClientIds: [],
  };
  // deliberately the older shape, without the wordings
  await store.markApplied(DOC, 0, [older as RecoveredItem]);
  expect(await store.recovered(DOC)).toEqual([
    { ...older, mine: null, theirs: null, otherClientIds: [] },
  ]);
});

test("a Synced listener sees the entire reconnect, including the change after deletions", async () => {
  const w = await setup();
  const { server } = w;
  const client = w.makeClient();
  const h = await client.open(DOC);
  await w.online();
  client.setOnline(false);
  server.answer.subscribe = false;
  const deleted = server.writeAs(DOC, DANA, (writer) => writer.deleteBlock(B1));
  server.writeAs(DOC, DANA, (writer) => writer.insertText(B2, 0, "arrived"));
  const seen: string[] = [];
  h.status.subscribe((status) => {
    if (status.synced) seen.push(docTextOf(h.doc()));
  });
  client.setOnline(true);
  await w.settle();
  server.send(subscribed(DOC, server.head));
  server.syncUpdate(DOC, deletionsOf([deleted])!);
  server.send({
    type: "SYNC",
    docId: DOC,
    generation: 1,
    step: "step2",
    data: server.doc(DOC).encodeState(),
  });
  await w.settle();
  expect(docTextOf(h.doc())).toBe("arrived");
  expect(seen).toEqual(["arrived"]);
});

test("a frame firing between the server's handshake deletions and step 2 keeps both before_reconnect and the setAside receipt count", async () => {
  const { w, h, events } = await typedOffline((typing) =>
    typeIn(typing, B1, "mine"),
  );
  const { server } = w;
  server.answer.subscribe = false;
  const deleted = server.writeAs(DOC, DANA, (writer) => writer.deleteBlock(B1));
  w.fake.advance(30_000);
  await w.settle();
  const step1 = server
    .got("SYNC")
    .filter((m) => m.step === "step1")
    .at(-1)!;
  const sync = (step: "step1" | "update" | "step2", data: Uint8Array) =>
    server.send({ type: "SYNC", docId: DOC, generation: 1, step, data });
  server.send(subscribed(DOC, server.head));
  sync("step1", server.doc(DOC).encodeStateVector());
  sync("update", deletionsOf([deleted])!);
  await w.settle();
  // Both a browser frame and the coalescer fallback timer fire before step 2 lands.
  w.frames.fire();
  w.fake.advance(100);
  await w.settle();
  sync("step2", server.doc(DOC).diff(step1.data));
  await w.settle();
  server.ackAll(DOC);
  await w.settle();
  expect(h.recovered.get()).toMatchObject([
    { cause: "merge", blockId: B1, text: "mine", mine: null, theirs: null },
  ]);
  expect(events.filter((event) => event.type === "receipt")).toEqual([
    { type: "receipt", sent: 1, setAside: 1, overlaps: 0 },
  ]);
  const versions = await w.store.versions(DOC);
  const before = versions.find((v) => v.label === "before_reconnect");
  expect(before).toBeDefined();
  expect(blocksOf(before!.content).map(blockText)).toEqual(["mine", ""]);
});

test("a disconnect mid-handshake does not leave remote updates held on the next connection", async () => {
  const w = await setup();
  const { server } = w;
  const client = w.makeClient();
  const h = await client.open(DOC);
  await w.settle();
  server.answer.subscribe = false;
  client.setOnline(false);
  await w.settle();
  client.setOnline(true);
  await w.settle();
  server.send(subscribed(DOC, server.head));
  server.send({
    type: "SYNC",
    docId: DOC,
    generation: 1,
    step: "step1",
    data: server.doc(DOC).encodeStateVector(),
  });
  await w.settle();
  // Drop before step 2 ever arrives, then reconnect cleanly and receive a live update.
  w.network.partition(true);
  await w.settle();
  server.answer.subscribe = true;
  w.network.partition(false);
  w.fake.advance(30_000);
  await w.settle();
  const live = server.writeAs(DOC, DANA, (writer) =>
    writer.insertText(B2, 0, "after drop"),
  );
  server.syncUpdate(DOC, live);
  await w.settle();
  w.frames.fire();
  await w.settle();
  expect(docTextOf(h.doc())).toBe("\nafter drop");
});
