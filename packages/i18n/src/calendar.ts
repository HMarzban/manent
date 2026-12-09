// Pure zero-dependency UTC-noon ICU multi-calendar engine (Gregorian, Solar Hijri and Lunar Hijri Umm al-Qura).
import { CALENDAR_IDS } from "./types.ts";
import type {
  CalendarDateParts,
  CalendarGridCell,
  CalendarId,
  CalendarPreference,
  LocaleId,
  WeekStartDay,
} from "./types.ts";

const DAY_MS = 86_400_000;
const NOON_MS = 12 * 3_600_000;
const GRID_CELLS = 42;
const MIN_YEAR = 1;
const MAX_YEAR = 9999;
const MIN_ISO_UTC = Date.parse("0001-01-01T12:00:00Z");
const MAX_ISO_UTC = Date.parse("9999-12-31T12:00:00Z");
const MIN_DAY_INDEX = Math.floor(MIN_ISO_UTC / DAY_MS);
const MAX_DAY_INDEX = Math.floor(MAX_ISO_UTC / DAY_MS);
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const CALENDAR_SET: ReadonlySet<string> = new Set(CALENDAR_IDS);
const PARTS_FORMATTERS = new Map<CalendarId, Intl.DateTimeFormat>();
const MAX_MONTH_CACHE = new Map<
  CalendarId,
  { readonly year: number; readonly month: number }
>();

const pad2 = (n: number): string => String(n).padStart(2, "0");
const pad4 = (n: number): string => String(n).padStart(4, "0");
const toNoon = (dayIndex: number): number => dayIndex * DAY_MS + NOON_MS;
const clampDayIndex = (dayIndex: number): number =>
  Math.min(MAX_DAY_INDEX, Math.max(MIN_DAY_INDEX, dayIndex));

function maxCalendarMonth(calendar: CalendarId): {
  readonly year: number;
  readonly month: number;
} {
  let cached = MAX_MONTH_CACHE.get(calendar);
  if (cached === undefined) {
    const parts = utcNoonToCalendar(calendar, MAX_ISO_UTC);
    cached = { year: parts.year, month: parts.month };
    MAX_MONTH_CACHE.set(calendar, cached);
  }
  return cached;
}

/** Clamps a 1-based `{ year, month }` pair to `calendar`'s valid ISO `0001-01-01..9999-12-31` bounds. */
export function clampCalendarMonth(
  calendar: CalendarId,
  year: number,
  month: number,
): { readonly year: number; readonly month: number } {
  const max = maxCalendarMonth(calendar);
  if (!Number.isFinite(year) || !Number.isFinite(month)) {
    return year === Number.POSITIVE_INFINITY
      ? max
      : { year: MIN_YEAR, month: 1 };
  }
  const y = Math.trunc(year);
  const m = Math.min(12, Math.max(1, Math.trunc(month)));
  if (y < MIN_YEAR) return { year: MIN_YEAR, month: 1 };
  if (y > max.year || (y === max.year && m > max.month)) return max;
  return { year: y, month: m };
}

