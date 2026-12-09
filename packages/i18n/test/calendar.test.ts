import { expect, test } from "bun:test";
import {
  AR_PERSIAN_MONTHS,
  CALENDAR_IDS,
  EMPTY_CORE_OVERLAY,
  calendarDateToIso,
  calendarToUtcNoon,
  calendarYearStartIso,
  createFormatters,
  createI18nStore,
  dayNumber,
  daysInCalendarMonth,
  isCalendarId,
  isCalendarPreference,
  isoToCalendarDate,
  isoToUtcNoon,
  monthCalendarCells,
  resolveCalendar,
  resolveLocale,
  sameCalendarYear,
  shiftCalendarMonth,
  utcNoonToIso,
} from "../src/index.ts";
import type { CalendarId } from "../src/index.ts";

const ARABIC_CONTAMINATION_IN_FA =
  /[\u0643\u064A\u0649\u0629\u0640\u0660-\u0669]/;
const TUE_17_NOV_2026_14_10 = new Date(2026, 10, 17, 14, 10, 5).getTime();

test("calendar guards and locale defaults follow ADR 0097", () => {
  expect(CALENDAR_IDS).toEqual(["gregory", "persian", "islamic-umalqura"]);
  expect([
    isCalendarId("gregory"),
    isCalendarId("persian"),
    isCalendarId("islamic-umalqura"),
    isCalendarId("auto"),
    isCalendarId("hebrew"),
    isCalendarPreference("auto"),
    isCalendarPreference("persian"),
    isCalendarPreference("hebrew"),
  ]).toEqual([true, true, true, false, false, true, true, false]);

  expect([
    resolveCalendar("auto", "en"),
    resolveCalendar("auto", "ar"),
    resolveCalendar("auto", "fr"),
    resolveCalendar("auto", "es"),
    resolveCalendar("auto", "fa"),
    resolveCalendar("persian", "en"),
    resolveCalendar("gregory", "fa"),
    resolveCalendar("islamic-umalqura", "ar"),
  ]).toEqual([
    "gregory",
    "gregory",
    "gregory",
    "gregory",
    "persian",
    "persian",
    "gregory",
    "islamic-umalqura",
  ]);
});

test("101-year (1970-2070) ISO <-> Calendar round-trip holds with zero failures across all 3 calendars", () => {
  const startUtc = isoToUtcNoon("1970-01-01")!;
  const endUtc = isoToUtcNoon("2070-12-31")!;
  const dayMs = 86_400_000;
  let checked = 0;

  for (let utc = startUtc; utc <= endUtc; utc += dayMs) {
    const iso = utcNoonToIso(utc);
    for (const calendar of CALENDAR_IDS) {
      const parts = isoToCalendarDate(calendar, iso);
      if (parts === null) {
        throw new Error(`Missing parts for ${calendar} ${iso}`);
      }
      const back = calendarDateToIso(
        calendar,
        parts.year,
        parts.month,
        parts.day,
      );
      if (back !== iso) {
        throw new Error(
          `Round-trip mismatch for ${calendar} ${iso}: got ${JSON.stringify(parts)} -> ${back}`,
        );
      }
      checked += 1;
    }
  }
  expect(checked).toBe(36_890 * 3);
});

