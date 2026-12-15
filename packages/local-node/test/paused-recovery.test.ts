import { StoreError } from "@manent/sync-client";
import { join } from "node:path";
import { createTempTrees } from "@manent/testkit";
import { openSqliteRecords } from "../src/index.ts";
import { expect, test } from "bun:test";
import { readBlockIdAt, scriptBody } from "@manent/crdt";
import { DOC, world } from "./relay-world.ts";

async function paused() {
  const w = world();
  await w.open("sam", DOC);
  w.windowTypes("sam", DOC, "rain");
  await w.settle();
  // The upstream client recovers the push, but its new state has not reached the room yet.
  w.slowStore("sam");
  w.cloudRefusesNext(DOC);
  w.windowTypes("sam", DOC, " falls");
  await w.settle();
  expect(w.cloudText(DOC)).toEqual(["rain falls"]);
  expect(w.nodeGeneration(DOC)).toBe(1);
  return w;
}

async function typed() {
  const w = await paused();
  w.windowTypes("sam", DOC, " in May");
  await w.settle();
  expect(w.windowStatus(DOC).saved).toBe(true);
  expect(w.nodeText(DOC)).toEqual(["rain falls in May"]);
  expect(w.cloudText(DOC)).toEqual(["rain falls"]);
  return w;
}

async function reopen(w: ReturnType<typeof world>) {
  w.crashNode();
  w.storeReads("sam");
  await w.restartNode();
  await w.open("sam", DOC);
  await w.settle();
}

test("seed 75: the node keeps an author's later wording once across an interrupted recovery and another restart", async () => {
  const w = await typed();
  for (let run = 0; run < 2; run++) {
    await reopen(w);
    expect(w.windowText(DOC)).toEqual(["rain falls"]);
    expect(w.cloudText(DOC)).toEqual(["rain falls"]);
    expect(
      w.records.recovered(DOC).map((item) => [item.cause, item.text]),
    ).toEqual([["merge", "rain falls in May"]]);
    expect(w.windowStatus(DOC).recovered).toBe(1);
  }
});

test("the missing wording is durable before a full disk can interrupt the follow again", async () => {
  const w = await typed();
  w.nodeStorage.fillDisk(true);
  w.crashNode();
  w.storeReads("sam");
  await w.restartNode();
  await w.drive(w.bridge.open("sam", DOC));
  expect(w.nodeGeneration(DOC)).toBe(1);
  expect(w.nodeText(DOC)).toEqual(["rain falls in May"]);
  expect(w.records.recovered(DOC).map((item) => item.text)).toEqual([
    "rain falls in May",
  ]);
  w.nodeStorage.fillDisk(false);
  await reopen(w);
  expect(w.nodeGeneration(DOC)).toBe(2);
  expect(w.records.recovered(DOC).map((item) => item.text)).toEqual([
    "rain falls in May",
  ]);
  expect(w.cloudText(DOC)).toEqual(["rain falls"]);
});

test("a refused push rewritten under a new client ID does not set aside the same text", async () => {
  const w = await paused();
  await reopen(w);
  expect(w.nodeText(DOC)).toEqual(["rain falls"]);
  expect(w.records.recovered(DOC)).toEqual([]);
});

test("a writer who deleted the pending wording never gets it back on restart", async () => {
  const w = await typed();
  const handle = await w.openWindow("sam", DOC);
  const id = readBlockIdAt(handle.doc(), 0)!;
  scriptBody(handle.doc()).write((writer) => writer.deleteText(id, 10, 7));
  await w.settle();
  expect(w.nodeText(DOC)).toEqual(["rain falls"]);
  await reopen(w);
  expect(w.nodeText(DOC)).toEqual(["rain falls"]);
  expect(w.records.recovered(DOC)).toEqual([]);
});

test("a live follow still places a local edit accepted during the pause", async () => {
  const w = await typed();
  w.storeReads("sam");
  await w.settle();
  expect(w.windowText(DOC)).toEqual(["rain falls in May"]);
  expect(w.cloudText(DOC)).toEqual(["rain falls in May"]);
  expect(w.records.recovered(DOC)).toEqual([]);
});

