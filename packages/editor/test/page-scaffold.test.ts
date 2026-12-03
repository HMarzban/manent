import { withDom } from "@manent/testkit/dom";
import { expect, test } from "bun:test";
import { engineFor, profileFor } from "@manent/pagination";
import {
  createPageScaffold,
  detectEngine,
  faceDescriptors,
  loadScriptFonts,
  scriptFontsReady,
  visibleSheetBoxes,
  visibleSheets,
  withBatchedScaffold,
  zoomBox,
} from "../src/index.ts";
import type { LoadableFace } from "../src/index.ts";
import { headerFooter } from "../src/page/furniture/header-footer.ts";

withDom();

const FACES = faceDescriptors([0x20, 0x7e], [0x100, 0x130]);
const fake = (outcome: "load" | "never" | "reject") => (): LoadableFace => ({
  load: () =>
    outcome === "load"
      ? Promise.resolve()
      : outcome === "reject"
        ? Promise.reject(new Error("x"))
        : new Promise(() => {}),
});
const load = (outcome: "load" | "never" | "reject") =>
  loadScriptFonts({
    fonts: { add() {} },
    makeFace: fake(outcome),
    faces: FACES,
    wait: () => Promise.resolve(),
    waitMs: 5,
  });

test("fonts that load are ready", async () => {
  expect(
    await loadScriptFonts({
      fonts: { add() {} },
      makeFace: fake("load"),
      faces: FACES,
      wait: () => new Promise(() => {}),
    }),
  ).toBe("ready");
});

test("fonts that never load give way after the wait", async () => {
  expect([await load("never"), await load("reject")]).toEqual([
    "fallback",
    "fallback",
  ]);
});

test("zoom sizes the scroll area and scales the page once", () => {
  expect(zoomBox(816, 10560, 150)).toEqual({
    scale: 1.5,
    widthPx: 1224,
    heightPx: 15840,
  });
  expect([
    zoomBox(816, 1000, 10).scale,
    zoomBox(816, 1000, 1000).scale,
  ]).toEqual([0.5, 3]);
});

test("a sheet is drawn for each page in view and one on each side", () => {
  expect(visibleSheets(10, 1056, 24, 0, 800, 1)).toEqual([
    { index: 0, top: 0 },
    { index: 1, top: 1080 },
  ]);
  expect(visibleSheets(10, 1056, 24, 2160, 800, 1).map((s) => s.index)).toEqual(
    [1, 2, 3],
  );
  expect(visibleSheets(10, 1056, 24, 4320, 800, 2).map((s) => s.top)).toEqual([
    1080, 2160, 3240,
  ]); // scroll offsets are scaled, tops are not
});

test("the browser engine is read from the user agent", () => {
  expect(
    [
      "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Macintosh; rv:140.0) Gecko/20100101 Firefox/140.0",
      "Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15",
      "something else",
    ].map(detectEngine),
  ).toEqual(["chromium", "firefox", "webkit", "chromium"]);
});

test("scaffold passes typed furniture options and honors replaces on screen", () => {
  const host = document.createElement("div");
  Object.defineProperty(host, "clientHeight", { value: 900 });
  const profile = profileFor("screenplay")!;
  const scaffold = createPageScaffold({
    place: host,
    profile,
    engine: "chromium",
    furnitureEntries: [
      {
        replaces: ["page_number", "scene_continued_foot"],
        draw(sheet, input) {
          if (input.watermark !== null) {
            const el = sheet.ownerDocument.createElement("div");
            el.className = "mn-watermark";
            el.textContent = input.watermark;
            el.dataset["title"] = input.title ?? "";
            sheet.append(el);
          }
        },
      },
    ],
  });
  expect([
    scaffold.pages.getAttribute("data-hide-page_number"),
    scaffold.pages.getAttribute("data-hide-scene_continued_foot"),
    scaffold.pages.getAttribute("data-hide-more"),
  ]).toEqual(["1", "1", null]);
  scaffold.setFurniture({ title: "Harbour Lights", watermark: "Leo Marsh" });
  const wm = scaffold.pages.querySelector<HTMLElement>(".mn-watermark");
  expect([wm?.textContent, wm?.dataset["title"]]).toEqual([
    "Leo Marsh",
    "Harbour Lights",
  ]);
  scaffold.destroy();
});

