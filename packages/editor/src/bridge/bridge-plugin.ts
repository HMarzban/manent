// The bridge to the interface: the caret's facts once per frame, and the outline and word count at most four times a second.
import type { FormatId } from "@manent/schema";
import { Plugin } from "prosemirror-state";
import type { EditorState } from "prosemirror-state";
import type { EditorView } from "prosemirror-view";
import { findCount } from "../find/find-plugin.ts";
import { paginationKey } from "../pagination/plugin.ts";
import { I18N_REFRESH_META } from "../script-editor/direction.ts";
import type {
  EditorWords,
  FactsShape,
  FactsSink,
  Frames,
  HistoryPort,
  OutlineSink,
  Timers,
} from "../script-editor/ports.ts";
import { factsOf } from "./facts.ts";
import type { OutlineIndex } from "./outline.ts";
import { outlinePublisher } from "./outline-publisher.ts";
import { viewedPublisher } from "./viewed.ts";
import type { ViewedScrollPort } from "./viewed.ts";

/** What the facts depend on; the facts are worked out again only when one of these differs. */
function trackedOf(
  state: EditorState,
  history: HistoryPort,
  i18nEpoch: number,
): unknown[] {
  const { $head, anchor, empty } = state.selection;
  const found = findCount(state);
  return [
    $head.parent,
    $head.parentOffset,
    anchor,
    empty,
    state.storedMarks,
    found.count,
    found.current,
    paginationKey.getState(state),
    i18nEpoch,
    history.canUndo(state),
    history.canRedo(state),
  ];
}

const isSameList = (a: readonly unknown[], b: readonly unknown[]): boolean =>
  a.length === b.length && a.every((value, i) => Object.is(value, b[i]));

/** The keys of `next` whose value differs from `prev`'s; every key when nothing was published yet; null for none. */
function changedFacts(
  prev: FactsShape | null,
  next: FactsShape,
): Partial<FactsShape> | null {
  if (prev === null) return next;
  const changed = Object.fromEntries(
    Object.entries(next).filter(
      ([key, value]) => !Object.is(value, Reflect.get(prev, key)),
    ),
  );
  return Object.keys(changed).length === 0 ? null : changed;
}

interface BridgeOptions {
  facts: FactsSink;
  outline: OutlineSink;
  history: HistoryPort;
  words: EditorWords;
  format(): FormatId;
  frames: Frames;
  timers: Timers;
  scroll?: ViewedScrollPort;
}

// while frozen, the pages and their index are the ones from before the composition, not of the caret's document
const isFrozen = (state: EditorState): boolean =>
  paginationKey.getState(state)?.frozen === true;

/**
 * Publishes, in one frame after `request`, the facts that changed; a frame while the pages wait for a composition
 * publishes nothing, and the pages' next state asks for another.
 */
function factsPublisher(
  view: EditorView,
  options: BridgeOptions,
  outline: () => OutlineIndex,
  wordCount: () => number | null,
  i18nEpoch: () => number,
): { request(): void; update(): void; destroy(): void } {
  const { history } = options;
  let facts: FactsShape | null = null;
  let tracked = trackedOf(view.state, history, i18nEpoch());
  let cancelFrame: (() => void) | null = null;
  const publish = () => {
    cancelFrame = null;
    if (isFrozen(view.state)) return;
    const next = factsOf(view.state, {
      history,
      words: options.words,
      format: options.format(),
      outline: outline(),
      wordCount: wordCount(),
    });
    const changed = changedFacts(facts, next);
    facts = next;
    if (changed !== null) options.facts.publish(changed);
  };
  const request = () => {
    cancelFrame ??= options.frames.request(publish);
  };
  return {
    request,
    update() {
      const next = trackedOf(view.state, history, i18nEpoch());
      if (isSameList(next, tracked)) return;
      tracked = next;
      request();
    },
    destroy() {
      cancelFrame?.();
    },
  };
}

/**
 * Publishes the facts that changed in one frame after a change to what they depend on, updates the active heading in
 * one frame on selection-only moves, and updates the full outline at most every 250 ms after a document edit, never
 * while an input method composes or the pages wait for it; an unchanged outline is not published again. Neither walks
 * the document.
 */
export function bridgePlugin(options: BridgeOptions): Plugin {
  const plugin: Plugin<number> = new Plugin<number>({
    state: {
      init: () => 0,
      apply: (tr, epoch) =>
        tr.getMeta(I18N_REFRESH_META) === true ? epoch + 1 : epoch,
    },
    view: (view) => {
      let syncViewed: (() => void) | null = null;
      const facts = factsPublisher(
        view,
        options,
        () => outline.index,
        () => outline.wordCount,
        () => plugin.getState(view.state) ?? 0,
      );
      const outline = outlinePublisher(
        view,
        options,
        () => {
          facts.request();
          syncViewed?.();
        },
        facts.request,
      );
      const viewed = viewedPublisher({
        view,
        scroll: options.scroll,
        outline: () => outline.index,
        format: options.format,
        frames: options.frames,
        publish: options.outline.publishViewed,
      });
      syncViewed = viewed.request;
      facts.request();
      return {
        update: (_, prev) => {
          outline.update(prev);
          facts.update();
        },
        destroy: () => {
          viewed.destroy();
          facts.destroy();
          outline.destroy();
        },
      };
    },
  });
  return plugin;
}
