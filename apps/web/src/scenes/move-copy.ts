// Copy and layout-wait message helpers for scene moves and scene list labels.
import {
  OUTLINE_WORDS,
  PLACE_WORDS,
  SCENES_WORDS,
  SCENE_MOVE_WORDS,
} from "@manent/ui";
import type { Message, MessageQueue, UiWordTables } from "@manent/ui";
import type { OutlineRow } from "../state/outline.store.ts";
import type { ProductionPagesSelectors } from "../state/production-pages.store.ts";

// the pages are laid out again after a move and published at most every 250 ms; a move that changes no page row
// publishes nothing, so the message is said after this long in any case
const LAYOUT_WAIT_MS = 1000;
const EIGHTHS_PER_PAGE = 8;

// letters before or after a locked page's label, as either numbering scheme writes an A-page's
const LETTERS = /^[A-Z]+|[A-Z]+$/g;

export interface RowLabelWords {
  readonly place?: UiWordTables["place"];
  readonly sceneMove?: UiWordTables["sceneMove"];
  readonly scenes?: UiWordTables["scenes"];
}

export const movedMessage = (
  text: string,
  undoLabel: string = OUTLINE_WORDS.undo,
): Message => ({
  id: "scenes.moved",
  text,
  actions: [Object.freeze({ label: undoLabel, commandId: "edit.undo" })],
  lifetime: "reverse",
  ownWork: false,
});

/** The locked pages whose label gained a letter between `before` and the pages as they are now, in page order. */
function gainingPages(
  pages: ProductionPagesSelectors,
  before: ReadonlySet<string>,
): string[] {
  const rows = Array.from({ length: pages.count() }, (_, index) =>
    pages.row(index),
  );
  const gained = new Set(
    rows.flatMap((row) =>
      row === null || before.has(row.label)
        ? []
        : [row.label.replace(LETTERS, "")],
    ),
  );
  return rows.flatMap((row) =>
    row !== null && row.locked && gained.has(row.label) ? [row.label] : [],
  );
}

function lockedText(
  scene: string,
  gaining: readonly string[],
  words: UiWordTables["sceneMove"] = SCENE_MOVE_WORDS,
): string {
  const first = gaining[0];
  const last = gaining.at(-1);
  if (first === undefined || last === undefined) return words.moved(scene);
  return first === last
    ? words.movedGainingPage(scene, first)
    : words.movedGainingPages(scene, first, last);
}

/** Says the move once the pages are laid out after it: which locked pages gain A-pages, if any. */
export function sayAfterLayout(
  messages: MessageQueue,
  scene: string,
  pages: ProductionPagesSelectors,
  before: ReadonlySet<string>,
  words: UiWordTables["sceneMove"] = SCENE_MOVE_WORDS,
  undoLabel: string = OUTLINE_WORDS.undo,
): void {
  let said = false;
  const say = (): void => {
    if (said) return;
    said = true;
    stop();
    clearTimeout(timer);
    messages.push(
      movedMessage(
        lockedText(scene, gainingPages(pages, before), words),
        undoLabel,
      ),
    );
  };
  const stop = pages.subscribe(say);
  const timer = setTimeout(say, LAYOUT_WAIT_MS);
}

/** What a list's move announcements call a row: a scene by its place and length in pages, an act or a Section by its heading. */
export function rowLabel(row: OutlineRow, words?: RowLabelWords): string {
  if (row.kind !== "scene") return row.heading;
  const placeWords = words?.place ?? PLACE_WORDS;
  const moveWords = words?.sceneMove ?? SCENE_MOVE_WORDS;
  const scenesWords = words?.scenes ?? SCENES_WORDS;
  const place =
    row.number === null
      ? row.heading
      : placeWords.scene(row.number, row.heading);
  if (row.eighths === null) return place;
  return row.eighths === EIGHTHS_PER_PAGE
    ? moveWords.namedOnePage(place)
    : moveWords.named(place, scenesWords.length(row.eighths));
}
