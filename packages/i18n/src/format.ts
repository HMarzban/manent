// Cached Intl formatters for counts, percentages, days, multi-calendar dates, times, durations, lists and collation.
import {
  calendarToUtcNoon,
  clampCalendarMonth,
  isoToCalendarDate,
  localInstantToIso,
  sameCalendarYear,
} from "./calendar.ts";
import { withCalendar } from "./negotiate.ts";
import { selectPlural } from "./plural.ts";
import { EN_RESOLVED } from "./registry.ts";
import type {
  ArabicPluralForms,
  CalendarId,
  I18nFormatters,
  LocaleId,
  ResolvedLocale,
} from "./types.ts";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Canonical Arabic Solar Hijri month names, correcting 6 CLDR/ICU misspellings in `ar` + `persian`. */
export const AR_PERSIAN_MONTHS: readonly string[] = Object.freeze([
  "فروردين",
  "أرديبهشت",
  "خرداد",
  "تير",
  "مرداد",
  "شهريور",
  "مهر",
  "آبان",
  "آذر",
  "دي",
  "بهمن",
  "إسفند",
]);

const twoDigits = (n: number): string => String(n).padStart(2, "0");

/** The 24-hour local time in Western digits: "14:10", "09:00". */
export function formatTime(at: number): string {
  const date = new Date(at);
  return `${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
}

/** The 24-hour local time with seconds in Western digits: "23:31:07", "09:00:05". */
export function formatClockTime(at: number): string {
  const date = new Date(at);
  return `${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}:${twoDigits(date.getSeconds())}`;
}

/** Running time rounded to the nearest second, halves up: "4:05" under an hour, "1:02:07" from an hour, "0:00" at zero. */
export function formatDuration(ms: number): string {
  const totalSeconds = Number.isFinite(ms)
    ? Math.max(0, Math.floor(ms / 1000 + 0.5))
    : 0;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours}:${twoDigits(minutes)}:${twoDigits(seconds)}`
    : `${minutes}:${twoDigits(seconds)}`;
}

/** The local calendar day of `at`, as a number that is one apart for consecutive days. */
export function dayNumber(at: number): number {
  const date = new Date(at);
  const utc = new Date(0);
  utc.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
  return utc.getTime() / DAY_MS;
}

function localNoonFromIso(isoDate: string): number | null {
  const match = ISO_DATE.exec(isoDate.trim());
  if (match === null) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || year > 9999) return null;
  const local = new Date(0);
  local.setFullYear(year, month - 1, day);
  local.setHours(12, 0, 0, 0);
  if (
    !Number.isFinite(local.getTime()) ||
    local.getFullYear() !== year ||
    local.getMonth() !== month - 1 ||
    local.getDate() !== day
  ) {
    return null;
  }
  return local.getTime();
}

const AR_MIN_AGO: ArabicPluralForms = Object.freeze({
  zero: "الآن",
  one: "قبل دقيقة",
  two: "قبل دقيقتين",
  few: (c: string) => `قبل ${c} دقائق`,
  many: (c: string) => `قبل ${c} دقيقة`,
  other: (c: string) => `قبل ${c} دقيقة`,
});

const AR_HR_AGO: ArabicPluralForms = Object.freeze({
  zero: "الآن",
  one: "قبل ساعة",
  two: "قبل ساعتين",
  few: (c: string) => `قبل ${c} ساعات`,
  many: (c: string) => `قبل ${c} ساعة`,
  other: (c: string) => `قبل ${c} ساعة`,
});

interface RelativeWords {
  readonly today: string;
  readonly yesterday: string;
  readonly justNow: string;
  readonly minutesAgo: (n: number, fmt: (v: number) => string) => string;
  readonly hoursAgo: (n: number, fmt: (v: number) => string) => string;
  readonly position: (
    i: number,
    n: number,
    fmt: (v: number) => string,
  ) => string;
}

