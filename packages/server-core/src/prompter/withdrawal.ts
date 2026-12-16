// A link change and the loss of its approval must survive a restart together.
import {
  isApprovalRequired,
  readRundown,
  readRundownWrites,
  writePrompterState,
} from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import { SYSTEM_USER_ID } from "../rebuild/rebuilder.ts";
import type { AuthorityWrite } from "../sync/ports.ts";

export function changesLink(keys: readonly string[]): boolean {
  return (
    keys.includes("id") ||
    keys.includes("docId") ||
    keys.includes("blockId") ||
    keys.includes("kind")
  );
}

/** Leave the marker for the guarded status retry, but revoke its approval in the link's transaction. */
export function withdrawalForLinks(
  doc: CrdtDoc,
  update: Uint8Array,
): AuthorityWrite | null {
  if (!isApprovalRequired(doc)) return null;
  const links = new Set(
    readRundownWrites(doc, update).rows.flatMap((row) =>
      !row.removed && changesLink(row.keys) ? [row.rowId] : [],
    ),
  );
  if (!links.size) return null;
  const approvals = readRundown(doc).rows.flatMap(({ id, prompter }) =>
    links.has(id) && prompter && prompter.sentByUserId !== null
      ? [{ id, prompter }]
      : [],
  );
  if (!approvals.length) return null;
  return {
    userId: SYSTEM_USER_ID,
    origin: "system",
    edit(copy) {
      for (const { id, prompter } of approvals)
        writePrompterState(copy, id, { ...prompter, sentByUserId: null });
      return { ok: true };
    },
    inTransaction() {},
  };
}
