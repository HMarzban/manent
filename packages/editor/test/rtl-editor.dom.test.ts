import { withDom } from "@manent/testkit/dom";
import { expect, test } from "bun:test";
import { ENGINE_VERSION, engineFor, profileFor } from "@manent/pagination";
import type { BookMatterField, TitlePageField } from "@manent/schema";
import { AllSelection, EditorState } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import {
  findArabicMatches,
  normalizeArabicQuery,
} from "../src/find/arabic-search.ts";
import { findCount, findPlugin } from "../src/find/find-plugin.ts";
import { runFind } from "../src/find/find-commands.ts";
import { FRONT_CSS } from "../src/front-pages/front-css.ts";
import { createFrontPages } from "../src/front-pages/sheets.ts";
import { fallbackLatinKey } from "../src/keys/code-fallback.ts";
import { createPageScaffold } from "../src/page/scaffold.ts";
import { PLAIN_CSS } from "../src/script-editor/plain-css.ts";
import {
  NO_PASTED_TEXT,
  PAGE_CSS,
  REFLOW_CSS,
  createScriptEditor,
  historyKeysPlugin,
  isDriftCandidate,
  paginationKey,
  paginationPlugin,
  setPagination,
  staticBinding,
} from "../src/index.ts";
import type {
  BookMatterWords,
  HistoryPort,
  SettingsReader,
  TitlePageSource,
} from "../src/index.ts";
import { counter, docOf } from "./docs.ts";

withDom();

function fakeReader(values: Record<string, unknown> = {}) {
  const map = new Map<string, unknown>(Object.entries(values));
  const listeners = new Map<string, Set<() => void>>();
  const reader: SettingsReader & { set(key: string, value: unknown): void } = {
    get: (key) => map.get(key),
    subscribe(key, fn) {
      let set = listeners.get(key);
      if (set === undefined) {
        set = new Set();
        listeners.set(key, set);
      }
      set.add(fn);
      return () => set.delete(fn);
    },
    set(key, value) {
      map.set(key, value);
      const subs = listeners.get(key);
      if (subs !== undefined) for (const fn of Array.from(subs)) fn();
    },
  };
  return reader;
}

function mountEditorForTest(
  blocks: readonly string[],
  options: {
    script?: Record<string, unknown>;
    view?: "page" | "reflow";
    words?: { offFontNote: string; placeholder: string };
    defer?: (run: () => void) => void;
  } = {},
) {
  const place = document.body.appendChild(document.createElement("div"));
  const script = fakeReader(options.script);
  const personal = fakeReader();
  const dynamicWords = options.words ?? {
    offFontNote: "Outside font (EN)",
    placeholder: "Write here (EN)",
  };
  const editor = createScriptEditor({
    place,
    binding: staticBinding(docOf([blocks])),
    editable: true,
    personal,
    script,
    layoutEngine: engineFor(ENGINE_VERSION)!,
    facts: { publish() {} },
    outline: { publish() {} },
    guard: { enter() {}, leave() {} },
    words: {
      element: (_f, type) => type,
      placeholder: () => dynamicWords.placeholder,
      picker: "Element",
      get offFontNote() {
        return dynamicWords.offFontNote;
      },
    },
    frames: { request: () => () => {} },
    timers: { now: () => 0, schedule: () => () => {} },
    ports: {
      fonts: {
        add() {},
      },
      makeFace: () => ({
        load: () => Promise.resolve(),
      }),
      wait: () => Promise.resolve(),
      defer: options.defer ?? ((fn) => fn()),
      whenIdle: () => {},
      userAgent: "Chrome/130",
    },
    platform: "mac",
    ids: counter("r"),
    random: () => "r",
    pastedText: NO_PASTED_TEXT,
    onUndoStep() {},
    title: { get: () => "Test Script", subscribe: () => () => {} },
    keys: { resolve: () => null, run: () => false },
    zoom: 100,
    titlePage: null,
    view: options.view ?? "page",
    desk: {
      widthPx: () => 1000,
      paddingPx: () => 40,
      observe: () => () => {},
    },
    extraPlugins: () => [],
  });
  return {
    editor,
    script,
    dynamicWords,
    cleanup() {
      editor.destroy();
      place.remove();
    },
  };
}