test("Solar Hijri leap years (Esfand 29/30) and Lunar Hijri Umm al-Qura 1448 AH month lengths are exact", () => {
  // Known anchor: 2026-11-17 = Solar Hijri 1405-08-26 = Umm al-Qura 1448-06-07
  expect(isoToCalendarDate("persian", "2026-11-17")).toEqual({
    year: 1405,
    month: 8,
    day: 26,
  });
  expect(isoToCalendarDate("islamic-umalqura", "2026-11-17")).toEqual({
    year: 1448,
    month: 6,
    day: 7,
  });
  expect(calendarDateToIso("persian", 1405, 8, 26)).toBe("2026-11-17");
  expect(calendarDateToIso("islamic-umalqura", 1448, 6, 7)).toBe("2026-11-17");

  // Solar Hijri Esfand leap-year accuracy: 1402 (29), 1403 (30 -> 2025-03-20), 1404 (29), 1408 (30 -> 2030-03-20)
  expect([
    daysInCalendarMonth("persian", 1402, 12),
    daysInCalendarMonth("persian", 1403, 12),
    daysInCalendarMonth("persian", 1404, 12),
    daysInCalendarMonth("persian", 1408, 12),
  ]).toEqual([29, 30, 29, 30]);
  expect(calendarDateToIso("persian", 1403, 12, 30)).toBe("2025-03-20");
  expect(calendarDateToIso("persian", 1404, 12, 30)).toBeNull();
  expect(calendarDateToIso("persian", 1408, 12, 30)).toBe("2030-03-20");
  expect(calendarDateToIso("persian", 1405, 1, 1)).toBe("2026-03-21");

  // Solar Hijri months 1-6 have 31 days, 7-11 have 30 days
  const sh1405Lengths = Array.from({ length: 12 }, (_, i) =>
    daysInCalendarMonth("persian", 1405, i + 1),
  );
  expect(sh1405Lengths).toEqual([
    31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29,
  ]);

  // Umm al-Qura 1448 AH exact month lengths & invalid 30th-day rejection
  const ah1448Lengths = Array.from({ length: 12 }, (_, i) =>
    daysInCalendarMonth("islamic-umalqura", 1448, i + 1),
  );
  expect(ah1448Lengths).toEqual([
    29, 30, 29, 30, 30, 29, 30, 30, 29, 30, 29, 30,
  ]);
  expect(calendarDateToIso("islamic-umalqura", 1448, 1, 30)).toBeNull();
  expect(calendarDateToIso("islamic-umalqura", 1448, 6, 30)).toBeNull();
  expect(calendarDateToIso("islamic-umalqura", 1448, 2, 30)).not.toBeNull();

  // Invalid inputs fail cleanly with null
  expect(isoToCalendarDate("gregory", "2026-02-30")).toBeNull();
  expect(calendarDateToIso("gregory", 2026, 2, 29)).toBeNull();
  expect(calendarDateToIso("gregory", 2024, 2, 29)).toBe("2024-02-29");
});

test("calendarToUtcNoon and calendarDateToIso reject out-of-range and non-positive years without throwing", () => {
  const invalidYears = [
    -500,
    -1,
    0,
    10_000,
    300_000,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    2026.5,
  ];
  for (const calendar of CALENDAR_IDS) {
    for (const year of invalidYears) {
      expect(calendarToUtcNoon(calendar, year, 1, 1)).toBeNull();
      expect(calendarDateToIso(calendar, year, 1, 1)).toBeNull();
    }
  }

  // Non-Gregorian years that exceed canonical 4-digit ISO 9999-12-31 return null cleanly
  expect(calendarDateToIso("persian", 9378, 10, 10)).toBe("9999-12-31");
  expect(calendarDateToIso("persian", 9378, 10, 11)).toBeNull();
  expect(calendarDateToIso("persian", 9500, 1, 1)).toBeNull();
  expect(calendarDateToIso("islamic-umalqura", 9666, 4, 2)).toBe("9999-12-31");
  expect(calendarDateToIso("islamic-umalqura", 9666, 4, 3)).toBeNull();
  expect(calendarDateToIso("islamic-umalqura", 9999, 1, 1)).toBeNull();

  // Year 1 boundaries across all 3 calendars map to valid 4-digit ISO strings (never JS 1901)
  expect(calendarDateToIso("gregory", 1, 1, 1)).toBe("0001-01-01");
  expect(isoToCalendarDate("gregory", "0001-01-01")).toEqual({
    year: 1,
    month: 1,
    day: 1,
  });
  expect(calendarDateToIso("persian", 1, 1, 1)).toBe("0622-03-21");
  expect(calendarDateToIso("islamic-umalqura", 1, 1, 1)).toBe("0622-07-19");
});

