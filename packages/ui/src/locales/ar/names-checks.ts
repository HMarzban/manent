// GCC Arabic UI catalogs: project names, pinned facts, pre-send checks, outline, find bar and place readouts.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_PAGES_NOM,
  arCount,
  arPlural,
  iso,
  nounForms,
  q,
} from "./helpers.ts";

const AR_CHECKS_REVIEW = nounForms({
  zero: "0 فحوصات للمراجعة",
  one: "فحص واحد للمراجعة",
  two: "فحصان للمراجعة",
  few: "فحوصات للمراجعة",
  many: "فحصاً للمراجعة",
  other: "فحص للمراجعة",
});

const AR_BEATS_NOM = nounForms({
  zero: "0 نبضات",
  one: "نبضة واحدة",
  two: "نبضتان",
  few: "نبضات",
  many: "نبضة",
  other: "نبضة",
});

const AR_HEADINGS_NOM = nounForms({
  zero: "0 عناوين مشاهد",
  one: "عنوان مشهد واحد",
  two: "عنوانا مشهد",
  few: "عناوين مشاهد",
  many: "عنوان مشهد",
  other: "عنوان مشهد",
});

const AR_TIMES_USED = nounForms({
  zero: "0 مرات",
  one: "مرة واحدة",
  two: "مرتين",
  few: "مرات",
  many: "مرة",
  other: "مرة",
});

const AR_NAME_KINDS = Object.freeze({
  character: Object.freeze({
    heading: "الشخصيات",
    add: "إضافة شخصية",
    placeholder: "شخصية — الاسم كما يرد في حواراتها",
    choice: "شخصية",
    list: "الشخصيات",
  }),
  set: Object.freeze({
    heading: "مواقع التصوير",
    add: "إضافة موقع تصوير",
    placeholder: "موقع تصوير — المكان كما يرد في عناوين المشاهد",
    choice: "موقع تصوير",
    list: "مواقع التصوير",
  }),
  term: Object.freeze({
    heading: "المصطلحات",
    add: "إضافة مصطلح",
    placeholder: "مصطلح — كلمة تُكتب بتهجئة موحّدة",
    choice: "مصطلح",
    list: "المصطلحات",
  }),
});

export const AR_NAMES: UiWordTables["names"] = Object.freeze({
  kinds: AR_NAME_KINDS,
  rename: "إعادة تسمية",
  remove: "إزالة",
  save: "حفظ",
  cancel: "إلغاء",
  filterPlaceholder: "تصفية الأسماء…",
  clearFilter: "مسح التصفية",
  noMatches: "لا توجد أسماء تطابق هذه التصفية.",
  alreadyListed: (name: string): string => `${q(name)} مدرج في القائمة بالفعل.`,
  empty:
    "تُقترح الأسماء المدرجة هنا أثناء الكتابة، ويُسطّر أي اسم قريب منها في التهجئة.",
  nearlyMatches: (name: string): string => `يقارب ${q(name)} في أسماء المشروع`,
  reasons: Object.freeze({
    useListed: "يتطلب وضع المؤشر على اسم مسطّر",
    addToProject: "يتطلب وضع المؤشر على كلمة",
  }),
  added: (name: string, kind: keyof typeof AR_NAME_KINDS): string =>
    `أُضيف ${q(name)} إلى ${AR_NAME_KINDS[kind].list} المشروع.`,
});

export const AR_FACTS: UiWordTables["facts"] = Object.freeze({
  heading: "الحقائق",
  listLabel: "الحقائق المثبّتة",
  pin: "تثبيت في حقائق المشروع",
  pinned: "تم التثبيت في حقائق المشروع.",
  projectSettings: "إعدادات المشروع",
  empty: "حدّد سطراً واختر «تثبيت في حقائق المشروع» لإبقائه هنا.",
  remove: "إزالة",
  textRemoved: "أُزيل النص",
  place: (
    episodeNumber: number | null,
    sceneLabel: string | null,
  ): string | null => {
    if (episodeNumber !== null && sceneLabel !== null) {
      return `${arCount(episodeNumber)} · مشهد ${iso(sceneLabel)}`;
    }
    if (episodeNumber !== null) return `${arCount(episodeNumber)}`;
    if (sceneLabel !== null) return `مشهد ${iso(sceneLabel)}`;
    return null;
  },
});

