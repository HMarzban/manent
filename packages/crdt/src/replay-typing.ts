// The device's own typing in a block a replay replaces, written where it was typed: a replace alone
// writes the text between the common ends, which may put the typing elsewhere in the block, under
// the device's client id, and part of what was there under it.
import { applyBlockOps } from "./block-ops.ts";
import { readBlockExcluding } from "./block-reads.ts";
import type { TypedText } from "./block-reads.ts";
import type { CrdtDoc } from "./doc.ts";
import { ORIGIN_REPLAY } from "./inspect.ts";
import { scriptBody } from "./writer.ts";
import type { BlockWriter } from "./writer.ts";
import { blockText, blockView, canonicalBlock } from "@manent/schema";
import type { BlockJSON, BlockOp } from "@manent/schema";

/** The block without its typed characters; a run left empty is dropped. */
function untyped(block: BlockJSON, typed: readonly boolean[]): BlockJSON {
  let at = 0;
  const content = (block.content ?? []).flatMap((run) => {
    let text = "";
    for (let i = 0; i < run.text.length; i++)
      if (typed[at + i] !== true) text += run.text.charAt(i);
    at += run.text.length;
    return text === "" ? [] : [{ ...run, text }];
  });
  return { ...block, content };
}

/** Inserts each stretch of the block's typed characters at its place, from the start. */
function insertTyped(
  w: BlockWriter,
  id: string,
  block: BlockJSON,
  typed: readonly boolean[],
): void {
  let at = 0;
  for (const run of block.content ?? []) {
    let i = 0;
    while (i < run.text.length) {
      if (typed[at + i] !== true) {
        i++;
        continue;
      }
      let end = i + 1;
      while (end < run.text.length && typed[at + end] === true) end++;
      w.insertText(id, at + i, run.text.slice(i, end), run.marks);
      i = end;
    }
    at += run.text.length;
  }
}

/** Look for the whole passage first. If a collaborator also changed its
 * surroundings, the inserted span itself may still have one unambiguous
 * position. Removing the typing must restore the current text and marks. */
function shiftedPositions(
  doc: CrdtDoc,
  id: string,
  block: BlockJSON,
  found: TypedText,
  text: string,
): readonly boolean[] | null {
  let shift = text.indexOf(found.text);
  if (shift < 0 || text.lastIndexOf(found.text) !== shift) {
    const first = found.typed.indexOf(true);
    if (first < 0) return null;
    const span = found.text.slice(first, found.typed.lastIndexOf(true) + 1);
    const at = text.indexOf(span);
    if (at < 0 || text.lastIndexOf(span) !== at) return null;
    shift = at - first;
  }
  const shifted = Array.from(
    { length: text.length },
    (_, i) => found.typed[i - shift] === true,
  );
  const current = readBlockExcluding(doc, id, new Map());
  const before = canonicalBlock(untyped(block, shifted));
  return current !== null &&
    JSON.stringify(before.content) === JSON.stringify(current.content)
    ? shifted
    : null;
}

/**
 * For each replace in `ops` whose block holds the text `typed` gives for it: the block replaced
 * without the typed characters, then those inserted where they stand, with their marks, under
 * the replay origin. The replace then finds its text in place.
 */
function writeTyping(
  doc: CrdtDoc,
  ops: readonly BlockOp[],
  typed: ReadonlyMap<string, TypedText>,
): void {
  for (const op of ops) {
    if (op.op !== "replace") continue;
    const block = canonicalBlock(op.block);
    const id = block.attrs?.id;
    if (typeof id !== "string") continue;
    const found = typed.get(id);
    if (found === undefined) continue;
    const text = blockText(blockView(block));
    let offsets: readonly boolean[] = found.typed;
    if (text === found.text) {
      const without: BlockOp = {
        op: "replace",
        block: untyped(block, offsets),
      };
      applyBlockOps(doc, [without], ORIGIN_REPLAY);
    } else {
      const shifted = shiftedPositions(doc, id, block, found, text);
      if (shifted === null) continue;
      offsets = shifted;
    }
    scriptBody(doc).write(
      (w) => insertTyped(w, id, block, offsets),
      ORIGIN_REPLAY,
    );
  }
}

/** Replay the edited blocks with the original typing positions in one observable edit. */
export function applyReplayOps(
  doc: CrdtDoc,
  ops: readonly BlockOp[],
  typed: ReadonlyMap<string, TypedText>,
): void {
  if (ops.length === 0) return;
  scriptBody(doc).write(() => {
    writeTyping(doc, ops, typed);
    applyBlockOps(doc, ops, ORIGIN_REPLAY);
  }, ORIGIN_REPLAY);
}
