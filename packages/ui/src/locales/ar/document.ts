// GCC Arabic UI catalogs: document frame, menus, readout, selection, focus mode and beside pane.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_LINES_NOM,
  AR_PEOPLE_NOM,
  AR_WORDS_NOM,
  arCount,
  arPlural,
  iso,
  nounForms,
} from "./helpers.ts";

const AR_VIEWERS_NOM = nounForms({
  zero: "0 مشاهدين",
  one: "مشاهد واحد",
  two: "مشاهدان",
  few: "مشاهدين",
  many: "مشاهداً",
  other: "مشاهد",
});

function scenesEmpty(
  format: string,
  kind:
    | "film"
    | "series"
    | "show"
    | "news"
    | "podcast"
    | "book"
    | "game"
    | "stage_play"
    | null,
  pickerKey: string,
): string {
  const key = iso(pickerKey);
  if (format === "stage_play") {
    return `تظهر المشاهد هنا أثناء الكتابة. اضغط ${key} ثم 1 لإدراج مشهد.`;
  }
  if (format === "variety" && kind === "podcast") {
    return `تظهر الفقرات هنا أثناء الكتابة. اضغط ${key} ثم 1 لإدراج فقرة.`;
  }
  if (format === "variety") {
    return `تظهر البنود هنا أثناء الكتابة. اضغط ${key} ثم 1 لإدراج بند.`;
  }
  if (format === "manuscript") {
    return `تظهر الفصول هنا أثناء الكتابة. اضغط ${key} ثم 1 لإدراج فصل.`;
  }
  if (format === "ink") {
    return "تظهر العُقد هنا أثناء الكتابة. اكتب === متبوعةً باسم على سطر جديد.";
  }
  return "تظهر المشاهد هنا أثناء الكتابة. اكتب INT. أو EXT. على سطر جديد.";
}

function leftTab(format: string): string {
  if (format === "manuscript") return "الفصول";
  if (format === "ink") return "العُقد";
  return "المشاهد";
}

