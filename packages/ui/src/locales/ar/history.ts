// GCC Arabic UI catalog: version history.
import type { I18nFormatters } from "@manent/i18n";
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_CHANGES_NOM,
  AR_SCENES_NOM,
  arCount,
  arDayGroup,
  arPlural,
  arPosition,
  iso,
  q,
} from "./helpers.ts";

const SAVED_BY_YOU = "محفوظ بواسطتك";
const BEFORE_RESTORE = "قبل الاستعادة";
const BEFORE_RECONNECT = "قبل إعادة الاتصال — هذا الجهاز";
const RECOVERED = "مستعاد — هذا الجهاز";
const KEPT = "حُفظ النص كما كان باسم «قبل الاستعادة».";
const SERIES_LADDER = [
  "المسودة الأولى للكاتب",
  "الاستوديو",
  "المحطة",
  "قراءة الطاولة",
  "المسودة البيضاء",
] as const;

export const AR_HISTORY: UiWordTables["history"] = Object.freeze({
  empty: (keys: string): string =>
    `تُحفظ الإصدارات أثناء كتابتك. اضغط ${iso(keys)} لتسمية هذا الإصدار.`,
  problem: "تعذّر تحميل الإصدارات الأقدم. يتم عرض ما هو محفوظ على هذا الجهاز.",
  working: (name: string, when: string): string =>
    `المسودة الجارية — ${iso(name)}، ${when}`,
  workingLabel: "المسودة الجارية",
  dayGroup: (at: number, now: number, fmt?: I18nFormatters): string =>
    arDayGroup(at, now, fmt),
  summary: (changes: number, scenes: number): string =>
    scenes === 0
      ? arPlural(changes, AR_CHANGES_NOM)
      : `${arPlural(changes, AR_CHANGES_NOM)}، ${arPlural(scenes, AR_SCENES_NOM)}`,
  namedBy: (name: string, time: string): string =>
    `سمّاها ${iso(name)} ${time}`,
  onDevice: "على هذا الجهاز",
  savedByYou: SAVED_BY_YOU,
  beforeRestore: BEFORE_RESTORE,
  beforeReconnect: BEFORE_RECONNECT,
  recovered: RECOVERED,
  changesSince: "التغييرات منذ",
  chooseBaseline: "اختر إصداراً",
  show: "عرض",
  modes: ["على الصفحة", "جنباً إلى جنب", "علامات النجمة فقط", "كما كان"],
  compareNewer:
    "تُعرض التغييرات حسب النص والعنصر فقط: كُتب أحد هذين الإصدارين بنسخة أحدث من Manent.",
  compareEngines:
    "تُعرض التغييرات حسب النص والعنصر فقط: جرى تخطيط هذين الإصدارين بمحركَي تخطيط مختلفين، لذا قد تختلف فواصل الصفحات.",
  filter: "تصفية",
  allScenes: "كل المشاهد",
  allPeople: "كل الأشخاص",
  previousChange: "التغيير السابق",
  nextChange: "التغيير التالي",
  noChangesSince: (name: string): string => `لا توجد تغييرات منذ ${iso(name)}.`,
  stepName: (i: number, n: number): string => `تغيير ${arPosition(i, n)}`,
  draftsOnly: "المسودات فقط",
  allVersions: "الكل",
  currentVersion: "الآن",
  versionFilter: "تصفية الإصدارات",
  backToScript: "العودة إلى النص",
  backToRundown: "العودة إلى جدول البث",
  readOnlyReview: "للقراءة فقط",
  workingPreview: "المسودة الجارية — للقراءة فقط",
  minimapLabel: "مخطط السجل",
  minimapHeading: "المخطط",
  allItems: "الكل",
  changedOnly: "المتغيّرة",
  changedScenesCount: (changed: number, total: number): string =>
    `تغيّر ${arCount(changed)} من ${arCount(total)}`,
  sceneChangesLabel: (changes: number): string =>
    arPlural(changes, AR_CHANGES_NOM),
  noChangedScenes: "لا توجد مشاهد متغيّرة.",
  noChangedRows: "لا توجد صفوف متغيّرة.",
  viewingVersion: (ref: string): string => `عرض ${ref}`,
  showingChangesSince: (ref: string): string => `عرض التغييرات منذ ${ref}`,
  restoreTitle: (ref: string): string => `استعادة ${ref}؟`,
  restoreBody: "يُحفظ النص كما هو الآن باسم «قبل الاستعادة».",
  restore: "استعادة",
  restoreButton: (ref: string): string => `استعادة ${ref}`,
  restoreSceneTitle: (scene: string, ref: string): string =>
    `استعادة المشهد ${iso(scene)} من ${ref}؟`,
  restoreSceneBody: (scene: string): string =>
    `يُحفظ المشهد ${iso(scene)} كما هو الآن في «قبل الاستعادة»، ويبقى سائر النص دون تغيير.`,
  restoreSceneButton: (scene: string): string => `استعادة المشهد ${iso(scene)}`,
  restoredYou: (ref: string): string => `تمت استعادة ${ref}. ${KEPT}`,
  restoredSceneYou: (scene: string, ref: string): string =>
    `تمت استعادة المشهد ${iso(scene)} من ${ref}. ${KEPT}`,
  restoredBy: (name: string, ref: string, time: string): string =>
    `استعاد ${iso(name)} ${ref} عند ${time}. تغييراتك اللاحقة محفوظة.`,
  restoredSceneBy: (
    name: string,
    scene: string,
    ref: string,
    time: string,
  ): string =>
    `استعاد ${iso(name)} المشهد ${iso(scene)} من ${ref} عند ${time}. تغييراتك اللاحقة محفوظة.`,
  refused: (ref: string): string =>
    `تعذّرت استعادة ${ref}: لم يعد بالإمكان استعادة هذا الإصدار. افتحه بوضع «كما كان» وانسخ ما تحتاج إليه.`,
  savedYou: "محفوظ بواسطتك.",
  namedByOther: (name: string, draft: string): string =>
    `سمّى ${iso(name)} مسودة: ${q(draft)}.`,
  saveUnconfirmed:
    "تعذّر تأكيد هذه النسخة. راجع سجلّ النسخ قبل المحاولة مجددًا.",
  restoreUnavailable:
    "توقّفت الاستعادة لتعذّر تأكيد حفظ نسخة من المحتوى الحالي. راجع تغييراتك وحاول مجددًا.",
  restoreUnconfirmed:
    "راجع سجلّ النسخ قبل المحاولة مجددًا. قد تكون الاستعادة قد تمّت بالفعل.",
  rundownOffline:
    "اتّصل بالشبكة لحفظ نسخة من جدول البث أو تسميتها أو استعادتها.",
  nameFailed: "تعذّرت تسمية هذه المسودة.",
  tryAgain: "حاول مجدداً",
  writtenBy: (name: string, when: string, previous: string | null): string =>
    previous === null
      ? `كتبه ${iso(name)}، ${when}`
      : `كتبه ${iso(name)}، ${when} · سابقاً ${previous}`,
  writtenBefore: (name: string, when: string): string =>
    `كتبه ${iso(name)}، قبل ${when}`,
  noAuthor: "لم يُسجّل كاتب: ورد هذا النص من استيراد أو قبل بدء حفظ سجله.",
  nameField: "تسمية هذه المسودة",
  ordinals: [
    "المسودة الأولى",
    "المسودة الثانية",
    "المسودة الثالثة",
    "المسودة الرابعة",
    "المسودة الخامسة",
    "المسودة السادسة",
    "المسودة السابعة",
    "المسودة الثامنة",
    "المسودة التاسعة",
    "المسودة العاشرة",
  ],
  draftNumber: (n: number): string => `المسودة ${arCount(n)}`,
  versionFrom: (timestamp: string): string => `الإصدار من ${timestamp}`,
  quoteRef: (label: string): string => q(label),
  seeWhatChanged: "عرض ما تغيّر",
  seriesLadder: SERIES_LADDER,
  animationLadder: [
    ...SERIES_LADDER,
    "تسجيل صوتي",
    "الأنيماتيك",
    "النسخة المطابَقة",
  ],
});
