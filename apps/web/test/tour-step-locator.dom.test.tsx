import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import { TOUR } from "@manent/demo";
import type { TourStep, TourStepCue } from "@manent/demo";
import { SHOWCASE_WORDS } from "@manent/ui";
import {
  bringTourStepTargetIntoView,
  classifyTourStepCue,
  resolveTourStepTarget,
  scrollTargetToCenter,
} from "../src/demo/tour-step-locator.ts";
import { registerEditorDemoPort } from "../src/editor-host/demo-port.ts";
import type { EditorDemoPort } from "../src/editor-host/demo-port.ts";

withDom();
afterEach(() => document.body.replaceChildren());

type Rect = { left: number; top: number; width: number; height: number };
type BlockExtra = { scene?: string; omitted?: boolean; rect?: Rect };

const scenarioOf = (id: string) => {
  const s = TOUR.scenarios.find((item) => item.id === id);
  if (!s) throw new Error(`missing scenario ${id}`);
  return s;
};
const stepOf = (id: string, i: number) => scenarioOf(id).steps[i]!;
const targetOf = (id: string, i: number, docId?: string) =>
  resolveTourStepTarget(stepOf(id, i), docId ? { docId } : undefined);
const hitStep = (id: string, i: number, docId?: string) =>
  targetOf(id, i, docId)?.element;
const exactOf = (id: string, i: number, docId?: string) =>
  targetOf(id, i, docId)?.exactMatch;

