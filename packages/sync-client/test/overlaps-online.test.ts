import { expect, spyOn, test } from "bun:test";
import * as crdt from "@manent/crdt";
import { blockText, blockView } from "@manent/schema";
import type { BlockJSON } from "@manent/schema";
import { createMemoryStore } from "../src/testing/index.ts";
import {
  B1,
  B2,
  DOC,
  setup,
  subscribed,
  textOf as scriptText,
  typeIn,
} from "./scripted-server.ts";
import type { World } from "./scripted-server.ts";

/** The Yjs client ID of Dana's device. */
const DANA = 77;

const textOf = (wording: BlockJSON | null): string =>
  wording === null ? "" : blockText(blockView(wording));

/** Dana's typing at the end of the block, as the server sends it on. */
function remoteTypingIn(w: World, blockId: string, text: string): void {
  const update = w.server.writeAs(DOC, DANA, (writer) =>
    writer.insertText(blockId, Number.MAX_SAFE_INTEGER, text),
  );
  w.server.syncUpdate(DOC, update);
}

/** Open and live, with "a" typed into B1. */
async function typedLive() {
  const w = await setup();
  const client = w.makeClient();
  const h = await client.open(DOC);
  await w.settle();
  typeIn(h, B1, "a");
  return { w, h };
}

/** Delivered, and shown at the next frame. */
async function shown(w: World): Promise<void> {
  await w.settle();
  w.frames.fire();
  await w.settle();
}

test("a block two people change within three seconds is listed once, with both wordings", async () => {
  const { w, h } = await typedLive();
  w.fake.advance(2_000);
  remoteTypingIn(w, B1, "z");
  await shown(w);
  expect(h.recovered.get()).toMatchObject([
    { cause: "overlap", blockId: B1, otherClientIds: [DANA] },
  ]);
  const wordings = () =>
    h.recovered.get().map((item) => [textOf(item.mine), textOf(item.theirs)]);
  expect(wordings()).toEqual([["a", "z"]]);
  remoteTypingIn(w, B1, "y");
  await shown(w);
  // replaced, not added
  expect(wordings()).toEqual([["a", "zy"]]);
});

test("their wording keeps what was typed here before the window", async () => {
  const { w, h } = await typedLive();
  for (const letter of "bcdefghijk") {
    w.fake.advance(1_000);
    typeIn(h, B1, letter);
  }
  await w.settle();
  w.server.ackAll(DOC);
  await w.settle();
  remoteTypingIn(w, B1, "z");
  await shown(w);
  expect(
    h.recovered.get().map((item) => [textOf(item.mine), textOf(item.theirs)]),
  ).toEqual([["abcdefghijk", "abcdefgz"]]);
});

test("a change that comes after the window is not an overlap", async () => {
  const { w, h } = await typedLive();
  w.fake.advance(3_001);
  remoteTypingIn(w, B1, "z");
  await shown(w);
  expect(h.recovered.get()).toEqual([]);
});

test("someone else's change elsewhere in the script is not an overlap", async () => {
  const { w, h } = await typedLive();
  w.fake.advance(2_000);
  remoteTypingIn(w, B2, "z");
  await shown(w);
  expect(h.recovered.get()).toEqual([]);
});

test("the same words typed at once by two people leave nothing to review", async () => {
  const { w, h } = await typedLive();
  remoteTypingIn(w, B1, "a");
  await shown(w);
  expect(h.recovered.get()).toEqual([]);
});

test("a scene number the server writes into a block changed here is not an overlap", async () => {
  const { w, h } = await typedLive();
  w.fake.advance(2_000);
  const update = w.server.writeAs(DOC, DANA, (writer) =>
    writer.setBlockAttrs(B1, { num: "12A" }),
  );
  w.server.syncUpdate(DOC, update);
  await shown(w);
  expect(h.recovered.get()).toEqual([]);
});

test("a first sync validates the update once for the handshake and keeps its words in later overlaps", async () => {
  const w = await setup();
  w.server.writeAs(DOC, DANA, (writer) => writer.insertText(B1, 0, "first "));
  const client = w.makeClient({ store: createMemoryStore("dana") });
  const h = await client.open(DOC);
  const read = spyOn(crdt, "updateMeta");
  try {
    await w.settle();
    expect(h.status.get().synced).toBe(true);
    expect(h.recovered.get()).toEqual([]);
    expect(read).toHaveBeenCalledTimes(1);
  } finally {
    read.mockRestore();
  }
  typeIn(h, B1, "mine");
  remoteTypingIn(w, B1, "theirs");
  await shown(w);
  expect(
    h.recovered
      .get()
      .map((item) => [
        textOf(item.mine),
        textOf(item.theirs),
        item.otherClientIds,
      ]),
  ).toEqual([["first mine", "first theirs", [DANA]]]);
});

test("a truncated first step 2 is refused before any overlap is possible", async () => {
  const w = await setup();
  w.server.answer.subscribe = false;
  const client = w.makeClient({ store: createMemoryStore("dana") });
  const h = await client.open(DOC);
  await w.settle();
  const state = w.server.doc(DOC).encodeState();
  w.server.send(subscribed(DOC, w.server.head));
  w.server.send({
    type: "SYNC",
    docId: DOC,
    generation: 1,
    step: "step2",
    data: state.slice(0, -1),
  });
  await w.settle();
  expect([w.closes(), client.link.get().state, h.status.get().synced]).toEqual([
    1,
    "offline",
    false,
  ]);
  expect(scriptText(h.doc())).toBe("");
  expect(h.recovered.get()).toEqual([]);
});
