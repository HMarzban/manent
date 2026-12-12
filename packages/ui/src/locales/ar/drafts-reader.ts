// GCC Arabic UI catalogs: send drafts, Send screen and reader frame.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_PAGES_NOM,
  AR_PEOPLE_NOM,
  AR_PEOPLE_OBL,
  AR_PROBLEMS_NOM,
  arCount,
  arJoin,
  arPlural,
  iso,
  nounForms,
  q,
} from "./helpers.ts";

interface SentDraftGroupCount {
  readonly name: string;
  readonly count: number;
}

const AR_TIMES_NOM = nounForms({
  zero: "0 مرات",
  one: "مرة واحدة",
  two: "مرتين",
  few: "مرات",
  many: "مرة",
  other: "مرة",
});

function formatSentRecipients(
  groups: readonly SentDraftGroupCount[],
  recipientCount: number,
  hasLink: boolean,
  directRecipientCount?: number | null,
): string {
  const groupLabels = groups.map(
    (group) => `${iso(group.name)} (${arCount(group.count)})`,
  );
  const groupSum = groups.reduce((sum, group) => sum + group.count, 0);
  const extraPeople =
    directRecipientCount !== undefined && directRecipientCount !== null
      ? Math.max(0, directRecipientCount)
      : Math.max(0, recipientCount - groupSum);
  if (groupLabels.length === 0) {
    const people = arPlural(recipientCount, AR_PEOPLE_OBL);
    return hasLink ? `${people} وعبر الرابط` : people;
  }
  const parts = [...groupLabels];
  if (extraPeople > 0) parts.push(arPlural(extraPeople, AR_PEOPLE_OBL));
  if (hasLink) parts.push("عبر الرابط");
  return arJoin(parts);
}

export const AR_DRAFTS: UiWordTables["drafts"] = Object.freeze({
  copiedDraftLink: (name: string): string => `تم نسخ رابط مسودة ${q(name)}.`,
  sendAction: (people: number): string =>
    people === 0
      ? "إرسال المسودة"
      : `إرسال إلى ${arPlural(people, AR_PEOPLE_OBL)}`,
  sendingAction: (people: number): string =>
    people === 0
      ? "جارٍ إرسال المسودة…"
      : `جارٍ الإرسال إلى ${arPlural(people, AR_PEOPLE_OBL)}…`,
  sendFailed: (name: string): string => `تعذّر إرسال ${q(name)}. حاول مجدداً.`,
  needsName: "يتطلب اسماً",
  needsConnection: "يتطلب اتصالاً بالشبكة",
  draftNameLabel: "اسم المسودة",
  pagesOption: "الصفحات",
  scenesOption: "المشاهد",
  revisedPagesOnly: "الصفحات المُراجعة فقط",
  pagesRange: (first: number, last: number): string =>
    `الصفحات ${arCount(first)}–${arCount(last)}`,
  scenesRange: (first: number, last: number): string =>
    `المشاهد ${arCount(first)}–${arCount(last)}`,
  firstPage: "الصفحة الأولى",
  lastPage: "الصفحة الأخيرة",
  firstScene: "المشهد الأول",
  lastScene: "المشهد الأخير",
  fullDraft: "المسودة الكاملة",
  changedPages: "الصفحات المتغيّرة",
  markedAgainstLastSent: (name: string): string =>
    `موسومة بعلامات النجمة مقارنةً بمسودة ${q(name)}، وهي آخر مسودة مُرسلة.`,
  asterisksAgainst: "علامات النجمة مقارنةً بمسودة",
  pdfWithAsterisksAgainst: "ملف PDF بعلامات النجمة مقارنةً بمسودة",
  watermark: "علامة مائية",
  watermarkLine:
    "يظهر اسم كل قارئ على كل صفحة، على الشاشة وفي ملف PDF الخاص به.",
  watermarkLockedLine:
    "مطلوبة من إحدى المجموعات المختارة. يظهر اسم كل قارئ على كل صفحة.",
  addPlaceholder: "أضف شخصاً أو مجموعة",
  anyoneWithThisLink: "أي شخص يملك هذا الرابط",
  expires: "ينتهي خلال",
  askWhoTheyAre: "السؤال عن هويتهم",
  askWhoTheyAreLine:
    "يختار القرّاء هويتهم قبل فتح المسودة ليتمكنوا من التعليق وليُحتسب فتحهم لها.",
  nobodyFileOnly: "لا أحد — الملف فقط",
  noEmailLine:
    "لا يرسل Manent المسودات عبر البريد الإلكتروني بعد. أرسل لكل قارئ رابط المسودة أو الملف.",
  groupCount: (name: string, count: number): string =>
    `${iso(name)} (${arCount(count)})`,
  groupCountWatermarked: (name: string, count: number): string =>
    `${iso(name)} (${arCount(count)}، بعلامة مائية)`,
  peopleCount: (count: number): string => arPlural(count, AR_PEOPLE_NOM),
  groupsHeading: "المجموعات",
  peopleHeading: "الأشخاص",
  removeName: (name: string): string => `إزالة ${iso(name)}`,
  noMatches: "لا توجد نتائج",
  sentToPeople: (name: string, people: number): string =>
    `أُرسلت ${q(name)} إلى ${arPlural(people, AR_PEOPLE_OBL)}.`,
  sentByLink: (name: string): string => `أُرسلت ${q(name)} عبر الرابط.`,
  sentToBoth: (name: string, people: number): string =>
    `أُرسلت ${q(name)} إلى ${arPlural(people, AR_PEOPLE_OBL)} وعبر الرابط.`,
  sentAsFile: (name: string): string => `أُرسلت ${q(name)} كملف.`,
  copyDraftLink: "نسخ رابط المسودة",
  sentHistoryRow: (input: {
    readonly groups: readonly SentDraftGroupCount[];
    readonly recipientCount: number;
    readonly directRecipientCount?: number | null;
    readonly openedCount: number;
    readonly totalOpens: number;
    readonly hasLink: boolean;
  }): string => {
    const {
      groups,
      recipientCount,
      directRecipientCount,
      openedCount,
      totalOpens,
      hasLink,
    } = input;
    if (groups.length === 0 && recipientCount === 0) {
      return hasLink
        ? `أُرسلت عبر الرابط · فُتحت ${arPlural(totalOpens, AR_TIMES_NOM)}`
        : "أُرسلت كملف";
    }
    const target = formatSentRecipients(
      groups,
      recipientCount,
      hasLink,
      directRecipientCount,
    );
    return `أُرسلت إلى ${target} · فتحها ${arCount(openedCount)} من ${arCount(recipientCount)}`;
  },
  sentHistoryOpenedBy: (names: readonly string[]): string =>
    `فتحها ${arJoin(names.map(iso))}`,
  sentHistoryNotOpenedYet: "لم تُفتح بعد",
});

