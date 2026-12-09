// The pagination plugin: the engine runs in the state's apply, on the blocks that changed, so pages never wait for the DOM.
import { ENGINE_VERSION, NO_LOCKS, engineFor } from "@manent/pagination";
import type {
  ChangeHint,
  Engine,
  LayoutPatches,
  LockTable,
  PageProfile,
  Pagination,
} from "@manent/pagination";
import { mark } from "@manent/perf";
import { selectAll } from "prosemirror-commands";
import type { Node } from "prosemirror-model";
import { Plugin, PluginKey } from "prosemirror-state";
import type { EditorState, Transaction } from "prosemirror-state";
import type { DecorationSet, EditorView } from "prosemirror-view";
import { keydownWithCodeFallback } from "../keys/code-fallback.ts";
import { MID_BLOCK_BREAKS } from "../page/config.ts";
import type { BrowserEngine, LayoutView } from "../page/config.ts";
import { I18N_REFRESH_META } from "../script-editor/direction.ts";
import type { ScriptDirection } from "../script-editor/direction.ts";
import { keptSections } from "../sections/keep.ts";
import {
  drawRequestOf,
  drawRun,
  drawnDecorations,
  updateDecorations,
} from "./behind.ts";
import type { BehindSection, DrawnDecorations } from "./behind.ts";
import { toIndex, updateIndex } from "./block-index.ts";
import type { BlockIndex } from "./block-index.ts";
import { joinRanges, rangesAfter, sectionBlocks } from "./block-ranges.ts";
import type { BlockRange } from "./block-ranges.ts";
import type { DecorationOptions } from "./decorations.ts";
import type { IsRemote } from "./page-view.ts";
import { paginationView } from "./plugin-view.ts";
import { assertSameEngine, needsFullRun, withPatch } from "./settings-patch.ts";
import type { SettingsPatch } from "./settings-patch.ts";

export interface PaginationSettings {
  /** Its `version` is the profile's `engineVersion`. */
  readonly engine: Engine;
  readonly profile: PageProfile;
  readonly locks: LockTable;
  /** The caller's patches (omitted scenes, derived scene numbers); null by default. */
  readonly layout: LayoutPatches | null;
  /** Script writing direction (`"ltr" | "rtl" | "auto"`); updates decorations without repaginating. */
  readonly direction: ScriptDirection;
}

export interface PaginationState {
  readonly settings: PaginationSettings;
  readonly index: BlockIndex;
  readonly pagination: Pagination;
  readonly decorations: DecorationSet;
  /** A composition is under way: the index and the pages are those from before it. */
  readonly frozen: boolean;
  /** Whether a direction or locale refresh arrived while frozen and must rebuild decorations on thaw. */
  readonly pendingRefresh: boolean;
  /** Engine runs since the state was created. */
  readonly engineRuns: number;
  /** The blocks the transaction that made this state replaced; null when none did, while frozen, and at first. */
  readonly change: ChangeHint | null;
  /**
   * The sections whose decorations are still those drawn for earlier pages, ascending: those an edit moved the pages
   * of that it did not change, that are not shown and that do not hold the selection. The view draws them as they
   * come into view, and the rest while the page is idle.
   */
  readonly behind: readonly BehindSection[];
  /** The blocks of the sections in view or near it, as the view last said. */
  readonly shown: readonly BlockRange[];
}

export const paginationKey: PluginKey<PaginationState> = new PluginKey(
  "pagination",
);

export interface PaginationOptions {
  /** Default: the engine new scripts use. */
  readonly layoutEngine?: Engine;
  readonly profile: PageProfile;
  readonly locks?: LockTable;
  readonly layout?: LayoutPatches | null;
  readonly engine?: BrowserEngine;
  readonly isRemote?: IsRemote;
  /** Runs work after the current update, never inside it. */
  readonly defer: (run: () => void) => void;
  /** Runs work when the page is idle. Without it the sections left behind are drawn only as they come into view. */
  readonly whenIdle?: (run: () => void) => void;
  /** The title of text outside the script font. */
  readonly offFontNote: string;
  /** Live lookup for `offFontNote`, consulted on `i18n_refresh`. */
  readonly getOffFontNote?: () => string;
  /** Initial script writing direction; defaults to `"ltr"`. */
  readonly direction?: ScriptDirection;
  /** Default: the nearest ancestor of the editor that scrolls. Its own scroll anchoring is turned off. */
  readonly scroller?: (view: EditorView) => Element;
  /** Called with the page count when the plugin's view starts and whenever the count changes. */
  readonly onPages?: (count: number) => void;
  /** Default "page". */
  readonly view?: LayoutView;
}

