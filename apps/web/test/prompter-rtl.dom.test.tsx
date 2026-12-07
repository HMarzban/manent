import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import {
  EMPTY_CORE_OVERLAY,
  createFormatters,
  createI18nStore,
  resolveLocale,
} from "@manent/i18n";
import {
  ConsequenceDialog,
  I18nProvider,
  PaletteGemButton,
  TimingProvider,
} from "@manent/ui";
import { act, useRef } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import {
  DesktopTitleBar,
  formatWindowContext,
} from "../src/desktop/desktop-title-bar.tsx";
import type { DesktopHost } from "../src/desktop/host.ts";
import {
  formatMonthYear,
  monthCalendarDays,
  weekdayHeaders,
} from "../src/rundown/details-rundown-fields.ts";
import { useBoardViewport } from "../src/screens/board/use-board-viewport.ts";
import { PrompterReading } from "../src/screens/present/prompter/prompter-reading.tsx";
import type { PrompterReadingStory } from "../src/screens/present/prompter/prompter-blocks.ts";
import { resolveRtlExportLanguage } from "../src/send/book-export-meta.ts";
import { EnvironmentProvider } from "../src/services/context.tsx";
import { createClock, testEnvironment } from "./services.fixtures.ts";

withDom();

let mounted: Root | null = null;
afterEach(() => {
  act(() => mounted?.unmount());
  mounted = null;
  document.documentElement.removeAttribute("dir");
  document.documentElement.removeAttribute("lang");
  document.body.replaceChildren();
});

const LATIN_STORIES: readonly PrompterReadingStory[] = [
  {
    rowId: "r-latin",
    blocks: [
      {
        key: "r-latin:0",
        rowId: "r-latin",
        kind: "dialogue",
        text: "Good evening from London.",
      },
    ],
  },
];

const ARABIC_STORIES: readonly PrompterReadingStory[] = [
  {
    rowId: "r-ar",
    blocks: [
      {
        key: "r-ar:0",
        rowId: "r-ar",
        kind: "dialogue",
        text: "مساء الخير من الدوحة، أهلاً بكم في النشرة الإخبارية.",
      },
    ],
  },
];

test("Live Prompter reading guide obeys the full 8-combination html[dir] × story script × mirror physical matrix", () => {
  const clock = createClock();
  const combos: readonly {
    htmlDir: "ltr" | "rtl";
    script: "latin" | "arabic";
    mirror: boolean;
    expectedJustify: "left" | "right";
    expectedStoriesDir: "ltr" | "rtl";
    expectedGuideSide: "left" | "right";
  }[] = [
    {
      htmlDir: "ltr",
      script: "latin",
      mirror: false,
      expectedJustify: "left",
      expectedStoriesDir: "ltr",
      expectedGuideSide: "left",
    },
    {
      htmlDir: "ltr",
      script: "latin",
      mirror: true,
      expectedJustify: "right",
      expectedStoriesDir: "ltr",
      expectedGuideSide: "right",
    },
    {
      htmlDir: "ltr",
      script: "arabic",
      mirror: false,
      expectedJustify: "right",
      expectedStoriesDir: "rtl",
      expectedGuideSide: "right",
    },
    {
      htmlDir: "ltr",
      script: "arabic",
      mirror: true,
      expectedJustify: "left",
      expectedStoriesDir: "rtl",
      expectedGuideSide: "left",
    },
    {
      htmlDir: "rtl",
      script: "latin",
      mirror: false,
      expectedJustify: "left",
      expectedStoriesDir: "ltr",
      expectedGuideSide: "left",
    },
    {
      htmlDir: "rtl",
      script: "latin",
      mirror: true,
      expectedJustify: "right",
      expectedStoriesDir: "ltr",
      expectedGuideSide: "right",
    },
    {
      htmlDir: "rtl",
      script: "arabic",
      mirror: false,
      expectedJustify: "right",
      expectedStoriesDir: "rtl",
      expectedGuideSide: "right",
    },
    {
      htmlDir: "rtl",
      script: "arabic",
      mirror: true,
      expectedJustify: "left",
      expectedStoriesDir: "rtl",
      expectedGuideSide: "left",
    },
  ];

  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  for (const combo of combos) {
    document.documentElement.setAttribute("dir", combo.htmlDir);
    act(() =>
      mounted?.render(
        <TimingProvider timing={{ now: clock.now, schedule: clock.schedule }}>
          <PrompterReading
            surfaceState={{ kind: "ready" }}
            stories={combo.script === "arabic" ? ARABIC_STORIES : LATIN_STORIES}
            textSize={48}
            mirror={combo.mirror}
          />
        </TimingProvider>,
      ),
    );
    const guide = container.querySelector<HTMLElement>(".mn-prompter-guide");
    const storiesRoot = container
      .querySelector<HTMLElement>("[data-prompter-row]")
      ?.parentElement?.closest<HTMLElement>("[dir]");
    expect({
      combo: `${combo.htmlDir}/${combo.script}/mirror=${combo.mirror}`,
      guideDir: guide?.getAttribute("dir"),
      guideSide: guide?.getAttribute("data-guide-side"),
      justifyContent: guide?.style.justifyContent,
      hasChevronSvg: guide?.querySelector("svg") !== null,
      storiesDir: storiesRoot?.getAttribute("dir"),
    }).toEqual({
      combo: `${combo.htmlDir}/${combo.script}/mirror=${combo.mirror}`,
      guideDir: "ltr",
      guideSide: combo.expectedGuideSide,
      justifyContent: combo.expectedJustify,
      hasChevronSvg: true,
      storiesDir: combo.expectedStoriesDir,
    });
  }
});

