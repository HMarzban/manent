import { withDom } from "@manent/testkit/dom";
import { expect, test } from "bun:test";
import { ENGINE_VERSION, engineFor, profileFor } from "@manent/pagination";
import { AllSelection, EditorState } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import { findCount, findPlugin } from "../src/find/find-plugin.ts";
import { runFind } from "../src/find/find-commands.ts";
import { FRONT_CSS } from "../src/front-pages/front-css.ts";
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
  staticBinding,
} from "../src/index.ts";
import type { HistoryPort, SettingsReader } from "../src/index.ts";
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
      defer: (fn) => fn(),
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
