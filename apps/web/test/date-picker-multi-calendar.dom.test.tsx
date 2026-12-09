import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import type { EpisodeEntry } from "@manent/crdt";
import {
  EMPTY_CORE_OVERLAY,
  createFormatters,
  createI18nStore,
  daysInCalendarMonth,
  resolveLocale,
} from "@manent/i18n";
import type { CalendarPreference, LocaleId } from "@manent/i18n";
import { I18nProvider, SERIES_WORDS } from "@manent/ui";
import { act } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { historyRows } from "../src/history/history-rows.ts";
import { CalendarGrid } from "../src/rundown/calendar-grid.tsx";
import { DatePickerPopover } from "../src/rundown/date-picker-popover.tsx";
import { formatAirDate } from "../src/rundown/dur-format.ts";
import { formatAirDateFull } from "../src/rundown/send/rundown-export-model.ts";
import { BoardPrintHeader } from "../src/screens/board/board-print-header.tsx";
import { itemsOfHistoryRows } from "../src/screens/document/history-rundown-rows.tsx";
import { DueCell } from "../src/screens/library/series/episode-meta-editors.tsx";
import { changedPresetDate } from "../src/search/search-query.ts";

withDom();

let mounted: Root | null = null;
afterEach(() => {
  act(() => mounted?.unmount());
  mounted = null;
  document.body.replaceChildren();
  document.documentElement.removeAttribute("dir");
  document.documentElement.removeAttribute("lang");
});

function makeStore(
  locale: LocaleId,
  calendarPreference: CalendarPreference = "auto",
) {
  const store = createI18nStore({
    preference: locale,
    resolved: resolveLocale(locale, [locale === "fa" ? "fa-IR" : "en-GB"]),
    overlay: EMPTY_CORE_OVERLAY,
    calendarPreference,
  });
  return store;
}

