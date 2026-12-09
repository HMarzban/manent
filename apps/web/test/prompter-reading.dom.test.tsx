import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import {
  DOCUMENT_WORDS,
  PROMPTER_WINDOW_WORDS,
  TimingProvider,
} from "@manent/ui";
import { act } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import type { PrompterFollowMode } from "../src/prompter/remote-scroll.ts";
import {
  hasArabicScript,
  isRtlStories,
  storiesHaveArabic,
} from "../src/screens/present/prompter/prompter-blocks.ts";
import {
  PROMPTER_ARABIC_LINE_HEIGHT,
  PROMPTER_LINE_HEIGHT,
} from "../src/screens/present/prompter/prompter-reading-states.tsx";
import { PrompterReading } from "../src/screens/present/prompter/prompter-reading.tsx";
import type { PrompterTextSize } from "../src/screens/present/prompter/prompter-storage.ts";
import { createClock } from "./services.fixtures.ts";

withDom();

let mounted: Root | null = null;
afterEach(() => {
  act(() => mounted?.unmount());
  mounted = null;
  document.body.replaceChildren();
});

test("the prompter reading area is keyboard-focusable for scrolling", () => {
  const clock = createClock();
  const container = document.createElement("div");
  document.body.replaceChildren(container);
  mounted = createRoot(container);
  act(() =>
    mounted?.render(
      <TimingProvider timing={{ now: clock.now, schedule: clock.schedule }}>
        <PrompterReading
          surfaceState={{ kind: "ready" }}
          stories={[
            {
              rowId: "row-1",
              blocks: [
                {
                  key: "row-1:0",
                  rowId: "row-1",
                  kind: "dialogue",
                  text: "Good evening.",
                },
              ],
            },
          ]}
          textSize={48}
          mirror={false}
        />
      </TimingProvider>,
    ),
  );
  const main = container.querySelector("main");
  act(() => main?.focus());
  expect({
    label: main?.getAttribute("aria-label") ?? null,
    tabIndex: main?.getAttribute("tabindex") ?? null,
    focused: document.activeElement === main,
  }).toEqual({
    label: PROMPTER_WINDOW_WORDS.readingAreaLabel,
    tabIndex: "0",
    focused: true,
  });
});

test("empty, no_access and problem states render centred EmptyHeroCard with optional Back and Reload actions", () => {
  const clock = createClock();
  const container = document.createElement("div");
  document.body.replaceChildren(container);
  mounted = createRoot(container);
  let backCalls = 0;
  let reloadCalls = 0;

  const renderState = (
    surfaceState:
      | { kind: "empty" }
      | { kind: "no_access" }
      | { kind: "problem"; reason: string },
    withBack = true,
  ) => {
    act(() =>
      mounted?.render(
        <TimingProvider timing={{ now: clock.now, schedule: clock.schedule }}>
          <PrompterReading
            surfaceState={surfaceState}
            stories={[]}
            textSize={48}
            mirror={false}
            onBack={withBack ? () => (backCalls += 1) : undefined}
            onReload={() => (reloadCalls += 1)}
          />
        </TimingProvider>,
      ),
    );
  };

  // empty with Back button
  renderState({ kind: "empty" }, true);
  expect(container.textContent).toContain(PROMPTER_WINDOW_WORDS.nothingSent);
  expect(container.textContent).toContain(
    PROMPTER_WINDOW_WORDS.nothingSentDetail,
  );
  const backEmpty = [...container.querySelectorAll("button")].find(
    (b) => b.textContent === PROMPTER_WINDOW_WORDS.backToRundown,
  );
  expect(backEmpty).toBeDefined();
  act(() => backEmpty?.click());
  expect(backCalls).toBe(1);

  // empty without Back button
  renderState({ kind: "empty" }, false);
  expect(container.querySelectorAll("button")).toHaveLength(0);

  // no_access with Back button
  renderState({ kind: "no_access" }, true);
  expect(container.textContent).toContain(PROMPTER_WINDOW_WORDS.linkRefused);
  expect(container.textContent).toContain(
    PROMPTER_WINDOW_WORDS.linkRefusedDetail,
  );
  const backRefused = [...container.querySelectorAll("button")].find(
    (b) => b.textContent === PROMPTER_WINDOW_WORDS.backToRundown,
  );
  act(() => backRefused?.click());
  expect(backCalls).toBe(2);

  // problem with Reload button
  renderState({ kind: "problem", reason: "render" }, false);
  expect(container.textContent).toContain(DOCUMENT_WORDS.panelProblem);
  const reloadBtn = [...container.querySelectorAll("button")].find(
    (b) => b.textContent === DOCUMENT_WORDS.reloadPanel,
  );
  expect(reloadBtn).toBeDefined();
  act(() => reloadBtn?.click());
  expect(reloadCalls).toBe(1);
});

