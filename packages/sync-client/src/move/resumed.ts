import {
  ORIGIN_LOAD,
  createDoc,
  loadDoc,
  scriptBody,
  findTyped,
  readStateVector,
  updateMeta,
} from "@manent/crdt";
import type { CrdtDoc, TypedText } from "@manent/crdt";
import { canonicalDoc } from "@manent/schema";
import type { DocJSON } from "@manent/schema";
import type { DocMeta } from "../ports/ports.ts";
import type { MoveHost } from "./move.ts";
import { differingText, mergeMine } from "../recovery/recover.ts";
import type { MineMerge } from "../recovery/recover.ts";

const same = (a: DocJSON, b: DocJSON): boolean =>
  JSON.stringify(canonicalDoc(a)) === JSON.stringify(canonicalDoc(b));

/** The checkpoint may include an edit whose journal write was refused.
 * Only this device's typing after the acknowledged and replayed clocks counts. */
function laterClocks(
  { journal, copy }: MoveHost,
  through: number,
): Map<number, number> {
  const { clientIds, ackedClocks } = journal.meta;
  const since = new Map(clientIds.map((id) => [id, ackedClocks[id] ?? 0]));
  for (const entry of journal.waitingUpdates()) {
    if (entry.localSeq > through) continue;
    for (const { clientId, toClock } of updateMeta(entry.update)) {
      const seen = since.get(clientId);
      if (seen !== undefined && seen < toClock) since.set(clientId, toClock);
    }
  }
  const live = readStateVector(copy.doc.encodeStateVector());
  for (const [client, clock] of since)
    if ((live.get(client) ?? 0) <= clock) since.delete(client);
  return since;
}

/** A restarted move can have edits newer than its durable replay boundary.
 * Reconstruct the earlier draft only if its suffix recreates the open copy. */
export function sentBeforeRestart(
  state: Uint8Array | null,
  host: MoveHost,
  { key, throughLocalSeq: through }: NonNullable<DocMeta["moving"]>,
): DocJSON | null {
  const { journal, copy } = host;
  const current = copy.mine();
  const updates = journal.waitingUpdates();
  if (!updates.some((entry) => entry.localSeq > through))
    return laterClocks(host, through).size === 0 ? current : null;
  // A previous build could have stored a refusal before updating this boundary.
  if (key === null && updates.some((e) => e.localSeq <= through)) return null;
  const doc = state === null ? createDoc() : loadDoc(state);
  try {
    for (const entry of updates)
      if (entry.localSeq <= through) doc.applyUpdate(entry.update, ORIGIN_LOAD);
    if (doc.hasPendingStructs()) return null;
    const sent = scriptBody(doc).materialize();
    for (const entry of updates)
      if (entry.localSeq > through) doc.applyUpdate(entry.update, ORIGIN_LOAD);
    return !doc.hasPendingStructs() &&
      same(scriptBody(doc).materialize(), current)
      ? sent
      : null;
  } finally {
    doc.destroy();
  }
}

/** A checkpoint can have compacted part of the old base. In that case keep
 * the later wording for review without guessing which peer edits it replaces. */
export function laterTyping(
  sent: DocJSON | null,
  before: DocJSON,
  theirs: DocJSON,
  host: MoveHost,
  through: number,
): (MineMerge & { typed: ReadonlyMap<string, TypedText> }) | null {
  if (sent !== null) {
    if (same(sent, before)) return null;
    const merged = mergeMine(sent, before, theirs, "merge");
    const updates = host.journal
      .waitingUpdates()
      .filter((e) => e.localSeq > through)
      .map((e) => e.update);
    const typed = merged.ops.some((op) => op.op === "replace")
      ? typedIn(host.copy.doc, updates)
      : new Map<string, TypedText>();
    return { ...merged, typed };
  }
  const touched = new Set(
    host.journal
      .waitingUpdates()
      .flatMap((e) => (e.localSeq > through ? e.elements : [])),
  );
  const since = laterClocks(host, through);
  if (since.size > 0)
    for (const id of findTyped(host.copy.doc, since).keys()) touched.add(id);
  const leftovers = differingText(before, theirs, (id) => touched.has(id))
    .filter((item) => item.text.length > 0)
    .map((item) => ({ ...item, cause: "merge" as const }));
  return { ops: [], applied: 0, leftovers, typed: new Map() };
}

/** Only the edits made after the move began supply typing positions. The same
 * document may still contain text from earlier replays under an old client ID. */
export function typedIn(
  doc: CrdtDoc,
  updates: readonly Uint8Array[],
): Map<string, TypedText> {
  const starts = new Map<number, number>();
  for (const update of updates)
    for (const { clientId, fromClock } of updateMeta(update))
      starts.set(
        clientId,
        Math.min(starts.get(clientId) ?? Infinity, fromClock),
      );
  return starts.size === 0 ? new Map() : findTyped(doc, starts);
}