test("a refusal to keep the wording leaves the saved room intact for a retry", async () => {
  const w = await typed();
  w.crashNode();
  w.storeReads("sam");
  await w.restartNode();
  const save = w.records.addRecovered;
  w.records.addRecovered = () => {
    throw new Error("records unavailable");
  };
  const result = w.bridge.open("sam", DOC).catch((cause: unknown) => cause);
  expect(await w.drive(result)).toEqual(new Error("records unavailable"));
  expect(w.nodeText(DOC)).toEqual(["rain falls in May"]);
  expect(w.nodeGeneration(DOC)).toBe(1);
  w.records.addRecovered = save;
  await reopen(w);
  expect(w.nodeGeneration(DOC)).toBe(2);
  expect(w.records.recovered(DOC).map((item) => item.text)).toEqual([
    "rain falls in May",
  ]);
});

test("a durable record survives the node stopping after filing and before it follows", async () => {
  const w = await typed();
  const trees = createTempTrees("manent-paused-");
  const file = join(await trees.tree({}), "records.sqlite");
  const open = () =>
    openSqliteRecords(file, w.clock.clock.now, (n) => new Uint8Array(n));
  try {
    w.crashNode();
    w.storeReads("sam");
    w.nodeStorage.fillDisk(true);
    await w.restartNode();
    const first = open();
    w.records.addRecovered = first.addRecovered;
    w.records.recovered = first.recovered;
    await w.drive(w.bridge.open("sam", DOC));
    expect(w.nodeGeneration(DOC)).toBe(1);
    w.crashNode();
    first.close();
    w.nodeStorage.fillDisk(false);
    await w.restartNode();
    const again = open();
    w.records.addRecovered = again.addRecovered;
    w.records.recovered = again.recovered;
    expect(again.recovered(DOC).map((item) => item.text)).toEqual([
      "rain falls in May",
    ]);
    await w.open("sam", DOC);
    await w.settle();
    expect(w.nodeGeneration(DOC)).toBe(2);
    expect(again.recovered(DOC).map((item) => item.text)).toEqual([
      "rain falls in May",
    ]);
    again.close();
  } finally {
    await trees.removeAll();
  }
});

async function twoWriters(both: boolean) {
  const w = world();
  await w.open("sam", DOC);
  await w.open("dana", DOC);
  w.windowTypes("sam", DOC, "rain");
  await w.settle();
  w.slowLink("dana");
  w.slowStore("sam");
  w.cloudRefusesNext(DOC);
  w.windowTypes("sam", DOC, " falls");
  await w.settle();
  expect(w.cloudText(DOC)).toEqual(["rain falls"]);
  if (both) {
    w.windowTypes("sam", DOC, " again");
    await w.settle();
  }
  w.windowTypes("dana", DOC, " on Friday");
  await w.settle();
  expect(w.nodeText(DOC)).toEqual([
    both ? "rain falls again on Friday" : "rain falls on Friday",
  ]);
  expect(w.windowStatus(DOC, "dana").saved).toBe(true);
  w.crashNode();
  w.storeReads("sam");
  await w.restartNode();
  return w;
}

test("a second person's later wording belongs to them, even if the first person reopens the script", async () => {
  const w = await twoWriters(false);
  const kept: string[] = [];
  const save = w.records.addRecovered;
  w.records.addRecovered = (docId, userId, items) => {
    kept.push(userId);
    save(docId, userId, items);
  };
  await w.open("sam", DOC);
  await w.settle();
  expect(kept).toEqual(["dana"]);
  expect(w.records.recovered(DOC).map((item) => item.text)).toEqual([
    "rain falls on Friday",
  ]);
  w.linkHears("dana");
  await w.open("dana", DOC);
  await w.settle();
  expect(w.windowStatus(DOC, "dana").recovered).toBe(1);
  expect(w.cloudText(DOC)).toEqual(["rain falls"]);
  await reopen(w);
  expect(w.records.recovered(DOC).map((item) => item.text)).toEqual([
    "rain falls on Friday",
  ]);
});

test("a collaborator's deletion stays deleted and the local wording is available for review only", async () => {
  const w = await typed();
  const remote = await w.browserHandle("dana", DOC);
  const id = readBlockIdAt(remote.doc(), 0)!;
  scriptBody(remote.doc()).write((writer) => writer.deleteBlock(id));
  await w.settle();
  expect(w.cloudText(DOC)).toEqual([]);
  await reopen(w);
  expect(w.windowText(DOC)).toEqual([]);
  expect(w.cloudText(DOC)).toEqual([]);
  expect(w.nodeText(DOC)).toEqual([]);
  expect(w.records.recovered(DOC).map((item) => item.text)).toEqual([
    "rain falls in May",
  ]);
});

