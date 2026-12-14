import { Database } from "bun:sqlite";
import { afterAll, expect, test } from "bun:test";
import { join } from "node:path";
import { createTempTrees } from "@manent/testkit";
import type {
  Handoff,
  HandoffSetting,
  NodeRecords,
} from "../src/records/ports.ts";
import { openSqliteRecords } from "../src/records/sqlite.ts";
import { createMemoryRecords } from "../src/testing/memory-records.ts";

const trees = createTempTrees("manent-held-settings-");
afterAll(() => trees.removeAll());
const pathFor = async () => join(await trees.tree({}), "records.sqlite");
const open = (path: string) =>
  openSqliteRecords(
    path,
    () => 42,
    (n) => new Uint8Array(n),
  );
const transfer: Handoff = {
  docId: "film",
  key: "first",
  kind: "script",
  home: "project:studio",
  workspaceId: null,
  snapshot: new Uint8Array([1, 2, 3]),
  startedAt: 42,
  refused: null,
};
const item: HandoffSetting = {
  docId: transfer.docId,
  userId: "sam",
  deviceId: "laptop",
  clientSeq: 20,
  key: "script.paper",
  value: '"letter"',
};
const owner = { userId: item.userId, previousKey: null };
const receipt = (r: NodeRecords) =>
  r.lastHandoffSetting(item.docId, item.userId, item.deviceId);
const drivers: [string, () => NodeRecords][] = [
  ["memory", () => createMemoryRecords()],
  ["sqlite", () => open(":memory:")],
];

for (const [name, make] of drivers) {
  test(
    name +
      ": only a completed hand-off remembers the highest setting sequence per journal",
    () => {
      const r = make();
      try {
        const { docId, userId, deviceId } = item;
        const other = { ...item, deviceId: "another-journal", clientSeq: 4 };
        r.startHandoff(transfer, owner);
        r.holdSetting(item);
        r.holdSetting(other);
        r.holdSetting({ ...item, clientSeq: 1, key: "script.font" });
        expect(receipt(r)).toBe(0);
        r.finishHandoff(docId, 1);
        expect(r.heldSettings(docId)).toEqual([]);
        expect(receipt(r)).toBe(20);
        expect(r.lastHandoffSetting(docId, userId, other.deviceId)).toBe(4);
        expect(r.lastHandoffSetting(docId, userId, "new-journal")).toBe(0);
        expect(r.lastHandoffSetting(docId, "other", deviceId)).toBe(0);
        expect(r.lastHandoffSetting("other", userId, deviceId)).toBe(0);
        r.removeDoc(docId);
        expect(receipt(r)).toBe(0);
        expect(r.lastHandoffSetting(docId, userId, other.deviceId)).toBe(0);
      } finally {
        r.close();
      }
    },
  );
  test(
    name + ": hold requests only for the owner of an active first transfer",
    () => {
      const r = make();
      try {
        expect(() => r.holdSetting(item)).toThrow(RangeError);
        r.startHandoff(transfer);
        expect(() => r.holdSetting(item)).toThrow(RangeError);
        r.setDocState(item.docId, item.userId, "synced", 1);
        expect(() => r.holdSetting(item)).toThrow(RangeError);
        r.setDocState(item.docId, item.userId, "handing_off", 0);
        expect(() => r.holdSetting({ ...item, userId: "other" })).toThrow(
          RangeError,
        );
        r.refuseHandoff(item.docId, "forbidden");
        r.setDocState(item.docId, item.userId, "handing_off", 0);
        expect(() => r.holdSetting(item)).toThrow(RangeError);
        r.setDocState("other", item.userId, "handing_off", 0);
        expect(() => r.holdSetting({ ...item, docId: "other" })).toThrow(
          RangeError,
        );
        expect(r.heldSettings(item.docId)).toEqual([]);
      } finally {
        r.close();
      }
    },
  );

  test(
    name +
      ": retain insertion order across devices and refuse a changed replay",
    () => {
      const r = make();
      try {
        const second = { ...item, deviceId: "phone", value: '"a4"' };
        const third = {
          ...item,
          clientSeq: 2,
          key: "script.title",
          value: '"باران"',
        };
        const other = { ...item, docId: "other" };
        r.startHandoff(transfer, owner);
        r.startHandoff({ ...transfer, docId: other.docId, key: "next" }, owner);
        const first = { ...item };
        r.holdSetting(first);
        first.value = "null";
        r.holdSetting(other);
        r.holdSetting(second);
        r.holdSetting(third);
        r.holdSetting({ ...item });
        expect(() => r.holdSetting({ ...item, key: "script.font" })).toThrow(
          RangeError,
        );
        expect(() => r.holdSetting({ ...item, value: '"a4"' })).toThrow(
          RangeError,
        );
        r.heldSettings(item.docId)[0]!.key = "mutated";
        expect(r.heldSettings(item.docId)).toEqual([item, second, third]);
        expect(r.heldSettings(other.docId)).toEqual([other]);
        const at = (n: number) =>
          r.handoffSettingAt(item.docId, item.userId, n);
        expect(at(1)).toBeNull();
        r.finishHandoff(item.docId, 1);
        expect(r.heldSettings(item.docId)).toEqual([]);
        expect(r.heldSettings(other.docId)).toEqual([other]);
        expect([at(0), at(1), at(2), at(3), at(4)]).toEqual([
          null,
          { deviceId: "laptop", clientSeq: 20 },
          { deviceId: "phone", clientSeq: 20 },
          { deviceId: "laptop", clientSeq: 2 },
          null,
        ]);
        expect(r.handoffSettingAt(item.docId, "other", 1)).toBeNull();
        expect(r.handoffSettingAt(other.docId, item.userId, 1)).toBeNull();
        r.finishHandoff(other.docId, 1);
        expect(r.handoffSettingAt(other.docId, item.userId, 1)).toEqual({
          deviceId: "laptop",
          clientSeq: 20,
        });
        expect(() => r.holdSetting(item)).toThrow(RangeError);
        r.removeDoc(item.docId);
        expect(at(1)).toBeNull();
      } finally {
        r.close();
      }
    },
  );
  for (const action of ["remove", "refuse"] as const)
    test(name + ": " + action + " clears the pending settings", () => {
      const r = make();
      try {
        r.startHandoff(transfer, owner);
        r.holdSetting(item);
        if (action === "remove") r.removeDoc(item.docId);
        else r.refuseHandoff(item.docId, "deleted");
        expect(r.heldSettings(item.docId)).toEqual([]);
        expect(receipt(r)).toBe(0);
        expect(r.handoffSettingAt(item.docId, item.userId, 1)).toBeNull();
        expect(() => r.holdSetting(item)).toThrow(RangeError);
      } finally {
        r.close();
      }
    });
}