test("Solar Hijri DatePickerPopover renders Persian Aban 1405, Saturday week start, year stepping, Esfand clamping, RTL arrows, Today jump and canonical ISO emit", async () => {
  const store = makeStore("fa", "auto");
  const picked: string[] = [];
  const nowMs = Date.UTC(2026, 11, 7, 12, 0, 0); // 2026-12-07 (16 Azar 1405)
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  await act(async () =>
    mounted?.render(
      <I18nProvider store={store}>
        <DatePickerPopover
          id="air-date"
          value="2026-11-10"
          formattedValue="۱۹ آبان"
          label="Air date"
          readOnly={false}
          describedBy={undefined}
          nowMs={nowMs}
          onSelect={(iso) => picked.push(iso)}
        />
      </I18nProvider>,
    ),
  );

  const trigger = container.querySelector<HTMLButtonElement>("#air-date")!;
  await act(async () => trigger.click());

  const monthHeader = document.querySelector<HTMLElement>(
    "[data-calendar-month]",
  );
  expect(monthHeader?.textContent).toBe("آبان ۱۴۰۵");

  const headers = [
    ...document.querySelectorAll<HTMLElement>('[role="columnheader"]'),
  ].map((el) => el.textContent);
  expect(headers).toEqual([
    "شنبه",
    "یکشنبه",
    "دوشنبه",
    "سه‌شنبه",
    "چهارشنبه",
    "پنجشنبه",
    "جمعه",
  ]);

  const hint = document.querySelector<HTMLElement>("[data-calendar-hint]");
  expect(hint?.textContent).toContain("Solar Hijri");

  // 1 Aban 1405 = 2026-10-23, 30 Aban 1405 = 2026-11-21
  const aban1 = document.querySelector<HTMLButtonElement>(
    'button[data-cal-date="1405-8-1"]',
  );
  expect(aban1?.textContent).toBe("۱");
  expect(aban1?.getAttribute("data-date")).toBe("2026-10-23");

  const selectedBtn = document.querySelector<HTMLButtonElement>(
    'button[aria-pressed="true"]',
  );
  expect(selectedBtn?.getAttribute("data-date")).toBe("2026-11-10");
  expect(selectedBtn?.getAttribute("data-cal-date")).toBe("1405-8-19");

  // Step forward 1 month -> Azar 1405, then forward 1 year -> Azar 1406, then back 1 year -> Azar 1405
  const nextMonth = document.querySelector<HTMLButtonElement>(
    '[data-calendar-nav="next-month"]',
  )!;
  const nextYear = document.querySelector<HTMLButtonElement>(
    '[data-calendar-nav="next-year"]',
  )!;
  const prevYear = document.querySelector<HTMLButtonElement>(
    '[data-calendar-nav="prev-year"]',
  )!;
  await act(async () => nextMonth.click());
  expect(monthHeader?.textContent).toBe("آذر ۱۴۰۵");

  // Parent re-render with updated nowMs on the same day must NOT reset the stepped month
  await act(async () =>
    mounted?.render(
      <I18nProvider store={store}>
        <DatePickerPopover
          id="air-date"
          value="2026-11-10"
          formattedValue="۱۹ آبان"
          label="Air date"
          readOnly={false}
          describedBy={undefined}
          nowMs={nowMs + 5_000}
          onSelect={(iso) => picked.push(iso)}
        />
      </I18nProvider>,
    ),
  );
  expect(monthHeader?.textContent).toBe("آذر ۱۴۰۵");

  await act(async () => nextYear.click());
  expect(monthHeader?.textContent).toBe("آذر ۱۴۰۶");
  await act(async () => prevYear.click());
  expect(monthHeader?.textContent).toBe("آذر ۱۴۰۵");

  // RTL keyboard navigation on day 16 Azar (2026-12-07): ArrowLeft advances +1 day to 2026-12-08
  const azar16 = document.querySelector<HTMLButtonElement>(
    'button[data-date="2026-12-07"]',
  )!;
  await act(async () => {
    azar16.focus();
    azar16.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }),
    );
  });
  expect(document.activeElement?.getAttribute("data-date")).toBe("2026-12-08");

  // Click 1 Azar 1405 -> emits canonical ISO "2026-11-22" and closes popover
  const azar1 = document.querySelector<HTMLButtonElement>(
    'button[data-cal-date="1405-9-1"]',
  )!;
  await act(async () => azar1.click());
  expect(picked).toEqual(["2026-11-22"]);

  // Reopen and verify Today jump button emits today's canonical ISO date ("2026-12-07")
  await act(async () => trigger.click());
  const todayBtn = document.querySelector<HTMLButtonElement>(
    "[data-calendar-today]",
  )!;
  await act(async () => todayBtn.click());
  expect(picked).toEqual(["2026-11-22", "2026-12-07"]);
});

test("CalendarGrid clamps Esfand 30 (leap 1403) to Esfand 29 (non-leap 1404) on Shift+PageDown", async () => {
  const store = makeStore("fa", "persian");
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  await act(async () =>
    mounted?.render(
      <I18nProvider store={store}>
        <CalendarGrid
          value="2025-03-20"
          label="Air date"
          nowMs={Date.UTC(2025, 2, 20, 12, 0, 0)}
          onSelect={() => {}}
        />
      </I18nProvider>,
    ),
  );

  const esfand30 = container.querySelector<HTMLButtonElement>(
    'button[data-cal-date="1403-12-30"]',
  )!;
  expect(esfand30.getAttribute("data-date")).toBe("2025-03-20");

  await act(async () => {
    esfand30.focus();
    esfand30.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "PageDown",
        shiftKey: true,
        bubbles: true,
      }),
    );
  });

  // 1404 is non-leap (29 days in Esfand); 29 Esfand 1404 = 2026-03-20
  expect(container.querySelector("[data-calendar-month]")?.textContent).toBe(
    "اسفند ۱۴۰۴",
  );
  expect(document.activeElement?.getAttribute("data-cal-date")).toBe(
    "1404-12-29",
  );
  expect(document.activeElement?.getAttribute("data-date")).toBe("2026-03-20");
});

