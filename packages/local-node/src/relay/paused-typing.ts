// An upstream recovery can finish while the node is still waiting to follow it.
// On restart the old shared position is gone. Preserve local typing before
// replacing the room, without writing it over anyone else's changes.
import { findTyped, readBlocks } from "@manent/crdt";
import type { CrdtDoc, TypedText } from "@manent/crdt";
import { blockText, blockView } from "@manent/schema";
import type { DocHandle, DocMeta, RecoveredItem } from "@manent/sync-client";
import type { NodeRecords } from "../records/ports.ts";

interface Candidate extends TypedText {
  userId: string;
}

interface Wording {
  userId: string;
  text: string;
}

/** The upstream can hold earlier typing under a fresh ID. A sole missing
 * contributor gets the whole wording. For a shared block keep each writer's
 * actual runs, suppressing an intact prefix or suffix visible upstream. */
function missing(candidates: Candidate[], remote: string): Wording[] {
  const first = candidates[0]!;
  const { text } = first;
  if (text === remote) return [];
  if (candidates.length === 1) return [first];
  const only = candidates.filter(({ typed }) => {
    let rest = "";
    for (let i = 0; i < text.length; i++) if (!typed[i]) rest += text.charAt(i);
    return rest === remote;
  });
  if (only.length === 1) return only;
  let from = text.startsWith(remote) ? remote.length : 0;
  let to =
    !from && text.endsWith(remote) ? text.length - remote.length : text.length;
  // Repeated letters can make a matching edge ambiguous. Never treat an
  // earlier occurrence as shared if it would leave an unaccounted character.
  for (let i = from; i < to; i++)
    if (!candidates.some((part) => part.typed[i])) {
      from = 0;
      to = text.length;
      break;
    }
  const runs: Wording[] = [];
  for (const { userId, typed } of candidates) {
    for (let at = from; at < to;) {
      if (!typed[at]) {
        at++;
        continue;
      }
      const start = at;
      while (at < to && typed[at]) at++;
      runs.push({ userId, text: text.slice(start, at) });
    }
  }
  return runs;
}

export function keepPausedTyping(options: {
  node: CrdtDoc;
  handle: DocHandle;
  nodeVector: ReadonlyMap<number, number>;
  upstreamVector: ReadonlyMap<number, number>;
  meta: DocMeta;
  clocks: Record<string, number>;
  ownerOf(docId: string, clientId: number): string | null;
  records: NodeRecords;
  now: number;
}): void {
  const { node, handle, meta, records } = options;
  const { docId } = handle;
  const writers = new Map<string, Map<number, number>>();
  for (const [clientId, clock] of options.nodeVector) {
    const seen = Math.max(
      meta.ackedClocks[clientId] ?? 0,
      options.clocks[clientId] ?? 0,
      options.upstreamVector.get(clientId) ?? 0,
    );
    if (clock <= seen) continue;
    const userId = options.ownerOf(docId, clientId);
    if (userId === null || records.person(userId) === null) continue;
    const since = writers.get(userId) ?? new Map<number, number>();
    since.set(clientId, seen);
    writers.set(userId, since);
  }
  if (writers.size === 0) return;
  const blocks = new Map<string, Candidate[]>();
  for (const [userId, since] of writers)
    for (const [id, typed] of findTyped(node, since)) {
      const candidates = blocks.get(id) ?? [];
      candidates.push({ userId, ...typed });
      blocks.set(id, candidates);
    }
  const theirs = readBlocks(handle.doc(), new Set(blocks.keys()));
  const kept = [...records.recovered(docId), ...handle.recovered.get()];
  const byWriter = new Map<string, RecoveredItem[]>();
  for (const [blockId, candidates] of blocks) {
    const block = theirs.get(blockId);
    const remote = block ? blockText(blockView(block)) : "";
    for (const { userId, text } of missing(candidates, remote)) {
      const matched = kept.findIndex(
        (item) => item.blockId === blockId && item.text === text,
      );
      if (matched !== -1) {
        kept.splice(matched, 1);
        continue;
      }
      const items = byWriter.get(userId) ?? [];
      items.push({
        id: `${docId}:${blockId}:merge`,
        docId,
        recoveredAt: options.now,
        cause: "merge",
        blockId,
        nearBlockId: null,
        text,
        mine: null,
        theirs: null,
        otherClientIds: [],
      });
      byWriter.set(userId, items);
    }
  }
  for (const [userId, items] of byWriter)
    records.addRecovered(docId, userId, items);
}
