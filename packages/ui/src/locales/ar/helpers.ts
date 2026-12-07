// Shared GCC Arabic formatting, 6-form CLDR pluralisation and BiDi-safe quotation helpers for UI catalogs.
import { createFormatters, resolveLocale, selectPlural } from "@manent/i18n";
import type { ArabicPluralForms, I18nFormatters } from "@manent/i18n";

const AR_FMT: I18nFormatters = createFormatters(resolveLocale("ar"));

export const arCount = (n: number): string => AR_FMT.formatCount(n);
export const arDay = (at: number): string => AR_FMT.formatDay(at);
export const arDate = (at: number): string => AR_FMT.formatDate(at);
export const arTime = (at: number): string => AR_FMT.formatTime(at);
export const arDayNumber = (at: number): number => AR_FMT.dayNumber(at);
export const arPosition = (i: number, n: number): string =>
  AR_FMT.formatPosition(i, n);
export const arJoin = (names: readonly string[]): string =>
  AR_FMT.joinNames(names);

/** Wraps a dynamic user title, name or query in Unicode FSI/PDI so mixed-script punctuation never scrambles. */
export const iso = (text: string): string => `\u2068${text}\u2069`;

/** Wraps a dynamic title or phrase in Arabic guillemets with FSI/PDI BiDi isolation. */
export const q = (text: string): string => `«\u2068${text}\u2069»`;

/** Joins breadcrumb segments right-to-left with isolated segments. */
export const arBreadcrumbs = (names: readonly string[]): string =>
  names.map(iso).join("\u200F › \u200F");

/** Selects the exact 6-form Arabic CLDR plural string for `n`. */
export const arPlural = (n: number, forms: ArabicPluralForms): string =>
  selectPlural("ar", n, forms, arCount);

/** Builds a 6-form Arabic plural record from nominative/oblique dual, few (3–10) and many/other (11+) noun forms. */
export const nounForms = (spec: {
  readonly zero: string;
  readonly one: string;
  readonly two: string;
  readonly few: string;
  readonly many: string;
  readonly other?: string;
}): ArabicPluralForms =>
  Object.freeze({
    zero: spec.zero,
    one: spec.one,
    two: spec.two,
    few: (c: string) => `${c} ${spec.few}`,
    many: (c: string) => `${c} ${spec.many}`,
    other: (c: string) => `${c} ${spec.other ?? spec.many}`,
  });

export const AR_PAGES_NOM = nounForms({
  zero: "0 صفحات",
  one: "صفحة واحدة",
  two: "صفحتان",
  few: "صفحات",
  many: "صفحة",
});

export const AR_PAGES_OBL = nounForms({
  zero: "0 صفحات",
  one: "صفحة واحدة",
  two: "صفحتين",
  few: "صفحات",
  many: "صفحة",
});

export const AR_SCENES_NOM = nounForms({
  zero: "0 مشاهد",
  one: "مشهد واحد",
  two: "مشهدان",
  few: "مشاهد",
  many: "مشهداً",
  other: "مشهد",
});

export const AR_SCENES_OBL = nounForms({
  zero: "0 مشاهد",
  one: "مشهد واحد",
  two: "مشهدين",
  few: "مشاهد",
  many: "مشهداً",
  other: "مشهد",
});

export const AR_CHANGES_NOM = nounForms({
  zero: "0 تغييرات",
  one: "تغيير واحد",
  two: "تغييران",
  few: "تغييرات",
  many: "تغييراً",
  other: "تغيير",
});

export const AR_CHANGES_OBL = nounForms({
  zero: "0 تغييرات",
  one: "تغيير واحد",
  two: "تغييرين",
  few: "تغييرات",
  many: "تغييراً",
  other: "تغيير",
});

export const AR_FILES_OBL = nounForms({
  zero: "0 ملفات",
  one: "ملف واحد",
  two: "ملفين",
  few: "ملفات",
  many: "ملفاً",
  other: "ملف",
});

