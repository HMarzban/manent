// Semantic DOM target resolution, bounded MutationObserver waits, and prerequisite panel/popover openers for the Live Demo Showcase.
import type { ActionTarget } from "@manent/demo";
import { cellKey } from "../../board/model.ts";
import { commentsActions } from "../../state/comments.store.ts";
import { panelsActions } from "../../state/panels.store.ts";
import { escapeCss, firstVisibleElement } from "../dom-utils.ts";

const DATA_VALUE_ATTR = new RegExp(
  String.raw`\[data-value\s*=\s*['"]([^'"]+)['"]\]`,
);
const DEFAULT_WAIT_MS = 4_000;

const TOUR_ROOT_ALIASES: Readonly<Record<string, string>> = {
  alternates: '[data-tour="alternate.show"]',
  people_list: '[data-demo-target="people-trigger"]',
};

const DEMO_TARGET_FALLBACKS: Readonly<Record<string, string>> = {
  "history-minimap-changed": '[data-history-minimap] [data-changed="true"]',
  "history-mode-side": '[data-mode="side"]',
  "library-folder-scripted":
    '[data-demo-folder-toggle="Scripted"], [data-demo-folder="Scripted"] button',
  "library-folder-features": '[data-demo-folder="Features"]',
  "library-project-lamp-room": '[data-demo-project="The Lamp Room"]',
  "library-search": '[data-search-field="library"]',
};

const TOUR_PANEL_TABS = {
  "tab:scenes": ["left", "scenes"],
  "tab:comments": ["side", "comments"],
  "tab:details": ["side", "details"],
} as const;
const BOOK_LAYOUT_TARGETS = new Set([
  "book-engine-v3",
  "book-trim-55x85",
  "book-trim-6x9",
]);
const COMMENT_POPOVER_TARGETS = new Set([
  "comment-reply-input",
  "comment-submit",
  "comment-resolve",
]);

function queryVisible(
  sel: string,
  root: ParentNode = document,
): HTMLElement | null {
  return firstVisibleElement(root.querySelectorAll<HTMLElement>(sel));
}

function resolveTourSub(host: HTMLElement, sub: string): HTMLElement | null {
  const direct = queryVisible(sub, host);
  if (direct !== null) return direct;
  const val = DATA_VALUE_ATTR.exec(sub)?.[1];
  if (val === undefined) return null;
  const byVal = queryVisible(`[value="${escapeCss(val)}"]`, host);
  if (byVal !== null) return byVal;
  const wanted = val.toLowerCase();
  for (const btn of host.querySelectorAll<HTMLElement>("button")) {
    if ((btn.textContent ?? "").trim().toLowerCase() === wanted) return btn;
  }
  return null;
}

function resolveRundownCell(
  rowMatch: string,
  col: "dur" | "prompter" | "segment" | "story",
  preferButton: boolean,
): HTMLElement | null {
  const needle = rowMatch.toLowerCase();
  const sel = '[data-rundown-page] [role="row"], [role="grid"] [role="row"]';
  const cellSel = `[role="gridcell"][data-col-id="${escapeCss(col)}"]`;
  for (const row of document.querySelectorAll<HTMLElement>(sel)) {
    if (!(row.textContent ?? "").toLowerCase().includes(needle)) continue;
    const cell = row.querySelector<HTMLElement>(cellSel);
    if (!cell) continue;
    return preferButton && col === "prompter"
      ? (cell.querySelector<HTMLElement>("button") ?? cell)
      : cell;
  }
  return null;
}