test("recovery does not grant another person access to the mirrored document", async () => {
  const w = await typed();
  await reopen(w);
  expect(w.windowStatus(DOC).recovered).toBe(1);
  await w.signedIn("you");
  expect(await w.mirror.ensure("you", DOC)).toEqual({
    ok: false,
    code: "forbidden",
  });
  expect(w.nodeStorage.directory.roleOf(DOC, "you")).toBeNull();
});

test("each writer's missing text is kept under their name when both wrote during the pause", async () => {
  const w = await twoWriters(true);
  const kept: [string, string][] = [];
  const save = w.records.addRecovered;
  w.records.addRecovered = (docId, userId, items) => {
    for (const item of items) kept.push([userId, item.text]);
    save(docId, userId, items);
  };
  await w.open("sam", DOC);
  await w.settle();
  expect(kept.toSorted()).toEqual([
    ["dana", " on Friday"],
    ["sam", " again"],
  ]);
  w.linkHears("dana");
  await w.open("dana", DOC);
  await w.settle();
  expect(w.cloudText(DOC)).toEqual(["rain falls"]);
  expect(w.windowStatus(DOC, "dana").recovered).toBe(2);
  expect(w.windowStatus(DOC, "sam").recovered).toBe(2);
  expect(w.nodeText(DOC)).toEqual(["rain falls"]);
  await reopen(w);
  expect(
    w.records
      .recovered(DOC)
      .map((item) => item.text)
      .toSorted(),
  ).toEqual([" again", " on Friday"]);
  expect(w.cloudText(DOC)).toEqual(["rain falls"]);
});

test("a new cloud history during a paused recovery cannot swallow the later local wording", async () => {
  const w = await typed();
  w.cloudRebuilds(DOC);
  await w.settle();
  await reopen(w);
  expect(w.cloudText(DOC)).toEqual(["rain falls"]);
  expect(w.nodeText(DOC)).toEqual(["rain falls"]);
  expect(w.bridge.status(DOC).recovered.map((item) => item.text)).toEqual([
    "rain falls in May",
  ]);
  expect(w.windowStatus(DOC).recovered).toBe(1);
});

test("a second author opening the document first cannot double the recovering writer's words", async () => {
  const w = await twoWriters(true);
  w.linkHears("dana");
  await w.open("dana", DOC);
  await w.settle();
  await w.open("sam", DOC);
  await w.settle();
  expect(w.cloudText(DOC)).toEqual(["rain falls"]);
  expect(w.nodeText(DOC)).toEqual(["rain falls"]);
  expect(
    w.records
      .recovered(DOC)
      .map((item) => item.text)
      .toSorted(),
  ).toEqual([" again", " on Friday"]);
  expect(w.windowStatus(DOC, "dana").recovered).toBe(2);
});

test("missing write space for the marker cannot turn an interruption into a silent rollback", async () => {
  const w = world();
  await w.open("sam", DOC);
  w.windowTypes("sam", DOC, "rain");
  await w.settle();
  const store = w.upstreamStores.store("sam");
  const patch = store.patchMeta.bind(store);
  w.slowStore("sam");
  store.patchMeta = async (id, value) => {
    if ("relayPause" in value) throw new Error("outbox full");
    await patch(id, value);
  };
  w.cloudRefusesNext(DOC);
  w.windowTypes("sam", DOC, " falls");
  await w.settle();
  w.windowTypes("sam", DOC, " in May");
  await w.settle();
  expect(w.nodeText(DOC)).toEqual(["rain falls in May"]);
  expect(w.windowStatus(DOC).saved).toBe(true);
  store.patchMeta = patch;
  await reopen(w);
  expect(w.records.recovered(DOC).map((item) => item.text)).toEqual([
    "rain falls in May",
  ]);
});

