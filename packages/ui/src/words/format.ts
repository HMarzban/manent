// Counts, days, dates, times and lists of names, as every interface sentence writes them.
import {
  dayNumber as i18nDayNumber,
  enFormatters,
  formatClockTime as i18nFormatClockTime,
  formatDuration as i18nFormatDuration,
  formatTime as i18nFormatTime,
} from "@manent/i18n";

/** Digits with thousands separators: "1,212". */
export function formatCount(n: number): string {
  return enFormatters().formatCount(n);
}

/** The day of the week in local time: "Mon". */
export function formatDay(at: number): string {
  return enFormatters().formatDay(at);
}

/** The day and month in local time: "12 Nov". */
export function formatDate(at: number): string {
  return enFormatters().formatDate(at);
}

/** The 24-hour local time: "14:10", "09:00". */
export function formatTime(at: number): string {
  return i18nFormatTime(at);
}

/** The 24-hour local time with seconds: "23:31:07", "09:00:05". */
export function formatClockTime(at: number): string {
  return i18nFormatClockTime(at);
}

/** Running time rounded to the nearest second, halves up: "4:05" under an hour, "1:02:07" from an hour, "0:00" at zero. */
export function formatDuration(ms: number): string {
  return i18nFormatDuration(ms);
}

/** The local calendar day of `at`, as a number that is one apart for consecutive days. */
export function dayNumber(at: number): number {
  return i18nDayNumber(at);
}

/** A time in this week, in local time: "Today 14:10", "Yesterday 14:10", else the day of the week: "Mon 14:10". */
export function formatDayTime(at: number, now: number): string {
  return enFormatters().formatDayTime(at, now);
}

/** How long ago `at` was, for the Library's Last edited column: "just now", "14 min ago", "1 hr ago", "Mon", then "12 Nov". */
export function formatWhen(at: number, now: number): string {
  return enFormatters().formatWhen(at, now);
}

/** Where one item stands among `n`, as a stepper writes it: "3 of 17". */
export function formatPosition(i: number, n: number): string {
  return enFormatters().formatPosition(i, n);
}

/** "Dana", "Dana and Sam", "Dana, Sam and Priya". */
export function joinNames(names: readonly string[]): string {
  return enFormatters().joinNames(names);
}