function resolveTourTarget(
  target: Extract<ActionTarget, { readonly kind: "tour" }>,
): HTMLElement | null {
  const aliasSel =
    target.sub === undefined ? TOUR_ROOT_ALIASES[target.id] : undefined;
  const alias = aliasSel ? queryVisible(aliasSel) : null;
  if (alias) return alias;
  const host = queryVisible(`[data-tour="${escapeCss(target.id)}"]`);
  if (!host) return null;

  if (target.id === "details:footnotes") {
    const triggerSel =
      '[data-slot="collapsible-trigger"], button[aria-expanded]';
    if (target.sub === undefined) {
      return host.querySelector<HTMLElement>(triggerSel) ?? host;
    }
    if (target.sub === "button") {
      const items = [...host.querySelectorAll<HTMLElement>("ol li button")];
      const hit =
        items.find((b) => (b.textContent ?? "").includes("Harbour Pilots")) ??
        items[1] ??
        items[0];
      if (hit) return hit;
    }
  }
  if (target.sub !== undefined) return resolveTourSub(host, target.sub);
  const interactive =
    host.getAttribute("role") === "button" ||
    host.tagName === "BUTTON" ||
    host.tagName === "A";
  return target.id.startsWith("library:") && !interactive
    ? (host.querySelector<HTMLElement>('[role="button"], button, a') ?? host)
    : host;
}

/** Resolves a declarative `ActionTarget` to a live DOM element, or null for editor-port targets or absent nodes. */
export function resolveTargetElement(
  target: ActionTarget,
  options?: { readonly forTyping?: boolean },
): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const forTyping = options?.forTyping ?? false;

  switch (target.kind) {
    case "editorBlock":
    case "editorText":
      return null;
    case "tour":
      return resolveTourTarget(target);
    case "demoTarget": {
      const direct = queryVisible(
        `[data-demo-target="${escapeCss(target.id)}"]`,
      );
      if (direct !== null) return direct;
      const fb = DEMO_TARGET_FALLBACKS[target.id];
      return fb !== undefined ? queryVisible(fb) : null;
    }
    case "boardCard":
      return queryVisible(`[data-board-card="${escapeCss(target.cardId)}"]`);
    case "boardCellAdd": {
      const key = cellKey(target.storylineId, target.episodeId);
      const cell = queryVisible(`[data-board-cell="${escapeCss(key)}"]`);
      if (cell === null) return null;
      const input = forTyping
        ? cell.querySelector<HTMLElement>("textarea, input")
        : null;
      return (
        input ?? cell.querySelector<HTMLElement>('[data-tour="board.addCard"]')
      );
    }
    case "rundownCell": {
      const cell = resolveRundownCell(target.rowMatch, target.col, !forTyping);
      if (cell === null) return null;
      return forTyping
        ? (cell.querySelector<HTMLElement>("input, textarea") ?? cell)
        : cell;
    }
    case "gameChoice":
    case "inkChoice": {
      const player =
        target.kind === "gameChoice" ? "game:player" : "ink:player";
      const sel = `[data-tour="${player}"] [data-tour="ink:choices"] button`;
      return document.querySelectorAll<HTMLElement>(sel)[target.index] ?? null;
    }
    case "autocomplete": {
      const wanted = target.label.trim().toLowerCase();
      const sel =
        '[role="listbox"] [role="option"], #mn-complete [role="option"], #mn-complete button';
      for (const opt of document.querySelectorAll<HTMLElement>(sel)) {
        const text = (opt.textContent ?? "").trim().toLowerCase();
        if (text === wanted || text.startsWith(wanted)) return opt;
      }
      return null;
    }
  }
}

/** Resolves a live visible ProseMirror block element by `blockId` for spotlight anchoring. */
export function editorBlockElement(blockId: string): Element | null {
  if (typeof document === "undefined" || blockId === "") return null;
  const esc = escapeCss(blockId);
  return (
    document.querySelector(
      `[data-region="page"] [data-id="${esc}"]:not(.el-hidden)`,
    ) ??
    document.querySelector(`[data-id="${esc}"]:not(.el-hidden)`) ??
    document.querySelector(`[data-block-id="${esc}"]:not(.el-hidden)`)
  );
}

/**
 * Waits for `target` to appear in the DOM via a bounded MutationObserver.
 * Disconnects immediately on match, timeout, or `signal` abort so zero observers ever leak.
 */