test("Live Prompter accepts non-ASCII Arabic KeyF layout fallback to re-enable follow", () => {
  const clock = createClock();
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);
  const modes: string[] = [];
  act(() =>
    mounted?.render(
      <TimingProvider timing={{ now: clock.now, schedule: clock.schedule }}>
        <PrompterReading
          surfaceState={{ kind: "ready" }}
          stories={ARABIC_STORIES}
          textSize={48}
          mirror={false}
          followMode="free"
          onFollowModeChange={(next) => {
            modes.push(next);
          }}
        />
      </TimingProvider>,
    ),
  );
  // Arabic keyboard KeyF emits "ب"
  act(() => {
    window.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ب",
        code: "KeyF",
        bubbles: true,
      }),
    );
  });
  expect(modes).toContain("follow");
});

test("DesktopTitleBar locks outer hardware bar to dir=ltr under html[dir=rtl] and restores uiDir on title text", () => {
  document.documentElement.setAttribute("dir", "rtl");
  document.title = "المسودة — Manent";
  const i18nStore = createI18nStore({
    preference: "ar",
    resolved: resolveLocale("ar", ["ar-AE"]),
    overlay: EMPTY_CORE_OVERLAY,
  });
  const desktopHost: DesktopHost = {
    platform: "mac",
    version: "0.0.0",
    channel: "stable",
    dataDir: "/tmp/manent",
    send() {},
    onMessage: () => () => {},
    firstPaint() {},
    openInBrowser() {},
    openFiles() {},
    async setConnection() {},
    async storage() {
      return null;
    },
  };
  const environment = testEnvironment({
    where: {
      shell: "desktop",
      platform: "mac",
      browser: "Chrome",
      system: "macOS",
    },
    desktop: desktopHost,
  });
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);
  act(() =>
    mounted?.render(
      <EnvironmentProvider environment={environment}>
        <I18nProvider store={i18nStore}>
          <DesktopTitleBar />
        </I18nProvider>
      </EnvironmentProvider>,
    ),
  );
  const frame = container.querySelector<HTMLElement>(
    '[data-surface="desktop-titlebar"]',
  );
  const title = container.querySelector<HTMLElement>(".mn-windowbar-title");
  expect(frame?.getAttribute("dir")).toBe("ltr");
  expect(title?.getAttribute("dir")).toBe("rtl");
  expect(formatWindowContext("Pilot — ماننت", "ماننت")).toBe("Pilot");
});