function gregorianUtcNoon(
  year: number,
  month: number,
  day: number,
): number | null {
  if (year < MIN_YEAR || year > MAX_YEAR) return null;
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(12, 0, 0, 0);
  const utc = date.getTime();
  if (
    !Number.isFinite(utc) ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return utc;
}

function partsFormatter(calendar: CalendarId): Intl.DateTimeFormat {
  let formatter = PARTS_FORMATTERS.get(calendar);
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat(`en-u-ca-${calendar}-nu-latn`, {
      timeZone: "UTC",
      era: "short",
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    PARTS_FORMATTERS.set(calendar, formatter);
  }
  return formatter;
}

function compareParts(a: CalendarDateParts, b: CalendarDateParts): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

export function isCalendarId(value: unknown): value is CalendarId {
  return typeof value === "string" && CALENDAR_SET.has(value);
}

export function isCalendarPreference(
  value: unknown,
): value is CalendarPreference {
  return value === "auto" || isCalendarId(value);
}

/** Resolves a personal `CalendarPreference` against `locale` (`fa` defaults to `"persian"`, all others to `"gregory"`). */
export function resolveCalendar(
  preference: CalendarPreference,
  locale: LocaleId,
): CalendarId {
  if (preference !== "auto") return preference;
  return locale === "fa" ? "persian" : "gregory";
}

/** Parses canonical Gregorian `YYYY-MM-DD` to a UTC-noon epoch instant (`12:00:00Z`), or `null` when invalid. */
export function isoToUtcNoon(iso: string): number | null {
  const match = ISO_DATE.exec(iso.trim());
  if (match === null) return null;
  return gregorianUtcNoon(Number(match[1]), Number(match[2]), Number(match[3]));
}

/** Formats a UTC-noon epoch instant as canonical Gregorian `YYYY-MM-DD`, clamped to `0001-01-01..9999-12-31`. */
export function utcNoonToIso(utcNoonMs: number): string {
  const clamped = Math.min(MAX_ISO_UTC, Math.max(MIN_ISO_UTC, utcNoonMs));
  const date = new Date(clamped);
  return `${pad4(date.getUTCFullYear())}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

/** Returns the local Gregorian `YYYY-MM-DD` for an epoch millisecond instant. */
export function localInstantToIso(at: number): string {
  const date = new Date(at);
  return `${pad4(date.getFullYear())}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Projects a UTC-noon epoch instant into 1-based `{ year, month, day }` parts in `calendar`. */
export function utcNoonToCalendar(
  calendar: CalendarId,
  utcNoonMs: number,
): CalendarDateParts {
  if (calendar === "gregory") {
    const date = new Date(utcNoonMs);
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
    };
  }
  let year = 0;
  let month = 0;
  let day = 0;
  let beforeEra = false;
  for (const part of partsFormatter(calendar).formatToParts(utcNoonMs)) {
    if (part.type === "year") year = Number(part.value);
    else if (part.type === "month") month = Number(part.value);
    else if (part.type === "day") day = Number(part.value);
    else if (part.type === "era") {
      beforeEra =
        part.value === "Before Hijra" ||
        part.value === "BH" ||
        part.value === "BC" ||
        part.value === "BCE";
    }
  }
  return { year: beforeEra && year > 0 ? 1 - year : year, month, day };
}

/**
 * Inverts a 1-based `{ year, month, day }` in `calendar` to its UTC-noon epoch instant (`12:00:00Z`),
 * returning `null` when that day does not exist in the calendar or falls outside canonical ISO `0001-01-01..9999-12-31`.
 */
export function calendarToUtcNoon(
  calendar: CalendarId,
  year: number,
  month: number,
  day: number,
): number | null {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < MIN_YEAR ||
    year > MAX_YEAR ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  if (calendar === "gregory") {
    return gregorianUtcNoon(year, month, day);
  }

  let estDays: number;
  if (calendar === "persian") {
    const monthOffset = month <= 7 ? (month - 1) * 31 : 186 + (month - 7) * 30;
    const baseYear = Math.min(MAX_YEAR, year + 621);
    const baseUtc = gregorianUtcNoon(baseYear, 3, 21) ?? MAX_ISO_UTC;
    estDays = clampDayIndex(
      Math.floor(baseUtc / DAY_MS) + monthOffset + day - 1,
    );
  } else {
    const daysFromEpoch = Math.round(
      (year - 1) * 354.36706 + (month - 1) * 29.530588 + (day - 1),
    );
    const epochUtc = gregorianUtcNoon(622, 7, 19)!;
    estDays = clampDayIndex(Math.floor(epochUtc / DAY_MS) + daysFromEpoch);
  }

  const target: CalendarDateParts = { year, month, day };
  const initialCmp = compareParts(
    target,
    utcNoonToCalendar(calendar, toNoon(estDays)),
  );
  if (initialCmp === 0) return toNoon(estDays);

  let lo = estDays;
  let hi = estDays;
  let span = 4;
  if (initialCmp > 0) {
    while (compareParts(target, utcNoonToCalendar(calendar, toNoon(hi))) > 0) {
      if (hi >= MAX_DAY_INDEX) return null;
      lo = hi;
      hi = Math.min(MAX_DAY_INDEX, hi + span);
      span *= 2;
    }
  } else {
    while (compareParts(target, utcNoonToCalendar(calendar, toNoon(lo))) < 0) {
      if (lo <= MIN_DAY_INDEX) return null;
      hi = lo;
      lo = Math.max(MIN_DAY_INDEX, lo - span);
      span *= 2;
    }
  }

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const cmp = compareParts(target, utcNoonToCalendar(calendar, toNoon(mid)));
    if (cmp === 0) return toNoon(mid);
    if (cmp > 0) lo = mid + 1;
    else hi = mid - 1;
  }
  return null;
}

/** Converts canonical Gregorian `YYYY-MM-DD` to 1-based `{ year, month, day }` in `calendar`, or `null` when invalid. */
export function isoToCalendarDate(
  calendar: CalendarId,
  iso: string,
): CalendarDateParts | null {
  const utc = isoToUtcNoon(iso);
  return utc === null ? null : utcNoonToCalendar(calendar, utc);
}

/** Converts 1-based `{ year, month, day }` in `calendar` back to canonical Gregorian `YYYY-MM-DD`, or `null` when invalid. */
export function calendarDateToIso(
  calendar: CalendarId,
  year: number,
  month: number,
  day: number,
): string | null {
  const utc = calendarToUtcNoon(calendar, year, month, day);
  if (utc === null || utc < MIN_ISO_UTC || utc > MAX_ISO_UTC) return null;
  return utcNoonToIso(utc);
}

/** Shifts a 1-based `{ year, month }` pair by `deltaMonths` across any 12-month calendar, clamped to `0001–9999` (or `calendar`'s ISO bounds). */
export function shiftCalendarMonth(
  year: number,
  month: number,
  deltaMonths: number,
  calendar?: CalendarId,
): { readonly year: number; readonly month: number } {
  const zero = year * 12 + (month - 1) + deltaMonths;
  const minZero = MIN_YEAR * 12;
  const max =
    calendar === undefined
      ? { year: MAX_YEAR, month: 12 }
      : maxCalendarMonth(calendar);
  const maxZero = max.year * 12 + (max.month - 1);
  const clamped = Math.min(maxZero, Math.max(minZero, zero));
  const nextYear = Math.floor(clamped / 12);
  const nextMonth = clamped - nextYear * 12 + 1;
  return { year: nextYear, month: nextMonth };
}

/** Exact number of days in the 1-based `{ year, month }` of `calendar` (handles Gregorian leap Feb, Esfand 29/30 and Umm al-Qura 29/30). */
export function daysInCalendarMonth(
  calendar: CalendarId,
  year: number,
  month: number,
): number {
  if (calendar === "gregory") {
    if (
      !Number.isInteger(year) ||
      !Number.isInteger(month) ||
      year < MIN_YEAR ||
      year > MAX_YEAR ||
      month < 1 ||
      month > 12
    ) {
      return 30;
    }
    const date = new Date(0);
    date.setUTCFullYear(year, month, 0);
    return date.getUTCDate();
  }
  const start = calendarToUtcNoon(calendar, year, month, 1);
  const next = shiftCalendarMonth(year, month, 1);
  const end = calendarToUtcNoon(calendar, next.year, next.month, 1);
  if (start === null || end === null) return 30;
  return Math.round((end - start) / DAY_MS);
}

/** Whether two local instants fall in the same year under `calendar` (prevents Franken-dates across calendar boundaries). */
export function sameCalendarYear(
  calendar: CalendarId,
  aMs: number,
  bMs: number,
): boolean {
  const aIso = localInstantToIso(aMs);
  const bIso = localInstantToIso(bMs);
  const aParts = isoToCalendarDate(calendar, aIso);
  const bParts = isoToCalendarDate(calendar, bIso);
  return aParts !== null && bParts !== null && aParts.year === bParts.year;
}

/** Canonical Gregorian `YYYY-MM-DD` for day 1, month 1 of `nowMs`'s current year in `calendar` (for `"This year"` search filters). */
export function calendarYearStartIso(
  calendar: CalendarId,
  nowMs: number,
): string {
  const todayIso = localInstantToIso(nowMs);
  if (calendar === "gregory") return `${todayIso.slice(0, 4)}-01-01`;
  const parts = isoToCalendarDate(calendar, todayIso);
  if (parts === null) return `${todayIso.slice(0, 4)}-01-01`;
  return (
    calendarDateToIso(calendar, parts.year, 1, 1) ??
    `${todayIso.slice(0, 4)}-01-01`
  );
}

/** Up to six calendar rows (42 cells) starting on `weekStart` (0 = Sun, 1 = Mon, 6 = Sat) for 1-based `{ year, month }` in `calendar`, clamped to ISO `0001-01-01..9999-12-31`. */
export function monthCalendarCells(
  calendar: CalendarId,
  year: number,
  month: number,
  weekStart: WeekStartDay = 1,
): readonly CalendarGridCell[] {
  const clamped = clampCalendarMonth(calendar, year, month);
  const firstUtc = calendarToUtcNoon(calendar, clamped.year, clamped.month, 1);
  if (firstUtc === null) return [];
  const firstWeekday = new Date(firstUtc).getUTCDay();
  const leadingOffset = (firstWeekday - weekStart + 7) % 7;
  const cells: CalendarGridCell[] = [];
  for (let index = 0; index < GRID_CELLS; index += 1) {
    const cellUtc = firstUtc + (index - leadingOffset) * DAY_MS;
    if (cellUtc < MIN_ISO_UTC || cellUtc > MAX_ISO_UTC) continue;
    const parts = utcNoonToCalendar(calendar, cellUtc);
    if (parts.year < MIN_YEAR) continue;
    cells.push({
      iso: utcNoonToIso(cellUtc),
      year: parts.year,
      month: parts.month,
      day: parts.day,
      inMonth: parts.year === clamped.year && parts.month === clamped.month,
    });
  }
  return cells;
}
