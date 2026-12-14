import { expect, spyOn, test } from "bun:test";
import { loadDoc, scriptBody, scriptDocFromJSON } from "@manent/crdt";
import { SyncedBase } from "../src/recovery/synced-base.ts";
import {
  B1,
  B2,
  block,
  listen,
  setup,
  typeIn,
  DOC,
} from "./scripted-server.ts";

function seed() {
  const first = block(B1, "🌅");
  first.attrs = { ...first.attrs, future: { saved: true } };
  return scriptDocFromJSON(
    {
      type: "doc",
      content: [{ type: "section", content: [first, block(B2, "Rain")] }],
    },
    { clientId: 1 },
  ).encodeState();
}

test("a reconnect compares against the loaded base without serialising it again", () => {
  const start = seed();
  const base = new SyncedBase(start);
  const mine = loadDoc(start, { clientId: 3 });
  const theirs = loadDoc(start, { clientId: 5 });
  scriptBody(mine).write((w) => w.insertText(B1, 2, " جان"));
  scriptBody(theirs).write((w) => w.insertText(B1, 2, " dawn"));
  const step = theirs.diff(base.vector()!);
  const content = scriptBody(mine).materialize();
  const before = spyOn(base, "state");
  const overlaps = base.stepTwo(step, content, [3]);
  expect(before).toHaveBeenCalledTimes(0);
  before.mockRestore();
  const own = content.content?.[0]?.content?.[0];
  const remote = scriptBody(theirs).materialize().content?.[0]?.content?.[0];
  if (!own || !remote)
    throw new Error("Expected both versions of the first block");
  expect(overlaps).toEqual([
    {
      cause: "overlap",
      blockId: B1,
      nearBlockId: null,
      text: "🌅 جان",
      mine: own,
      theirs: remote,
      otherClientIds: [5],
    },
  ]);
  // A nested attribute in a review item must not alias the private base.
  const future = overlaps[0]!.theirs!.attrs!.future;
  expect(future).toEqual({ saved: true });
  Reflect.set(Object(future), "saved", false);
  expect(base.state()).toEqual(theirs.encodeState());
  expect(base.vector()).toEqual(theirs.encodeStateVector());
  expect(base.startState()).toEqual(start);
  expect(base.stepTwo(step, content, [3])).toEqual([]);
});

for (const deleting of [false, true])
  test(
    deleting
      ? "a pending deletion still uses an independent base"
      : "a pending insertion still uses an independent base",
    () => {
      const start = seed();
      const base = new SyncedBase(start);
      const remote = loadDoc(start, { clientId: 5 });
      const mine = loadDoc(start, { clientId: 3 });
      scriptBody(mine).write((w) => w.insertText(B2, 4, " falls"));
      const updates: Uint8Array[] = [];
      remote.subscribe((update) => updates.push(update));
      scriptBody(remote).write((w) => w.insertText(B2, 4, " and snow"));
      scriptBody(remote).write((w) =>
        deleting ? w.deleteText(B2, 4, 4) : w.insertText(B2, 13, "."),
      );
      base.take(updates[1]!);
      expect(loadDoc(base.state()!).hasPendingStructs()).toBe(true);
      const before = spyOn(base, "state");
      const overlaps = base.stepTwo(
        updates[0]!,
        scriptBody(mine).materialize(),
        [3],
      );
      expect(before).toHaveBeenCalledTimes(1);
      before.mockRestore();
      expect(
        overlaps.map((o) => [o.blockId, o.text, o.otherClientIds]),
      ).toEqual([[B2, "Rain falls", [5]]]);
      expect(base.state()).toEqual(remote.encodeState());
      expect(base.vector()).toEqual(remote.encodeStateVector());
    },
  );

test("a reconnect during composition files the pre-composition wording and one receipt", async () => {
  const w = await setup();
  const client = w.makeClient();
  const h = await client.open(DOC);
  await w.settle();
  w.server.ackAll(DOC);
  await w.settle();
  const events = listen(h);
  client.setOnline(false);
  typeIn(h, B1, "دریا");
  h.holdRemote();
  w.server.writeAs(DOC, 5, (writer) => writer.insertText(B1, 0, "🌅"));
  client.setOnline(true);
  await w.settle();
  expect(h.recovered.get()).toEqual([]);
  typeIn(h, B1, "!");
  h.releaseRemote();
  await w.settle();
  w.server.ackAll(DOC);
  await w.settle();
  expect(
    h.recovered
      .get()
      .map((item) => [item.blockId, item.text, item.otherClientIds]),
  ).toEqual([[B1, "دریا", [5]]]);
  expect(events.filter((event) => event.type === "receipt")).toEqual([
    { type: "receipt", sent: 1, setAside: 0, overlaps: 1 },
  ]);
  await client.close();
});