test("shiftCalendarMonth wraps years cleanly and monthCalendarCells builds valid 42-cell grids", () => {
  expect([
    shiftCalendarMonth(1405, 1, -1),
    shiftCalendarMonth(1405, 12, 1),
    shiftCalendarMonth(1403, 12, 12),
    shiftCalendarMonth(1448, 2, -14),
    shiftCalendarMonth(2026, 11, 2),
  ]).toEqual([
    { year: 1404, month: 12 },
    { year: 1406, month: 1 },
    { year: 1404, month: 12 },
    { year: 1446, month: 12 },
    { year: 2027, month: 1 },
  ]);

  // 42-cell grid for Solar Hijri Aban 1405 starting Saturday (weekStart: 6)
  // Aban 1, 1405 = 2026-10-23 (Friday): leading days = (5 - 6 + 7) % 7 = 6 (Sat Oct 17 .. Thu Oct 22)
  const cells = monthCalendarCells("persian", 1405, 8, 6);
  expect(cells).toHaveLength(42);
  expect(cells[0]?.iso).toBe("2026-10-17");
  expect(cells[0]?.inMonth).toBe(false);
  expect(cells[6]).toEqual({
    iso: "2026-10-23",
    year: 1405,
    month: 8,
    day: 1,
    inMonth: true,
  });
  expect(cells.filter((c) => c.inMonth)).toHaveLength(30);
  // Every cell is strictly +1 UTC day from the previous
  for (let i = 1; i < cells.length; i += 1) {
    const prev = isoToUtcNoon(cells[i - 1]!.iso)!;
    const curr = isoToUtcNoon(cells[i]!.iso)!;
    expect(curr - prev).toBe(86_400_000);
  }

  // Year start boundaries across calendars for 2026-11-17 (1405-08-26 SH / 1448-06-07 AH)
  expect(calendarYearStartIso("gregory", TUE_17_NOV_2026_14_10)).toBe(
    "2026-01-01",
  );
  expect(calendarYearStartIso("persian", TUE_17_NOV_2026_14_10)).toBe(
    "2026-03-21",
  );
  expect(calendarYearStartIso("islamic-umalqura", TUE_17_NOV_2026_14_10)).toBe(
    "2026-06-16",
  );
});

test("multi-calendar formatters prevent Franken-dates, CLDR typos and reversed Persian headers", () => {
  // 2026-03-19 (Esfand 28, 1404) vs 2026-03-21 (Farvardin 1, 1405):
  // SAME Gregorian year (2026), DIFFERENT Solar Hijri years (1404 vs 1405)!
  const esfand1404 = new Date(2026, 2, 19, 12, 0, 0).getTime();
  const farvardin1405 = new Date(2026, 2, 21, 12, 0, 0).getTime();
  expect(sameCalendarYear("gregory", esfand1404, farvardin1405)).toBe(true);
  expect(sameCalendarYear("persian", esfand1404, farvardin1405)).toBe(false);

  const faSolar = createFormatters(resolveLocale("fa"));
  expect(faSolar.calendar).toBe("persian");
  expect(faSolar.formatCount(12345)).toBe("۱۲٬۳۴۵");
  expect(faSolar.formatNumber(12345)).toBe("۱۲٬۳۴۵");
  expect(faSolar.formatPercent(0.85)).toBe("۸۵٪");
  expect(faSolar.formatTime(TUE_17_NOV_2026_14_10)).toBe("14:10");
  expect(faSolar.formatMonthYear(1405, 8)).toBe("آبان ۱۴۰۵");
  expect(faSolar.formatDayGroup(esfand1404, farvardin1405)).toContain("۱۴۰۴");
  expect(faSolar.formatAirDate("2026-03-19", farvardin1405)).toContain("۱۴۰۴");
  expect(faSolar.formatAirDate("2026-11-17", farvardin1405)).not.toContain(
    "۱۴۰۵",
  );
  expect(faSolar.formatAirDateFull("2026-11-17")).toContain("۱۴۰۵");
  expect(faSolar.formatPosition(3, 17)).toBe("۳ از ۱۷");

  // Persian Lunar Hijri & Gregorian formatting + zero Arabic script contamination
  const faLunar = createFormatters(resolveLocale("fa", [], "islamic-umalqura"));
  expect(faLunar.formatMonthYear(1448, 6)).toBe("جمادی‌الثانی ۱۴۴۸");
  const faGreg = createFormatters(resolveLocale("fa", [], "gregory"));
  expect(faGreg.formatMonthYear(2026, 11)).toBe("نوامبر ۲۰۲۶");
  for (const fmt of [faSolar, faLunar, faGreg]) {
    for (let m = 1; m <= 12; m += 1) {
      const y =
        fmt.calendar === "persian"
          ? 1405
          : fmt.calendar === "islamic-umalqura"
            ? 1448
            : 2026;
      const header = fmt.formatMonthYear(y, m);
      expect(
        ARABIC_CONTAMINATION_IN_FA.test(header),
        `Contamination in ${header}`,
      ).toBe(false);
    }
  }

  // Arabic + Solar Hijri uses canonical AR_PERSIAN_MONTHS (0 CLDR typos)
  const arSolar = createFormatters(resolveLocale("ar", ["ar-SA"], "persian"));
  const arSolarHeaders = Array.from({ length: 12 }, (_, i) =>
    arSolar.formatMonthYear(1405, i + 1),
  );
  expect(arSolarHeaders).toEqual(AR_PERSIAN_MONTHS.map((m) => `${m} 1405`));
  expect(arSolar.formatDate(TUE_17_NOV_2026_14_10)).toBe("26 آبان");
  expect(arSolar.formatFullDate(TUE_17_NOV_2026_14_10)).toBe(
    "26 آبان 1405 هـ.ش",
  );

  // Latin locales use full non-Gregorian month names and no raw ASCII backticks
  const enLunar = createFormatters(resolveLocale("en", [], "islamic-umalqura"));
  expect(enLunar.formatMonthYear(1448, 6)).toContain("Jumada II");
  const frLunar = createFormatters(resolveLocale("fr", [], "islamic-umalqura"));
  for (let m = 1; m <= 12; m += 1) {
    const header = frLunar.formatMonthYear(1448, m);
    expect(header.includes("`"), `Raw ASCII backtick in ${header}`).toBe(false);
  }
});