test("CalendarGrid supports Lunar Hijri (islamic-umalqura) and Persian-script Gregorian calendars with exact ISO emit", async () => {
  const lunarStore = makeStore("fa", "islamic-umalqura");
  const picked: string[] = [];
  const nowMs = Date.UTC(2026, 11, 7, 12, 0, 0);
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  await act(async () =>
    mounted?.render(
      <I18nProvider store={lunarStore}>
        <CalendarGrid
          value="2026-12-07"
          label="Air date"
          nowMs={nowMs}
          onSelect={(iso) => picked.push(iso)}
        />
      </I18nProvider>,
    ),
  );

  expect(
    container.querySelector("[data-calendar-month]")?.textContent,
  ).toContain("۱۴۴۸");
  const expectedDays = daysInCalendarMonth("islamic-umalqura", 1448, 6);
  const inMonthButtons = container.querySelectorAll(
    'button[data-cal-date^="1448-6-"]',
  );
  expect(inMonthButtons.length).toBe(expectedDays);

  const selectedLunar = container.querySelector<HTMLButtonElement>(
    'button[data-date="2026-12-07"]',
  )!;
  expect(selectedLunar.getAttribute("aria-pressed")).toBe("true");
  await act(async () => selectedLunar.click());
  expect(picked).toEqual(["2026-12-07"]);

  // Switch live to Persian-script Gregorian: header shows 2026 in Persian digits and emits canonical ISO
  await act(async () => {
    lunarStore.setCalendarPreference("gregory");
  });
  expect(
    container.querySelector("[data-calendar-month]")?.textContent,
  ).toContain("۲۰۲۶");
  const dec15 = container.querySelector<HTMLButtonElement>(
    'button[data-cal-date="2026-12-15"]',
  )!;
  expect(dec15.textContent).toBe("۱۵");
  expect(dec15.getAttribute("data-date")).toBe("2026-12-15");
  await act(async () => dec15.click());
  expect(picked).toEqual(["2026-12-07", "2026-12-15"]);
});

test("DueCell replaces native <input type=date> with shared CalendarGrid popover and saves local-midnight epoch ms", async () => {
  const store = makeStore("fa", "persian");
  const saved: EpisodeEntry[] = [];
  const nowMs = Date.UTC(2026, 11, 7, 12, 0, 0);
  const episode: EpisodeEntry = {
    id: "ep-1",
    seasonId: "s-1",
    number: 101,
    title: "Pilot",
    writerUserId: null,
    stage: null,
    dueAt: new Date(2026, 10, 10, 12, 0, 0).getTime(), // 2026-11-10 (19 Aban 1405)
    pages: null,
    openCount: null,
    locked: false,
    docIds: { script: "doc-1", outline: null, roomLog: null },
  };
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  await act(async () =>
    mounted?.render(
      <I18nProvider store={store}>
        <DueCell
          episode={episode}
          canEdit={true}
          now={nowMs}
          onSave={(next) => saved.push(next)}
        />
      </I18nProvider>,
    ),
  );

  // Zero native <input type="date"> anywhere in DOM
  expect(document.querySelector('input[type="date"]')).toBeNull();
  const trigger = container.querySelector<HTMLButtonElement>("button")!;
  expect(trigger.textContent).toBe("۱۹ آبان");

  await act(async () => trigger.click());
  expect(document.querySelector('input[type="date"]')).toBeNull();
  expect(document.querySelector("[data-calendar-month]")?.textContent).toBe(
    "آبان ۱۴۰۵",
  );

  // Pick 1 Aban 1405 (2026-10-23) -> saves local midnight epoch ms matching fromDateInput
  const aban1 = document.querySelector<HTMLButtonElement>(
    'button[data-cal-date="1405-8-1"]',
  )!;
  await act(async () => aban1.click());
  expect(saved[0]?.dueAt).toBe(new Date(2026, 9, 23).getTime());

  // Reopen and click Clear -> saves dueAt: null
  await act(async () => trigger.click());
  const clearBtn = [
    ...document.querySelectorAll<HTMLButtonElement>("button"),
  ].find((btn) => btn.textContent?.trim() === SERIES_WORDS.clearDue)!;
  await act(async () => clearBtn.click());
  expect(saved[1]?.dueAt).toBeNull();
});

