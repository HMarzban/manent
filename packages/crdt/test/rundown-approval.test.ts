import { expect, test } from "bun:test";
import { SHOW_COLUMNS } from "@manent/schema";
import {
  createDoc,
  initRundown,
  jsonMap,
  observeRundown,
  readRundown,
  rebuildDoc,
  writeApprovalRequired,
} from "../src/index.ts";
import type { CrdtDoc } from "../src/index.ts";

function newRundown(): CrdtDoc {
  const doc = createDoc({ clientId: 1 });
  initRundown(
    doc,
    { airDate: "2026-12-15", airAt: null, windowLeadMs: 0, targetMs: null },
    SHOW_COLUMNS,
  );
  return doc;
}

test("a rundown names its approval rule only while approval is required", () => {
  const doc = newRundown();
  const without = readRundown(doc);
  expect(Object.hasOwn(without, "approvalRequired")).toBe(false);

  writeApprovalRequired(doc, true);
  expect(readRundown(doc)).toEqual({ ...without, approvalRequired: true });
  expect(jsonMap(doc, "approval").entries()).toEqual({ required: true });

  writeApprovalRequired(doc, false);
  expect(readRundown(doc)).toEqual(without);
});

test("a change of the approval rule is told to whoever watches the rundown", () => {
  const doc = newRundown();
  const told: unknown[] = [];
  const stop = observeRundown(doc, (change) => told.push(change));

  writeApprovalRequired(doc, true);
  stop();
  writeApprovalRequired(doc, false);

  expect(told).toEqual([{ rowIds: [], fields: true, columns: false }]);
});

test("a rebuilt rundown still requires approval", () => {
  const doc = newRundown();
  writeApprovalRequired(doc, true);

  const rebuilt = rebuildDoc(doc, { clientId: 2, kind: "rundown" });

  if (!rebuilt.ok) throw new Error(rebuilt.code);
  expect(readRundown(rebuilt.doc)).toEqual(readRundown(doc));
});
