// Projects a rundown's run order and sent stories into reading-only prompter blocks.
import { prompterBlocks } from "@manent/schema";
import type { BlockJSON } from "@manent/schema";
import type { PrompterRow } from "@manent/sync-protocol";

export type PrompterBlockKind = "character" | "parenthetical" | "dialogue";

export interface PrompterReadingBlock {
  /** Stable across text edits when the block carries an id, so scroll anchoring can hold the top line in place. */
  readonly key: string;
  readonly rowId: string;
  readonly kind: PrompterBlockKind;
  readonly text: string;
}

export interface PrompterReadingStory {
  readonly rowId: string;
  readonly blocks: readonly PrompterReadingBlock[];
}

function isSpokenKind(type: unknown): type is PrompterBlockKind {
  return (
    type === "character" || type === "parenthetical" || type === "dialogue"
  );
}

const blockText = (block: BlockJSON): string =>
  (block.content ?? []).map((run) => run.text).join("");

const ARABIC_SCRIPT =
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const PERSIAN_SCRIPT =
  /[\u067E\u0686\u0698\u06AF\u06A9\u06CC\u06C0\u06F0-\u06F9]/;
const STRONG_DIR = new RegExp(
  "([\\u05D0-\\u05EA\\u05F0-\\u05F4\\u0620-\\u064A\\u066E-\\u066F\\u0671-\\u06D5\\u06EE-\\u06EF\\u06FA-\\u06FC\\u0750-\\u077F\\u08A0-\\u08C9\\uFB1D\\uFB1F-\\uFB28\\uFB2A-\\uFD3D\\uFD50-\\uFDFC\\uFE70-\\uFEFC])|(\\p{L})",
  "u",
);

/** Whether `text` contains any Arabic or Persian script character requiring cursive glyph joining. */
export function hasArabicScript(text: string): boolean {
  return ARABIC_SCRIPT.test(text);
}

/** Whether any block across `stories` contains Arabic or Persian script characters. */
export function storiesHaveArabic(
  stories: readonly PrompterReadingStory[],
): boolean {
  for (const story of stories) {
    for (const block of story.blocks) {
      if (hasArabicScript(block.text)) return true;
    }
  }
  return false;
}

/** Whether any block across `stories` contains Persian-distinctive letters or digits (`پ چ ژ گ ک ی ۀ ۰–۹`). */
export function storiesHavePersian(
  stories: readonly PrompterReadingStory[],
): boolean {
  for (const story of stories) {
    for (const block of story.blocks) {
      if (PERSIAN_SCRIPT.test(block.text)) return true;
    }
  }
  return false;
}

/**
 * Whether the rundown's spoken copy is right-to-left (UAX #9 P2/P3): checks dialogue blocks before
 * speaker cues so Latin cues like `ANCHOR` or `VO` never flip Arabic/Persian copy to LTR, falling back to all blocks.
 */
export function isRtlStories(
  stories: readonly PrompterReadingStory[],
): boolean {
  for (const story of stories) {
    for (const block of story.blocks) {
      if (block.kind !== "dialogue") continue;
      const match = STRONG_DIR.exec(block.text);
      if (match !== null) return match[1] !== undefined;
    }
  }
  for (const story of stories) {
    for (const block of story.blocks) {
      if (block.kind === "dialogue") continue;
      const match = STRONG_DIR.exec(block.text);
      if (match !== null) return match[1] !== undefined;
    }
  }
  return false;
}

/**
 * Resolves each story row's reading blocks in run order: speaker names, parentheticals and dialogue only,
 * with header rows, brackets, slugs and general text excluded and dual dialogue flattened in speech order.
 */
export function projectPrompterStories(
  runOrder: readonly PrompterRow[],
  stories: ReadonlyMap<string, readonly BlockJSON[]>,
): readonly PrompterReadingStory[] {
  const result: PrompterReadingStory[] = [];
  for (const row of runOrder) {
    if (row.kind !== "story") continue;
    const raw =
      stories.get(row.rowId) ??
      (row.storyId !== null ? stories.get(row.storyId) : undefined);
    if (raw === undefined) continue;
    const blocks: PrompterReadingBlock[] = [];
    for (const [index, block] of prompterBlocks(raw).entries()) {
      const kind = block.attrs?.type;
      if (!isSpokenKind(kind)) continue;
      const blockId =
        typeof block.attrs?.id === "string" && block.attrs.id !== ""
          ? block.attrs.id
          : String(index);
      blocks.push({
        key: `${row.rowId}:${blockId}`,
        rowId: row.rowId,
        kind,
        text: blockText(block),
      });
    }
    if (blocks.length > 0) result.push({ rowId: row.rowId, blocks });
  }
  return result;
}
