// Locale-private French grammar, formatting, elision and CLDR plural helpers (singular 0 and 1, plural 2+).
import { createFormatters, resolveLocale, selectPlural } from "@manent/i18n";
import type { I18nFormatters, PluralForm } from "@manent/i18n";

let cachedFormatters: I18nFormatters | null = null;

/** Cached French `Intl` formatters (`fr-FR`, NNBSP grouping, lowercase short days/months). */
export function frFmt(): I18nFormatters {
  if (cachedFormatters === null) {
    cachedFormatters = createFormatters(resolveLocale("fr", ["fr-FR"]));
  }
  return cachedFormatters;
}

export const frCount = (n: number): string => frFmt().formatCount(n);
export const frPosition = (i: number, n: number): string =>
  frFmt().formatPosition(i, n);
export const frJoin = (names: readonly string[]): string =>
  frFmt().joinNames(names);

const VOWEL_START =
  /^(?:[aeiouàâäæéèêëîïôöœùûü]|y(?![aeiouàâäæéèêëîïôöœùûü]))/i;

/**
 * French preposition `de` / `d’` elision before vowels only.
 * Keeps `de` before `h` so GCC and international names stay natural (`de Hassan`, never `d’Hassan`).
 */
export function deFr(name: string): string {
  const trimmed = name.trim();
  return VOWEL_START.test(trimmed) ? `d’${trimmed}` : `de ${trimmed}`;
}

/** Wraps a title or sample text in French guillemets with non-breaking spaces. */
export const frQuote = (text: string): string => `«\u00a0${text}\u00a0»`;

/** French CLDR plural helper: `0` and `1` select `one` (`0 page`, `1 page`), `2+` selects `other` (`2 pages`). */
export function frPlural(n: number, one: string, other: string): string {
  return selectPlural(
    "fr",
    n,
    { one: (c) => `${c} ${one}`, other: (c) => `${c} ${other}` },
    frCount,
  );
}

/** French CLDR plural helper for custom clauses (`0` and `1` select `one`, `2+` selects `other`). */
export function frPluralForm(
  n: number,
  one: PluralForm,
  other: PluralForm,
): string {
  return selectPlural("fr", n, { one, other }, frCount);
}

/** Gender-safe French forms for the 10 WGA revision colour names. */
export const FR_REVISION_COLOURS: Readonly<
  Record<string, { readonly masc: string; readonly fem: string }>
> = Object.freeze({
  White: Object.freeze({ masc: "Blanc", fem: "Blanche" }),
  Blue: Object.freeze({ masc: "Bleu", fem: "Bleue" }),
  Pink: Object.freeze({ masc: "Rose", fem: "Rose" }),
  Yellow: Object.freeze({ masc: "Jaune", fem: "Jaune" }),
  Green: Object.freeze({ masc: "Vert", fem: "Verte" }),
  Goldenrod: Object.freeze({ masc: "Doré", fem: "Dorée" }),
  Buff: Object.freeze({ masc: "Chamois", fem: "Chamois" }),
  Salmon: Object.freeze({ masc: "Saumon", fem: "Saumon" }),
  Cherry: Object.freeze({ masc: "Cerise", fem: "Cerise" }),
  Tan: Object.freeze({ masc: "Havane", fem: "Havane" }),
});

/** Localizes a revision colour name with grammatical gender (`"masc"` for brouillon, `"fem"` for révision). */
export function frRevisionColour(
  name: string,
  gender: "masc" | "fem" = "fem",
): string {
  const entry = FR_REVISION_COLOURS[name];
  return entry === undefined ? name : entry[gender];
}