test("I18nStore.setCalendarPreference synchronously rebuilds formatters and respects locale defaults", () => {
  const store = createI18nStore();
  let notifications = 0;
  const unsub = store.subscribe(() => {
    notifications += 1;
  });

  // Default English: auto -> gregory
  expect(store.getSnapshot().calendarPreference).toBe("auto");
  expect(store.getSnapshot().calendar).toBe("gregory");

  // Switch to Persian while calendarPreference === "auto" -> resolves to "persian"
  store.applyLocale("fa", resolveLocale("fa"), EMPTY_CORE_OVERLAY);
  expect(notifications).toBe(1);
  expect(store.getSnapshot().calendarPreference).toBe("auto");
  expect(store.getSnapshot().calendar).toBe("persian");
  expect(store.getSnapshot().resolved.intlTag).toBe(
    "fa-u-ca-persian-nu-arabext",
  );
  expect(store.getSnapshot().formatters.calendar).toBe("persian");

  // Explicit override to Lunar Hijri rebuilds formatters synchronously
  store.setCalendarPreference("islamic-umalqura");
  expect(notifications).toBe(2);
  expect(store.getSnapshot().calendarPreference).toBe("islamic-umalqura");
  expect(store.getSnapshot().calendar).toBe("islamic-umalqura");
  expect(store.getSnapshot().resolved.intlTag).toBe(
    "fa-u-ca-islamic-umalqura-nu-arabext",
  );

  // Idempotent call does not notify again
  store.setCalendarPreference("islamic-umalqura");
  expect(notifications).toBe(2);

  // Switching locale preserves explicit override
  store.applyLocale("en", resolveLocale("en"), EMPTY_CORE_OVERLAY);
  expect(notifications).toBe(3);
  expect(store.getSnapshot().calendarPreference).toBe("islamic-umalqura");
  expect(store.getSnapshot().calendar).toBe("islamic-umalqura");

  // Returning to "auto" restores English default ("gregory")
  store.setCalendarPreference("auto");
  expect(notifications).toBe(4);
  expect(store.getSnapshot().calendar).toBe("gregory");

  // Explicit 4th arg on applyLocale sets calendarPreference atomically
  const cal: CalendarId = "persian";
  store.applyLocale("ar", resolveLocale("ar"), EMPTY_CORE_OVERLAY, cal);
  expect(store.getSnapshot().calendarPreference).toBe("persian");
  expect(store.getSnapshot().calendar).toBe("persian");
  unsub();
});

