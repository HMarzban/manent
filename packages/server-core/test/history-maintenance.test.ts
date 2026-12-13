import { expect, test } from "bun:test";
import { createMemoryStorage } from "@manent/storage/testing";
import { maintainDocument, materializeVersion } from "../src/index.ts";
import {
  BLOCK,
  DOC,
  HOME,
  appendAll,
  appendMore,
  createTypist,
  seedLog,
} from "./seed.ts";

const NOW = 2 * 86_400_000;

function fixture(count = 5) {
  const storage = createMemoryStorage({ now: () => NOW });
  const typist = seedLog(storage, count);
  const file = storage.open(HOME);
  const released: string[] = [];
  const unpin = file.checkpoints.unpin;
  file.checkpoints.unpin = (ids) => {
    released.push(...ids);
    unpin(ids);
  };
  const pin = (seq: number) => {
    const id = `v-${seq}`;
    file.versions.add({
      id,
      docId: DOC,
      generation: 1,
      seq,
      createdAt: seq,
      kind: "named",
      name: id,
      createdByUserId: "sam",
      deviceId: null,
    });
    file.checkpoints.pin(id, DOC, 1, seq);
  };
  const maintain = () =>
    maintainDocument({ storage, docId: DOC, now: NOW, locksAt: () => null });
  return { storage, typist, file, released, pin, maintain };
}

test("a version beyond the head stays pinned for a later pass", () => {
  const { storage, typist, file, released, pin, maintain } = fixture();
  pin(2);
  pin(6);
  maintain();
  expect(file.history.snapshotOf("v-6")).toBeNull();
  expect(released).toEqual(["v-2"]);
  appendMore(storage, typist, 1);
  maintain();
  expect(released).toEqual(["v-2", "v-6"]);
  expect(
    materializeVersion(file, file.history.get("v-6")!)?.blocks[0]?.content,
  ).toEqual([{ type: "text", text: "1234+" }]);
});

test("a quarantined row cannot turn a partial history into a permanent snapshot", () => {
  const { storage, file, released, pin, maintain } = fixture();
  pin(2);
  pin(5);
  storage.corruptRow(DOC, 3);
  expect(file.log.tail(DOC, 1, 0).corrupt).toEqual([3]);
  maintain();
  expect(file.history.snapshotOf("v-5")).toBeNull();
  expect(released).toEqual(["v-2"]);
});

test("an update with a missing dependency keeps its pin even when log positions are contiguous", () => {
  const { storage, file, released, pin, maintain } = fixture();
  const other = createTypist(202);
  other.insertBlock(BLOCK, null, "other");
  appendAll(storage, [other.type(BLOCK, ".")]);
  other.doc.destroy();
  pin(6);
  maintain();
  expect(file.history.snapshotOf("v-6")).toBeNull();
  expect(released).toEqual([]);
});

test("a later damaged row leaves only committed snapshots unpinned", () => {
  const { storage, file, released, pin, maintain } = fixture();
  pin(2);
  pin(5);
  storage.corruptRow(DOC, 3);
  expect(maintain).toThrow("corrupt");
  expect(released).toEqual(["v-2"]);
  expect(file.history.snapshotOf("v-5")).toBeNull();
  expect(file.log.healing(DOC)).toBeNull();
});

test("a refused snapshot transaction leaves its version pinned for a retry", () => {
  const { storage, file, released, pin, maintain } = fixture();
  pin(3);
  storage.failNextCommit();
  expect(maintain).toThrow();
  expect(released).toEqual([]);
  expect(file.history.snapshotOf("v-3")).toBeNull();
  maintain();
  expect(released).toEqual(["v-3"]);
});

test("the deliberate copy before healing still records the remaining readable state", () => {
  const { storage, file, maintain } = fixture();
  storage.corruptRow(DOC, 3);
  file.log.tail(DOC, 1, 0);
  const before = {
    id: "before",
    docId: DOC,
    generation: 1,
    seq: 5,
    createdAt: 1,
    kind: "pre_heal" as const,
    name: null,
    createdByUserId: "sam",
    deviceId: null,
  };
  file.versions.add(before);
  const expected = materializeVersion(file, before);
  maintain();
  expect(file.history.snapshotOf(before.id)).not.toBeNull();
  expect(materializeVersion(file, before)).toEqual(expected);
});

test("one maintenance pass replays the verified log prefix once across successive versions", () => {
  const { file, pin, maintain, released } = fixture();
  pin(5);
  pin(2);
  pin(4);
  const reads: number[] = [];
  const tail = file.log.tail;
  file.log.tail = (...args) => {
    const result = tail(...args);
    for (const row of result.rows) reads.push(row.seq);
    return result;
  };
  maintain();
  expect(released).toEqual(["v-2", "v-4", "v-5"]);
  for (const [id, text, at] of [
    ["v-2", "1", 2],
    ["v-4", "123", 4],
    ["v-5", "1234", 5],
  ] as const) {
    const v = materializeVersion(file, file.history.get(id)!);
    expect(v?.blocks[0]?.content).toEqual([{ type: "text", text }]);
    expect(v?.authors[BLOCK]).toEqual({
      userId: "sam",
      at,
    });
  }
  expect(reads).toEqual([1, 2, 3, 4, 5]);
});