test("keydown handler ignores ArrowUp, ArrowDown, Home and End inside bar/control/popup targets", () => {
  const clock = createClock();
  const container = document.createElement("div");
  document.body.replaceChildren(container);
  mounted = createRoot(container);

  act(() =>
    mounted?.render(
      <TimingProvider timing={{ now: clock.now, schedule: clock.schedule }}>
        <div>
          <header>
            <button type="button" id="hdr-btn">
              Hdr
            </button>
          </header>
          <div role="toolbar">
            <span id="tb-item" tabIndex={0} />
          </div>
          <div role="radiogroup">
            <span id="rg-item" tabIndex={0} />
          </div>
          <div data-popup-open="">
            <span id="pop-item" tabIndex={0} />
          </div>
          <PrompterReading
            surfaceState={{ kind: "ready" }}
            stories={[
              {
                rowId: "row-1",
                blocks: [
                  {
                    key: "row-1:0",
                    rowId: "row-1",
                    kind: "dialogue",
                    text: "Good evening.",
                  },
                ],
              },
            ]}
            textSize={48}
            mirror={false}
          />
        </div>
      </TimingProvider>,
    ),
  );

  const main = container.querySelector<HTMLElement>("main")!;
  Object.defineProperty(main, "scrollHeight", { value: 2000 });
  Object.defineProperty(main, "clientHeight", { value: 500 });
  main.scrollTop = 200;

  for (const id of ["hdr-btn", "tb-item", "rg-item", "pop-item"]) {
    const target = container.querySelector<HTMLElement>(`#${id}`)!;
    for (const key of ["ArrowDown", "ArrowUp", "Home", "End"]) {
      const ev = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
      });
      target.dispatchEvent(ev);
      expect(ev.defaultPrevented).toBe(false);
      expect(main.scrollTop).toBe(200);
    }
  }

  // Main reading area still responds to ArrowDown and Home
  const down = new KeyboardEvent("keydown", {
    key: "ArrowDown",
    bubbles: true,
    cancelable: true,
  });
  main.dispatchEvent(down);
  expect(down.defaultPrevented).toBe(true);
  expect(main.scrollTop).toBe(265);

  const home = new KeyboardEvent("keydown", {
    key: "Home",
    bubbles: true,
    cancelable: true,
  });
  main.dispatchEvent(home);
  expect(home.defaultPrevented).toBe(true);
  expect(main.scrollTop).toBe(0);
});

test("manual scrollbar drag triggers Free scroll while programmatic rAF scroll does not", () => {
  let nowMs = 1_700_000_000_000;
  const frames: Array<() => void> = [];
  const modes: PrompterFollowMode[] = [];
  const container = document.createElement("div");
  document.body.replaceChildren(container);
  mounted = createRoot(container);

  act(() =>
    mounted?.render(
      <TimingProvider timing={{ now: () => nowMs, schedule: () => () => {} }}>
        <PrompterReading
          surfaceState={{ kind: "ready" }}
          stories={[
            {
              rowId: "row-1",
              blocks: [
                {
                  key: "row-1:0",
                  rowId: "row-1",
                  kind: "dialogue",
                  text: "Good evening.",
                },
              ],
            },
          ]}
          textSize={48}
          mirror={false}
          remoteScroll={{
            state: {
              seq: 1,
              playing: true,
              linesPerSecond: 2,
              rowId: "row-1",
              lineOffset: 0,
              updatedAt: nowMs,
              operatorUserId: "ana",
              operatorDeviceId: "dev-1",
            },
            clockOffsetMs: 0,
          }}
          followMode="follow"
          onFollowModeChange={(m) => modes.push(m)}
          clock={{
            now: () => nowMs,
            frame: (cb) => {
              frames.push(cb);
              return () => {
                const idx = frames.indexOf(cb);
                if (idx >= 0) frames.splice(idx, 1);
              };
            },
          }}
        />
      </TimingProvider>,
    ),
  );

  const main = container.querySelector<HTMLElement>("main")!;
  Object.defineProperty(main, "scrollHeight", { value: 4000 });
  Object.defineProperty(main, "clientHeight", { value: 1000 });

  // Programmatic rAF scroll + matching async scroll event stays in Follow mode
  nowMs += 5000;
  frames.shift()?.();
  const programmaticTop = main.scrollTop;
  expect(programmaticTop).toBeGreaterThan(0);
  act(() => {
    main.dispatchEvent(new Event("scroll"));
  });
  expect(modes).toEqual([]);

  // Manual scrollbar drag diverging from programmatic scrollTop engages Free scroll
  main.scrollTop = programmaticTop + 120;
  act(() => {
    main.dispatchEvent(new Event("scroll"));
  });
  expect(modes).toEqual(["free"]);
});