export const AR_PEOPLE_NOM = nounForms({
  zero: "0 أشخاص",
  one: "شخص واحد",
  two: "شخصان",
  few: "أشخاص",
  many: "شخصاً",
  other: "شخص",
});

export const AR_PEOPLE_OBL = nounForms({
  zero: "0 أشخاص",
  one: "شخص واحد",
  two: "شخصين",
  few: "أشخاص",
  many: "شخصاً",
  other: "شخص",
});

export const AR_WORDS_NOM = nounForms({
  zero: "بلا كلمات",
  one: "كلمة واحدة",
  two: "كلمتان",
  few: "كلمات",
  many: "كلمة",
});

export const AR_WORDS_OBL = nounForms({
  zero: "0 كلمات",
  one: "كلمة واحدة",
  two: "كلمتين",
  few: "كلمات",
  many: "كلمة",
});

export const AR_ROWS_NOM = nounForms({
  zero: "0 صفوف",
  one: "صف واحد",
  two: "صفّان",
  few: "صفوف",
  many: "صفاً",
  other: "صف",
});

export const AR_ROWS_OBL = nounForms({
  zero: "0 صفوف",
  one: "صف واحد",
  two: "صفّين",
  few: "صفوف",
  many: "صفاً",
  other: "صف",
});

export const AR_ELEMENTS_OBL = nounForms({
  zero: "0 عناصر",
  one: "عنصر واحد",
  two: "عنصرين",
  few: "عناصر",
  many: "عنصراً",
  other: "عنصر",
});

export const AR_PROJECTS_NOM = nounForms({
  zero: "0 مشاريع",
  one: "مشروع واحد",
  two: "مشروعان",
  few: "مشاريع",
  many: "مشروعاً",
  other: "مشروع",
});

export const AR_PROJECTS_OBL = nounForms({
  zero: "0 مشاريع",
  one: "مشروع واحد",
  two: "مشروعين",
  few: "مشاريع",
  many: "مشروعاً",
  other: "مشروع",
});

export const AR_NOTES_NOM = nounForms({
  zero: "0 ملاحظات",
  one: "ملاحظة واحدة",
  two: "ملاحظتان",
  few: "ملاحظات",
  many: "ملاحظة",
});

export const AR_COMMENTS_NOM = nounForms({
  zero: "0 تعليقات",
  one: "تعليق واحد",
  two: "تعليقان",
  few: "تعليقات",
  many: "تعليقاً",
  other: "تعليق",
});

export const AR_LINES_NOM = nounForms({
  zero: "0 أسطر",
  one: "سطر واحد",
  two: "سطران",
  few: "أسطر",
  many: "سطراً",
  other: "سطر",
});

export const AR_PROBLEMS_NOM = nounForms({
  zero: "0 مشكلات",
  one: "مشكلة واحدة",
  two: "مشكلتان",
  few: "مشكلات",
  many: "مشكلة",
});

const REVISION_COLOURS: Readonly<
  Record<string, { readonly noun: string; readonly fem: string }>
> = Object.freeze({
  white: { noun: "الأبيض", fem: "البيضاء" },
  blue: { noun: "الأزرق", fem: "الزرقاء" },
  pink: { noun: "الوردي", fem: "الوردية" },
  yellow: { noun: "الأصفر", fem: "الصفراء" },
  green: { noun: "الأخضر", fem: "الخضراء" },
  goldenrod: { noun: "الذهبي", fem: "الذهبية" },
  buff: { noun: "العاجي", fem: "العاجية" },
  salmon: { noun: "السلموني", fem: "السلمونية" },
  cherry: { noun: "الكرزي", fem: "الكرزية" },
  tan: { noun: "الرملي", fem: "الرمليّة" },
});

/** Translates a WGA revision colour name into standalone Arabic noun or feminine adjective (`مراجعة زرقاء`). */
export const arRevColour = (
  name: string,
  form: "noun" | "fem" = "noun",
): string => {
  const entry = REVISION_COLOURS[name.trim().toLowerCase()];
  return entry === undefined ? iso(name) : entry[form];
};
