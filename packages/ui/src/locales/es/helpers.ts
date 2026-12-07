// Utilidades perezosas de formato y pluralización en español para los catálogos de interfaz.
import {
  createFormatters,
  dayNumber,
  resolveLocale,
  selectPlural,
} from "@manent/i18n";
import type { I18nFormatters, PluralForms } from "@manent/i18n";

let cached: I18nFormatters | null = null;

function esFormatters(): I18nFormatters {
  if (cached === null) {
    cached = createFormatters(resolveLocale("es"));
  }
  return cached;
}

export const fmtCount = (n: number): string => esFormatters().formatCount(n);
export const fmtJoin = (names: readonly string[]): string =>
  esFormatters().joinNames(names);
export const fmtDay = (at: number): string => esFormatters().formatDay(at);
export const fmtDate = (at: number): string => esFormatters().formatDate(at);
export const fmtPosition = (i: number, n: number): string =>
  esFormatters().formatPosition(i, n);
export { dayNumber };

export const pluralEs = (n: number, one: string, other: string): string =>
  selectPlural(
    "es",
    n,
    { one: (c) => `${c} ${one}`, other: (c) => `${c} ${other}` },
    fmtCount,
  );

export const pluralFormsEs = (n: number, forms: PluralForms): string =>
  selectPlural("es", n, forms, fmtCount);

export const quotedEs = (text: string): string => `«${text}»`;