test("CSS isolates .mn-pages, .pb, .mn-front and .mn-plain from html[dir=rtl] and restores Arabic shaping", () => {
  expect(PAGE_CSS).toContain("direction: ltr;\n  unicode-bidi: isolate;");
  expect(PAGE_CSS).toContain("padding-right: var(--geo-cell);");
  expect(PAGE_CSS).not.toContain("padding-inline-end: var(--geo-cell);");
  expect(PAGE_CSS).toContain(".mn-page-view p.el:dir(rtl)");
  expect(PAGE_CSS).toContain('"calt" 1');
  expect(PAGE_CSS).toContain(
    '.mn-pages[data-script-dir="rtl"] mn-offfont {\n  text-decoration: none;\n}',
  );
  expect(PAGE_CSS).toContain(":dir(rtl)::first-letter");
  expect(REFLOW_CSS).toContain(
    '.mn-reflow .mn-pages[data-script-dir="rtl"] p.el:not(.dual-l, .dual-r, .el-group)',
  );
  expect(FRONT_CSS).toContain("direction: ltr;\n  unicode-bidi: isolate;");
  expect(PLAIN_CSS).toContain("direction: ltr;\n  unicode-bidi: isolate;");
  expect(PLAIN_CSS).toContain(":lang(fa) .mn-plain");
  expect(PLAIN_CSS).toContain("Vazirmatn Variable");
  expect(PLAIN_CSS).toContain(":lang(ar) .mn-plain");
  expect(PLAIN_CSS).toContain("IBM Plex Sans Arabic");
  expect(PLAIN_CSS).toContain('"calt" 1');
});

test("script.direction syncs data-script-dir, O(1) dir=rtl on .mn-page-view, auto per-block dir, and zero engine runs", () => {
  const ctx = mountEditorForTest(["Hello world", "مرحبا بالعالم"]);
  try {
    const { editor, script } = ctx;
    const pagesEl = editor.scaffold!.pages;
    const initialRuns = paginationKey.getState(editor.view.state)!.engineRuns;

    // Default LTR: zero dir="auto" decorations, no dir="rtl" on view
    expect(pagesEl.dataset["scriptDir"]).toBe("ltr");
    expect(editor.view.dom.getAttribute("dir")).not.toBe("rtl");
    expect(editor.view.dom.querySelectorAll('p.el[dir="auto"]').length).toBe(0);

    // Switch to RTL: O(1) dir="rtl" on .mn-page-view, zero per-block dir="auto", zero repaginations
    script.set("script.direction", "rtl");
    expect(pagesEl.dataset["scriptDir"]).toBe("rtl");
    expect(editor.view.dom.getAttribute("dir")).toBe("rtl");
    expect(editor.view.dom.querySelectorAll('p.el[dir="auto"]').length).toBe(0);
    expect(paginationKey.getState(editor.view.state)!.engineRuns).toBe(
      initialRuns,
    );

    // Switch to Auto: per-block dir="auto", no dir="rtl" on view, zero repaginations
    script.set("script.direction", "auto");
    expect(pagesEl.dataset["scriptDir"]).toBe("auto");
    expect(editor.view.dom.getAttribute("dir")).not.toBe("rtl");
    expect(editor.view.dom.querySelectorAll('p.el[dir="auto"]').length).toBe(2);
    expect(paginationKey.getState(editor.view.state)!.engineRuns).toBe(
      initialRuns,
    );
  } finally {
    ctx.cleanup();
  }
});

test("French U+202F is exempt from mn-offfont and Reflow+RTL omits mn-offfont spans", () => {
  const paged = mountEditorForTest(["Oui\u202f! Bien sûr.", "Oui\u202fعربي"]);
  try {
    const offFonts = [...paged.editor.view.dom.querySelectorAll("mn-offfont")];
    expect(offFonts.map((el) => el.textContent)).toEqual(["عربي"]);
  } finally {
    paged.cleanup();
  }

  const reflowRtl = mountEditorForTest(["مرحبا بالعالم"], {
    script: { "script.direction": "rtl" },
    view: "reflow",
  });
  try {
    expect(
      reflowRtl.editor.view.dom.querySelectorAll("mn-offfont").length,
    ).toBe(0);
  } finally {
    reflowRtl.cleanup();
  }
});

