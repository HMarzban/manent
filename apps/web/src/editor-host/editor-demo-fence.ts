// Pure edit-fence tracking, human-edit taint detection, minimal-diff revert planning, and block-match predicates for EditorDemoPort.
// Zero DOM, ProseMirror, or CrdtDoc coupling so fence and matching semantics stay fast and directly unit-testable.
import type { DemoBlockMatch, DemoEditFence } from "./demo-port.ts";

interface MinimalTextDiff {
  readonly at: number;
  readonly deleteCount: number;
  readonly insert: string;
}

interface FenceTextRestore extends MinimalTextDiff {
  readonly blockId: string;
}

interface FenceRevertPlan {
  readonly deleteBlockIds: readonly string[];
  readonly restoreText: readonly FenceTextRestore[];
}

export interface BlockMatchCandidate {
  readonly id: string;
  readonly type: string;
  readonly text: string;
}

const SCENE_TYPES: ReadonlySet<string> = new Set(["scene_heading", "slug"]);
const CHAR_BREAK_TYPES: ReadonlySet<string> = new Set([
  "scene_heading",
  "slug",
  "action",
  "chapter",
  "act_break",
  "transition",
  "shot",
]);

/** Tracks fenced blocks modified externally (for example during "Your turn") so resumed scripted edits never re-sync them for deletion. */
const taintedByFence = new WeakMap<DemoEditFence, Set<string>>();

/** Extracts concatenated plain text from a block JSON snapshot, or null when absent. */
export function textOfBlock(
  block:
    { readonly content?: readonly { readonly text: string }[] } | undefined,
): string | null {
  return block === undefined
    ? null
    : (block.content ?? []).map((run) => run.text).join("");
}

/** Checks basic blockType + substring inclusion predicates. */
export function matchesBasicBlock(
  candidate: { readonly type: string; readonly text: string },
  match: DemoBlockMatch,
): boolean {
  return (
    (match.blockType === undefined || candidate.type === match.blockType) &&
    (match.includes === "" || candidate.text.includes(match.includes))
  );
}

/** True when `actual` character cue matches `wanted` (exact or parenthetical extension like `IDA (CONT'D)`). */
function characterCueMatches(actual: string | null, wanted: string): boolean {
  if (actual === null) return false;
  const target = wanted.trim().toUpperCase();
  return target === "" || actual === target || actual.startsWith(`${target} (`);
}

/** Stateful document-order matcher tracking scene numbers and preceding character cues for `findBlock`. */
export function createBlockScanMatcher(
  match: DemoBlockMatch,
): (type: string, text: string, sceneNum: string | null) => boolean {
  let sceneCount = 0;
  let sceneNumAttr: string | null = null;
  let lastCharacter: string | null = null;
  const wantedScene =
    match.sceneNumber === undefined ? null : String(match.sceneNumber);

  return (type, text, sceneNum) => {
    if (SCENE_TYPES.has(type)) {
      sceneCount += 1;
      sceneNumAttr = sceneNum;
      lastCharacter = null;
    } else if (type === "character") {
      lastCharacter = text.trim().toUpperCase();
    } else if (CHAR_BREAK_TYPES.has(type)) {
      lastCharacter = null;
    }
    if (!matchesBasicBlock({ type, text }, match)) return false;
    if (wantedScene !== null) {
      const ok =
        sceneNumAttr !== null
          ? sceneNumAttr === wantedScene
          : sceneCount === match.sceneNumber;
      if (!ok) return false;
    }
    if (
      match.afterCharacter !== undefined &&
      !characterCueMatches(lastCharacter, match.afterCharacter)
    ) {
      return false;
    }
    return true;
  };
}

/** Allocates a fresh edit fence scoped to `docId`. */
export function createEditFence(docId: string): DemoEditFence {
  return { docId, blocks: new Map() };
}

/** Marks a fenced block as externally modified so teardown will leave human edits intact. */
function markFenceBlockTainted(fence: DemoEditFence, blockId: string): void {
  let set = taintedByFence.get(fence);
  if (set === undefined) {
    set = new Set();
    taintedByFence.set(fence, set);
  }
  set.add(blockId);
}

/** True when `blockId` has been externally modified since this fence first touched it. */
export function isFenceBlockTainted(
  fence: DemoEditFence,
  blockId: string,
): boolean {
  return taintedByFence.get(fence)?.has(blockId) ?? false;
}

/** Records a newly inserted demo block in `fence` with empty initial expected text. */
export function recordFenceInsert(fence: DemoEditFence, blockId: string): void {
  fence.blocks.set(blockId, {
    kind: "inserted",
    blockId,
    expectedText: "",
  });
}

/**
 * Records a scripted text write on `blockId`. If the live text before the write diverged from the
 * fence's expected text, marks the block tainted so subsequent scripted edits never overwrite the guard.
 */
export function recordFenceWrite(
  fence: DemoEditFence,
  blockId: string,
  beforeText: string,
  afterText: string,
): void {
  const existing = fence.blocks.get(blockId);
  if (existing === undefined) {
    fence.blocks.set(blockId, {
      kind: "replaced",
      blockId,
      originalText: beforeText,
      expectedText: afterText,
    });
    return;
  }
  if (
    isFenceBlockTainted(fence, blockId) ||
    beforeText !== existing.expectedText
  ) {
    markFenceBlockTainted(fence, blockId);
    return;
  }
  existing.expectedText = afterText;
}

/** Computes the minimal slice [prefix, expected.length - suffix) to transform `expected` back to `original`. */
export function minimalDiff(
  expected: string,
  original: string,
): MinimalTextDiff {
  const minLen = Math.min(expected.length, original.length);
  let prefix = 0;
  while (
    prefix < minLen &&
    expected.charCodeAt(prefix) === original.charCodeAt(prefix)
  ) {
    prefix += 1;
  }
  let suffix = 0;
  while (
    suffix < minLen - prefix &&
    expected.charCodeAt(expected.length - 1 - suffix) ===
      original.charCodeAt(original.length - 1 - suffix)
  ) {
    suffix += 1;
  }
  return {
    at: prefix,
    deleteCount: expected.length - prefix - suffix,
    insert: original.slice(prefix, original.length - suffix),
  };
}

/**
 * Builds an ordered LIFO revert plan for `fence` against live block text.
 * Skips tainted blocks and any block whose live text no longer matches the fence's expected text.
 */
export function planFenceRevert(
  fence: DemoEditFence,
  readLiveText: (blockId: string) => string | null,
): FenceRevertPlan {
  const deleteBlockIds: string[] = [];
  const restoreText: FenceTextRestore[] = [];
  for (const entry of [...fence.blocks.values()].toReversed()) {
    if (isFenceBlockTainted(fence, entry.blockId)) continue;
    const currentText = readLiveText(entry.blockId);
    if (currentText === null || currentText !== entry.expectedText) continue;
    if (entry.kind === "inserted") {
      deleteBlockIds.push(entry.blockId);
    } else if (entry.originalText !== entry.expectedText) {
      restoreText.push({
        blockId: entry.blockId,
        ...minimalDiff(entry.expectedText, entry.originalText),
      });
    }
  }
  return { deleteBlockIds, restoreText };
}

/** Clears tracked blocks and any taint entries held for `fence`. */
export function clearEditFence(fence: DemoEditFence): void {
  fence.blocks.clear();
  taintedByFence.delete(fence);
}
