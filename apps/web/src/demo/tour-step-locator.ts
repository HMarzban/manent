// Deterministic target locator and cue resolver for all 93 Tour checks.
// Reads typed `step.cue` and `step.focus` directly without importing editor internals.
import type { TourStep, TourStepCue, TourStepFocus } from "@manent/demo";
import { SHOWCASE_WORDS } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import { editorDemoPort } from "../editor-host/demo-port.ts";
import {
  escapeCss,
  firstVisibleElement,
  isElementVisible,
  prefersReducedMotion,
} from "./dom-utils.ts";

interface TourResolvedCue {
  readonly kind: TourStepCue;
  readonly label: string;
}

export interface TourResolvedTarget {
  readonly element: Element;
  readonly ringElement: Element;
  readonly pinpointed: boolean;
  readonly exactMatch: boolean;
  readonly cue: TourResolvedCue;
}

const BLOCK_SEL =
  'p.el:not(.el-hidden), .el:not(.el-hidden), [data-id]:not(.el-hidden), [data-block-id]:not(.el-hidden), [data-rundown-row], [data-type="ink_line"], p, h1, h2, h3, [role="row"]';

type SpotlightWords = UiWordTables["showcase"]["spotlight"];

function cueLabelOf(kind: TourStepCue, spotlight: SpotlightWords): string {
  switch (kind) {
    case "caret":
      return spotlight.putCaret;
    case "type":
      return spotlight.typeHere;
    case "click":
      return spotlight.clickHere;
    case "toggle":
      return spotlight.toggleHere;
    case "look":
      return spotlight.lookHere;
  }
}

type El = HTMLElement;
const qAll = (r: ParentNode, s: string) => [...r.querySelectorAll<El>(s)];
const norm = (s: string | null | undefined) =>
  (s ?? "").replaceAll(/\s+/g, " ").trim();
const isType = (el: Element, t: string) =>
  el.getAttribute("data-type") === t || el.classList.contains(`el-${t}`);
const isScene = (el: Element) =>
  el.hasAttribute("data-scene") ||
  isType(el, "scene_heading") ||
  isType(el, "slug");
const boxOf = (el: Element) => {
  const r = el.getBoundingClientRect?.();
  return r && (r.width > 0 || r.height > 0) ? r : null;
};
function inBand(el: Element, t: number, b: number, vw = 0): boolean {
  const r = boxOf(el);
  if (!r || r.bottom <= t || r.top >= b) return false;
  return !vw || (r.right > 0 && r.left < vw);
}
const firstFilled = (ls: readonly El[]) =>
  ls.find((b) => norm(b.textContent) !== "") ?? ls[0] ?? null;

/** Resolves the directional spotlight cue from `step.cue` or a target-based default. */
export function classifyTourStepCue(
  step: TourStep,
  spotlight: SpotlightWords = SHOWCASE_WORDS.spotlight,
): TourResolvedCue {
  const h = step.highlight;
  let kind: TourStepCue = step.cue ?? "click";
  if (step.cue === undefined) {
    if (h.startsWith("readout:") || h.startsWith("status:")) kind = "look";
    else if (h.endsWith("_switch") || h.endsWith("_toggle")) kind = "toggle";
    else if (h === "page") kind = "type";
  }
  return { kind, label: cueLabelOf(kind, spotlight) };
}

function findByText(blocks: readonly HTMLElement[], needle: string) {
  const w = norm(needle);
  if (!w) return null;
  const low = w.toLowerCase();
  const ts = blocks.map((b) => norm(b.textContent));
  const i =
    ts.indexOf(w) + 1 ||
    ts.findIndex((t) => t.toLowerCase() === low) + 1 ||
    ts.findIndex((t) => t.includes(w)) + 1 ||
    ts.findIndex((t) => t.toLowerCase().includes(low)) + 1;
  return blocks[i - 1] ?? null;
}

function findScene(root: Element, blocks: readonly HTMLElement[], s: string) {
  const up = s.toUpperCase();
  const attr = qAll(root, "[data-scene]").find(
    (e) => isElementVisible(e) && norm(e.dataset.scene).toUpperCase() === up,
  );
  if (attr) return attr;
  const idx = /^\d+$/.test(s) ? blocks.filter(isScene)[Number(s) - 1] : null;
  return idx ?? findByText(blocks, `Scene ${s}`);
}