test("isDriftCandidate skips Arabic and Hebrew RTL blocks while keeping Latin blocks eligible", () => {
  const doc = docOf([
    ["Hello world in English.", "يدخل سالم إلى الغرفة.", "שלום עולם"],
  ]);
  const section = doc.child(0);
  expect(isDriftCandidate(section.child(0), [])).toBe(true);
  expect(isDriftCandidate(section.child(1), [])).toBe(false);
  expect(isDriftCandidate(section.child(2), [])).toBe(false);
});

test("Arabic keyboard layouts trigger Mod-z/Shift-Mod-z/Ctrl-y and Mod-a via event.code fallback", () => {
  const history: HistoryPort & { undos: number; redos: number } = {
    undos: 0,
    redos: 0,
    undo: () => {
      history.undos++;
      return true;
    },
    redo: () => {
      history.redos++;
      return true;
    },
    canUndo: () => true,
    canRedo: () => true,
    closeStep: () => {},
    onStep: () => () => {},
  };
  const macView = new EditorView(document.createElement("div"), {
    state: EditorState.create({
      doc: docOf([["مرحبا"], ["بالعالم"]]),
      plugins: [
        historyKeysPlugin({ history, platform: "mac" }),
        paginationPlugin({
          profile: profileFor("screenplay")!,
          defer: (fn) => fn(),
          offFontNote: "off",
        }),
      ],
    }),
  });
  try {
    // Arabic Cmd+Z (key: "ئ", code: "KeyZ", keyCode: 0)
    macView.dom.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ئ",
        code: "KeyZ",
        keyCode: 0,
        metaKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    // Arabic Cmd+Shift+Z (redo)
    macView.dom.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "~",
        code: "KeyZ",
        keyCode: 0,
        metaKey: true,
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    // Arabic Mod+A (key: "ش", code: "KeyA", keyCode: 0) -> AllSelection
    const isMac = /Mac|iP(hone|[oa]d)/.test(navigator.platform);
    macView.dom.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ش",
        code: "KeyA",
        keyCode: 0,
        metaKey: isMac,
        ctrlKey: !isMac,
        bubbles: true,
        cancelable: true,
      }),
    );
    expect([history.undos, history.redos]).toEqual([1, 1]);
    expect(macView.state.selection).toBeInstanceOf(AllSelection);
  } finally {
    macView.destroy();
  }

  // Arabic PC (101) Shift+KeyZ emits key: "~" with non-zero keyCode (e.g. 192 on Firefox/X11, 90 on Chromium)
  const winHistory: HistoryPort & { undos: number; redos: number } = {
    undos: 0,
    redos: 0,
    undo: () => {
      winHistory.undos++;
      return true;
    },
    redo: () => {
      winHistory.redos++;
      return true;
    },
    canUndo: () => true,
    canRedo: () => true,
    closeStep: () => {},
    onStep: () => () => {},
  };
  const winView = new EditorView(document.createElement("div"), {
    state: EditorState.create({
      doc: docOf([["مرحبا"]]),
      plugins: [
        historyKeysPlugin({ history: winHistory, platform: "windows" }),
      ],
    }),
  });
  try {
    winView.dom.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "~",
        code: "KeyZ",
        keyCode: 192,
        ctrlKey: true,
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(winHistory.redos).toBe(1);
    expect([
      fallbackLatinKey(
        new KeyboardEvent("keydown", {
          key: "~",
          code: "KeyZ",
          keyCode: 90,
          ctrlKey: true,
          shiftKey: true,
        }),
      ),
      fallbackLatinKey(
        new KeyboardEvent("keydown", {
          key: "~",
          code: "KeyZ",
          keyCode: 192,
          metaKey: true,
          shiftKey: true,
        }),
      ),
      fallbackLatinKey(
        new KeyboardEvent("keydown", {
          key: "لا",
          code: "KeyB",
          keyCode: 66,
          ctrlKey: true,
        }),
      ),
      // Latin layouts (AZERTY, QWERTZ, Dvorak) must remain untouched
      fallbackLatinKey(
        new KeyboardEvent("keydown", {
          key: "W",
          code: "KeyZ",
          keyCode: 87,
          metaKey: true,
          shiftKey: true,
        }),
      ),
      fallbackLatinKey(
        new KeyboardEvent("keydown", {
          key: "Y",
          code: "KeyZ",
          keyCode: 89,
          ctrlKey: true,
          shiftKey: true,
        }),
      ),
      fallbackLatinKey(
        new KeyboardEvent("keydown", {
          key: ",",
          code: "KeyM",
          keyCode: 188,
          metaKey: true,
        }),
      ),
    ]).toEqual(["z", "z", "b", null, null, null]);
  } finally {
    winView.destroy();
  }
});

