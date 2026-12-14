// Blocks both sides changed differently since a common base, and the overlaps a reconnect or a
// move finds, each with this device's wording and the other side's.
import {
  applyInspecting,
  blockAuthors,
  readBlocks,
  scriptBody,
} from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import type { Overlap } from "@manent/revisions";
import { canonicalBlock } from "@manent/schema";
import type { BlockJSON, DocJSON } from "@manent/schema";
import { blockList, overlapLeftover } from "../recovery/recover.ts";
import type { Leftover } from "../recovery/recover.ts";

/** Each id's first block, in document order. */
function byId(doc: DocJSON): Map<string, BlockJSON> {
  const blocks = new Map<string, BlockJSON>();
  for (const { id, block } of blockList(doc))
    if (!blocks.has(id)) blocks.set(id, block);
  return blocks;
}

/** Equal in canonical form, so that two spellings of one block are the same. */
export function isSameBlock(a: BlockJSON, b: BlockJSON): boolean {
  return (
    JSON.stringify(canonicalBlock(a)) === JSON.stringify(canonicalBlock(b))
  );
}

/**
 * The blocks, matched by id, that all three documents hold and that mine and
 * theirs each changed from base, differently; in mine's document order. A
 * block gone from one side is no overlap: its text is set aside instead.
 */
export function findOverlaps(
  base: DocJSON,
  mine: DocJSON,
  theirs: DocJSON,
): Overlap[] {
  const before = byId(base);
  const after = byId(theirs);
  return [...byId(mine)].flatMap(([blockId, block]) => {
    const was = before.get(blockId);
    const other = after.get(blockId);
    if (was === undefined || other === undefined) return [];
    if (isSameBlock(block, was) || isSameBlock(other, was)) return [];
    return isSameBlock(block, other)
      ? []
      : [{ blockId, mine: block, theirs: other }];
  });
}

/**
 * Apply step 2 to the private synced base. Compare against its prior wording
 * and count only authors beyond its prior vector, excluding our own clients.
 * A change by deletion alone has no author to name.
 */
export function applyForOverlaps(
  synced: CrdtDoc,
  stepTwo: Uint8Array,
  mine: DocJSON,
  own: readonly number[],
): Leftover[] {
  const baseVector = synced.encodeStateVector();
  const base = scriptBody(synced).materialize();
  if (applyInspecting(synced, stepTwo) === null) return [];
  const theirs = scriptBody(synced).materialize();
  const ownIds = new Set(own);
  return findOverlaps(base, mine, theirs).map((overlap) => {
    const others = blockAuthors(synced, overlap.blockId, baseVector).filter(
      (clientId) => !ownIds.has(clientId),
    );
    // Stored attributes can contain nested objects. A review item must
    // not give its reader a reference into the retained synced base.
    return overlapLeftover(
      { ...overlap, theirs: structuredClone(overlap.theirs) },
      others,
    );
  });
}

/**
 * Reads the blocks of the reconnect's `overlaps` in `doc` before step 2 is
 * applied; what it returns, called once step 2 is, gives the overlaps whose
 * block step 2 changed. A block it left as it was brought nothing from
 * elsewhere, as when the other side's change was already seen online.
 */
export function changedByStepTwo(
  doc: CrdtDoc,
  overlaps: readonly Leftover[],
): () => Leftover[] {
  // two reads of the whole script, made only when there is something to check
  if (overlaps.length === 0) return () => [];
  const ids = new Set(overlaps.flatMap(({ blockId }) => blockId ?? []));
  const before = readBlocks(doc, ids);
  return () => {
    const after = readBlocks(doc, ids);
    return overlaps.filter(({ blockId }) => {
      if (blockId === null) return false;
      const block = after.get(blockId);
      const was = before.get(blockId);
      if (block === undefined || was === undefined) return false;
      return !isSameBlock(block, was);
    });
  };
}

/** The overlaps a replay's answer names, with the block as `mine` and as `theirs` hold it. */
export function wordingsOf(
  overlaps: readonly { blockId: string; text: string }[],
  mine: DocJSON,
  theirs: DocJSON,
): Leftover[] {
  const sent = byId(mine);
  const now = byId(theirs);
  return overlaps.map(({ blockId, text }) => ({
    blockId,
    nearBlockId: null,
    text,
    cause: "overlap",
    mine: sent.get(blockId) ?? null,
    theirs: now.get(blockId) ?? null,
    otherClientIds: [],
  }));
}
