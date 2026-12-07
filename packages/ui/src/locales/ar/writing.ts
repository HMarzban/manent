// GCC Arabic UI catalogs: Writing switch, Hand in, Rename character, Read aloud, goals, sprints, Numbers and reports.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_CHANGES_NOM,
  AR_SCENES_NOM,
  AR_SCENES_OBL,
  AR_WORDS_NOM,
  arCount,
  arJoin,
  arPlural,
  iso,
  nounForms,
  q,
} from "./helpers.ts";

const AR_PASSAGES_REVIEW = nounForms({
  zero: "0 مقاطع مُدرجة في للمراجعة",
  one: "مقطع واحد مُدرج في للمراجعة",
  two: "مقطعان مُدرجان في للمراجعة",
  few: "مقاطع مُدرجة في للمراجعة",
  many: "مقطعاً مُدرجاً في للمراجعة",
  other: "مقطع مُدرج في للمراجعة",
});

const AR_SPEECHES_NOM = nounForms({
  zero: "0 مداخلات",
  one: "مداخلة واحدة",
  two: "مداخلتان",
  few: "مداخلات",
  many: "مداخلة",
  other: "مداخلة",
});

const AR_CUES_OBL = nounForms({
  zero: "0 مواضع",
  one: "موضع واحد",
  two: "موضعين",
  few: "مواضع",
  many: "موضعاً",
  other: "موضع",
});

const AR_HEADINGS_OBL = nounForms({
  zero: "0 عناوين مشاهد",
  one: "عنوان مشهد واحد",
  two: "عنواني مشهد",
  few: "عناوين مشاهد",
  many: "عنوان مشهد",
  other: "عنوان مشهد",
});

const AR_MINUTES_NOM = nounForms({
  zero: "0 دقائق",
  one: "دقيقة واحدة",
  two: "دقيقتان",
  few: "دقائق",
  many: "دقيقة",
  other: "دقيقة",
});

const sprintWords = (n: number): string =>
  n === 0 ? "بلا كلمات" : arPlural(n, AR_WORDS_NOM);

const goalCount = (
  done: number,
  target: number,
  kind: "pages" | "words",
): string => {
  const unit = kind === "pages" ? "صفحة" : "كلمة";
  return `${arCount(done)} من ${arCount(target)} ${unit}`;
};