test("years 0001, 0050 and 9999 format without 1900-promotion and clamp out-of-bounds cleanly across all 3 calendars", () => {
  const isoRe = /^\d{4}-\d{2}-\d{2}$/;
  const assertValidCells = (
    calendar: CalendarId,
    cells: ReturnType<typeof monthCalendarCells>,
  ) => {
    expect(cells.length).toBeGreaterThan(0);
    for (let i = 0; i < cells.length; i += 1) {
      const cell = cells[i]!;
      expect(isoRe.test(cell.iso), `Non-4-digit ISO: ${cell.iso}`).toBe(true);
      expect(cell.iso >= "0001-01-01" && cell.iso <= "9999-12-31").toBe(true);
      expect(cell.year).toBeGreaterThanOrEqual(1);
      expect(cell.year).toBeLessThanOrEqual(9999);
      expect(calendarDateToIso(calendar, cell.year, cell.month, cell.day)).toBe(
        cell.iso,
      );
      if (i > 0) {
        const prev = isoToUtcNoon(cells[i - 1]!.iso)!;
        const curr = isoToUtcNoon(cell.iso)!;
        expect(curr - prev).toBe(86_400_000);
      }
    }
  };

  // Boundary months emit zero 0000/10000 spillover ISOs and keep year 0050 exact (never 1950)
  const greg0001Sun = monthCalendarCells("gregory", 1, 1, 0);
  assertValidCells("gregory", greg0001Sun);
  expect(greg0001Sun[0]).toEqual({
    iso: "0001-01-01",
    year: 1,
    month: 1,
    day: 1,
    inMonth: true,
  });

  const greg0050 = monthCalendarCells("gregory", 50, 6, 1);
  assertValidCells("gregory", greg0050);
  expect(greg0050).toHaveLength(42);
  expect(greg0050.filter((c) => c.inMonth)).toHaveLength(30);
  expect(greg0050.find((c) => c.inMonth)?.iso).toBe("0050-06-01");

  const greg9999 = monthCalendarCells("gregory", 9999, 12, 1);
  assertValidCells("gregory", greg9999);
  expect(greg9999.at(-1)).toEqual({
    iso: "9999-12-31",
    year: 9999,
    month: 12,
    day: 31,
    inMonth: true,
  });

  const persian0001 = monthCalendarCells("persian", 1, 1, 6);
  assertValidCells("persian", persian0001);
  expect(persian0001[0]).toEqual({
    iso: "0622-03-21",
    year: 1,
    month: 1,
    day: 1,
    inMonth: true,
  });

  const persian0050 = monthCalendarCells("persian", 50, 6, 6);
  assertValidCells("persian", persian0050);
  expect(persian0050).toHaveLength(42);
  expect(persian0050.filter((c) => c.inMonth)).toHaveLength(31);

  const persianMax = monthCalendarCells("persian", 9378, 10, 6);
  assertValidCells("persian", persianMax);
  expect(persianMax.at(-1)).toEqual({
    iso: "9999-12-31",
    year: 9378,
    month: 10,
    day: 10,
    inMonth: true,
  });

  const hijri0001 = monthCalendarCells("islamic-umalqura", 1, 1, 0);
  assertValidCells("islamic-umalqura", hijri0001);
  expect(hijri0001[0]).toEqual({
    iso: "0622-07-19",
    year: 1,
    month: 1,
    day: 1,
    inMonth: true,
  });

  const hijri0050 = monthCalendarCells("islamic-umalqura", 50, 6, 0);
  assertValidCells("islamic-umalqura", hijri0050);
  expect(hijri0050).toHaveLength(42);

  const hijriMax = monthCalendarCells("islamic-umalqura", 9666, 4, 0);
  assertValidCells("islamic-umalqura", hijriMax);
  expect(hijriMax.at(-1)).toEqual({
    iso: "9999-12-31",
    year: 9666,
    month: 4,
    day: 2,
    inMonth: true,
  });

  // Out-of-bounds months clamp to exact min/max boundaries instead of falling back to Date.UTC
  expect(monthCalendarCells("gregory", 0, 12, 0)).toEqual(greg0001Sun);
  expect(monthCalendarCells("gregory", -5, 6, 0)).toEqual(greg0001Sun);
  expect(monthCalendarCells("gregory", 10_000, 1, 1)).toEqual(greg9999);
  expect(monthCalendarCells("persian", 0, 12, 6)).toEqual(persian0001);
  expect(monthCalendarCells("persian", 9500, 1, 6)).toEqual(persianMax);
  expect(monthCalendarCells("islamic-umalqura", 0, 12, 0)).toEqual(hijri0001);
  expect(monthCalendarCells("islamic-umalqura", 9999, 1, 0)).toEqual(hijriMax);

  // shiftCalendarMonth and utcNoonToIso clamp cleanly to 0001..9999 and calendar upper bounds
  expect([
    shiftCalendarMonth(1, 1, -1),
    shiftCalendarMonth(1, 5, -12),
    shiftCalendarMonth(9999, 12, 1),
    shiftCalendarMonth(9378, 10, 1, "persian"),
    shiftCalendarMonth(9666, 4, 1, "islamic-umalqura"),
  ]).toEqual([
    { year: 1, month: 1 },
    { year: 1, month: 1 },
    { year: 9999, month: 12 },
    { year: 9378, month: 10 },
    { year: 9666, month: 4 },
  ]);
  expect(utcNoonToIso(isoToUtcNoon("0001-01-01")! - 86_400_000)).toBe(
    "0001-01-01",
  );
  expect(utcNoonToIso(isoToUtcNoon("9999-12-31")! + 86_400_000)).toBe(
    "9999-12-31",
  );

  // formatMonthYear clamps out-of-bounds cleanly without Date.UTC misinterpretation across all 3 calendars
  const enGreg = createFormatters(resolveLocale("en"));
  const faSolar = createFormatters(resolveLocale("fa"));
  const arSolar = createFormatters(resolveLocale("ar", ["ar-SA"], "persian"));
  const arHijri = createFormatters(
    resolveLocale("ar", ["ar-SA"], "islamic-umalqura"),
  );
  expect([
    enGreg.formatMonthYear(1, 1),
    enGreg.formatMonthYear(0, 12),
    enGreg.formatMonthYear(50, 6),
    enGreg.formatMonthYear(9999, 12),
    enGreg.formatMonthYear(10_000, 1),
  ]).toEqual(["Jan 1", "Jan 1", "Jun 50", "Dec 9999", "Dec 9999"]);
  expect([
    faSolar.formatMonthYear(1, 1),
    faSolar.formatMonthYear(0, 12),
    faSolar.formatMonthYear(50, 6),
    faSolar.formatMonthYear(9500, 1),
  ]).toEqual(["فروردین ۱", "فروردین ۱", "شهریور ۵۰", "دی ۹۳۷۸"]);
  expect([
    arSolar.formatMonthYear(1, 1),
    arSolar.formatMonthYear(0, 12),
    arSolar.formatMonthYear(50, 6),
    arSolar.formatMonthYear(9500, 1),
  ]).toEqual(["فروردين 1", "فروردين 1", "شهريور 50", "دي 9378"]);
  expect(arHijri.formatMonthYear(0, 12)).toBe(arHijri.formatMonthYear(1, 1));
  expect(arHijri.formatMonthYear(9999, 1)).toBe(
    arHijri.formatMonthYear(9666, 4),
  );

  // localNoonFromIso and dayNumber preserve years 0001..0099 without promoting to 1901..1999
  expect(enGreg.formatAirDateFull("0001-01-01")).toBe("Mon 1 Jan 1");
  expect(enGreg.formatAirDateFull("0050-06-15")).toBe("Wed 15 Jun 50");
  expect(enGreg.formatAirDateFull("9999-12-31")).toBe("Fri 31 Dec 9999");
  expect(enGreg.formatAirDateFull("0000-12-31")).toBe("0000-12-31");
  expect(enGreg.formatAirDate("0050-06-15", TUE_17_NOV_2026_14_10)).toBe(
    "Wed 15 Jun 50",
  );
  expect(enGreg.formatAirDate("0000-12-31", TUE_17_NOV_2026_14_10)).toBe("");
  const y50 = new Date(0);
  y50.setFullYear(50, 5, 15);
  y50.setHours(12, 0, 0, 0);
  const y50Next = new Date(0);
  y50Next.setFullYear(50, 5, 16);
  y50Next.setHours(12, 0, 0, 0);
  expect(dayNumber(y50Next.getTime()) - dayNumber(y50.getTime())).toBe(1);
  expect(dayNumber(y50.getTime())).toBeLessThan(0);
});