export function waitForDomTarget(
  target: ActionTarget,
  timeoutMs: number,
  signal: AbortSignal,
  options?: { readonly forTyping?: boolean },
): Promise<HTMLElement | null> {
  if (signal.aborted || typeof document === "undefined") {
    return Promise.resolve(null);
  }
  const immediate = resolveTargetElement(target, options);
  if (immediate !== null) return Promise.resolve(immediate);

  const limit = timeoutMs > 0 ? timeoutMs : DEFAULT_WAIT_MS;
  return new Promise<HTMLElement | null>((resolve) => {
    let settled = false;
    let observer: MutationObserver | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const finish = (found: HTMLElement | null): void => {
      if (settled) return;
      settled = true;
      observer?.disconnect();
      if (timer !== null) clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      resolve(found);
    };
    const onAbort = (): void => finish(null);
    signal.addEventListener("abort", onAbort, { once: true });
    const check = (): void => {
      const el = signal.aborted ? null : resolveTargetElement(target, options);
      if (signal.aborted || el !== null) finish(el);
    };
    if (typeof MutationObserver === "function" && document.body !== null) {
      observer = new MutationObserver(check);
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
      });
    }
    timer = setTimeout(
      () => finish(resolveTargetElement(target, options)),
      limit,
    );
  });
}

function hasWheelhouse(text: string | null | undefined): boolean {
  return (text ?? "").toLowerCase().includes("wheelhouse");
}

function tryOpenCommentThreadPopover(docId: string): boolean {
  const { items, threads } = commentsActions.get(docId);
  const allItems = Object.values(items);
  let chosen: string | null = null;
  for (const [id, thread] of Object.entries(threads)) {
    if (thread.state.kind !== "open") continue;
    if (allItems.some((i) => i.threadId === id && hasWheelhouse(i.body))) {
      chosen = id;
      break;
    }
    chosen ??= id;
  }
  if (
    chosen &&
    commentsActions.openPopover(docId, { kind: "open_id", id: chosen })
  ) {
    return true;
  }
  const sel = ".mn-thread-row, [role='list'] [role='listitem'] button";
  const rows = [...document.querySelectorAll<HTMLElement>(sel)];
  const row = rows.find((r) => hasWheelhouse(r.textContent)) ?? rows[0];
  if (!row) return false;
  row.click();
  return true;
}

/** Resolves `target`, opening prerequisite panels/popovers when absent before waiting via MutationObserver. */
export async function resolveOrWaitDomTarget(
  target: ActionTarget,
  opts: {
    readonly forTyping: boolean;
    readonly timeoutMs: number;
    readonly signal: AbortSignal;
    readonly commentDocId: string;
    readonly now: () => number;
    readonly sleep: (ms: number, signal: AbortSignal) => Promise<void>;
  },
): Promise<HTMLElement | null> {
  const { forTyping, timeoutMs, signal, commentDocId, now, sleep } = opts;
  let el = resolveTargetElement(target, { forTyping });
  if (el) return el;
  if (target.kind === "tour" && target.id in TOUR_PANEL_TABS) {
    const [side, tab] =
      TOUR_PANEL_TABS[target.id as keyof typeof TOUR_PANEL_TABS];
    panelsActions.open(side, tab);
  } else if (
    target.kind === "demoTarget" &&
    BOOK_LAYOUT_TARGETS.has(target.id)
  ) {
    const btn = resolveTargetElement({ kind: "demoTarget", id: "book-layout" });
    if (btn && btn.getAttribute("aria-expanded") !== "true") btn.click();
  } else if (
    target.kind === "demoTarget" &&
    COMMENT_POPOVER_TARGETS.has(target.id)
  ) {
    if (panelsActions.get().side.tab !== "comments") {
      panelsActions.open("side", "comments");
    }
    if (!tryOpenCommentThreadPopover(commentDocId)) {
      const deadline = now() + timeoutMs;
      while (!signal.aborted && now() < deadline) {
        el = resolveTargetElement(target, { forTyping });
        if (el || tryOpenCommentThreadPopover(commentDocId)) break;
        await sleep(100, signal);
      }
    }
  }
  if (el || signal.aborted) return el;
  return waitForDomTarget(target, timeoutMs, signal, { forTyping });
}
