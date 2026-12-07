// Shared Persian (fa) formatting, singular-counted-noun helpers, WGA revision colours and BiDi-safe quotation utilities.
import { createFormatters, resolveLocale } from "@manent/i18n";
import type { I18nFormatters } from "@manent/i18n";

const FA_FMT: I18nFormatters = createFormatters(resolveLocale("fa"));

export const faCount = (n: number): string => FA_FMT.formatNumber(n);
export const faPercent = (n: number): string => FA_FMT.formatPercent(n);
export const faDayGroup = (
  at: number,
  now: number,
  fmt?: I18nFormatters,
): string => (fmt ?? FA_FMT).formatDayGroup(at, now);
export const faTime = (at: number): string => FA_FMT.formatTime(at);
export const faPosition = (i: number, n: number): string =>
  FA_FMT.formatPosition(i, n);
export const faJoin = (names: readonly string[]): string =>
  FA_FMT.joinNames(names);

/** Wraps a dynamic user title, name or query in Unicode FSI/PDI so mixed-script punctuation never scrambles. */
export const iso = (text: string): string => `\u2068${text}\u2069`;

/** Wraps a dynamic title or phrase in Persian guillemets with FSI/PDI BiDi isolation. */
export const q = (text: string): string => `«\u2068${text}\u2069»`;

/** Joins breadcrumb segments right-to-left with isolated segments. */
export const faBreadcrumbs = (names: readonly string[]): string =>
  names.map(iso).join("\u200F › \u200F");

/** Formats a Persian counted noun, which is always singular after every cardinal number ("۰ صفحه", "۱ صفحه", "۱۴ صفحه"). */
export const faCounted = (n: number, singular: string): string =>
  `${faCount(n)} ${singular}`;

/** Branches safely on 0 / 1 / >1 without tripping on CLDR Persian `Intl.PluralRules("fa").select(0) === "one"`. */
export const faBranched = (
  n: number,
  forms: {
    readonly zero?: string;
    readonly one: string | ((count: string) => string);
    readonly other: string | ((count: string) => string);
  },
): string => {
  if (n === 0 && forms.zero !== undefined) return forms.zero;
  const c = faCount(n);
  const chosen = n === 1 ? forms.one : forms.other;
  return typeof chosen === "function" ? chosen(c) : chosen;
};

const REVISION_COLOURS: Readonly<Record<string, string>> = Object.freeze({
  white: "سفید",
  blue: "آبی",
  pink: "صورتی",
  yellow: "زرد",
  green: "سبز",
  goldenrod: "طلایی",
  buff: "نخودی",
  salmon: "مرجانی",
  cherry: "آلبالویی",
  tan: "خاکی",
});

/** Translates a WGA revision colour name into genderless Persian ("آبی", "صورتی", "نخودی"). */
export const faRevColour = (name: string): string => {
  const entry = REVISION_COLOURS[name.trim().toLowerCase()];
  return entry === undefined ? iso(name) : entry;
};