const storyOf = (text: string) => [
  {
    rowId: "r-1",
    blocks: [{ key: "r-1:0", rowId: "r-1", kind: "dialogue" as const, text }],
  },
];

function measurePrompterScroll(text: string): {
  readonly remoteScrollTop: number;
  readonly arrowStep: number;
} {
  let nowMs = 1_700_000_000_000;
  const frames: Array<() => void> = [];
  const container = document.createElement("div");
  document.body.replaceChildren(container);
  mounted = createRoot(container);
  act(() =>
    mounted?.render(
      <TimingProvider timing={{ now: () => nowMs, schedule: () => () => {} }}>
        <PrompterReading
          surfaceState={{ kind: "ready" }}
          stories={[
            {
              rowId: "row-1",
              blocks: [
                {
                  key: "row-1:0",
                  rowId: "row-1",
                  kind: "dialogue",
                  text,
                },
              ],
            },
          ]}
          textSize={48}
          mirror={false}
          remoteScroll={{
            state: {
              seq: 1,
              playing: true,
              linesPerSecond: 2,
              rowId: "row-1",
              lineOffset: 0,
              updatedAt: nowMs,
              operatorUserId: "ana",
              operatorDeviceId: "dev-1",
            },
            clockOffsetMs: 0,
          }}
          followMode="follow"
          clock={{
            now: () => nowMs,
            frame: (cb) => {
              frames.push(cb);
              return () => {};
            },
          }}
        />
      </TimingProvider>,
    ),
  );
  const main = container.querySelector<HTMLElement>("main")!;
  Object.defineProperty(main, "scrollHeight", { value: 4000 });
  Object.defineProperty(main, "clientHeight", { value: 1000 });

  nowMs += 5000;
  frames.shift()?.();
  const remoteScrollTop = Math.round(main.scrollTop);

  main.scrollTop = 200;
  main.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    }),
  );
  const arrowStep = main.scrollTop - 200;

  act(() => mounted?.unmount());
  mounted = null;
  return { remoteScrollTop, arrowStep };
}

