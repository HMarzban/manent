// GCC Arabic UI catalog: Project settings.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_LINES_NOM,
  AR_PAGES_NOM,
  AR_PEOPLE_NOM,
  arCount,
  arPlural,
  iso,
} from "./helpers.ts";

const LOCKED_NOUNS = Object.freeze({
  film: "نصوص",
  series: "حلقات",
  show: "فقرات",
  news: "أخبار",
  podcast: "حلقات",
  book: "مخطوطات",
  game: "نصوص",
  stage_play: "نصوص",
});

const RENAME = "إعادة تسمية";
const REMOVE = "إزالة";
const AS_FORMAT = "حسب التنسيق";

export const AR_PROJECT: UiWordTables["project"] = Object.freeze({
  heading: "إعدادات المشروع",
  groups: Object.freeze({
    format_style: "التنسيق والنمط",
    names_facts: "الأسماء والحقائق",
    people: "الأشخاص",
    drafts: "المسودات",
  }),
  scopeLine: Object.freeze({
    film: (title: string): string =>
      `مشتركة بين كل نص في ${iso(title)} ليست أرقام صفحاته مقفلة.`,
    series: (title: string): string =>
      `مشتركة بين كل حلقة في ${iso(title)} ليست أرقام صفحاتها مقفلة.`,
    show: (title: string): string =>
      `مشتركة بين كل فقرة في ${iso(title)} ليست أرقام صفحاتها مقفلة.`,
    news: (title: string): string =>
      `مشتركة بين كل خبر في ${iso(title)} ليست أرقام صفحاته مقفلة.`,
    podcast: (title: string): string =>
      `مشتركة بين كل حلقة في ${iso(title)} ليست أرقام صفحاتها مقفلة.`,
    book: (title: string): string =>
      `مشتركة بين كل مخطوطة في ${iso(title)} ليست أرقام صفحاتها مقفلة.`,
    game: (title: string): string =>
      `مشتركة بين كل نص في ${iso(title)} ليست أرقام صفحاته مقفلة.`,
    stage_play: (title: string): string =>
      `مشتركة بين كل نص في ${iso(title)} ليست أرقام صفحاته مقفلة.`,
  }),
  lockedLine: (
    kind: keyof typeof LOCKED_NOUNS,
    locked: number,
    total: number,
  ): string =>
    `${arCount(locked)} من ${arCount(total)} ${LOCKED_NOUNS[kind]} أرقام صفحاتها مقفلة وتحتفظ بالنمط الذي أُقفلت به.`,
  ownerOnly: "يحق لمالك المشروع فقط تغيير هذه الإعدادات.",
  editorsOnly: "يحق للمحررين فقط تغيير الأسماء والحقائق.",
  acts: Object.freeze({
    add: "إضافة فصل درامي",
    rename: RENAME,
    remove: REMOVE,
    empty: "بلا فصول درامية: تتوالى المشاهد مباشرة.",
  }),
  ladder: Object.freeze({
    add: "إضافة اسم",
    rename: RENAME,
    remove: REMOVE,
    empty:
      "بلا سُلّم مسودات. يعرض أمر «تسمية هذه المسودة…»: المسودة الأولى، المسودة الثانية وهكذا.",
  }),
  groupRoles: Object.freeze({
    edit: "يمكنه التحرير",
    comment: "يمكنه التعليق",
  }),
  groupRow: (name: string, role: string | null, members: number): string =>
    [
      iso(name),
      ...(role === null ? [] : [role]),
      arPlural(members, AR_PEOPLE_NOM),
    ].join(" · "),
  watermark: "علامة مائية",
  watermarkLine:
    "يظهر اسم كل قارئ على كل صفحة، على الشاشة وفي ملف PDF الخاص به.",
  fromProjectSettings: (title: string): string =>
    `من إعدادات مشروع ${iso(title)}`,
  openProjectSettings: "فتح إعدادات المشروع",
  frozenWhenLocked: (date: string): string =>
    `ثُبّتت عند إقفال أرقام الصفحات في ${date}.`,
  applyToEvery: (element: string): string => `تطبيق على كل ${element}`,
  paletteScope: "هذا المشروع",
  templateForEpisodes: "تبدأ الحلقات الجديدة منه.",
  templateForScripts: "تبدأ النصوص الجديدة منه.",
  templateDiffers: (name: string): string =>
    `تختلف بعض الصفوف عن ${iso(name)}.`,
  styleFields: Object.freeze({
    capitals: "أحرف كبيرة",
    spaceBefore: "مسافة قبل الفقرة",
    indent: "المسافة البادئة",
    width: "العرض",
  }),
  styleCapitals: Object.freeze({
    on: "مُفعّل",
    off: "متوقف",
    asFormat: AS_FORMAT,
  }),
  styleLines: (count: number): string => arPlural(count, AR_LINES_NOM),
  styleInches: (inches: string): string => `${iso(inches)} بوصة`,
  styleAsFormat: AS_FORMAT,
  styleFormatDefault: "افتراضي التنسيق",
  styleDefaultValue: (value: string): string => `الافتراضي: ${value}`,
  styleChangedCount: (n: number): string => `${arCount(n)} تغيّرت`,
  styleValueCapitals: (on: boolean): string =>
    on ? "أحرف كبيرة: مُفعّل" : "أحرف كبيرة: متوقف",
  styleValueSpaceBefore: (count: number): string =>
    `مسافة قبل الفقرة: ${arPlural(count, AR_LINES_NOM)}`,
  styleValueIndent: (inches: string): string =>
    `المسافة البادئة: ${iso(inches)} بوصة`,
  styleValueWidth: (inches: string): string => `العرض: ${iso(inches)} بوصة`,
  styleReset: "إعادة تعيين",
  styleResetAll: "إعادة تعيين الكل",
  targetNone: "بلا هدف",
  targetPages: (count: number): string => arPlural(count, AR_PAGES_NOM),
  ladderFromTemplate: (name: string): string => `من قالب ${iso(name)}.`,
  ownStyleChanged: (element: string, pages: string | null): string =>
    pages === null
      ? `تغيّر نمط ${element}.`
      : `تغيّر نمط ${element} · ${pages}.`,
  otherSettingChanged: (
    byName: string,
    noun: string,
    value: string,
    title: string,
  ): string =>
    `غيّر ${iso(byName)} إعداد ${noun} إلى ${value} في إعدادات مشروع ${iso(title)}.`,
  otherStyleChanged: (
    byName: string,
    element: string,
    title: string,
    pages: string | null,
  ): string =>
    pages === null
      ? `غيّر ${iso(byName)} نمط ${element} في إعدادات مشروع ${iso(title)}.`
      : `غيّر ${iso(byName)} نمط ${element} في إعدادات مشروع ${iso(title)} · ${pages}.`,
  settingRefusedOwnerOnly: (title: string): string =>
    `لم يُطبّق تعديلك على إعدادات مشروع ${iso(title)}: يحق لمالكه فقط تعديلها.`,
  appliedToEvery: (element: string): string => `طُبّق على كل ${element}.`,
});