const RELATIVE_WORDS: Readonly<Record<LocaleId, RelativeWords>> = Object.freeze(
  {
    en: Object.freeze<RelativeWords>({
      today: "Today",
      yesterday: "Yesterday",
      justNow: "just now",
      minutesAgo: (n, fmt) => `${fmt(n)} min ago`,
      hoursAgo: (n, fmt) => `${fmt(n)} hr ago`,
      position: (i, n, fmt) => `${fmt(i)} of ${fmt(n)}`,
    }),
    ar: Object.freeze<RelativeWords>({
      today: "اليوم",
      yesterday: "أمس",
      justNow: "الآن",
      minutesAgo: (n, fmt) => selectPlural("ar", n, AR_MIN_AGO, fmt),
      hoursAgo: (n, fmt) => selectPlural("ar", n, AR_HR_AGO, fmt),
      position: (i, n, fmt) => `${fmt(i)} من ${fmt(n)}`,
    }),
    fr: Object.freeze<RelativeWords>({
      today: "Aujourd’hui",
      yesterday: "Hier",
      justNow: "à l’instant",
      minutesAgo: (n, fmt) => `il y a ${fmt(n)} min`,
      hoursAgo: (n, fmt) => `il y a ${fmt(n)} h`,
      position: (i, n, fmt) => `${fmt(i)} sur ${fmt(n)}`,
    }),
    es: Object.freeze<RelativeWords>({
      today: "Hoy",
      yesterday: "Ayer",
      justNow: "ahora mismo",
      minutesAgo: (n, fmt) => `hace ${fmt(n)} min`,
      hoursAgo: (n, fmt) => `hace ${fmt(n)} h`,
      position: (i, n, fmt) => `${fmt(i)} de ${fmt(n)}`,
    }),
    fa: Object.freeze<RelativeWords>({
      today: "امروز",
      yesterday: "دیروز",
      justNow: "هم‌اکنون",
      minutesAgo: (n, fmt) => `${fmt(n)} دقیقه پیش`,
      hoursAgo: (n, fmt) => `${fmt(n)} ساعت پیش`,
      position: (i, n, fmt) => `${fmt(i)} از ${fmt(n)}`,
    }),
  },
);

const FORMATTER_CACHE = new Map<string, I18nFormatters>();

const cleanCldrQuote = (text: string): string =>
  text.includes("`") ? text.replaceAll("`", "’") : text;