export const AR_DOCUMENT: UiWordTables["document"] = Object.freeze({
  back: "المكتبة",
  opening: "جارٍ الفتح…",
  leftPanel: "اللوحة الجانبية الأولى",
  sidePanel: "اللوحة الجانبية",
  closeLeftPanel: "إغلاق اللوحة الجانبية الأولى",
  closeSidePanel: "إغلاق اللوحة الجانبية",
  closeBeside: (title: string): string => `إغلاق ${iso(title)}`,
  resizeLeftPanel: "تغيير عرض اللوحة الجانبية الأولى",
  resizeSidePanel: "تغيير عرض اللوحة الجانبية",
  dismiss: "إغلاق",
  rowMenuName: (title: string): string => `${iso(title)} — قائمة الصف`,
  leftTab,
  detailsTab: "التفاصيل",
  tourTab: "الجولة",
  scenesEmpty,
  panelProblem: "تعذّر إعداد هذه القائمة. لم يتأثر نصك.",
  reloadPanel: "إعادة تحميل اللوحة",
  noAccess: "لم تعد تملك صلاحية الوصول",
  viewMenu: "عرض",
  titleMenu: (title: string): string => title,
  commandsButton: "الأوامر",
  scriptScope: "النص",
  bookScope: "الكتاب",
  selectionScope: "التحديد",
  sceneScope: "المشهد",
  chapterScope: "الفصل",
  chapterTarget: "هدف الكلمات",
  chapterTargetPlaceholder: "بلا هدف",
  chapterWordsOf: (words: number, target: number): string =>
    `${arCount(words)} من ${arCount(target)} كلمة`,
  chapterTargetReached: "تحقق الهدف",
  footnotesHeading: "الحواشي",
  footnotesEmpty: "لا توجد حواشٍ في هذا الكتاب بعد.",
  footnotesShowAll: (n: number): string => `عرض الكل (${arCount(n)})`,
  footnoteEdit: "تعديل",
  footnoteSave: "حفظ",
  footnoteCancel: "إلغاء",
  footnoteRemove: "إزالة",
  footnoteJump: (n: number): string => `الانتقال إلى الحاشية ${arCount(n)}`,
  rundownScope: "جدول البث",
  scriptSettingsHeading: "إعدادات النص",
  bookSettingsHeading: "إعدادات الكتاب",
  bookToolbar: Object.freeze({
    label: "تنسيق الكتاب",
    element: "العنصر",
    bold: "عريض",
    italic: "مائل",
    underline: "مسطّر",
    strike: "يتوسطه خط",
    caps: "أحرف كبيرة",
    superscript: "مرتفع",
    subscript: "منخفض",
    colourAndHighlight: "اللون والتمييز",
    colour: "لون النص",
    highlight: "التمييز",
    none: "بلا",
    colourChoice: (name: string): string => `لون النص: ${name}`,
    highlightChoice: (name: string): string => `التمييز: ${name}`,
    textColours: Object.freeze({
      red: "أحمر",
      orange: "برتقالي",
      green: "أخضر",
      blue: "أزرق",
      violet: "بنفسجي",
    }),
    highlightColours: Object.freeze({
      yellow: "أصفر",
      green: "أخضر",
      pink: "وردي",
      orange: "برتقالي",
      violet: "بنفسجي",
    }),
    clearStyle: "مسح النمط",
    moreStyles: "أنماط نص أخرى",
    textStyle: "نمط النص",
    link: "رابط",
    linkAddress: "عنوان الرابط",
    linkPlaceholder: "https://example.com",
    applyLink: "تطبيق الرابط",
    removeLink: "إزالة الرابط",
    linkInvalid: "استخدم عنوان https:// أو http:// أو بريداً إلكترونياً.",
    footnote: "حاشية",
    footnoteText: "نص الحاشية",
    footnotePlaceholder: "أضف حاشية للقرّاء…",
    saveFootnote: "حفظ الحاشية",
    removeFootnote: "إزالة الحاشية",
    dropCap: "حرف استهلالي كبير",
    dropCapHint: "حرف استهلالي كبير — يعمل على متن الفقرة",
    raisedCap: "حرف استهلالي مرتفع",
    opening: "استهلال",
    indented: "مسافة بادئة",
    flushLeft: "محاذاة للبداية",
    alignment: "المحاذاة",
    spaceAndIndent: "التباعد والمسافة البادئة",
    spaceBefore: "مسافة قبل الفقرة",
    decreaseSpaceBefore: "تقليل المسافة قبل الفقرة",
    increaseSpaceBefore: "زيادة المسافة قبل الفقرة",
    indent: "المسافة البادئة",
    decreaseIndent: "تقليل المسافة البادئة",
    increaseIndent: "زيادة المسافة البادئة",
    width: "العرض",
    decreaseWidth: "تقليل العرض",
    increaseWidth: "زيادة العرض",
    resetLayout: "إعادة تعيين التخطيط",
    ruler: "المسطرة",
    insertFigure: "شكل توضيحي",
    insert: "إدراج",
    subheading: "عنوان فرعي",
    epigraph: "اقتباس استهلالي",
    quote: "اقتباس",
    sceneBreak: "فاصل",
    pageBreak: "فاصل صفحات",
    newChapter: "فصل جديد",
    pageLayout: "تخطيط الصفحة",
    paperSize: "الورق",
    paperLetter: "US Letter",
    paperA4: "A4",
    paperTrade5x8: "5×8″",
    paperTrade55x85: "5.5×8.5″",
    paperTrade6x9: "6×9″",
    bookPublishing: "تخطيط الكتاب",
    bookPublishingNote: "Source Serif 4 ومقاسات الكتب وهوامش متقابلة",
    mirrorMargins: "هوامش متقابلة",
    lineSpacing: "تباعد الأسطر",
    singleSpacing: "مفرد",
    doubleSpacing: "مزدوج",
    linesPerPage: "الأسطر في الصفحة",
    decreaseLines: "تقليل الأسطر في الصفحة",
    increaseLines: "زيادة الأسطر في الصفحة",
    defaultLines: (n: number): string => `الافتراضي (${arCount(n)})`,
    runningHeader: "الترويسة الجارية",
    headerChapterAndPage: "الفصل ورقم الصفحة",
    headerBookAndChapter: "الكتاب والفصل",
    rectoChapters: "بدء الفصول على الصفحة اليمنى",
    includeToc: "فهرس المحتويات",
    whitePage: "صفحة بيضاء في المظهر الداكن",
    headerAndFooter: "الترويسة والتذييل…",
    titlePage: "صفحة العنوان…",
    bookStyle: "نمط الكتاب…",
    moreControls: "المزيد من التنسيق",
    layoutSummary: (paper: string, lines: number): string =>
      `${iso(paper)} · ${arPlural(lines, AR_LINES_NOM)}`,
    layoutTooltip: (paper: string, lines: number): string =>
      `تخطيط الصفحة · ${iso(paper)} · ${arPlural(lines, AR_LINES_NOM)}`,
  }),
  scriptScopeLine: (title: string): string =>
    `مشتركة. يراها كل من يعمل على ${iso(title)}. قد يغيّر تعديلها مواضع فواصل الصفحات.`,
  pageSetup: "إعداد الصفحة",
  mores: "علامات المتابعة (MORE) و(CONT'D)",
  sceneNumbersGroup: "أرقام المشاهد",
  revisionsGroup: "المراجعات",
  headerFooterGroup: "الترويسة والتذييل",
  layoutEngineGroup: "محرك التخطيط",
  paperFromRegion: "مضبوط وفق المنطقة عند إنشاء هذا النص.",
  historyTab: "السجل",
  versionHistory: "سجل الإصدارات",
  closeVersionHistory: "إغلاق سجل الإصدارات",
  omitted: "محذوف",
  revisedName: (name: string): string => `${iso(name)}، مُراجع`,
  setBy: (name: string, date: string, was: string): string =>
    `ضبطه ${iso(name)} في ${date} · كان ${was}`,
  readOnlySettings: "يحق للمحررين فقط تغيير إعدادات النص.",
  ownPreferences: "تفضيلاتك الشخصية",
  moreAvatars: (n: number): string => `+${arCount(n)}`,
  moreAvatarsName: (n: number): string =>
    n === 1 ? "شخص إضافي واحد" : `${arPlural(n, AR_PEOPLE_NOM)} إضافيون`,
  moreViewers: (n: number): string => `+${arPlural(n, AR_VIEWERS_NOM)}`,
  moreViewersName: (n: number): string => arPlural(n, AR_VIEWERS_NOM),
  switchOn: "مُفعّل",
  switchOff: "متوقف",
});