export const AR_SEND: UiWordTables["send"] = Object.freeze({
  checks: "الفحوصات",
  name: "الاسم",
  what: "المحتوى",
  as: "بصيغة",
  to: "إلى",
  colour: "اللون",
  memo: "مذكرة التوزيع",
  credits: "صفحة العنوان",
  includeCredits: "تضمين",
  omitCredits: "استبعاد",
  originalCredits: "الأصل",
  keepOriginal:
    "يحتفظ الملف بصفحة العنوان الأصلية، بما فيها التفاصيل غير المعروضة هنا.",
  omitPdf: "بدون صفحة عنوان أو رأس أو تذييل. راجع الأسماء في النص.",
  omitSource:
    "بدون صفحة عنوان أو ملاحظات أو تفاصيل أخرى من الملف. راجع الأسماء في النص.",
  includePage: "يتضمن الملف صفحة العنوان المعروضة هنا.",
  withoutCredits: "النص",
  pagesRegion: "الصفحات كما ستُرسل",
  back: (place: string): string => iso(place),
  unavailableTitle: "غير متاح",
  issueNeedsLock: "أقفل أرقام الصفحات قبل توزيع المراجعات.",
  issueNoPermission: "يحق لمن يملك صلاحية توزيع المراجعات فقط فتح هذه الصفحة.",
  recallClosed: "لا يوجد توزيع مراجعة مفتوح للسحب حالياً.",
  recallNoPermission:
    "يحق لمن يملك صلاحية توزيع المراجعات فقط سحب مراجعة موزّعة.",
  formUnavailable: "هذا الخيار غير متاح لهذا النص.",
  backToScript: "العودة إلى النص",
});

export const AR_READER: UiWordTables["reader"] = Object.freeze({
  canComment: "للعرض فقط — يمكنك التعليق",
  sinceLastRead: "التغييرات منذ آخر قراءة لك",
  needsEarlierRead: "يتطلب مسودة قرأتها سابقاً",
  sinceLastReadUnavailable:
    "التغييرات منذ آخر قراءة لك — يتطلب مسودة قرأتها سابقاً",
  sinceLastReadReasonMessage:
    "تتطلب التغييرات منذ آخر قراءة وجود مسودة قرأتها سابقاً.",
  linkExpired: "انتهت صلاحية هذا الرابط. اطلب من المُرسِل رابطاً جديداً.",
  linkRevoked: "لم يعد هذا الرابط يعمل. اطلب من المُرسِل رابطاً جديداً.",
  notSent: "لم تُرسل هذه المسودة إليك. اطلب من المُرسِل إرسالها إليك.",
  noChangesSinceLastRead: "لم يتغيّر شيء منذ آخر قراءة لك.",
  pagesChangedSinceLastRead: (pages: readonly string[]): string => {
    if (pages.length === 0) return "لم يتغيّر شيء منذ آخر قراءة لك.";
    if (pages.length === 1) {
      return `تغيّرت صفحة واحدة منذ آخر قراءة لك: ص. ${iso(pages[0] ?? "")}.`;
    }
    return `تغيّرت ${arPlural(pages.length, AR_PAGES_NOM)} منذ آخر قراءة لك: ص. ${arJoin(pages.map(iso))}.`;
  },
  offlineCopy: (dayDate: string): string =>
    `دون اتصال — يتم عرض النسخة التي فتحتها في ${dayDate}`,
  chooseToComment: (title: string): string =>
    `اختر هويتك للتعليق على ${q(title)}.`,
  addAnotherComment: "تعليق جديد",
  inkDraft: (name: string, date: string): string => `${iso(name)}، ${date}`,
  inkProblemsTitle: (count: number): string =>
    `تحتوي هذه المسودة على ${arPlural(count, AR_PROBLEMS_NOM)}`,
  inkCompileProblemDetail:
    "تحتوي هذه المسودة على مشكلات ولا يمكن تشغيلها بعد. اطلب من المُرسِل مسودة جديدة.",
  inkEmptyDetail:
    "لا تحتوي هذه المسودة على سطور قصة بعد. اطلب من المُرسِل مسودة جديدة.",
  inkWatermark: (name: string): string => `علامة مائية باسم ${iso(name)}`,
});
