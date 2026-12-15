// The rundown's approval rule: whether a story needs a person's approval before it reaches the prompter.
import { RUNDOWN_APPROVAL_ROOT } from "@manent/schema";
import { yDocOf } from "../doc.ts";
import type { CrdtDoc } from "../doc.ts";
import { ORIGIN_SYSTEM } from "../settings.ts";

const REQUIRED = "required";

export function isApprovalRequired(doc: CrdtDoc): boolean {
  return (
    yDocOf(doc).getMap<unknown>(RUNDOWN_APPROVAL_ROOT).get(REQUIRED) === true
  );
}

/** Writes the rule in one transaction with origin ORIGIN_SYSTEM; called inside authorityWrite only. */
export function writeApprovalRequired(doc: CrdtDoc, required: boolean): void {
  const ydoc = yDocOf(doc);
  ydoc.transact(() => {
    ydoc.getMap<unknown>(RUNDOWN_APPROVAL_ROOT).set(REQUIRED, required);
  }, ORIGIN_SYSTEM);
}