test("scaffold draws only visible sheets for its scrollable ancestor instead of a full-height host", () => {
  const scroller = document.createElement("div");
  scroller.style.overflowY = "auto";
  Object.defineProperty(scroller, "clientHeight", {
    value: 900,
    configurable: true,
  });
  let scrollTop = 0;
  Object.defineProperty(scroller, "scrollTop", {
    get: () => scrollTop,
    set: (v: number) => {
      scrollTop = v;
    },
    configurable: true,
  });
  const host = document.createElement("div");
  Object.defineProperty(host, "clientHeight", {
    value: 2_160_000,
    configurable: true,
  });
  scroller.append(host);
  document.body.append(scroller);
  const scaffold = createPageScaffold({
    place: host,
    profile: profileFor("screenplay")!,
    engine: "chromium",
  });
  try {
    scaffold.setPageCount(2_000);
    const drawn = () =>
      [...scaffold.pages.querySelectorAll<HTMLElement>(".mn-sheet")]
        .map((el) => Number(el.dataset["page"]))
        .toSorted((a, b) => a - b);
    expect(drawn()).toEqual([0, 1]);
    scrollTop = 10_800;
    scroller.dispatchEvent(new Event("scroll"));
    expect(drawn()).toEqual([9, 10, 11]);
  } finally {
    scaffold.destroy();
    scroller.remove();
  }
});

test("script fonts are added once per font set and cached once loaded", async () => {
  let added = 0;
  let made = 0;
  const fonts = {
    add() {
      added += 1;
    },
  };
  const makeFace = (): LoadableFace => {
    made += 1;
    return { load: () => Promise.resolve() };
  };
  const first = await loadScriptFonts({
    fonts,
    makeFace,
    faces: FACES,
    wait: () => new Promise(() => {}),
  });
  const second = await loadScriptFonts({
    fonts,
    makeFace,
    faces: FACES,
    wait: () => new Promise(() => {}),
  });
  expect([first, second, scriptFontsReady(fonts), added, made]).toEqual([
    "ready",
    "ready",
    true,
    FACES.length,
    FACES.length,
  ]);
});

test("a batched scaffold draws visible sheets once across initial setup", () => {
  const host = document.createElement("div");
  Object.defineProperty(host, "clientHeight", { value: 900 });
  const profile = profileFor("screenplay")!;
  let draws = 0;
  const scaffold = withBatchedScaffold(host, () => {
    const made = createPageScaffold({
      place: host,
      profile,
      engine: "chromium",
      furnitureEntries: [
        {
          replaces: [],
          draw() {
            draws += 1;
          },
        },
      ],
    });
    made.setPageCount(2);
    made.setPageLabels(["1", "2"]);
    made.applyZoom(110);
    made.setFurniture({ title: "Low Tide" });
    expect(draws).toBe(0);
    return made;
  });
  // 2 visible sheets drawn once each when the batch exits
  expect(draws).toBe(2);
  scaffold.destroy();
});

test("retrying script fonts after a rejection builds a fresh face", async () => {
  let added = 0;
  let made = 0;
  let shouldReject = true;
  const fonts = {
    add() {
      added += 1;
    },
  };
  const makeFace = (): LoadableFace => {
    made += 1;
    const rejectThis = shouldReject;
    return {
      load: () =>
        rejectThis ? Promise.reject(new Error("x")) : Promise.resolve(),
    };
  };
  const first = await loadScriptFonts({
    fonts,
    makeFace,
    faces: FACES,
    wait: () => new Promise(() => {}),
  });
  shouldReject = false;
  const second = await loadScriptFonts({
    fonts,
    makeFace,
    faces: FACES,
    wait: () => new Promise(() => {}),
  });
  // 4 latin faces rejected and were recreated on retry; 4 latin-ext faces stayed cached
  expect([first, second, scriptFontsReady(fonts), added, made]).toEqual([
    "fallback",
    "ready",
    true,
    FACES.length + 4,
    FACES.length + 4,
  ]);
});

test("a batched scaffold destroyed before the batch ends draws no sheets on exit", () => {
  const host = document.createElement("div");
  Object.defineProperty(host, "clientHeight", { value: 900 });
  const profile = profileFor("screenplay")!;
  let draws = 0;
  withBatchedScaffold(host, () => {
    const made = createPageScaffold({
      place: host,
      profile,
      engine: "chromium",
      furnitureEntries: [
        {
          replaces: [],
          draw() {
            draws += 1;
          },
        },
      ],
    });
    made.setPageCount(2);
    made.destroy();
  });
  expect(draws).toBe(0);
});