test("Arabic/RTL prompter helpers follow UAX #9 P2/P3 (ignoring Arabic/Persian digits and punctuation) and detect Arabic stories", () => {
  expect([
    hasArabicScript("مساء الخير"),
    hasArabicScript("تهران — گپ"),
    hasArabicScript("News: الأخبار"),
    hasArabicScript("Good evening."),
    hasArabicScript("שלום"),
    hasArabicScript("12345"),
  ]).toEqual([true, true, true, false, false, false]);

  expect([
    isRtlStories([]),
    isRtlStories(storyOf("مساء الخير")),
    isRtlStories(storyOf("١٢٣ مساء الخير")),
    isRtlStories(storyOf("مساء الخير CNN")),
    isRtlStories(storyOf("שלום")),
    isRtlStories(storyOf("١٢٣ ANCHOR")),
    isRtlStories(storyOf("۱۲۳ News")),
    isRtlStories(storyOf("؟ LIVE")),
    isRtlStories(storyOf("Việt الأخبار")),
    isRtlStories(storyOf("ệ الأخبار")),
    isRtlStories(storyOf("日本語 الأخبار")),
    isRtlStories(storyOf("Good evening — مساء الخير")),
    isRtlStories(storyOf("12345")),
    isRtlStories(storyOf("")),
    isRtlStories([
      {
        rowId: "r-1",
        blocks: [
          { key: "r-1:0", rowId: "r-1", kind: "character", text: "101" },
          {
            key: "r-1:1",
            rowId: "r-1",
            kind: "dialogue",
            text: "أهلاً بكم في نشرة الأخبار.",
          },
        ],
      },
    ]),
    isRtlStories([
      {
        rowId: "r-1",
        blocks: [
          { key: "r-1:0", rowId: "r-1", kind: "character", text: "ANCHOR" },
          { key: "r-1:1", rowId: "r-1", kind: "dialogue", text: "مساء الخير" },
        ],
      },
    ]),
    isRtlStories([
      {
        rowId: "r-1",
        blocks: [
          { key: "r-1:0", rowId: "r-1", kind: "character", text: "VO" },
          { key: "r-1:1", rowId: "r-1", kind: "parenthetical", text: "(V.O.)" },
          {
            key: "r-1:2",
            rowId: "r-1",
            kind: "dialogue",
            text: "شب بخیر از تهران",
          },
        ],
      },
    ]),
    isRtlStories([
      {
        rowId: "r-1",
        blocks: [
          { key: "r-1:0", rowId: "r-1", kind: "character", text: "المذيع" },
          {
            key: "r-1:1",
            rowId: "r-1",
            kind: "dialogue",
            text: "Good evening from London.",
          },
        ],
      },
    ]),
    isRtlStories([
      {
        rowId: "r-1",
        blocks: [
          { key: "r-1:0", rowId: "r-1", kind: "character", text: "المذيع" },
        ],
      },
    ]),
    isRtlStories([
      {
        rowId: "r-1",
        blocks: [
          { key: "r-1:0", rowId: "r-1", kind: "character", text: "ANCHOR" },
        ],
      },
    ]),
  ]).toEqual([
    false,
    true,
    true,
    true,
    true,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    true,
    true,
    true,
    false,
    true,
    false,
  ]);

  expect([
    storiesHaveArabic([]),
    storiesHaveArabic(storyOf("Good evening.")),
    storiesHaveArabic(storyOf("שלום")),
    storiesHaveArabic(storyOf("Good evening — مساء الخير")),
  ]).toEqual([false, false, false, true]);
});