test("Find & Replace normalises Arabic orthographic variants and harakat with exact range replacement", () => {
  const view = new EditorView(document.createElement("div"), {
    state: EditorState.create({
      doc: docOf([["دخل أَحْمَد إلى الْمَدِينَةُ.", "قال إحمد في مكتب CIA."]]),
      plugins: [findPlugin()],
    }),
  });
  try {
    runFind(view, { kind: "find", search: "احمد" });
    expect(findCount(view.state)).toEqual({ count: 2, current: 1 });
    expect(
      view.state.doc.textBetween(
        view.state.selection.from,
        view.state.selection.to,
      ),
    ).toBe("أَحْمَد");

    // Replace all matches cleanly without leaving orphaned harakat
    runFind(view, { kind: "replace_all", text: "سالم" });
    expect(view.state.doc.child(0).child(0).textContent).toBe(
      "دخل سالم إلى الْمَدِينَةُ.",
    );
    expect(view.state.doc.child(0).child(1).textContent).toBe(
      "قال سالم في مكتب CIA.",
    );

    // Ta marbuta + harakat + mixed Latin case-insensitivity
    runFind(view, { kind: "find", search: "المدينة" });
    expect(findCount(view.state)).toEqual({ count: 1, current: 1 });
    expect(
      view.state.doc.textBetween(
        view.state.selection.from,
        view.state.selection.to,
      ),
    ).toBe("الْمَدِينَةُ");

    runFind(view, { kind: "find", search: "مكتب cia" });
    expect(findCount(view.state)).toEqual({ count: 1, current: 1 });
  } finally {
    view.destroy();
  }
});

test("i18n_refresh refreshes plain-DOM placeholder and mn-offfont title in one non-content transaction", () => {
  const ctx = mountEditorForTest(["", "عربي"]);
  try {
    const { editor, dynamicWords } = ctx;
    const runsBefore = paginationKey.getState(editor.view.state)!.engineRuns;
    expect(
      editor.view.dom
        .querySelector(".mn-empty")
        ?.getAttribute("data-placeholder"),
    ).toBe("Write here (EN)");
    expect(
      editor.view.dom.querySelector("mn-offfont")?.getAttribute("title"),
    ).toBe("Outside font (EN)");

    dynamicWords.placeholder = "اكتب هنا";
    dynamicWords.offFontNote = "خارج الخط";
    editor.refreshWords();

    expect(
      editor.view.dom
        .querySelector(".mn-empty")
        ?.getAttribute("data-placeholder"),
    ).toBe("اكتب هنا");
    expect(
      editor.view.dom.querySelector("mn-offfont")?.getAttribute("title"),
    ).toBe("خارج الخط");
    expect(paginationKey.getState(editor.view.state)!.engineRuns).toBe(
      runsBefore,
    );
  } finally {
    ctx.cleanup();
  }
});