export const AR_MENU: UiWordTables["menu"] = Object.freeze({
  app: "Manent",
  file: "ملف",
  edit: "تحرير",
  view: "عرض",
  format: "تنسيق",
  script: "النص",
  production: "الإنتاج",
  window: "نافذة",
  help: "مساعدة",
  homeScriptSettings: "التفاصيل ← النص",
  homeMenu: (menu: string, submenu: string | null): string =>
    submenu === null ? menu : `${menu} ← ${submenu}`,
  homePreferences: (pane: string): string => `التفضيلات ← ${pane}`,
  homeBeforeLock: "تبدأ المراجعات بعد إقفال أرقام الصفحات",
});

export const AR_READOUT: UiWordTables["readout"] = Object.freeze({
  page: (label: string, count: number): string =>
    `الصفحة ${iso(label)} من ${arCount(count)}`,
  pageWithRevision: (
    label: string,
    revision: string,
    n: number,
    count: number,
  ): string =>
    `الصفحة ${iso(label)} · ${revision} (${arCount(n)} من ${arCount(count)})`,
  scene: (n: string): string => `المشهد ${iso(n)}`,
  words: (n: number): string => arPlural(n, AR_WORDS_NOM),
  commandsHint: "الأوامر",
  unavailable: (label: string, reason: string): string =>
    `${label.replace(/…$/, "")} — ${reason}`,
  valueOn: "مُفعّل",
  valueOff: "متوقف",
});

export const AR_SELECTION: UiWordTables["selection"] = Object.freeze({
  toolbar: "شريط التحديد",
  more: "المزيد",
  textColour: "لون النص",
  highlight: "التمييز",
  hereNow: "المتواجدون الآن",
  noOneElse: "لا أحد غيرك هنا الآن.",
  share: "مشاركة",
});

export const AR_FOCUS_MODE: UiWordTables["focusMode"] = Object.freeze({
  label: "وضع التركيز",
});

export const AR_BESIDE: UiWordTables["beside"] = Object.freeze({
  choose: "اختر مستنداً لفتحه بجانب النص",
  noAccess: "لا يمكنك فتح هذا المستند",
  deleted: "أُزيل هذا المستند.",
  opening: "جارٍ الفتح…",
  needsConnection: "يتطلب فتح هذا المستند اتصالاً بالشبكة.",
  regionLabel: (title: string): string => `بجانب النص: ${iso(title)}`,
  resizeLabel: "تغيير عرض العرض الجانبي",
  close: "إغلاق العرض الجانبي",
});
