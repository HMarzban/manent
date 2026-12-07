// Supported locale metadata table and guards.
import { LOCALE_IDS } from "./types.ts";
import type {
  LocaleId,
  LocaleMeta,
  LocalePreference,
  ResolvedLocale,
} from "./types.ts";

export const LOCALE_META: Readonly<Record<LocaleId, LocaleMeta>> =
  Object.freeze({
    en: Object.freeze({
      id: "en",
      bcp47: "en-GB",
      intlTag: "en-GB",
      dir: "ltr",
      autonym: "English",
      englishName: "English",
      weekStart: 1,
      weekdayStyle: "short",
      defaultDateFormat: "dmy",
      defaultCalendar: "gregory",
      numberingSystem: "latn",
    }),
    ar: Object.freeze({
      id: "ar",
      bcp47: "ar",
      intlTag: "ar-u-ca-gregory-nu-latn",
      dir: "rtl",
      autonym: "العربية",
      englishName: "Arabic",
      weekStart: 0,
      weekdayStyle: "long",
      defaultDateFormat: "dmy",
      defaultCalendar: "gregory",
      numberingSystem: "latn",
    }),
    fr: Object.freeze({
      id: "fr",
      bcp47: "fr",
      intlTag: "fr-FR",
      dir: "ltr",
      autonym: "Français",
      englishName: "French",
      weekStart: 1,
      weekdayStyle: "short",
      defaultDateFormat: "dmy",
      defaultCalendar: "gregory",
      numberingSystem: "latn",
    }),
    es: Object.freeze({
      id: "es",
      bcp47: "es",
      intlTag: "es",
      dir: "ltr",
      autonym: "Español",
      englishName: "Spanish",
      weekStart: 1,
      weekdayStyle: "short",
      defaultDateFormat: "dmy",
      defaultCalendar: "gregory",
      numberingSystem: "latn",
    }),
    fa: Object.freeze({
      id: "fa",
      bcp47: "fa-IR",
      intlTag: "fa-u-ca-persian-nu-arabext",
      dir: "rtl",
      autonym: "فارسی",
      englishName: "Persian",
      weekStart: 6,
      weekdayStyle: "short",
      defaultDateFormat: "dmy",
      defaultCalendar: "persian",
      numberingSystem: "arabext",
    }),
  });

const LOCALE_SET: ReadonlySet<string> = new Set(LOCALE_IDS);

export const EN_RESOLVED: ResolvedLocale = Object.freeze({
  id: "en",
  dir: LOCALE_META.en.dir,
  bcp47: LOCALE_META.en.bcp47,
  intlTag: LOCALE_META.en.intlTag,
  weekStart: LOCALE_META.en.weekStart,
  weekdayStyle: LOCALE_META.en.weekdayStyle,
  regionalTag: LOCALE_META.en.bcp47,
  calendar: LOCALE_META.en.defaultCalendar,
  numberingSystem: LOCALE_META.en.numberingSystem,
});

export function isLocaleId(value: unknown): value is LocaleId {
  return typeof value === "string" && LOCALE_SET.has(value);
}

export function isLocalePreference(value: unknown): value is LocalePreference {
  return value === "system" || isLocaleId(value);
}

export function localeMeta(id: LocaleId): LocaleMeta {
  return LOCALE_META[id];
}
