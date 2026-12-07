// Cached Intl formatters for counts, percentages, days, dates, times, durations, lists and collation.
import { selectPlural } from "./plural.ts";
import { EN_RESOLVED } from "./registry.ts";
import type {
  ArabicPluralForms,
  I18nFormatters,
  LocaleId,
  ResolvedLocale,
} from "./types.ts";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;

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
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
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
  },
);

const FORMATTER_CACHE = new Map<string, I18nFormatters>();

/** Returns cached `Intl`-backed formatters for `resolved` (lazy, zero side effects on import). */
export function createFormatters(resolved: ResolvedLocale): I18nFormatters {
  const cacheKey = `${resolved.id}|${resolved.intlTag}|${resolved.weekdayStyle}`;
  const cached = FORMATTER_CACHE.get(cacheKey);
  if (cached !== undefined) return cached;

  const numberFmt = new Intl.NumberFormat(resolved.intlTag);
  const percentFmt = new Intl.NumberFormat(resolved.intlTag, {
    style: "percent",
  });
  const dayFmt = new Intl.DateTimeFormat(resolved.intlTag, {
    weekday: resolved.weekdayStyle,
  });
  const dateFmt = new Intl.DateTimeFormat(resolved.intlTag, {
    day: "numeric",
    month: "short",
  });
  const fullDateFmt = new Intl.DateTimeFormat(resolved.intlTag, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const listFmt = new Intl.ListFormat(resolved.intlTag, {
    style: "long",
    type: "conjunction",
  });
  const collator = new Intl.Collator(resolved.intlTag, {
    sensitivity: "base",
    numeric: true,
  });
  const words = RELATIVE_WORDS[resolved.id];

  const formatCount = (n: number): string => numberFmt.format(n);
  const formatPercent = (n: number): string => percentFmt.format(n);
  const formatDay = (at: number): string => dayFmt.format(at);
  const formatDate = (at: number): string => dateFmt.format(at);
  const formatFullDate = (at: number): string => fullDateFmt.format(at);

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
    if (resolved.id === "en") {
      return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
    }
    return listFmt.format(names);
  };

  const compareText = (a: string, b: string): number => collator.compare(a, b);

  const formatters: I18nFormatters = Object.freeze({
    formatCount,
    formatPercent,
    formatDay,
    formatDate,
    formatFullDate,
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