function findSpeech(blocks: readonly HTMLElement[], char: string, bt?: string) {
  const up = norm(char).toUpperCase();
  const i = blocks.findIndex((b) => {
    const t = norm(b.textContent).toUpperCase();
    return t === up || t.startsWith(`${up} (`);
  });
  if (i === -1) return null;
  const next = blocks.slice(i + 1).find((n) => !isType(n, "parenthetical"));
  const ok =
    next &&
    (isType(next, bt ?? "dialogue") ||
      (!next.hasAttribute("data-type") && norm(next.textContent) !== ""));
  return ok ? next : blocks[i]!;
}

function findFallback(root: Element, blocks: readonly HTMLElement[]) {
  const sel = window.getSelection?.()?.anchorNode;
  const a = sel instanceof Element ? sel : sel?.parentElement;
  for (const n of [a, document.activeElement]) {
    if (!(n instanceof Element) || !root.contains(n)) continue;
    const hit = n.closest<HTMLElement>(BLOCK_SEL);
    if (hit && blocks.includes(hit)) return hit;
  }
  const sr = boxOf(root);
  const top = sr ? Math.max(0, sr.top) : 0;
  const bot = sr ? Math.min(window.innerHeight, sr.bottom) : window.innerHeight;
  const vis = blocks.filter((b) => inBand(b, top, bot, window.innerWidth));
  return firstFilled(vis.length > 0 ? vis : blocks);
}

function resolveFocus(
  root: Element,
  blocks: readonly El[],
  f: TourStepFocus,
  docId?: string | null,
) {
  let scoped = blocks;
  let sheet: El | null = null;
  if (f.page !== undefined) {
    const sel = `.mn-sheet[data-page="${f.page - 1}"], [data-page="${f.page}"]:not(.mn-sheet)`;
    const el = root.querySelector<El>(sel);
    sheet = el && isElementVisible(el) ? el : null;
    if (root.querySelector("[data-page]") !== null && !sheet) return null;
    if (sheet) {
      const s = sheet;
      const own = blocks.filter((b) => s.contains(b));
      const sr = own.length ? null : boxOf(s);
      scoped = own.length ? own : [];
      if (sr)
        scoped = blocks.filter((b) => inBand(b, sr.top + 4, sr.bottom - 4));
    }
  }
  const sceneEl = f.scene ? findScene(root, blocks, f.scene) : null;
  const at = sceneEl ? blocks.indexOf(sceneEl) : -1;
  const end = at === -1 ? -1 : blocks.findIndex((b, i) => i > at && isScene(b));
  const slice = at === -1 ? [] : blocks.slice(at, end === -1 ? undefined : end);
  const inScene = f.scene ? slice : scoped;
  const typed = (ls: readonly El[]) =>
    f.blockType ? ls.filter((b) => isType(b, f.blockType!)) : ls;

  let hit: El | null = null;
  if (f.text)
    hit =
      findByText(typed(inScene), f.text) ??
      findByText(typed(scoped), f.text) ??
      (f.blockType ? findByText(scoped, f.text) : null);
  else if (f.character) hit = findSpeech(inScene, f.character, f.blockType);
  else if (f.scene) hit = (f.blockType ? typed(inScene)[0] : null) ?? sceneEl;
  else if (f.blockType) hit = findFallback(root, typed(scoped));
  else if (f.page) hit = firstFilled(scoped) ?? sheet;
  if (hit) return hit;

  const port = docId ? editorDemoPort(docId) : null;
  const scene = f.scene && /^\d+$/.test(f.scene) ? Number(f.scene) : undefined;
  if (port && (f.text || f.character || scene || f.blockType)) {
    const found = port.findBlock({
      includes: f.text ?? "",
      blockType: f.blockType ?? (f.character ? "dialogue" : undefined),
      afterCharacter: f.character,
      sceneNumber: scene,
    });
    const id = found ? escapeCss(found.blockId) : "";
    const sel = `[data-id="${id}"]:not(.el-hidden), [data-block-id="${id}"]:not(.el-hidden)`;
    const el = id ? root.querySelector<El>(sel) : null;
    if (
      el &&
      isElementVisible(el) &&
      (!sheet || f.scene || scoped.includes(el))
    )
      return el;
  }
  if (sheet && f.scene && !f.text && !f.character)
    return firstFilled(scoped) ?? sheet;
  return null;
}

