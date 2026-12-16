// A transfer interrupted before its authority marker may have been followed
// by more local changes. Require the exact saved bytes in this log.
import { createDoc, ORIGIN_LOAD, updateMeta } from "@manent/crdt";
import type { Storage } from "@manent/storage";
import type { Handoff } from "../records/ports.ts";

export const equal = (a: Uint8Array, b: Uint8Array) =>
  a.length === b.length && a.every((byte, i) => byte === b[i]);

export function includesTransfer(
  storage: Storage,
  previous: Handoff,
  current: {
    home: string;
    kind: string;
    workspaceId: string | null;
    state: Uint8Array;
  },
): boolean {
  const { docId, snapshot } = previous;
  const place = storage.directory.placeOf(docId);
  if (
    !place ||
    previous.kind !== current.kind ||
    previous.home !== current.home ||
    (current.workspaceId !== null &&
      previous.workspaceId !== current.workspaceId)
  )
    return false;
  const { log } = storage.open(place.home);
  const row = log.get(docId);
  if (!row || log.healing(docId) !== null) return false;
  if (equal(current.state, snapshot)) return true;
  const tail = log.tail(docId, row.generation, 0, { quarantine: false });
  if (
    tail.corrupt.length > 0 ||
    tail.rows.length !== row.headSeq ||
    tail.rows.some((r, i) => r.seq !== i + 1)
  )
    return false;
  const doc = createDoc();
  try {
    // A clock can rule out a prefix, never prove one. Deletion-only
    // updates do not advance it, so compare their actual states too.
    const bounds = new Map(
      updateMeta(snapshot).map((m) => [m.clientId, m.toClock]),
    );
    const missing = new Set(bounds.keys());
    if (!missing.size && equal(doc.encodeState(), snapshot)) return true;
    for (const entry of tail.rows) {
      for (const { clientId, toClock } of updateMeta(entry.update)) {
        const end = bounds.get(clientId) ?? 0;
        if (toClock > end) return false;
        if (toClock === end) missing.delete(clientId);
      }
      doc.applyUpdate(entry.update, ORIGIN_LOAD);
      if (
        !missing.size &&
        !doc.hasPendingStructs() &&
        equal(doc.encodeState(), snapshot)
      )
        return true;
    }
    return false;
  } finally {
    doc.destroy();
  }
}