function currentEngine(): Engine {
  const engine = engineFor(ENGINE_VERSION);
  if (engine === null)
    throw new RangeError(`this build carries no engine ${ENGINE_VERSION}`);
  return engine;
}

/** Changes the plugin's settings, or with `repaginate` alone brings the pages up to date after a composition. */
export function setPagination(
  tr: Transaction,
  patch: Partial<PaginationSettings> & { repaginate?: true },
): Transaction {
  return tr.setMeta(paginationKey, patch);
}

function patchOf(tr: Transaction): SettingsPatch | null {
  const patch: SettingsPatch | undefined = tr.getMeta(paginationKey);
  return patch ?? null;
}

function decorated(
  prev: PaginationState | null,
  index: BlockIndex,
  pagination: Pagination,
  change: ChangeHint | null,
  options: DecorationOptions,
  drawn: readonly BlockRange[],
): DrawnDecorations {
  return mark("pagination.decorations", () =>
    updateDecorations(prev, index, pagination, change, options, drawn),
  );
}

const paginateAll = (settings: PaginationSettings, index: BlockIndex) =>
  settings.engine.paginate(index.blocks, settings.profile, settings.locks);

function fullRun(
  prev: PaginationState,
  settings: PaginationSettings,
  state: EditorState,
  options: DecorationOptions,
): PaginationState {
  const { index } = updateIndex(prev.index, state.doc, settings.layout);
  const count = index.blocks.length;
  const pagination = paginateAll(settings, index);
  return {
    settings,
    index,
    pagination,
    ...decorated(null, index, pagination, null, options, []),
    frozen: false,
    pendingRefresh: false,
    engineRuns: prev.engineRuns + 1,
    change: { first: 0, oldEnd: prev.index.blocks.length, newEnd: count },
    shown: prev.shown,
  };
}

/** `kept` names the sections holding the selection in `doc`. */
function incrementalRun(
  prev: PaginationState,
  settings: PaginationSettings,
  doc: Node,
  options: DecorationOptions,
  kept: readonly number[],
  refreshAll = false,
): PaginationState {
  const { index, change } = updateIndex(prev.index, doc, settings.layout);
  if (change === null)
    return refreshAll
      ? {
          ...prev,
          settings,
          index,
          ...decorated(null, index, prev.pagination, null, options, []),
          frozen: false,
          pendingRefresh: false,
          change,
        }
      : {
          ...prev,
          settings,
          index,
          frozen: false,
          pendingRefresh: false,
          change,
        };
  const pagination = mark("pagination.engine", () =>
    settings.engine.repaginate(prev.pagination, index.blocks, change),
  );
  const shown = rangesAfter(prev.shown, change);
  const drawn = joinRanges(shown, sectionBlocks(index, kept));
  const decs = refreshAll
    ? decorated(null, index, pagination, null, options, [])
    : decorated(prev, index, pagination, change, options, drawn);
  return {
    settings,
    index,
    pagination,
    ...decs,
    frozen: false,
    pendingRefresh: false,
    engineRuns: prev.engineRuns + 1,
    change,
    shown,
  };
}

function initialState(
  options: PaginationOptions,
  state: EditorState,
  decorations: DecorationOptions,
): PaginationState {
  const settings: PaginationSettings = {
    engine: options.layoutEngine ?? currentEngine(),
    profile: options.profile,
    locks: options.locks ?? NO_LOCKS,
    layout: options.layout ?? null,
    direction: options.direction ?? "ltr",
  };
  assertSameEngine(settings);
  const index = toIndex(state.doc, settings.layout);
  const pagination = paginateAll(settings, index);
  const opts = { ...decorations, direction: settings.direction };
  return {
    settings,
    index,
    pagination,
    ...decorated(null, index, pagination, null, opts, []),
    frozen: false,
    pendingRefresh: false,
    engineRuns: 0,
    change: null,
    shown: [],
  };
}

/** One hint for two changes in a row: `a` from the old blocks to the middle ones, `b` from those to the new. */
function followedBy(a: ChangeHint | null, b: ChangeHint | null) {
  if (a === null || b === null) return a ?? b;
  const end = Math.max(a.newEnd, b.oldEnd);
  const oldEnd = end - a.newEnd + a.oldEnd;
  const newEnd = end - b.oldEnd + b.newEnd;
  return { first: Math.min(a.first, b.first), oldEnd, newEnd };
}

