// A replay can include pushes already committed before the device lost a reply.
import {
  ORIGIN_LOAD,
  deletionsOf,
  hasUpdatePrefix,
  loadDoc,
  mergeUpdates,
  readStateVector,
  updateMeta,
} from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import type { UpdateRow } from "@manent/storage";

/**
 * An unbroken run of verified rows can include other people's edits between
 * the device's pushes. Only copy rows the device demonstrably has. Leave every
 * other row out of its comparison base and available for unseen deletions.
 */
export function sharedPrefix(
  rows: readonly UpdateRow[],
  acked: number,
  updates: readonly Uint8Array[],
  {
    userId,
    own,
    base,
    mine,
  }: { userId: string; own: ReadonlySet<number>; base: CrdtDoc; mine: CrdtDoc },
): ReadonlySet<number> {
  const none = new Set<number>();
  if (!updates.length || mine.hasPendingStructs() || base.hasPendingStructs())
    return none;
  const candidates: UpdateRow[] = [];
  const frontier = readStateVector(mine.encodeStateVector());
  const confirmed = readStateVector(base.encodeStateVector());
  let next = acked + 1;
  let written = false;
  let deletions: Uint8Array | null | undefined;
  for (const row of rows) {
    if (row.seq <= acked) continue;
    if (row.seq !== next++) break;
    if (row.origin !== "edit" || row.userId !== userId) continue;
    const spans = updateMeta(row.update);
    if (!spans.length) {
      if (deletions === undefined) deletions = deletionsOf(updates);
      if (deletions === null || !hasUpdatePrefix(deletions, row.update))
        continue;
    }
    if (
      spans.some(
        (m) =>
          !own.has(m.clientId) ||
          m.fromClock !== (confirmed.get(m.clientId) ?? 0) ||
          m.toClock > (frontier.get(m.clientId) ?? 0),
      )
    )
      continue;
    written ||= spans.length > 0;
    for (const m of spans) confirmed.set(m.clientId, m.toClock);
    candidates.push(row);
  }
  if (!written) return none;
  const prefix = mergeUpdates(candidates.map((r) => r.update));
  if (!hasUpdatePrefix(mergeUpdates(updates), prefix)) return none;
  const trial = loadDoc(base.encodeState());
  try {
    for (const row of candidates) trial.applyUpdate(row.update, ORIGIN_LOAD);
    if (trial.hasPendingStructs()) return none;
    // The rows must work without any of the intervening edits.
    for (const row of candidates) base.applyUpdate(row.update, ORIGIN_LOAD);
    return new Set(candidates.map((r) => r.seq));
  } finally {
    trial.destroy();
  }
}