test("Board useBoardViewport computes ascending RTL inline-start offsets and negative scrollLeft", () => {
  const scrollCalls: ScrollToOptions[] = [];
  let api: ReturnType<typeof useBoardViewport> | null = null;

  function Harness() {
    const ref = useRef<HTMLDivElement | null>(null);
    api = useBoardViewport(ref, {
      episodeCount: 2,
      storylineCount: 1,
      density: "comfortable",
    });
    return (
      <div ref={ref} dir="rtl">
        <div className="mn-board-corner" style={{ position: "sticky" }} />
        <div data-episode-col="ep-1" />
        <div data-episode-col="ep-2" />
      </div>
    );
  }

  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);
  act(() => mounted?.render(<Harness />));

  const vp = container.firstElementChild as HTMLDivElement;
  const corner = vp.querySelector<HTMLElement>(".mn-board-corner")!;
  const ep1 = vp.querySelector<HTMLElement>('[data-episode-col="ep-1"]')!;
  const ep2 = vp.querySelector<HTMLElement>('[data-episode-col="ep-2"]')!;

  Object.defineProperties(vp, {
    scrollWidth: { value: 1000, configurable: true },
    clientWidth: { value: 400, configurable: true },
    scrollLeft: { value: 0, writable: true, configurable: true },
  });
  Object.defineProperty(corner, "offsetWidth", {
    value: 100,
    configurable: true,
  });
  // In RTL (scrollWidth 1000), ep-1 sits near right (offsetLeft 600, width 300 → inlineStart 100),
  // ep-2 sits to its left (offsetLeft 300, width 300 → inlineStart 400).
  Object.defineProperties(ep1, {
    offsetLeft: { value: 600, configurable: true },
    offsetWidth: { value: 300, configurable: true },
  });
  Object.defineProperties(ep2, {
    offsetLeft: { value: 300, configurable: true },
    offsetWidth: { value: 300, configurable: true },
  });
  vp.scrollTo = ((opts: ScrollToOptions) => {
    scrollCalls.push(opts);
  }) as typeof vp.scrollTo;

  act(() => api?.jumpToEpisode("ep-2"));
  // inlineStart = 1000 - (300 + 300) = 400; minus sticky rail 100 = 300 → RTL scrollLeft = -300
  expect(scrollCalls.at(-1)?.left).toBe(-300);
});

test("Rundown calendar fixes Spanish month formatting and supports GCC Sunday week start", () => {
  expect(formatMonthYear(2026, 11, "en-GB-u-ca-gregory-nu-latn")).toBe(
    "Nov 2026",
  );
  const esMonth = formatMonthYear(2026, 11, "es-ES-u-ca-gregory-nu-latn");
  expect(esMonth.startsWith("de ")).toBe(false);
  expect(esMonth).toContain("2026");

  const arMonth = formatMonthYear(2026, 11, "ar-u-ca-gregory-nu-latn");
  expect(arMonth).toBe("نوفمبر 2026");

  // 2026-11-01 is a Sunday: Sunday-start (GCC Arabic) puts 2026-11-01 in slot 0;
  // Monday-start puts 2026-10-26 in slot 0 and 2026-11-01 in slot 6.
  expect(monthCalendarDays(2026, 11, 0)[0]?.iso).toBe("2026-11-01");
  expect(monthCalendarDays(2026, 11, 1)[0]?.iso).toBe("2026-10-26");
  expect(weekdayHeaders(0)[0]).toBe("Sun");
  expect(weekdayHeaders(1)[0]).toBe("Mon");
  expect(weekdayHeaders(6)[0]).toBe("Sat");

  // Persian Saturday-first week start and Solar Hijri month header with native digits
  const faFmt = createFormatters(resolveLocale("fa", ["fa-IR"]), "persian");
  const faDays = weekdayHeaders(6, faFmt.formatDay);
  expect(faDays).toEqual([
    "شنبه",
    "یکشنبه",
    "دوشنبه",
    "سه‌شنبه",
    "چهارشنبه",
    "پنجشنبه",
    "جمعه",
  ]);
  expect(formatMonthYear(1405, 8, "fa-u-ca-persian-nu-arabext")).toBe(
    "آبان ۱۴۰۵",
  );
});