export const AR_WRITING: UiWordTables["writing"] = Object.freeze({
  positions: Object.freeze({
    everyone: "للجميع",
    suggestions: "كاقتراحات",
    private: "بشكل خاص",
  }),
  positionLines: Object.freeze({
    everyone: "يرى الجميع ما تكتبه لحظة بلحظة.",
    suggestions: "يرى الجميع ما تكتبه كاقتراح قابل للقبول أو الرفض.",
    private: "تراه وحدك إلى أن تسلمه.",
  }),
  switchLabel: (position: string): string => `الكتابة: ${position}`,
  needsSynced: "يتطلب مزامنة هذا النص أولاً",
  needsConnection: "يتطلب اتصالاً بالشبكة",
  lockedBack:
    "أُقفلت أرقام الصفحات، فعادت الكتابة للجميع مجدداً. وتبقى الاقتراحات المفتوحة في «للمراجعة».",
  leftPrivately: (n: number): string =>
    `تكتب الآن للجميع. تبقى تعديلاتك الخاصة في ${arPlural(n, AR_SCENES_OBL)} محفوظة؛ اختر «بشكل خاص» للعودة إليها.`,
  handInHeading: "تغييرات للتسليم",
  handInLoading: "جارٍ فحص التغييرات الجاهزة للتسليم…",
  tryAgain: "حاول مجدداً",
  handInLine: (n: number): string =>
    `تغيّر ${arPlural(n, AR_SCENES_NOM)} منذ بدأت الكتابة بشكل خاص.`,
  handInRow: (scene: string, n: number): string =>
    `مشهد ${iso(scene)} · ${arPlural(n, AR_CHANGES_NOM)}`,
  handIn: "تسليم",
  keepWriting: "مواصلة الكتابة",
  nothingToHandIn: "لا يوجد شيء للتسليم بعد.",
  handInUnavailable:
    "تعذّرت مقارنة نسختك الخاصة الآن. واصل الكتابة أو حاول مجدداً بعد قليل.",
  needsChange: "يتطلب وجود تغيير",
  handInTitle: (n: number): string => `تسليم ${arPlural(n, AR_SCENES_OBL)}؟`,
  handInBody: (n: number, title: string): string =>
    `تنضم تعديلاتك في ${arPlural(n, AR_SCENES_OBL)} إلى ${q(title)} أمام الجميع. يُحفظ النص كما هو الآن باسم «قبل التسليم»، ويُدرج أي مقطع عدّله شخص آخر أيضاً تحت «للمراجعة».`,
  handInAction: (n: number): string => `تسليم ${arPlural(n, AR_SCENES_OBL)}`,
  handingIn: (n: number): string => `جارٍ تسليم ${arPlural(n, AR_SCENES_OBL)}…`,
  handInRefusals: Object.freeze({
    failed: "تعذّر تسليم تعديلاتك. حاول مجدداً.",
    already_handed_in: "تعذّر التسليم: سُلّمت هذه التعديلات مسبقاً.",
    no_private_copy: "تعذّر التسليم: لا يوجد شيء بانتظار التسليم.",
  }),
  handedIn: (n: number, overlaps: number): string =>
    overlaps === 0
      ? `تم تسليم ${arPlural(n, AR_SCENES_OBL)}. حُفظ النص كما كان باسم «قبل التسليم».`
      : `تم تسليم ${arPlural(n, AR_SCENES_OBL)}. ${arPlural(overlaps, AR_PASSAGES_REVIEW)}، وحُفظ النص كما كان باسم «قبل التسليم».`,
  restoreBeforeHandIn: "استعادة «قبل التسليم»",
  beforeHandIn: "قبل التسليم",
  review: "مراجعة",
  handedInBy: (name: string, n: number): string =>
    `سلّم ${iso(name)} ${arPlural(n, AR_SCENES_OBL)}.`,
  seeWhatChanged: "عرض ما تغيّر",
  rowLine: (n: number): string =>
    n === 0
      ? "الكتابة بشكل خاص"
      : `الكتابة بشكل خاص · تغيّر ${arPlural(n, AR_SCENES_NOM)}`,
  notOnDeviceBody: "هذا النص غير محفوظ على هذا الجهاز.",
  choosePerson: "اختر شخصاً",
  backToLibrary: "العودة إلى المكتبة",
  reviewRounds: "جولات المراجعة",
});