test("Arabic Find & Replace preserves exact spans across toLowerCase() code-unit expansions such as Turkish İ", () => {
  const line = "İstanbul أَحْمَد و İzmir كتابِ فارسی و أَحْمَد İ";
  const tailLine = "İstanbul أَحْمَد";
  const view = new EditorView(document.createElement("div"), {
    state: EditorState.create({
      doc: docOf([[line, tailLine]]),
      plugins: [findPlugin()],
    }),
  });
  try {
    // Direct matcher positions: no NaN (even at block end after İ) and exact UTF-16 slices
    const ahmadMatches = findArabicMatches(
      view.state,
      normalizeArabicQuery("احمد"),
      0,
      view.state.doc.content.size,
    );
    expect(
      ahmadMatches.map((m) => [
        m.from,
        m.to,
        view.state.doc.textBetween(m.from, m.to),
      ]),
    ).toEqual([
      [11, 18, "أَحْمَد"],
      [41, 48, "أَحْمَد"],
      [61, 68, "أَحْمَد"],
    ]);

    const bookMatches = findArabicMatches(
      view.state,
      normalizeArabicQuery("كتاب فارسي"),
      0,
      view.state.doc.content.size,
    );
    expect(
      bookMatches.map((m) => [
        m.from,
        m.to,
        view.state.doc.textBetween(m.from, m.to),
      ]),
    ).toEqual([[27, 38, "كتابِ فارسی"]]);

    // Match starting on İ and match ending on İ both resolve exact source spans
    const startWithIMatches = findArabicMatches(
      view.state,
      normalizeArabicQuery("İstanbul احمد"),
      0,
      view.state.doc.content.size,
    );
    expect(
      startWithIMatches.map((m) => [
        m.from,
        m.to,
        view.state.doc.textBetween(m.from, m.to),
      ]),
    ).toEqual([
      [2, 18, "İstanbul أَحْمَد"],
      [52, 68, "İstanbul أَحْمَد"],
    ]);

    const endWithIMatches = findArabicMatches(
      view.state,
      normalizeArabicQuery("احمد İ"),
      0,
      view.state.doc.content.size,
    );
    expect(
      endWithIMatches.map((m) => [
        m.from,
        m.to,
        view.state.doc.textBetween(m.from, m.to),
      ]),
    ).toEqual([[41, 50, "أَحْمَد İ"]]);

    // Replace All replaces all three Arabic occurrences cleanly without shifting around İ
    runFind(view, { kind: "find", search: "احمد" });
    expect(findCount(view.state)).toEqual({ count: 3, current: 1 });
    expect(
      view.state.doc.textBetween(
        view.state.selection.from,
        view.state.selection.to,
      ),
    ).toBe("أَحْمَد");

    runFind(view, { kind: "replace_all", text: "سالم" });
    expect(view.state.doc.child(0).child(0).textContent).toBe(
      "İstanbul سالم و İzmir كتابِ فارسی و سالم İ",
    );
    expect(view.state.doc.child(0).child(1).textContent).toBe("İstanbul سالم");
  } finally {
    view.destroy();
  }
});

test("mid-IME script.direction patch and i18n_refresh stay frozen and refresh all blocks on thaw", () => {
  const deferred: (() => void)[] = [];
  const ctx = mountEditorForTest(["Hello world", "عربي"], {
    defer: (run) => deferred.push(run),
  });
  try {
    const { editor, script, dynamicWords } = ctx;
    const runsBefore = paginationKey.getState(editor.view.state)!.engineRuns;

    // Enter IME composition freeze on block 0 (leaving block 1 untouched)
    editor.view.dispatch(
      editor.view.state.tr.insertText("!", 7).setMeta("composition", 1),
    );
    expect(paginationKey.getState(editor.view.state)!.frozen).toBe(true);
    expect(paginationKey.getState(editor.view.state)!.engineRuns).toBe(
      runsBefore,
    );

    // Direction patch and i18n_refresh mid-composition must NOT unfreeze or repaginate
    script.set("script.direction", "auto");
    dynamicWords.offFontNote = "خارج الخط";
    editor.refreshWords();

    const duringIme = paginationKey.getState(editor.view.state)!;
    expect(duringIme.frozen).toBe(true);
    expect(duringIme.settings.direction).toBe("auto");
    expect(duringIme.engineRuns).toBe(runsBefore);
    expect(editor.view.dom.querySelectorAll('p.el[dir="auto"]').length).toBe(0);
    expect(
      editor.view.dom.querySelector("mn-offfont")?.getAttribute("title"),
    ).toBe("Outside font (EN)");

    // Thaw via explicit repaginate: unfreezes and refreshes decorations on BOTH blocks (including untouched block 1)
    editor.view.dispatch(
      setPagination(editor.view.state.tr, { repaginate: true }),
    );
    const thawed = paginationKey.getState(editor.view.state)!;
    expect(thawed.frozen).toBe(false);
    expect(thawed.settings.direction).toBe("auto");
    expect(editor.view.dom.querySelectorAll('p.el[dir="auto"]').length).toBe(2);
    expect(
      editor.view.dom.querySelector("mn-offfont")?.getAttribute("title"),
    ).toBe("خارج الخط");

    // i18n_refresh alone while frozen is NOT dropped and refreshes untouched blocks on thaw
    const runsAfterFirstThaw = paginationKey.getState(
      editor.view.state,
    )!.engineRuns;
    editor.view.dispatch(
      editor.view.state.tr.insertText("?", 8).setMeta("composition", 2),
    );
    dynamicWords.offFontNote = "خارج از قلم";
    editor.refreshWords();
    expect(paginationKey.getState(editor.view.state)!.frozen).toBe(true);
    expect(paginationKey.getState(editor.view.state)!.pendingRefresh).toBe(
      true,
    );
    expect(paginationKey.getState(editor.view.state)!.engineRuns).toBe(
      runsAfterFirstThaw,
    );
    expect(
      editor.view.dom.querySelector("mn-offfont")?.getAttribute("title"),
    ).toBe("خارج الخط");

    editor.view.dispatch(
      setPagination(editor.view.state.tr, { repaginate: true }),
    );
    expect(paginationKey.getState(editor.view.state)!.frozen).toBe(false);
    expect(paginationKey.getState(editor.view.state)!.pendingRefresh).toBe(
      false,
    );
    expect(
      editor.view.dom.querySelector("mn-offfont")?.getAttribute("title"),
    ).toBe("خارج از قلم");
  } finally {
    ctx.cleanup();
  }
});