/** Returns cached `Intl`-backed formatters for `resolved` (and optional `calendar` override, lazy and side-effect-free). */
export function createFormatters(
  resolved: ResolvedLocale,
  calendarOverride?: CalendarId,
): I18nFormatters {
  const effective =
    calendarOverride === undefined
      ? resolved
      : withCalendar(resolved, calendarOverride);
  const { id, calendar, intlTag, weekdayStyle } = effective;
  const cacheKey = `${id}|${calendar}|${intlTag}|${weekdayStyle}`;
  const cached = FORMATTER_CACHE.get(cacheKey);
  if (cached !== undefined) return cached;

  const isLatin = id === "en" || id === "fr" || id === "es";
  // Latin locales use full month names on non-Gregorian calendars (avoiding cryptic Jmd. II / joum. tha. / kho.).
  // Persian uses `month: "short"` so `formatMonthYear` keeps natural "آبان ۱۴۰۵" order (not reversed "۱۴۰۵ آبان").
  const monthWidth: "short" | "long" =
    isLatin && calendar !== "gregory" ? "long" : "short";
  const arPersianOverride = id === "ar" && calendar === "persian";

  const numberFmt = new Intl.NumberFormat(intlTag);
  const percentFmt = new Intl.NumberFormat(intlTag, {
    style: "percent",
  });
  const dayFmt = new Intl.DateTimeFormat(intlTag, {
    weekday: weekdayStyle,
  });
  const dateFmt = new Intl.DateTimeFormat(intlTag, {
    day: "numeric",
    month: monthWidth,
  });
  const fullDateFmt = new Intl.DateTimeFormat(intlTag, {
    day: "numeric",
    month: monthWidth,
    year: "numeric",
  });
  const monthYearFmt = new Intl.DateTimeFormat(intlTag, {
    month: monthWidth,
    year: "numeric",
    timeZone: "UTC",
  });
  const listFmt = new Intl.ListFormat(intlTag, {
    style: "long",
    type: "conjunction",
  });
  const collator = new Intl.Collator(intlTag, {
    sensitivity: "base",
    numeric: true,
  });
  const words = RELATIVE_WORDS[id];

  const formatCount = (n: number): string => numberFmt.format(n);
  const formatNumber = formatCount;
  const formatPercent = (n: number): string => percentFmt.format(n);
  const formatDay = (at: number): string => dayFmt.format(at);

  const formatDate = (at: number): string => {
    if (arPersianOverride) {
      const parts = isoToCalendarDate("persian", localInstantToIso(at));
      if (parts !== null) {
        const monthName = AR_PERSIAN_MONTHS[parts.month - 1] ?? "";
        return `${parts.day} ${monthName}`;
      }
    }
    return cleanCldrQuote(dateFmt.format(at));
  };

  const formatFullDate = (at: number): string => {
    if (arPersianOverride) {
      const parts = isoToCalendarDate("persian", localInstantToIso(at));
      if (parts !== null) {
        const monthName = AR_PERSIAN_MONTHS[parts.month - 1] ?? "";
        return `${parts.day} ${monthName} ${parts.year} هـ.ش`;
      }
    }
    return cleanCldrQuote(fullDateFmt.format(at));
  };

  const formatMonthYear = (year: number, month: number): string => {
    const clamped = clampCalendarMonth(calendar, year, month);
    if (arPersianOverride) {
      const monthName = AR_PERSIAN_MONTHS[clamped.month - 1] ?? "";
      return `${monthName} ${clamped.year}`;
    }
    const utcNoon = calendarToUtcNoon(calendar, clamped.year, clamped.month, 1);
    if (utcNoon === null) return "";
    return cleanCldrQuote(monthYearFmt.format(utcNoon));
  };

  const formatDayGroup = (at: number, now: number): string => {
    const daysAgo = dayNumber(now) - dayNumber(at);
    if (daysAgo === 0) return words.today;
    if (daysAgo === 1) return words.yesterday;
    if (sameCalendarYear(calendar, at, now)) {
      return `${formatDay(at)} ${formatDate(at)}`;
    }
    return formatFullDate(at);
  };

  const formatAirDate = (isoDate: string, now: number): string => {
    const at = localNoonFromIso(isoDate);
    if (at === null) return "";
    if (sameCalendarYear(calendar, at, now)) {
      return `${formatDay(at)} ${formatDate(at)}`;
    }
    return `${formatDay(at)} ${formatFullDate(at)}`;
  };

  const formatAirDateFull = (isoDate: string): string => {
    const at = localNoonFromIso(isoDate);
    if (at === null) return isoDate.trim();
    return `${formatDay(at)} ${formatFullDate(at)}`;
  };

  const formatDayTime = (at: number, now: number): string => {
    const daysAgo = dayNumber(now) - dayNumber(at);
    const day =
      daysAgo === 0
        ? words.today
        : daysAgo === 1
          ? words.yesterday
          : formatDay(at);
    return `${day} ${formatTime(at)}`;
  };

  const formatWhen = (at: number, now: number): string => {
    const ago = now - at;
    if (ago < MINUTE_MS) return words.justNow;
    if (ago < HOUR_MS)
      return words.minutesAgo(Math.floor(ago / MINUTE_MS), formatCount);
    if (ago < DAY_MS)
      return words.hoursAgo(Math.floor(ago / HOUR_MS), formatCount);
    if (ago < WEEK_MS) return formatDay(at);
    return formatDate(at);
  };

  const formatPosition = (i: number, n: number): string =>
    words.position(i, n, formatCount);

  const joinNames = (names: readonly string[]): string => {
    if (names.length === 0) return "";
    if (names.length === 1) return names[0] ?? "";
    if (id === "en") {
      return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
    }
    return listFmt.format(names);
  };

  const compareText = (a: string, b: string): number => collator.compare(a, b);

  const formatters: I18nFormatters = Object.freeze({
    calendar,
    formatCount,
    formatNumber,
    formatPercent,
    formatDay,
    formatDate,
    formatFullDate,
    formatMonthYear,
    formatDayGroup,
    formatAirDate,
    formatAirDateFull,
    formatTime,
    formatClockTime,
    formatDuration,
    dayNumber,
    formatDayTime,
    formatWhen,
    formatPosition,
    joinNames,
    compareText,
  });
  FORMATTER_CACHE.set(cacheKey, formatters);
  return formatters;
}

/** Lazily-created canonical English formatters used by `packages/ui/src/words/format.ts`. */
export function enFormatters(): I18nFormatters {
  return createFormatters(EN_RESOLVED);
}
