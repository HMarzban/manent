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