test("visibleSheetBoxes selects variable-height sheets in view plus neighbours", () => {
  const boxes = [
    { top: 0, height: 1056 },
    { top: 1080, height: 1408 },
    { top: 2512, height: 1056 },
    { top: 3592, height: 1056 },
  ];
  expect(visibleSheetBoxes(boxes, 0, 800, 1)).toEqual([
    { index: 0, top: 0, height: 1056 },
    { index: 1, top: 1080, height: 1408 },
  ]);
  expect(visibleSheetBoxes(boxes, 2600, 800, 1)).toEqual([
    { index: 1, top: 1080, height: 1408 },
    { index: 2, top: 2512, height: 1056 },
    { index: 3, top: 3592, height: 1056 },
  ]);
  expect(
    visibleSheetBoxes(boxes, 1300, 400, 0.5).map((sheet) => sheet.index),
  ).toEqual([1, 2, 3]);
});

test("setPageBoxes places sheets at measured tops and heights, updates zoom height, and resets on null", () => {
  const host = document.createElement("div");
  Object.defineProperty(host, "clientHeight", { value: 900 });
  const scaffold = createPageScaffold({
    place: host,
    profile: profileFor("screenplay")!,
    engine: "chromium",
  });
  try {
    scaffold.setPageCount(3);
    const zoom = host.querySelector<HTMLElement>(".mn-zoom")!;
    expect(zoom.style.height).toBe("3216px");
    scaffold.setPageBoxes([
      { top: 0, height: 1056 },
      { top: 1080, height: 1408 },
      { top: 2512, height: 1056 },
    ]);
    expect(zoom.style.height).toBe("3568px");
    const drawn = () =>
      [...scaffold.pages.querySelectorAll<HTMLElement>(".mn-sheet")]
        .map((sheet) => ({
          page: Number(sheet.dataset["page"]),
          top: sheet.style.top,
          height: sheet.style.height,
        }))
        .toSorted((a, b) => a.page - b.page);
    expect(drawn()).toEqual([
      { page: 0, top: "0px", height: "1056px" },
      { page: 1, top: "1080px", height: "1408px" },
    ]);
    scaffold.setPageBoxes(null);
    expect(zoom.style.height).toBe("3216px");
    expect(drawn()).toEqual([
      { page: 0, top: "0px", height: "" },
      { page: 1, top: "1080px", height: "" },
    ]);
  } finally {
    scaffold.destroy();
  }
});

function headerSlotTexts(header: HTMLElement) {
  return [...header.querySelectorAll<HTMLElement>("span")].map((span) => ({
    text: span.textContent,
    left: span.style.left,
    right: span.style.right,
  }));
}

test("mirrored Engine 3 Book sheets stay flush on screen while keeping recto/verso side markers and swapped running slots", () => {
  const host = document.createElement("div");
  Object.defineProperty(host, "clientHeight", { value: 1800 });
  const profile = engineFor(3)!.profileFor("manuscript", {
    paper: "trade_6x9",
    mirrorMargins: true,
  })!;
  const scaffold = createPageScaffold({
    place: host,
    profile,
    engine: "chromium",
    furnitureEntries: [headerFooter],
  });
  try {
    scaffold.setPageCount(2);
    scaffold.setFurniture({
      title: "The Salt Road",
      sections: ["Chapter One", "Chapter One"],
      header: {
        left: { kind: "verso_title_recto_chapter" },
        center: { kind: "none" },
        right: { kind: "page_number" },
        firstPage: true,
        rule: true,
      },
    });
    const sheets = [
      ...scaffold.pages.querySelectorAll<HTMLElement>(".mn-sheet"),
    ].toSorted((a, b) => Number(a.dataset["page"]) - Number(b.dataset["page"]));
    expect(sheets.map((s) => s.dataset["side"])).toEqual(["recto", "verso"]);

    const rectoHeader = sheets[0]!.querySelector<HTMLElement>(".mn-header")!;
    const versoHeader = sheets[1]!.querySelector<HTMLElement>(".mn-header")!;
    // Both headers align to the single-column screen margin (marginLeftPt) so stacked sheets never zig-zag.
    expect([rectoHeader.style.left, versoHeader.style.left]).toEqual([
      `${profile.geometry.marginLeftPt}pt`,
      `${profile.geometry.marginLeftPt}pt`,
    ]);
    // Outer page-number and title/chapter slots still mirror between recto (page 1) and verso (page 2).
    expect(headerSlotTexts(rectoHeader)).toEqual([
      { text: "Chapter One", left: "0px", right: "" },
      { text: "1", left: "", right: "0px" },
    ]);
    expect(headerSlotTexts(versoHeader)).toEqual([
      { text: "2", left: "0px", right: "" },
      { text: "The Salt Road", left: "", right: "0px" },
    ]);
  } finally {
    scaffold.destroy();
  }
});