test("front-pages Title Page and Book Front Sheet refresh localised labels live on refreshWords", () => {
  const EN_TP: Readonly<Record<TitlePageField, string>> = {
    title: "Title",
    credit: "Credit",
    authors: "Authors",
    source: "Source",
    contact: "Contact",
    draft: "Draft",
    cast: "Cast of characters",
    setting: "Setting",
    summary: "Summary",
  };
  const FA_TP: Readonly<Record<TitlePageField, string>> = {
    title: "عنوان",
    credit: "نویسندگی",
    authors: "نویسندگان",
    source: "برگرفته از",
    contact: "تماس",
    draft: "پیش‌نویس",
    cast: "فهرست شخصیت‌ها",
    setting: "زمان و مکان",
    summary: "خلاصه",
  };
  const EN_MATTER: BookMatterWords = {
    subtitle: "Subtitle",
    isbn: "ISBN",
    copyright: "Copyright",
    dedication: "Dedication",
    acknowledgments: "Acknowledgements",
    aboutAuthor: "About the author",
    addCover: "Add cover image",
    replaceCover: "Replace cover",
    removeCover: "Remove cover",
    addMatter: (label) => `+ ${label}`,
  };
  const FA_MATTER: BookMatterWords = {
    subtitle: "زیرعنوان",
    isbn: "شابک",
    copyright: "حق نشر",
    dedication: "تقدیم",
    acknowledgments: "سپاس‌گزاری",
    aboutAuthor: "دربارهٔ نویسنده",
    addCover: "افزودن تصویر جلد",
    replaceCover: "جایگزینی جلد",
    removeCover: "حذف جلد",
    addMatter: (label) => `+ ${label}`,
  };

  let currentTp = EN_TP;
  let currentMatter = EN_MATTER;
  const tpValues: Record<TitlePageField, string> = {
    title: "",
    credit: "",
    authors: "",
    source: "",
    contact: "",
    draft: "",
    cast: "",
    setting: "",
    summary: "",
  };
  const bmValues: Record<BookMatterField, string> = {
    subtitle: "",
    copyright: "© 2026",
    isbn: "978-600-01-4747-2",
    dedication: "",
    acknowledgments: "",
    aboutAuthor: "",
    coverAssetId: "cover-1",
  };
  const source: TitlePageSource = {
    port: {
      get: () => ({ ...tpValues }),
      set: (field, value) => {
        tpValues[field] = value;
      },
      subscribe: () => () => {},
    },
    get words() {
      return currentTp;
    },
    bookMatter: {
      port: {
        get: () => ({ ...bmValues }),
        set: (field, value) => {
          bmValues[field] = value;
        },
        subscribe: () => () => {},
        pickCover: async () => null,
      },
      get words() {
        return currentMatter;
      },
    },
  };

  // 1. Screenplay Title Page FieldBox labels refresh live and survive setEditable toggles
  const hostSp = document.createElement("div");
  document.body.append(hostSp);
  const scaffoldSp = createPageScaffold({
    place: hostSp,
    profile: profileFor("screenplay")!,
    engine: "chromium",
  });
  const spFront = createFrontPages({
    scaffold: scaffoldSp,
    titlePage: source,
    profile: profileFor("screenplay")!,
    editable: true,
    view: "page",
    keys: { platform: "mac", history: () => {} },
    scroller: () => hostSp,
  });
  try {
    const titleBox = scaffoldSp.front.querySelector<HTMLElement>(
      '[data-field="title"]',
    )!;
    expect([
      titleBox.getAttribute("aria-label"),
      titleBox.dataset["placeholder"],
    ]).toEqual(["Title", "Title"]);

    currentTp = FA_TP;
    spFront.refreshWords();
    expect([
      titleBox.getAttribute("aria-label"),
      titleBox.dataset["placeholder"],
    ]).toEqual(["عنوان", "عنوان"]);

    spFront.setEditable(false);
    spFront.setEditable(true);
    expect([
      titleBox.getAttribute("aria-label"),
      titleBox.dataset["placeholder"],
    ]).toEqual(["عنوان", "عنوان"]);
  } finally {
    spFront.destroy();
    hostSp.remove();
  }

  // 2. Book Front Sheet headings, cover buttons, chips, field aria-labels/placeholders and front-page label refresh live
  currentTp = EN_TP;
  currentMatter = EN_MATTER;
  const hostBook = document.createElement("div");
  document.body.append(hostBook);
  const bookProfile = profileFor("manuscript")!;
  const scaffoldBook = createPageScaffold({
    place: hostBook,
    profile: bookProfile,
    engine: "chromium",
  });
  scaffoldBook.pages.getBoundingClientRect = () =>
    ({ top: 1000 }) as unknown as DOMRect;
  const bookFront = createFrontPages({
    scaffold: scaffoldBook,
    titlePage: source,
    profile: bookProfile,
    editable: true,
    view: "page",
    keys: { platform: "mac", history: () => {} },
    scroller: () => hostBook,
  });
  try {
    const titleEl =
      scaffoldBook.front.querySelector<HTMLElement>(".mn-book-title")!;
    const subtitleEl =
      scaffoldBook.front.querySelector<HTMLElement>(".mn-book-subtitle")!;
    const removeBtn = scaffoldBook.front.querySelector<HTMLElement>(
      ".mn-book-chip-muted",
    )!;
    const copyrightHeading = scaffoldBook.front.querySelector<HTMLElement>(
      '[data-matter="copyright"] .mn-book-matter-label',
    )!;
    const isbnHeading = scaffoldBook.front.querySelector<HTMLElement>(
      ".mn-book-isbn-label",
    )!;
    const chips = () =>
      [
        ...scaffoldBook.front.querySelectorAll<HTMLElement>(
          ".mn-book-chips button",
        ),
      ].map((b) => b.textContent);

    expect([
      titleEl.getAttribute("aria-label"),
      subtitleEl.getAttribute("aria-label"),
      removeBtn.textContent,
      copyrightHeading.textContent,
      isbnHeading.textContent,
      chips()[1],
      bookFront.labelAt(0),
    ]).toEqual([
      "Title",
      "Subtitle",
      "Remove cover",
      "Copyright",
      "ISBN",
      "+ Dedication",
      "Title",
    ]);

    currentTp = FA_TP;
    currentMatter = FA_MATTER;
    bookFront.refreshWords();

    expect([
      titleEl.getAttribute("aria-label"),
      titleEl.dataset["placeholder"],
      subtitleEl.getAttribute("aria-label"),
      removeBtn.textContent,
      copyrightHeading.textContent,
      isbnHeading.textContent,
      chips()[1],
      bookFront.labelAt(0),
    ]).toEqual([
      "عنوان",
      "عنوان",
      "زیرعنوان",
      "حذف جلد",
      "حق نشر",
      "شابک",
      "+ تقدیم",
      "عنوان",
    ]);
  } finally {
    bookFront.destroy();
    hostBook.remove();
  }
});