test("PrompterReading applies Arabic/RTL typography, dir=auto, and physically exact eye-line chevron across LTR/RTL and mirror combinations", () => {
  expect(PROMPTER_LINE_HEIGHT).toBe(1.35);
  expect(PROMPTER_ARABIC_LINE_HEIGHT).toBe(1.55);

  const clock = createClock();
  const container = document.createElement("div");
  document.body.replaceChildren(container);
  mounted = createRoot(container);

  const arabicStories = [
    {
      rowId: "ar-1",
      blocks: [
        {
          key: "ar-1:0",
          rowId: "ar-1",
          kind: "character" as const,
          text: "المذيع",
        },
        {
          key: "ar-1:1",
          rowId: "ar-1",
          kind: "parenthetical" as const,
          text: "(بهدوء)",
        },
        {
          key: "ar-1:2",
          rowId: "ar-1",
          kind: "dialogue" as const,
          text: "مساء الخير وأهلاً بكم في نشرة الأخبار.",
        },
      ],
    },
    {
      rowId: "en-2",
      blocks: [
        {
          key: "en-2:0",
          rowId: "en-2",
          kind: "character" as const,
          text: "CORRESPONDENT",
        },
        {
          key: "en-2:1",
          rowId: "en-2",
          kind: "dialogue" as const,
          text: "Live from the press gallery.",
        },
      ],
    },
  ];
  const latinStories = [
    {
      rowId: "en-1",
      blocks: [
        {
          key: "en-1:0",
          rowId: "en-1",
          kind: "character" as const,
          text: "ANCHOR",
        },
        {
          key: "en-1:1",
          rowId: "en-1",
          kind: "dialogue" as const,
          text: "Good evening.",
        },
      ],
    },
  ];

  const renderCase = (
    stories: typeof arabicStories | typeof latinStories,
    mirror: boolean,
  ) => {
    act(() =>
      mounted?.render(
        <TimingProvider timing={{ now: clock.now, schedule: clock.schedule }}>
          <PrompterReading
            surfaceState={{ kind: "ready" }}
            stories={stories}
            textSize={48}
            mirror={mirror}
          />
        </TimingProvider>,
      ),
    );
    const guide = container.querySelector<HTMLElement>(".mn-prompter-guide")!;
    const mirrorWrap = container.querySelector<HTMLElement>(
      "[data-prompter-mirror]",
    )!;
    const svg = guide.querySelector("svg")!;
    return {
      prompterDir: mirrorWrap.getAttribute("data-prompter-dir"),
      mirrorAttr: mirrorWrap.getAttribute("data-prompter-mirror"),
      guideDir: guide.getAttribute("dir"),
      guideSide: guide.getAttribute("data-guide-side"),
      justifyContent: guide.style.justifyContent,
      chevronLeft: svg.getAttribute("class")?.includes("lucide-chevron-left"),
      chevronRight: svg.getAttribute("class")?.includes("lucide-chevron-right"),
    };
  };

  // All four (rtl, mirror) physical combinations for guideOnRight = rtl !== mirror
  expect(renderCase(latinStories, false)).toEqual({
    prompterDir: "ltr",
    mirrorAttr: "off",
    guideDir: "ltr",
    guideSide: "left",
    justifyContent: "left",
    chevronLeft: false,
    chevronRight: true,
  });
  expect(renderCase(latinStories, true)).toEqual({
    prompterDir: "ltr",
    mirrorAttr: "on",
    guideDir: "ltr",
    guideSide: "right",
    justifyContent: "right",
    chevronLeft: true,
    chevronRight: false,
  });
  expect(renderCase(arabicStories, true)).toEqual({
    prompterDir: "rtl",
    mirrorAttr: "on",
    guideDir: "ltr",
    guideSide: "left",
    justifyContent: "left",
    chevronLeft: false,
    chevronRight: true,
  });
  expect(renderCase(arabicStories, false)).toEqual({
    prompterDir: "rtl",
    mirrorAttr: "off",
    guideDir: "ltr",
    guideSide: "right",
    justifyContent: "right",
    chevronLeft: true,
    chevronRight: false,
  });

  // Per-block dir="auto", zero letter-spacing & 1.55 line-height on Arabic blocks, untouched Latin blocks
  const blocks = [
    ...container.querySelectorAll<HTMLElement>("[data-prompter-block]"),
  ];
  expect(blocks.map((el) => el.getAttribute("dir"))).toEqual([
    "auto",
    "auto",
    "auto",
    "auto",
    "auto",
  ]);
  const [arChar, arParen, arDial, enChar, enDial] = blocks;
  expect({
    arCharClass: arChar!.className,
    arCharLetterSpacing: arChar!.style.letterSpacing,
    arCharLineHeight: arChar!.style.lineHeight,
    arCharMarginTop: arChar!.style.marginTop,
    arParenLetterSpacing: arParen!.style.letterSpacing,
    arParenLineHeight: arParen!.style.lineHeight,
    arDialLetterSpacing: arDial!.style.letterSpacing,
    arDialLineHeight: arDial!.style.lineHeight,
    enCharHasUpper: enChar!.className.includes("uppercase"),
    enCharHasTracking: enChar!.className.includes("tracking-[0.06em]"),
    enDialLetterSpacing: enDial!.style.letterSpacing,
    enDialLineHeight: enDial!.style.lineHeight,
  }).toEqual({
    arCharClass: "font-semibold text-fg-muted",
    arCharLetterSpacing: "0px",
    arCharLineHeight: "1.55",
    arCharMarginTop: "0px",
    arParenLetterSpacing: "0px",
    arParenLineHeight: "1.55",
    arDialLetterSpacing: "0px",
    arDialLineHeight: "1.55",
    enCharHasUpper: true,
    enCharHasTracking: true,
    enDialLetterSpacing: "",
    enDialLineHeight: "1.35",
  });
});

test("PrompterReading uses 1.55 line height for Arabic remote scroll and ArrowDown stepping vs 1.35 for Latin", () => {
  // Eye-line sits at 30% of clientHeight (300 px): 10 lines * 48px * lineHeight - 300
  expect(measurePrompterScroll("Good evening.")).toEqual({
    remoteScrollTop: Math.round(10 * 48 * 1.35 - 300),
    arrowStep: Math.round(48 * 1.35),
  });
  expect(measurePrompterScroll("مساء الخير وأهلاً بكم.")).toEqual({
    remoteScrollTop: Math.round(10 * 48 * 1.55 - 300),
    arrowStep: Math.round(48 * 1.55),
  });
});