export const AR_CHECKS: UiWordTables["checks"] = Object.freeze({
  heading: (n: number): string =>
    n > 0 ? `الفحوصات (${arCount(n)})` : "الفحوصات",
  summary: (n: number): string => arPlural(n, AR_CHECKS_REVIEW),
  showAll: "عرض الكل",
  hide: "إخفاء",
  refresh: "فحص مجدداً",
  jumpToLine: "الانتقال إلى السطر",
  nothing: "لا شيء يحتاج إلى مراجعة قبل الإرسال.",
  newName: (name: string): string =>
    `${q(name)} جديد وغير مدرج في أسماء المشروع`,
  nearMatch: (found: string, listed: string): string =>
    `${q(found)} يقارب ${q(listed)} في أسماء المشروع`,
  overusedWord: (word: string, count: number): string =>
    `تكرّر استخدام ${q(word)} ${arPlural(count, AR_TIMES_USED)}`,
  pagesOverTarget: (pages: number, over: number, target: number): string =>
    `${arPlural(pages, AR_PAGES_NOM)}، بزيادة ${arCount(over)} عن الهدف البالغ ${arCount(target)}`,
  newProperNounSince: (word: string, draftName: string): string =>
    `${q(word)} جديد منذ ${q(draftName)}`,
  emptyFootnote: (ordinal: number): string =>
    `الحاشية ${arCount(ordinal)} بلا نص`,
  figureMissingAlt: (label: string): string => `${q(label)} بلا وصف`,
  chapterUnderTarget: (title: string, words: number, target: number): string =>
    `${q(title)} عند ${arCount(words)} من ${arCount(target)} كلمة`,
  unbalancedQuotes: (snippet: string): string =>
    `علامة اقتباس مفتوحة دون إغلاق في ${q(snippet)}`,
  flag: "إشارة",
  flagHeading: "إشارة إلى شخص",
  flagEmpty: "لا يوجد شخص آخر يملك صلاحية التعليق على هذا النص.",
  flaggedFor: (firstName: string): string => `أُشير إلى ${iso(firstName)}`,
  flaggedMessage: (subject: string, firstName: string): string =>
    `أُشير إلى ${q(subject)} لصالح ${iso(firstName)}.`,
});

export const AR_OUTLINE: UiWordTables["outline"] = Object.freeze({
  outline: "المخطط",
  besideTitle: (title: string): string => `${iso(title)} · المخطط`,
  empty: "اكتب الحلقة نثراً. كل نبضة هي عنوان مشهد مع ملخصه.",
  startScript: "بدء النص من المخطط",
  stateBar: (beats: number): string =>
    `يحتوي مخطط هذا النص على ${arPlural(beats, AR_BEATS_NOM)}`,
  started: (count: number): string =>
    `بدأ النص من مخططه: ${arPlural(count, AR_HEADINGS_NOM)}.`,
  undo: "تراجع",
  startReason: "يتطلب نصاً فارغاً يحتوي مخططه على نبضات",
});

export const AR_FIND: UiWordTables["find"] = Object.freeze({
  find: "بحث",
  replace: "استبدال",
  replaceWith: "البديل",
  replaceAll: "استبدال الكل",
  previous: "النتيجة السابقة",
  next: "النتيجة التالية",
  close: "إغلاق شريط البحث",
  clearFind: "مسح البحث",
  count: (current: number | null, count: number): string =>
    count === 0
      ? "لا توجد نتائج"
      : `${arCount(current ?? 0)} من ${arCount(count)}`,
});

export const AR_PLACE: UiWordTables["place"] = Object.freeze({
  scene: (number: string, heading: string): string =>
    `مشهد ${iso(number)} · ${iso(heading)}`,
  nextLine: (name: string): string => `السطر التالي للشخصية ${iso(name)}`,
  whereAmI: (parts: readonly string[]): string => parts.join(" · "),
});