test("Zero Franken-date surfaces: formatAirDate, formatAirDateFull, history day groups, BoardPrintHeader and search thisYear", async () => {
  const faFmt = createFormatters(resolveLocale("fa", ["fa-IR"]), "persian");
  const nowIn1405 = Date.UTC(2026, 11, 7, 12, 0, 0); // 16 Azar 1405

  // Across Solar Hijri Nowruz (2026-03-19 is 28 Esfand 1404; 2026-03-21 is 1 Farvardin 1405)
  const beforeNowruz = formatAirDate("2026-03-19", nowIn1405, faFmt);
  const afterNowruz = formatAirDate("2026-03-21", nowIn1405, faFmt);
  expect(beforeNowruz).toContain("۱۴۰۴");
  expect(beforeNowruz).not.toContain("2026");
  expect(beforeNowruz).not.toContain("۲۰۲۶");
  expect(afterNowruz).toContain("فروردین");
  expect(afterNowruz).not.toContain("۱۴۰۵");
  expect(afterNowruz).not.toContain("2026");

  // Full rundown export air date uses Solar Hijri year 1405, never Gregorian 2026
  const fullAir = formatAirDateFull("2026-12-07", faFmt);
  expect(fullAir).toContain("۱۴۰۵");
  expect(fullAir).not.toContain("2026");
  expect(fullAir).not.toContain("۲۰۲۶");

  // History day groups across Nowruz use active calendar year (1404 vs 1405), never Gregorian getFullYear()
  const { rows } = historyRows(
    {
      phase: { kind: "loaded" },
      items: [
        {
          id: "v-after",
          kind: "saved",
          name: null,
          createdAt: Date.UTC(2026, 2, 21, 10, 0, 0),
          createdByUserId: "u1",
          onDevice: false,
          position: null,
          engineVersion: null,
          summary: null,
        },
        {
          id: "v-before",
          kind: "saved",
          name: null,
          createdAt: Date.UTC(2026, 2, 19, 10, 0, 0),
          createdByUserId: "u1",
          onDevice: false,
          position: null,
          engineVersion: null,
          summary: null,
        },
      ],
      device: [],
      othersCanOpen: null,
      sinceMs: 0,
    },
    { userId: "u1", now: nowIn1405, opened: () => true, formatters: faFmt },
  );
  const groups = itemsOfHistoryRows(rows, [], false, nowIn1405, faFmt).filter(
    (item) => item.kind === "day",
  );
  expect(groups.length).toBe(2);
  expect(groups[0]?.label).not.toContain("۱۴۰۵");
  expect(groups[1]?.label).toContain("۱۴۰۴");
  expect(groups[1]?.label).not.toContain("2026");

  // Search "thisYear" preset resolves 1 Farvardin / 1 Muharram / 1 Jan into canonical ISO YYYY-MM-DD
  expect(changedPresetDate(nowIn1405, "thisYear", "persian")).toBe(
    "2026-03-21",
  );
  expect(
    changedPresetDate(Date.UTC(2026, 2, 19, 12, 0, 0), "thisYear", "persian"),
  ).toBe("2025-03-21");
  expect(changedPresetDate(nowIn1405, "thisYear", "islamic-umalqura")).toBe(
    "2026-06-16",
  );
  expect(changedPresetDate(nowIn1405, "thisYear", "gregory")).toBe(
    "2026-01-01",
  );

  // BoardPrintHeader renders active calendar full date (never hardcoded en-GB)
  const store = makeStore("fa", "persian");
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);
  await act(async () =>
    mounted?.render(
      <I18nProvider store={store}>
        <BoardPrintHeader
          projectTitle="سفر"
          activeSeason={null}
          summary={null}
          hasActiveFilter={false}
        />
      </I18nProvider>,
    ),
  );
  const printedDate = container.textContent ?? "";
  expect(printedDate).toContain(
    store.getSnapshot().formatters.formatFullDate(Date.now()),
  );
  expect(printedDate).not.toMatch(/\b20\d\d\b/);
});

