// PluginView for paginationPlugin: caret stability, deferred composition catch-up, behind-section drawing and page count notifications.
import type { EditorState, PluginView } from "prosemirror-state";
import type { EditorView } from "prosemirror-view";
import { behindDrawer } from "./behind-view.ts";
import { createCaretKeeper } from "./caret.ts";
import type { PaginationOptions, PaginationState } from "./plugin.ts";
import { paginationKey, setPagination } from "./plugin.ts";
import { ownScroller } from "./scroller.ts";

function stateOf(state: EditorState): PaginationState {
  const own = paginationKey.getState(state);
  if (own === undefined)
    throw new RangeError("the editor state has no pagination plugin");
  return own;
}

/**
 * After a composition, the pages are brought up to date once the view has stopped composing; a local edit that
 * carries the caret to another page leaves its line where it was. `isRemoteState` says whether a remote change made
 * a state.
 */
export function paginationView(
  view: EditorView,
  options: PaginationOptions,
  isRemoteState: (state: EditorState) => boolean,
): PluginView {
  // a port is called without a receiver: queueMicrotask refuses any other
  const { defer } = options;
  let pages = stateOf(view.state).pagination.pages.length;
  let scroller: Element | null = null;
  const scrollerOf = (): Element => {
    if (
      scroller !== null &&
      scroller.isConnected &&
      scroller.contains(view.dom)
    )
      return scroller;
    const found = ownScroller(view, options.scroller);
    if (view.dom.isConnected) scroller = found;
    return found;
  };
  const keepCaret = createCaretKeeper(view, scrollerOf, isRemoteState);
  const behind = behindDrawer(view, {
    defer,
    whenIdle: options.whenIdle,
    own: () => stateOf(view.state),
    scroller: scrollerOf,
  });
  let scheduled = false;
  const isWaiting = () => !view.composing && stateOf(view.state).frozen;
  const resume = () => {
    if (scheduled || !isWaiting()) return;
    scheduled = true;
    defer(() => {
      scheduled = false;
      if (view.isDestroyed || !isWaiting()) return;
      view.dispatch(
        setPagination(view.state.tr, { repaginate: true }).setMeta(
          "addToHistory",
          false,
        ),
      );
    });
  };
  view.dom.addEventListener("compositionend", resume);
  options.onPages?.(pages);
  return {
    update(_, prev) {
      behind.update();
      resume();
      keepCaret.update(prev);
      const count = stateOf(view.state).pagination.pages.length;
      if (count === pages) return;
      pages = count;
      options.onPages?.(count);
    },
    destroy() {
      view.dom.removeEventListener("compositionend", resume);
      keepCaret.destroy();
      behind.destroy();
    },
  };
}