/** Resolves a `TourStep` synchronously to its exact target element and spotlight cue. */
export function resolveTourStepTarget(
  step: TourStep,
  options?: {
    readonly docId?: string | null;
    readonly spotlight?: SpotlightWords;
  },
): TourResolvedTarget | null {
  if (typeof document === "undefined") return null;
  const cue = classifyTourStepCue(step, options?.spotlight);
  const nodes = qAll(document, `[data-tour="${escapeCss(step.highlight)}"]`);
  const visibleNodes = nodes.filter((el) => isElementVisible(el) && boxOf(el));
  const inViewNodes =
    visibleNodes.length > 1
      ? visibleNodes.filter((el) =>
          inBand(el, 0, window.innerHeight, window.innerWidth),
        )
      : visibleNodes;
  const centerY = window.innerHeight / 2;
  const ring =
    (inViewNodes.length > 1
      ? inViewNodes.reduce((best, el) => {
          const rb = boxOf(best);
          const re = boxOf(el);
          if (!rb || !re) return best;
          return Math.abs((re.top + re.bottom) / 2 - centerY) <
            Math.abs((rb.top + rb.bottom) / 2 - centerY)
            ? el
            : best;
        })
      : (inViewNodes[0] ?? visibleNodes[0])) ?? firstVisibleElement(nodes);
  const out = (el: Element, host: Element, pin: boolean, exact: boolean) => ({
    element: el,
    ringElement: host,
    pinpointed: pin,
    exactMatch: exact,
    cue,
  });
  if (step.highlight !== "page")
    return ring ? out(ring, ring, false, true) : null;
  const page = document.querySelector('[data-region="page"]');
  const root = ring?.closest('[data-region="page"]') ?? page ?? ring;
  if (!root) return null;
  const raw = qAll(root, BLOCK_SEL).filter(isElementVisible);
  const set = new Set(raw);
  const blocks = raw.filter(
    (el) => !qAll(el, BLOCK_SEL).some((c) => c !== el && set.has(c)),
  );
  const exact = step.focus
    ? resolveFocus(root, blocks, step.focus, options?.docId)
    : null;
  const fb = exact ? null : findFallback(root, blocks);
  const host = ring ?? root;
  return out(exact ?? fb ?? host, host, Boolean(exact ?? fb), exact !== null);
}

/** Brings an off-viewport or virtualised page/block into view via `editorDemoPort`. */
export async function bringTourStepTargetIntoView(
  step: TourStep,
  docId: string | null,
  signal?: AbortSignal,
  spotlight?: SpotlightWords,
): Promise<TourResolvedTarget | null> {
  const init = resolveTourStepTarget(step, { docId, spotlight });
  if (signal?.aborted) return null;
  const page = step.focus?.page;
  if (step.highlight !== "page" || !docId || !page || init?.exactMatch)
    return init;
  await editorDemoPort(docId)?.scrollToPage(page);
  return signal?.aborted
    ? null
    : resolveTourStepTarget(step, { docId, spotlight });
}

/** Scrolls `element` smoothly to vertical centre of the viewport. */
export function scrollTargetToCenter(
  element: Element,
  options?: { readonly force?: boolean },
): boolean {
  const r = boxOf(element);
  if (!r) return false;
  const { innerWidth: vw, innerHeight: vh } = window;
  const inView =
    r.top >= 72 && r.bottom <= vh - 48 && r.left >= 0 && r.right <= vw;
  if (!options?.force && inView) return true;
  const behavior = prefersReducedMotion() ? "auto" : "smooth";
  const scroller = element.closest<HTMLElement>('[data-region="page"]');
  if (
    scroller &&
    scroller.scrollHeight > scroller.clientHeight &&
    typeof scroller.scrollTo === "function"
  ) {
    const sr = boxOf(scroller);
    if (sr) {
      const targetTop = Math.max(
        0,
        scroller.scrollTop + (r.top - sr.top) - (sr.height - r.height) / 2,
      );
      // Use instant scroll for large multi-page jumps so virtualised layout and Firefox smooth-scroll never stall off-target.
      const jumpBehavior =
        Math.abs(targetTop - scroller.scrollTop) > sr.height * 1.5
          ? "auto"
          : behavior;
      scroller.scrollTo({ top: targetTop, behavior: jumpBehavior });
      return true;
    }
  }
  try {
    element.scrollIntoView?.({ block: "center", inline: "nearest", behavior });
  } catch {
    element.scrollIntoView?.();
  }
  return true;
}