test("CalendarGrid uses WAI-ARIA roving tabIndex (single Tab stop across 42 cells) and disables navigation at year bounds 0001 and 9999", async () => {
  const store = makeStore("en", "gregory");
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  await act(async () =>
    mounted?.render(
      <I18nProvider store={store}>
        <CalendarGrid
          value="2026-11-10"
          label="Air date"
          nowMs={Date.UTC(2026, 10, 10, 12, 0, 0)}
          onSelect={() => {}}
        />
      </I18nProvider>,
    ),
  );

  const dayButtons = () => [
    ...container.querySelectorAll<HTMLButtonElement>(
      '[role="grid"] button[data-date]',
    ),
  ];
  expect(dayButtons().length).toBe(42);
  expect(
    dayButtons()
      .filter((b) => b.tabIndex === 0)
      .map((b) => b.dataset.date),
  ).toEqual(["2026-11-10"]);
  expect(dayButtons().filter((b) => b.tabIndex === -1).length).toBe(41);

  // ArrowRight moves both DOM focus and roving tabIndex to 2026-11-11
  const nov10 = container.querySelector<HTMLButtonElement>(
    'button[data-date="2026-11-10"]',
  )!;
  await act(async () => {
    nov10.focus();
    nov10.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
  });
  expect(document.activeElement?.getAttribute("data-date")).toBe("2026-11-11");
  expect(
    dayButtons()
      .filter((b) => b.tabIndex === 0)
      .map((b) => b.dataset.date),
  ).toEqual(["2026-11-11"]);
  expect(dayButtons().filter((b) => b.tabIndex === -1).length).toBe(41);

  // Stepping to next month (without selected date) retains exactly 1 tabbable day (1st of month)
  const nextMonth = container.querySelector<HTMLButtonElement>(
    '[data-calendar-nav="next-month"]',
  )!;
  await act(async () => nextMonth.click());
  expect(
    dayButtons()
      .filter((b) => b.tabIndex === 0)
      .map((b) => b.dataset.date),
  ).toEqual(["2026-12-01"]);

  // Lower bound: 0001-01 disables prev-year and prev-month while keeping next-month and next-year enabled
  await act(async () =>
    mounted?.render(
      <I18nProvider store={store}>
        <CalendarGrid
          value="0001-01-01"
          label="Air date"
          nowMs={Date.UTC(2026, 10, 10, 12, 0, 0)}
          onSelect={() => {}}
        />
      </I18nProvider>,
    ),
  );
  const prevYear = () =>
    container.querySelector<HTMLButtonElement>(
      '[data-calendar-nav="prev-year"]',
    )!;
  const prevMonth = () =>
    container.querySelector<HTMLButtonElement>(
      '[data-calendar-nav="prev-month"]',
    )!;
  const nextMonthBtn = () =>
    container.querySelector<HTMLButtonElement>(
      '[data-calendar-nav="next-month"]',
    )!;
  const nextYear = () =>
    container.querySelector<HTMLButtonElement>(
      '[data-calendar-nav="next-year"]',
    )!;

  expect([
    prevYear().disabled,
    prevMonth().disabled,
    nextMonthBtn().disabled,
    nextYear().disabled,
  ]).toEqual([true, true, false, false]);

  // ArrowLeft from 0001-01-01 stays inside valid bounds and never steps into year 0000
  const jan1 = container.querySelector<HTMLButtonElement>(
    'button[data-date="0001-01-01"]',
  )!;
  const jan1Header = container.querySelector(
    "[data-calendar-month]",
  )?.textContent;
  await act(async () => {
    jan1.focus();
    jan1.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }),
    );
  });
  expect(container.querySelector("[data-calendar-month]")?.textContent).toBe(
    jan1Header,
  );

  // Mid-year 0001-06 disables only prev-year
  await act(async () =>
    mounted?.render(
      <I18nProvider store={store}>
        <CalendarGrid
          value="0001-06-15"
          label="Air date"
          nowMs={Date.UTC(2026, 10, 10, 12, 0, 0)}
          onSelect={() => {}}
        />
      </I18nProvider>,
    ),
  );
  expect([
    prevYear().disabled,
    prevMonth().disabled,
    nextMonthBtn().disabled,
    nextYear().disabled,
  ]).toEqual([true, false, false, false]);

  // Upper bound: 9999-12 disables next-month and next-year while keeping prev-year and prev-month enabled
  await act(async () =>
    mounted?.render(
      <I18nProvider store={store}>
        <CalendarGrid
          value="9999-12-31"
          label="Air date"
          nowMs={Date.UTC(2026, 10, 10, 12, 0, 0)}
          onSelect={() => {}}
        />
      </I18nProvider>,
    ),
  );
  expect([
    prevYear().disabled,
    prevMonth().disabled,
    nextMonthBtn().disabled,
    nextYear().disabled,
  ]).toEqual([false, false, true, true]);
});