test("a later covering checkpoint can cross a gap that the earlier snapshot cannot", () => {
  const { storage, file, typist, pin, maintain, released } = fixture(4);
  file.checkpoints.put(DOC, 1, 4, typist.doc.encodeState());
  appendMore(storage, typist, 1);
  for (const seq of [2, 3, 4, 5]) pin(seq);
  storage.corruptRow(DOC, 3);
  expect(file.log.tail(DOC, 1, 0).corrupt).toEqual([3]);
  maintain();
  expect(released).toEqual(["v-2", "v-4", "v-5"]);
  expect(file.history.snapshotOf("v-3")).toBeNull();
  expect(
    materializeVersion(file, file.history.get("v-5")!)?.blocks[0]?.content,
  ).toEqual([{ type: "text", text: "123+" }]);
});

test("a copy before healing cannot lend its partial log to the following ordinary version", () => {
  const { storage, file, pin, maintain, released } = fixture();
  pin(2);
  pin(5);
  storage.corruptRow(DOC, 3);
  expect(file.log.tail(DOC, 1, 0).corrupt).toEqual([3]);
  file.versions.add({
    id: "before",
    docId: DOC,
    generation: 1,
    seq: 4,
    createdAt: 4,
    kind: "pre_heal",
    name: null,
    createdByUserId: "sam",
    deviceId: null,
  });
  maintain();
  expect(released).toEqual(["v-2", "before"]);
  expect(file.history.snapshotOf("before")).not.toBeNull();
  expect(file.history.snapshotOf("v-5")).toBeNull();
});

test("a reorganisation starts a new replay even at the same sequence number", () => {
  const { file, typist, pin, maintain, released } = fixture(1);
  pin(1);
  const later = createTypist(203);
  const initialUpdate = later.insertBlock(BLOCK, null, "New text");
  file.transaction(() =>
    file.generations.freeze({
      docId: DOC,
      finalSeq: 1,
      finalState: typist.doc.encodeState(),
      frozenAt: 10,
      purgeAfter: NOW + 1,
      reason: "client_ids",
      initialUpdate,
      rebuiltByClientId: 203,
      userId: "_system",
    }),
  );
  later.doc.destroy();
  file.versions.add({
    id: "after",
    docId: DOC,
    generation: 2,
    seq: 1,
    createdAt: 14,
    kind: "named",
    name: "Later",
    createdByUserId: "dana",
    deviceId: null,
  });
  maintain();
  expect(released).toEqual(["v-1", "after"]);
  const content = materializeVersion(file, file.history.get("after")!);
  expect(content?.blocks).toHaveLength(1);
  expect(content?.blocks[0]?.content).toEqual([
    { type: "text", text: "New text" },
  ]);
  expect(content?.authors[BLOCK]).toEqual({ userId: "dana", at: 14 });
});

const OTHER = "b000000000000002";

test("an unchanged block keeps its author through a different author and a tied position", () => {
  const { storage, file, typist, pin, maintain, released } = fixture(2);
  pin(2);
  appendAll(storage, [typist.insertBlock(OTHER, BLOCK, "Rain")]);
  pin(3);
  appendAll(storage, [typist.type(OTHER, ".")]);
  pin(4);
  file.history.setSummary("v-4", {
    authorIds: ["dana"],
    blockIds: [OTHER],
    sceneIds: [],
  });
  file.versions.add({
    ...file.history.get("v-4")!,
    id: "same",
    createdAt: 5,
    createdByUserId: "priya",
  });
  maintain();
  expect(released.toSorted()).toEqual(["same", "v-2", "v-3", "v-4"]);
  const first = file.history.get("v-4")!;
  const tied = file.history.get("same")!;
  expect(materializeVersion(file, first)?.authors).toEqual({
    [BLOCK]: { userId: "sam", at: 2 },
    [OTHER]: { userId: "dana", at: 4 },
  });
  expect(materializeVersion(file, tied)).toEqual(
    materializeVersion(file, first),
  );
});

test("an unresolved deletion cannot be fixed until its missing insertion arrives", () => {
  const { storage, file, pin, maintain, released } = fixture(2);
  const other = createTypist(405);
  const insert = other.insertBlock(OTHER, null, "Rain");
  const remove = other.deleteText(OTHER, 0, 4);
  other.doc.destroy();
  appendAll(storage, [remove, insert]);
  pin(2);
  pin(3);
  pin(4);
  maintain();
  expect(released).toEqual(["v-2", "v-4"]);
  expect(file.history.snapshotOf("v-3")).toBeNull();
  const restored = materializeVersion(file, file.history.get("v-4")!);
  const line = restored?.blocks.find((b) => b.attrs?.id === OTHER);
  expect(line?.attrs?.id).toBe(OTHER);
  expect(line?.content).toBeUndefined();
});