test("PrompterReading keeps RTL direction when a Latin speaker cue precedes Arabic dialogue and re-measures paused Follow layout on textSize or lineHeight changes", () => {
  const nowMs = 1_700_000_000_000;
  const frames: Array<() => void> = [];
  const modes: PrompterFollowMode[] = [];
  const clock = {
    now: () => nowMs,
    frame: (cb: () => void) => {
      frames.push(cb);
      return () => {
        const idx = frames.indexOf(cb);
        if (idx >= 0) frames.splice(idx, 1);
      };
    },
  };
  const pausedScroll = {
    state: {
      seq: 1,
      playing: false,
      linesPerSecond: 2,
      rowId: "row-1",
      lineOffset: 10,
      updatedAt: nowMs,
      operatorUserId: "ana",
      operatorDeviceId: "dev-1",
    },
    clockOffsetMs: 0,
  };
  const latinStory = [
    {
      rowId: "row-1",
      blocks: [
        {
          key: "row-1:0",
          rowId: "row-1",
          kind: "character" as const,
          text: "ANCHOR",
        },
        {
          key: "row-1:1",
          rowId: "row-1",
          kind: "dialogue" as const,
          text: "Good evening.",
        },
      ],
    },
  ];
  const arabicWithLatinCue = [
    {
      rowId: "row-1",
      blocks: [
        {
          key: "row-1:0",
          rowId: "row-1",
          kind: "character" as const,
          text: "ANCHOR",
        },
        {
          key: "row-1:1",
          rowId: "row-1",
          kind: "dialogue" as const,
          text: "مساء الخير وأهلاً بكم.",
        },
      ],
    },
  ];

  const container = document.createElement("div");
  document.body.replaceChildren(container);
  mounted = createRoot(container);

  const renderPrompter = (
    stories: typeof latinStory | typeof arabicWithLatinCue,
    textSize: PrompterTextSize,
  ) => {
    act(() =>
      mounted?.render(
        <TimingProvider timing={{ now: clock.now, schedule: () => () => {} }}>
          <PrompterReading
            surfaceState={{ kind: "ready" }}
            stories={stories}
            textSize={textSize}
            mirror={false}
            remoteScroll={pausedScroll}
            followMode="follow"
            onFollowModeChange={(m) => modes.push(m)}
            clock={clock}
          />
        </TimingProvider>,
      ),
    );
  };

  renderPrompter(latinStory, 48);
  const main = container.querySelector<HTMLElement>("main")!;
  Object.defineProperty(main, "scrollHeight", {
    value: 4000,
    configurable: true,
  });
  Object.defineProperty(main, "clientHeight", {
    value: 1000,
    configurable: true,
  });

  // Initial paused Follow frame settles at 10 * 48 * 1.35 - 300 = 348, then stops queueing frames.
  expect(frames).toHaveLength(1);
  frames.shift()?.();
  expect(Math.round(main.scrollTop)).toBe(Math.round(10 * 48 * 1.35 - 300));
  expect(frames).toHaveLength(0);

  // Changing textSize (48 -> 64) while paused in Follow re-measures on next rAF.
  renderPrompter(latinStory, 64);
  expect(frames).toHaveLength(1);
  frames.shift()?.();
  expect(Math.round(main.scrollTop)).toBe(Math.round(10 * 64 * 1.35 - 300));
  expect(frames).toHaveLength(0);
  expect(modes).toEqual([]);

  // Switching stories to Arabic (with Latin ANCHOR cue) keeps RTL dir, updates lineHeight (1.35 -> 1.55), and re-measures paused Follow.
  renderPrompter(arabicWithLatinCue, 64);
  const mirrorWrap = container.querySelector<HTMLElement>(
    "[data-prompter-mirror]",
  )!;
  expect(mirrorWrap.getAttribute("data-prompter-dir")).toBe("rtl");
  expect(
    container
      .querySelector<HTMLElement>(".mn-prompter-guide")
      ?.getAttribute("data-guide-side"),
  ).toBe("right");
  expect(frames).toHaveLength(1);
  frames.shift()?.();
  expect(Math.round(main.scrollTop)).toBe(Math.round(10 * 64 * 1.55 - 300));
  expect(frames).toHaveLength(0);
  expect(modes).toEqual([]);

  // Entering Free scroll locally and changing textSize must NOT snap back to Follow mode.
  act(() => {
    main.dispatchEvent(new Event("wheel", { bubbles: true }));
  });
  expect(modes).toEqual(["free"]);
  const freeScrollTop = 900;
  main.scrollTop = freeScrollTop;
  renderPrompter(arabicWithLatinCue, 80);
  expect(frames).toHaveLength(0);
  expect(main.scrollTop).toBe(freeScrollTop);
});