const noop = () => {};
function setReducedMotion(reduced: boolean): void {
  window.matchMedia = ((media: string) => ({
    matches: reduced && media.includes("prefers-reduced-motion"),
    media,
    onchange: null,
    addListener: noop,
    removeListener: noop,
    addEventListener: noop,
    removeEventListener: noop,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}

function mockRect(el: Element, r: Rect): void {
  const box = { ...r, right: r.left + r.width, bottom: r.top + r.height };
  Object.defineProperty(el, "getBoundingClientRect", {
    configurable: true,
    value: () => ({ ...box, x: r.left, y: r.top, toJSON: () => ({}) }),
  });
}

function createPageHost(reset = false) {
  if (reset) document.body.replaceChildren();
  const region = document.createElement("div");
  region.setAttribute("data-region", "page");
  const page = document.createElement("div");
  page.setAttribute("data-tour", "page");
  region.append(page);
  document.body.append(region);
  return { region, page };
}

function addSheet(parent: Element, zeroBasedPage: number, top: number) {
  const sheet = document.createElement("div");
  sheet.className = "mn-sheet";
  sheet.setAttribute("data-page", String(zeroBasedPage));
  mockRect(sheet, { left: 100, top, width: 600, height: 800 });
  parent.append(sheet);
  return sheet;
}

function addBlock(
  parent: Element,
  id: string,
  type: string,
  text: string,
  extra?: BlockExtra | number,
) {
  const p = document.createElement("p");
  p.className = `el el-${type}`;
  p.setAttribute("data-id", id);
  p.setAttribute("data-type", type);
  const ex =
    typeof extra === "number"
      ? { rect: { left: 200, top: extra, width: 320, height: 22 } }
      : extra;
  if (ex?.scene) p.setAttribute("data-scene", ex.scene);
  if (ex?.omitted) p.setAttribute("data-omitted", "");
  p.textContent = text;
  if (ex?.rect) mockRect(p, ex.rect);
  parent.append(p);
  return p;
}

function registerStubPort(docId: string, over: Partial<EditorDemoPort>) {
  return registerEditorDemoPort({
    docId,
    findBlock: () => null,
    placeCaret: () => ({ x: 100, y: 120 }),
    selectText: () => null,
    insertBlockAfter: () => null,
    insertText: () => true,
    deleteBack: () => true,
    replaceRange: () => true,
    acceptAutocomplete: () => true,
    scrollToPage: async () => true,
    beginEditFence: () => ({ docId, blocks: new Map() }),
    revertEditFence: () => {},
    ...over,
  });
}

function withPort<T>(id: string, over: Partial<EditorDemoPort>, fn: () => T) {
  const unreg = registerStubPort(id, over);
  try {
    return fn();
  } finally {
    unreg();
  }
}

test("write-game-script Picture 5 pinpoints PIKE: FLAT · CAL: STUNG via typed focus/cue and classifies Element readout as Look here", () => {
  const { page } = createPageHost();
  addBlock(page, "b-slug", "scene_heading", "EXT. PIER HEAD - DUSK");
  addBlock(page, "b-char", "character", "PIKE");
  const emote = addBlock(page, "b-emote", "emote", "PIKE: FLAT · CAL: STUNG");
  addBlock(page, "b-dlg", "dialogue", "Twelve on foot from the ferry slip.");
  const readout = document.createElement("span");
  readout.setAttribute("data-tour", "readout:element");
  mockRect(readout, { left: 24, top: 760, width: 120, height: 22 });
  document.body.append(readout);

  const W = SHOWCASE_WORDS.spotlight;
  const [step1, step2] = scenarioOf("write-game-script").steps;
  expect(step1?.focus).toEqual({ text: "PIKE: FLAT · CAL: STUNG" });
  expect(step1?.cue).toBe("caret");
  const r1 = resolveTourStepTarget(step1!);
  expect(r1?.element).toBe(emote);
  expect(r1?.ringElement).toBe(page);
  expect([r1?.pinpointed, r1?.exactMatch]).toEqual([true, true]);
  expect(r1?.cue).toEqual({ kind: "caret", label: W.putCaret });

  const r2 = resolveTourStepTarget(step2!);
  expect(r2?.element).toBe(readout);
  expect(r2?.ringElement).toBe(readout);
  expect(r2?.pinpointed).toBe(false);
  expect(r2?.cue).toEqual({ kind: "look", label: W.lookHere });
});

test("classifyTourStepCue resolves explicit cues, target defaults, and every step across all 93 scenarios", () => {
  const W = SHOWCASE_WORDS.spotlight;
  const toggleStep = { text: "Switch Cards on.", highlight: "cards_switch" };
  const checks: [TourStep, TourStepCue, string][] = [
    [stepOf("write-game-script", 0), "caret", W.putCaret],
    [stepOf("production-recall", 0), "type", W.typeHere],
    [stepOf("write-true-pages", 1), "type", W.typeHere],
    [toggleStep, "toggle", W.toggleHere],
    [stepOf("broadcast-mos-bridge", 1), "toggle", W.toggleHere],
    [stepOf("long-book", 0), "look", W.lookHere],
    [stepOf("long-book", 1), "look", W.lookHere],
    [stepOf("together-private", 0), "look", W.lookHere],
    [stepOf("together-cursors", 0), "caret", W.putCaret],
    [stepOf("together-cursors", 1), "look", W.lookHere],
    [stepOf("write-numbers", 0), "click", W.clickHere],
    [stepOf("offline-write", 0), "click", W.clickHere],
  ];
  for (const [step, kind, label] of checks)
    expect(classifyTourStepCue(step)).toEqual({ kind, label });
  const allowed = new Set<string>(checks.map(([, , label]) => label));
  expect(allowed.size).toBe(5);
  for (const s of TOUR.scenarios)
    for (const step of s.steps)
      expect(allowed.has(classifyTourStepCue(step).label)).toBe(true);
});

test("typed focus resolves real scenario targets across text, Ink, pages, scenes, speeches, block types, and open-canvas fallback", () => {
  const { page } = createPageHost();
  const blk = (
    id: string,
    type: string,
    text: string,
    ex?: BlockExtra | number,
  ) => addBlock(page, id, type, text, ex);

  blk("b-s4", "scene_heading", "INT. HARBOUR CAFE - DAY", { scene: "4" });
  const marg = blk("b-marg", "dialogue", "Tell Marguerita the ferry leaves.");
  for (const step of scenarioOf("write-names").steps)
    expect(resolveTourStepTarget(step)?.element).toBe(marg);

  blk("b-ink-1", "ink_line", "=== harbour ===");
  const inkFour = blk("b-ink-24", "ink_line", "Four hours of turning.");
  const inkDark = blk("b-ink-56", "ink_line", "  -> dark");
  expect(hitStep("write-ink-play", 2)).toBe(inkFour);
  expect(hitStep("write-ink-problem", 1)).toBe(inkDark);

  addSheet(page, 0, 0);
  addSheet(page, 17, 1000);
  blk("b-p1-c", "character", "MRS. ADEYEMI", 120);
  blk("b-p1-d", "dialogue", "Earlier speech.", 145);
  blk("b-p18-c", "character", "MRS. ADEYEMI", 1120);
  const p18 = blk(
    "b-p18-d",
    "dialogue",
    "Dr. Feld phoned his spare ones.",
    1145,
  );
  expect(hitStep("production-locked-page", 0)).toBe(p18);

  blk("b-sc6", "scene_heading", "INT. WHEELHOUSE - NIGHT", { scene: "6" });
  blk("b-ida6-c", "character", "IDA");
  blk("b-ida6-p", "parenthetical", "(quietly)");
  const ida6 = blk("b-ida6-d", "dialogue", "I'll take her over on one shaft.");
  expect(hitStep("together-present", 1)).toBe(ida6);

  blk("b-sc9", "scene_heading", "EXT. SLIPWAY - DAY", { scene: "9" });
  blk("b-sc9-a", "action", "Rain hits the concrete.");
  const sc9Dlg = blk("b-sc9-d", "dialogue", "We leave at six.");
  expect(hitStep("together-suggest", 1)).toBe(sc9Dlg);

  blk("b-sc10", "scene_heading", "INT. TERMINAL - DAY", { scene: "10" });
  blk("b-ida10-c", "character", "IDA");
  const ida10 = blk("b-ida10-d", "dialogue", "Check the ledger.");
  expect(hitStep("together-cursors", 0)).toBe(ida10);
  expect(hitStep("together-cursors", 1)).toBe(ida10);

  const sc25 = blk("b-sc25", "scene_heading", "OMITTED", {
    scene: "25",
    omitted: true,
  });
  const sc26A = blk("b-sc26a", "scene_heading", "EXT. STAIRWELL - NIGHT", {
    scene: "26A",
  });
  blk("b-body-ch1", "body", "She returned to Chapter One after the storm.");
  const ch1 = blk("b-ch1", "chapter", "Chapter One: The Box Nobody Wanted");
  const lomax = blk(
    "b-lomax",
    "scene_heading",
    "Scene 4: Mrs. Lomax's Spectacles",
  );
  const sc2Box = blk("b-box", "scene_heading", "Scene 2: The Box");
  const carDeck = blk("b-car", "scene_heading", "INT. CAR DECK - NIGHT");
  expect(hitStep("production-omit", 0)).toBe(sc25);
  expect(hitStep("history-who-wrote", 0)).toBe(sc26A);
  expect(hitStep("history-changes-prose", 1)).toBe(ch1);
  expect(hitStep("write-adapt", 1)).toBe(lomax);
  expect(hitStep("write-stage-play", 1)).toBe(sc2Box);
  expect(hitStep("write-game-lines", 0)).toBe(carDeck);
  for (const id of ["write-true-pages", "write-more-contd"])
    expect(hitStep(id, 0)?.getAttribute("data-type")).toBe("dialogue");

  const openCanvas = resolveTourStepTarget({
    text: "Type a line.",
    highlight: "page",
  });
  expect([openCanvas?.pinpointed, openCanvas?.exactMatch]).toEqual([
    true,
    false,
  ]);
  expect(openCanvas?.element).not.toBe(page);
  expect(openCanvas?.element.classList.contains("el")).toBe(true);
});

test("bringTourStepTargetIntoView scrolls virtualised pages without stealing selection", async () => {
  const { page } = createPageHost();
  addSheet(page, 0, 0);
  addBlock(page, "b-p1-decoy", "action", "Fourteen storeys.", 120);
  const scrolled: number[] = [];
  let carets = 0;
  const unreg = registerStubPort("doc-salt", {
    placeCaret: () => {
      carets += 1;
      return { x: 100, y: 120 };
    },
    scrollToPage: async (n) => {
      scrolled.push(n);
      addSheet(page, n - 1, 2000);
      addBlock(page, "b-p31", "dialogue", "We counted fourteen steps.", 2120);
      return true;
    },
  });
  try {
    const step = stepOf("production-recall", 0);
    expect(step.focus).toEqual({ page: 31, text: "fourteen" });
    const res = await bringTourStepTargetIntoView(step, "doc-salt");
    expect(scrolled).toEqual([31]);
    expect(carets).toBe(0);
    expect(res?.exactMatch).toBe(true);
    expect(res?.element.getAttribute("data-id")).toBe("b-p31");
  } finally {
    unreg();
  }
});

test("resolveFocus handles unnumbered scene+page, never leaks Scene 1 on missing scene, and enforces strict page scoping", () => {
  const { page } = createPageHost();
  addSheet(page, 0, 0);
  const sheet12 = addSheet(page, 11, 2000);
  for (let i = 1; i <= 7; i += 1)
    addBlock(page, `b-u-${i}`, "scene_heading", `INT. ROOM ${i} - DAY`, i * 40);
  const sc8 = addBlock(
    page,
    "b-u-8",
    "scene_heading",
    "EXT. PIER - DUSK",
    2120,
  );
  expect(hitStep("history-changes-since", 1)).toBe(sc8);
  sc8.remove();
  expect(hitStep("history-changes-since", 1)).toBe(sheet12);

  const { page: p2 } = createPageHost(true);
  addBlock(p2, "b-s1", "scene_heading", "INT. CAFE - DAY");
  addBlock(p2, "b-s1-c", "character", "IDA");
  addBlock(p2, "b-s1-d", "dialogue", "Morning.");
  const portHit = addBlock(p2, "b-s9-d", "dialogue", "Scene nine line.");
  const rect = { x: 0, y: 0, width: 100, height: 20 };
  expect(exactOf("together-suggest", 1)).toBe(false);
  expect(exactOf("together-cursors", 0)).toBe(false);
  const found = withPort(
    "doc-s9",
    {
      findBlock: (m) =>
        m.sceneNumber === 9 ? { blockId: "b-s9-d", rect } : null,
    },
    () => hitStep("together-suggest", 1, "doc-s9"),
  );
  expect(found).toBe(portHit);

  const { page: p3 } = createPageHost(true);
  addSheet(p3, 0, 0);
  const sheet17 = addSheet(p3, 16, 2000);
  addSheet(p3, 30, 4000);
  addBlock(p3, "b-p1", "action", "Fourteen storeys.", 120);
  expect(hitStep("together-reader", 2)).toBe(sheet17);
  const p31Exact = withPort(
    "doc-p31",
    { findBlock: () => ({ blockId: "b-p1", rect }) },
    () => exactOf("production-recall", 0, "doc-p31"),
  );
  expect(p31Exact).toBe(false);

  const { page: p4 } = createPageHost(true);
  const w1 = document.createElement("div");
  const w17 = document.createElement("div");
  w1.setAttribute("data-page", "1");
  w17.setAttribute("data-page", "17");
  addBlock(w1, "b-w1", "action", "Page one text.");
  const w17Line = addBlock(w17, "b-w17", "action", "Page seventeen change.");
  p4.append(w1, w17);
  expect(hitStep("together-reader", 2)).toBe(w17Line);
});

test("scrollTargetToCenter centres off-screen elements and respects prefers-reduced-motion", () => {
  const el = document.createElement("p");
  mockRect(el, { left: 120, top: 1400, width: 420, height: 24 });
  const calls: ScrollIntoViewOptions[] = [];
  el.scrollIntoView = ((arg?: boolean | ScrollIntoViewOptions) => {
    if (typeof arg === "object" && arg !== null) calls.push(arg);
  }) as Element["scrollIntoView"];
  document.body.append(el);
  const original = window.matchMedia;
  try {
    setReducedMotion(false);
    expect(scrollTargetToCenter(el)).toBe(true);
    setReducedMotion(true);
    expect(scrollTargetToCenter(el, { force: true })).toBe(true);
    expect(calls).toEqual([
      { block: "center", inline: "nearest", behavior: "smooth" },
      { block: "center", inline: "nearest", behavior: "auto" },
    ]);
  } finally {
    window.matchMedia = original;
  }
});

test("resolveTourStepTarget prefers the in-viewport match nearest the vertical centre for repeated markers like page_lock", () => {
  const lock16 = document.createElement("button");
  lock16.dataset.tour = "page_lock";
  mockRect(lock16, { left: 900, top: -480, width: 24, height: 24 });
  const lock17 = document.createElement("button");
  lock17.dataset.tour = "page_lock";
  mockRect(lock17, { left: 900, top: 80, width: 24, height: 24 });
  const lock18 = document.createElement("button");
  lock18.dataset.tour = "page_lock";
  mockRect(lock18, { left: 900, top: 380, width: 24, height: 24 });
  const lock19 = document.createElement("button");
  lock19.dataset.tour = "page_lock";
  mockRect(lock19, { left: 900, top: 1200, width: 24, height: 24 });
  document.body.append(lock16, lock17, lock18, lock19);

  const hit = resolveTourStepTarget(stepOf("production-locked-page", 1));
  expect(hit?.element).toBe(lock18);
  expect(hit?.exactMatch).toBe(true);
});