test("Prompter and export language detection distinguish Persian from Arabic RTL scripts", () => {
  const clock = createClock();
  const persianStories: readonly PrompterReadingStory[] = [
    {
      rowId: "r-fa",
      blocks: [
        {
          key: "r-fa:0",
          rowId: "r-fa",
          kind: "dialogue",
          text: "شب بخیر از تهران، گزارش ویژهٔ امشب آغاز می‌شود.",
        },
      ],
    },
  ];
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  act(() =>
    mounted?.render(
      <TimingProvider timing={{ now: clock.now, schedule: clock.schedule }}>
        <PrompterReading
          surfaceState={{ kind: "ready" }}
          stories={persianStories}
          textSize={48}
          mirror={false}
        />
      </TimingProvider>,
    ),
  );
  const faRoot = container.querySelector<HTMLElement>("[data-prompter-dir]");
  expect(faRoot?.getAttribute("dir")).toBe("rtl");
  expect(faRoot?.getAttribute("lang")).toBe("fa");

  act(() =>
    mounted?.render(
      <TimingProvider timing={{ now: clock.now, schedule: clock.schedule }}>
        <PrompterReading
          surfaceState={{ kind: "ready" }}
          stories={ARABIC_STORIES}
          textSize={48}
          mirror={false}
        />
      </TimingProvider>,
    ),
  );
  const arRoot = container.querySelector<HTMLElement>("[data-prompter-dir]");
  expect(arRoot?.getAttribute("dir")).toBe("rtl");
  expect(arRoot?.getAttribute("lang")).toBe("ar");

  expect(
    resolveRtlExportLanguage([
      {
        type: "block",
        attrs: { id: "b1", type: "body" },
        content: [{ type: "text", text: "پاییز در گیلان" }],
      },
    ]),
  ).toBe("fa");
  expect(
    resolveRtlExportLanguage([
      {
        type: "block",
        attrs: { id: "b1", type: "body" },
        content: [{ type: "text", text: "كان البحر هادئاً في الصباح." }],
      },
    ]),
  ).toBe("ar");
});

test("PaletteGemPopover steps themes on ArrowLeft/ArrowRight obeying RTL and ConsequenceDialog allows Arabic/Spanish question titles", async () => {
  const clock = createClock();
  const arStore = createI18nStore({
    preference: "ar",
    resolved: resolveLocale("ar", ["ar-AE"]),
    overlay: EMPTY_CORE_OVERLAY,
  });
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  // Arabic question title ending in "؟" renders cleanly without RangeError
  await act(async () =>
    mounted?.render(
      <I18nProvider store={arStore}>
        <TimingProvider timing={{ now: clock.now, schedule: clock.schedule }}>
          <ConsequenceDialog
            open
            title="هل تريد حذف المسودة؟"
            body="يمكنك استعادتها من المهملات."
            action="حذف"
            busyLabel={null}
            refusal={null}
            destructive
            onAction={() => {}}
            onCancel={() => {}}
          />
        </TimingProvider>
      </I18nProvider>,
    ),
  );
  expect(document.querySelector('[role="alertdialog"]')?.textContent).toContain(
    "هل تريد حذف المسودة؟",
  );

  // PaletteGemPopover keyboard stepping in RTL: ArrowLeft advances forward (0 -> 1)
  document.documentElement.setAttribute("dir", "rtl");
  await act(async () =>
    mounted?.render(
      <I18nProvider store={arStore}>
        <PaletteGemButton palette="studio" />
      </I18nProvider>,
    ),
  );
  const trigger = container.querySelector<HTMLButtonElement>(
    '[data-palette-gem-button="studio"]',
  );
  await act(async () => {
    trigger?.click();
  });
  const popup = document.querySelector<HTMLElement>(
    '[data-slot="gem-popover"]',
  );
  expect(popup?.getAttribute("data-gem-popover")).toBe("studio");
  await act(async () => {
    popup?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }),
    );
  });
  expect(popup?.getAttribute("data-gem-popover")).toBe("hyperdrive");
});