test("memory: a crash before completion keeps the queued settings on restore", () => {
  const r = createMemoryRecords({ crashOn: "finishHandoff" });
  r.startHandoff(transfer, owner);
  r.holdSetting(item);
  expect(() => r.finishHandoff(item.docId, 1)).toThrow();
  const snapshot = r.snapshot();
  r.removeDoc(item.docId);
  const reopened = createMemoryRecords();
  reopened.restore(snapshot);
  expect(reopened.handoff(item.docId)).toEqual(transfer);
  expect(reopened.heldSettings(item.docId)).toEqual([item]);
  expect(receipt(reopened)).toBe(0);
  reopened.holdSetting({ ...item, clientSeq: 19, value: '"a5"' });
  reopened.finishHandoff(item.docId, 1);
  const finished = reopened.snapshot();
  reopened.removeDoc(item.docId);
  reopened.restore(finished);
  expect(reopened.heldSettings(item.docId)).toEqual([]);
  expect(receipt(reopened)).toBe(item.clientSeq);
  expect(reopened.handoffSettingAt(item.docId, item.userId, 1)).toEqual({
    deviceId: item.deviceId,
    clientSeq: item.clientSeq,
  });
  expect(reopened.handoffSettingAt(item.docId, item.userId, 2)).toEqual({
    deviceId: item.deviceId,
    clientSeq: 19,
  });
});

for (const action of ["finish", "refuse", "remove"] as const)
  test(
    "SQLite rolls back " +
      action +
      " when clearing a pending setting is interrupted",
    async () => {
      const path = await pathFor();
      const r = open(path);
      const db = new Database(path);
      try {
        r.startHandoff(transfer, owner);
        r.holdSetting(item);
        db.run(
          "CREATE TRIGGER keep_setting BEFORE DELETE ON handoff_settings BEGIN SELECT RAISE(ABORT, 'stop'); END",
        );
        expect(() => {
          if (action === "finish") r.finishHandoff(item.docId, 1);
          else if (action === "refuse") r.refuseHandoff(item.docId, "deleted");
          else r.removeDoc(item.docId);
        }).toThrow();
      } finally {
        db.close();
        r.close();
      }
      const again = open(path);
      try {
        expect(again.handoff(item.docId)).toEqual(transfer);
        expect(again.docState(item.docId)).toEqual({
          userId: item.userId,
          state: "handing_off",
          generation: 0,
        });
        expect(again.heldSettings(item.docId)).toEqual([item]);
        expect(receipt(again)).toBe(0);
        expect(again.handoffSettingAt(item.docId, item.userId, 1)).toBeNull();
      } finally {
        again.close();
      }
    },
  );