export const AR_WRITING_TOOLS: UiWordTables["writingTools"] = Object.freeze({
  renameCharacter: "إعادة تسمية الشخصية",
  renameWhich: "أي شخصية تريد إعادة تسميتها؟",
  renameNewName: (name: string): string => `الاسم الجديد بدلاً من ${iso(name)}`,
  renamed: (from: string, to: string, count: number): string =>
    `أُعيدت تسمية ${iso(from)} إلى ${iso(to)} في ${arPlural(count, AR_CUES_OBL)}.`,
  needsCharacter: "يتطلب وجود شخصية في النص",
  undo: "تراجع",
  readAloud: "القراءة بصوت عالٍ",
  readAloudNoVoice: "يتطلب وجود صوت مثبت على هذا الجهاز",
  goal: "الهدف",
  goalScope: "خاص بك، على هذا النص",
  goalEmpty:
    "لا يوجد هدف بعد. حدّد عدد الصفحات أو الكلمات اليومية، وسيتابع شريط الحالة تقدمك.",
  goalEachDay: "يومياً",
  goalPages: "صفحات",
  goalWords: "كلمات",
  goalRemove: "إزالة الهدف",
  goalReached: "تحقق الهدف",
  goalReadout: goalCount,
  goalTooltip: (
    done: number,
    target: number,
    kind: "pages" | "words",
  ): string => `هدف اليوم: ${goalCount(done, target, kind)}`,
  sprintStart: "بدء جلسة كتابة",
  sprintRemaining: (time: string): string => `جلسة كتابة · ${time}`,
  sprintEnd: "إنهاء",
  sprintPrompt: "كم دقيقة تستغرق جلسة الكتابة؟",
  sprintChoice: (minutes: number): string => arPlural(minutes, AR_MINUTES_NOM),
  sprintOver: (words: number, duration: string): string =>
    `انتهت جلسة الكتابة: ${sprintWords(words)} خلال ${duration}.`,
  sprintEnded: (words: number, elapsed: string): string =>
    `أُنهيت جلسة الكتابة: ${sprintWords(words)} خلال ${elapsed}.`,
  sprintAlreadyOn: "غير متاح أثناء سير جلسة كتابة",
  sprintStartDisabled: "بدء جلسة كتابة غير متاح أثناء سير جلسة كتابة.",
  numbers: "الأرقام",
  reports: "التقارير…",
  numbersPages: "الصفحات",
  numbersScenes: "المشاهد",
  numbersChapters: "الفصول",
  numbersWords: "الكلمات",
  numbersEstimatedRuntime: "مدة العرض التقديرية",
  numbersRuntimeNote: "تقدير تقريبي: دقيقة واحدة لكل صفحة.",
  numbersReadingTimeNote: (duration: string): string =>
    `وقت القراءة التقديري: ${duration} (بمعدل 250 كلمة في الدقيقة).`,
  numbersEighths: "الأثمان",
  numbersChapterTargets: "أهداف الفصول",
  numbersChaptersOnTarget: (done: number, total: number): string =>
    `${arCount(done)} من ${arCount(total)} ضمن الهدف`,
  numbersChapterProgress: (words: number, target: number): string =>
    `${arCount(words)} / ${arCount(target)}`,
  numbersScene: (number: string): string => `مشهد ${iso(number)}`,
  numbersDialogueByCharacter: "الحوار حسب الشخصية",
  numbersCharacterSummary: (speeches: number, words: number): string =>
    `${arPlural(speeches, AR_SPEECHES_NOM)} · ${arPlural(words, AR_WORDS_NOM)}`,
  numbersNoDialogue: "لا يوجد حوار بعد",
  numbersShowAll: (count: number): string => `عرض الكل (${arCount(count)})`,
  numbersShowFewer: "عرض أقل",
  characterReportCsv: "تقرير الشخصيات (CSV)",
  characterReportPdf: "تقرير الشخصيات (PDF)",
  sceneReportCsv: "تقرير المشاهد (CSV)",
  sceneReportPdf: "تقرير المشاهد (PDF)",
  locationReportCsv: "تقرير المواقع (CSV)",
  locationReportPdf: "تقرير المواقع (PDF)",
  reportColName: "الاسم",
  reportColSpeeches: "المداخلات",
  reportColDialogueWords: "كلمات الحوار",
  reportColScenes: "المشاهد",
  reportColFirstPage: "الصفحة الأولى",
  reportColNumber: "الرقم",
  reportColHeading: "العنوان",
  reportColPage: "الصفحة",
  reportColLength: "الطول",
  reportColCharacters: "الشخصيات",
  reportColLocation: "الموقع",
  reportColInteriorOrExterior: "داخلي أو خارجي",
  reportColPages: "الصفحات",
  reportHeadingCharacters: (title: string): string => `الشخصيات في ${q(title)}`,
  reportHeadingScenes: (title: string): string => `المشاهد في ${q(title)}`,
  reportHeadingLocations: (title: string): string => `المواقع في ${q(title)}`,
  nearDuplicateLocations: (spellings: readonly string[]): string =>
    `يبدو أن ${arJoin(spellings.map(iso))} تشير إلى موقع واحد`,
  merge: "دمج",
  mergedLocations: (
    froms: readonly string[],
    to: string,
    count: number,
  ): string =>
    `دُمجت ${arJoin(froms.map(iso))} في ${iso(to)} ضمن ${arPlural(count, AR_HEADINGS_OBL)}.`,
  pickupLinesCsv: "سطور إعادة التسجيل (CSV)",
  pickupLinesNeedsRecord:
    "سطور إعادة التسجيل (CSV) — يتطلب مسودة باسم «تسجيل صوتي» (Record)",
  pickupColCharacter: "الشخصية",
  pickupColLine: "السطر",
  pickupColPage: "الصفحة",
  pickupLinesNoneChanged: (draftName: string): string =>
    `لم يتغيّر أي حوار منذ ${q(draftName)}`,
});