test("a later opener cannot start a signed-out writer's relay", async () => {
  const w = await twoWriters(true);
  const person = w.records.person("sam")!;
  w.records.savePerson({ ...person, cloudToken: null, wantsCloud: false });
  w.linkHears("dana");
  const result = w.bridge.open("dana", DOC).catch((cause: unknown) => cause);
  expect(await w.drive(result)).toMatchObject({ code: "unreachable" });
  expect(w.nodeText(DOC)).toEqual(["rain falls again on Friday"]);
  expect(w.bridge.status(DOC).synced).toBe(false);
  expect(w.cloudText(DOC)).toEqual(["rain falls"]);
  expect(w.life.upstreams.has("sam")).toBe(false);
});

test("the local pause is in the replacement's transaction, before any separate metadata write", async () => {
  const w = world();
  await w.open("sam", DOC);
  const store = w.upstreamStores.store("sam");
  const reset = store.reset.bind(store);
  const captured: unknown[] = [];
  store.reset = async (id, state, meta) => {
    captured.push(Reflect.get(meta, "relayPause"));
    return reset(id, state, meta);
  };
  w.windowTypes("sam", DOC, "rain");
  await w.settle();
  w.slowStore("sam");
  w.cloudRefusesNext(DOC);
  w.windowTypes("sam", DOC, " falls");
  await w.settle();
  expect(captured).toHaveLength(1);
  expect(captured[0]).toMatchObject({ userId: "sam", generation: 1, seq: 2 });
});

test("a full outbox cannot authorise a room replacement that never reached storage", async () => {
  const w = world();
  await w.open("sam", DOC);
  const store = w.upstreamStores.store("sam");
  const reset = store.reset.bind(store);
  let refused = 0;
  store.reset = async () => {
    refused++;
    throw new StoreError("quota");
  };
  w.windowTypes("sam", DOC, "rain");
  await w.settle();
  w.cloudRefusesNext(DOC);
  w.windowTypes("sam", DOC, " falls");
  await w.settle();
  w.windowTypes("sam", DOC, " in May");
  await w.settle();
  expect(refused).toBe(1);
  expect(w.nodeText(DOC)).toEqual(["rain falls in May"]);
  expect(w.nodeGeneration(DOC)).toBe(1);
  expect(w.bridge.status(DOC).synced).toBe(false);
  store.reset = reset;
  await reopen(w);
  const holdings = [
    ...w.nodeText(DOC),
    ...w.records.recovered(DOC).map((item) => item.text),
  ];
  expect(holdings.filter((s) => s.includes(" in May"))).toHaveLength(1);
});
test("missing write space and another cloud history cannot turn an interruption into a silent rollback", async () => {
  const w = world();
  await w.open("sam", DOC);
  w.windowTypes("sam", DOC, "rain");
  await w.settle();
  const store = w.upstreamStores.store("sam");
  const patch = store.patchMeta.bind(store);
  w.slowStore("sam");
  store.patchMeta = async (id, value) => {
    if ("relayPause" in value) throw new Error("outbox full");
    await patch(id, value);
  };
  w.cloudRefusesNext(DOC);
  w.windowTypes("sam", DOC, " falls");
  await w.settle();
  w.windowTypes("sam", DOC, " in May");
  await w.settle();
  expect(w.nodeText(DOC)).toEqual(["rain falls in May"]);
  expect(w.windowStatus(DOC).saved).toBe(true);
  w.cloudRebuilds(DOC);
  await w.settle();
  store.patchMeta = patch;
  await reopen(w);
  expect(w.records.recovered(DOC).map((item) => item.text)).toEqual([
    "rain falls in May",
  ]);
});

test("typing while following a new cloud generation is kept after a crash", async () => {
  const w = world();
  await w.open("sam", DOC);
  w.windowTypes("sam", DOC, "rain");
  await w.settle();
  w.slowStore("sam");
  w.cloudRebuilds(DOC);
  await w.settle();
  w.windowTypes("sam", DOC, " in May");
  await w.settle();
  expect(w.windowStatus(DOC).saved).toBe(true);
  expect(w.nodeText(DOC)).toEqual(["rain in May"]);
  expect(w.nodeGeneration(DOC)).toBe(1);
  await reopen(w);
  expect(w.cloudText(DOC)).toEqual(["rain"]);
  expect(w.records.recovered(DOC).map((item) => item.text)).toEqual([
    "rain in May",
  ]);
});