/**
 * A composition's decorations are in the document before `tr`, and its pages in the one before the composition:
 * when `tr` changes the document, the pages first catch up with the document before it, as the deferred
 * repagination would, so the decorations are moved past this change alone. The change it names covers both runs.
 */
function settledRun(
  prev: PaginationState,
  settings: PaginationSettings,
  state: EditorState,
  tr: Transaction,
  options: DecorationOptions,
  refreshAll = false,
): PaginationState {
  const kept = keptSections(state, 0);
  if (!prev.frozen || !tr.docChanged)
    return incrementalRun(prev, settings, tr.doc, options, kept, refreshAll);
  const caught = incrementalRun(prev, prev.settings, tr.before, options, []);
  const next = incrementalRun(
    caught,
    settings,
    tr.doc,
    options,
    kept,
    refreshAll,
  );
  return { ...next, change: followedBy(caught.change, next.change) };
}

function applyTransaction(
  tr: Transaction,
  prev: PaginationState,
  state: EditorState,
  options: DecorationOptions,
): PaginationState {
  const patch = patchOf(tr);
  const i18nRefresh = tr.getMeta(I18N_REFRESH_META) === true;
  if (patch === null && !tr.docChanged) {
    const opts = { ...options, direction: prev.settings.direction };
    if (i18nRefresh) {
      if (prev.frozen) {
        return prev.pendingRefresh && prev.change === null
          ? prev
          : { ...prev, pendingRefresh: true, change: null };
      }
      return {
        ...prev,
        ...decorated(null, prev.index, prev.pagination, null, opts, []),
        pendingRefresh: false,
        change: null,
      };
    }
    return drawRun(prev, state, drawRequestOf(tr), opts);
  }
  if (patch === null && tr.getMeta("composition") !== undefined)
    return {
      ...prev,
      decorations: prev.decorations.map(tr.mapping, tr.doc),
      frozen: true,
      pendingRefresh: prev.pendingRefresh || i18nRefresh,
      change: null,
    };
  if (patch === null)
    return settledRun(
      prev,
      prev.settings,
      state,
      tr,
      { ...options, direction: prev.settings.direction },
      prev.pendingRefresh || i18nRefresh,
    );
  const settings = withPatch(prev.settings, patch);
  const opts = { ...options, direction: settings.direction };
  if (needsFullRun(prev, patch)) return fullRun(prev, settings, state, opts);
  const dirChanged = settings.direction !== prev.settings.direction;
  if (!tr.docChanged && patch.repaginate !== true) {
    if (prev.frozen) {
      const pendingRefresh = prev.pendingRefresh || dirChanged || i18nRefresh;
      return !dirChanged &&
        pendingRefresh === prev.pendingRefresh &&
        prev.change === null
        ? prev
        : { ...prev, settings, pendingRefresh, change: null };
    }
    if (dirChanged || i18nRefresh) {
      return {
        ...prev,
        settings,
        ...decorated(null, prev.index, prev.pagination, null, opts, []),
        pendingRefresh: false,
        change: null,
      };
    }
  }
  return settledRun(
    prev,
    settings,
    state,
    tr,
    opts,
    prev.pendingRefresh || dirChanged || i18nRefresh,
  );
}

/** Pagination as plugin state: the profile's pages of the document, updated in every transaction that changes it. */
export function paginationPlugin(
  options: PaginationOptions,
): Plugin<PaginationState> {
  const decorations: DecorationOptions = {
    // with no engine named, as for a user agent that names none
    style: MID_BLOCK_BREAKS[options.engine ?? "chromium"],
    view: options.view ?? "page",
    offFontNote: options.offFontNote,
    getOffFontNote: options.getOffFontNote,
  };
  const isRemote = options.isRemote ?? (() => false);
  // the states a remote change made, kept while they are in use
  const remoteStates = new WeakSet<EditorState>();
  const drawn = drawnDecorations();
  return new Plugin<PaginationState>({
    key: paginationKey,
    state: {
      init: (_, state) => initialState(options, state, decorations),
      apply: (tr, prev, _old, state) =>
        applyTransaction(tr, prev, state, decorations),
    },
    appendTransaction: (trs, _old, state) => {
      if (trs.some(isRemote)) remoteStates.add(state);
      return null;
    },
    view: (view) =>
      paginationView(view, options, (state) => remoteStates.has(state)),
    props: {
      decorations: (state) => {
        const own = paginationKey.getState(state);
        return own === undefined ? null : drawn(own, state.doc);
      },
      // WebKit selects nothing when a document's first and last children are breaks that cannot be edited
      handleKeyDown: keydownWithCodeFallback({ "Mod-a": selectAll }),
    },
  });
}
