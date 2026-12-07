// GCC Arabic UI catalogs: production revisions/locks and production outputs (sides).
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_CHANGES_NOM,
  AR_PAGES_NOM,
  AR_PEOPLE_NOM,
  AR_PEOPLE_OBL,
  AR_SCENES_NOM,
  arCount,
  arJoin,
  arPlural,
  arRevColour,
  iso,
  nounForms,
} from "./helpers.ts";

const AR_GAIN_CLAUSE = nounForms({
  zero: "",
  one: "صفحة واحدة تكتسب صفحات A",
  two: "صفحتان تكتسبان صفحات A",
  few: "صفحات تكتسب صفحات A",
  many: "صفحة تكتسب صفحات A",
});

const AR_SHORT_CLAUSE = nounForms({
  zero: "",
  one: "صفحة واحدة تنتهي مبكراً",
  two: "صفحتان تنتهيان مبكراً",
  few: "صفحات تنتهي مبكراً",
  many: "صفحة تنتهي مبكراً",
});

const corrected = (name: string): string =>
  `${arRevColour(name, "noun")} (مُصحّح)`;

const waitingReason = (n: number): string =>
  `يتطلب مزامنة ${arPlural(n, AR_CHANGES_NOM)} قيد الانتظار على هذا الجهاز أولاً`;

export const AR_PRODUCTION: UiWordTables["production"] = Object.freeze({
  lockTitle: "إقفال للإنتاج",
  lockButton: "إقفال للإنتاج",
  unlockedHint: "أقفل أرقام الصفحات لبدء المراجعات وتوزيع الصفحات المتغيّرة.",
  lockBody: (script: string, next: string): string =>
    `تثبت أرقام الصفحات وأرقام المشاهد للجميع في ${iso(script)}. يبقى النص قابلاً للتحرير، وتُوسم التغييرات من الآن فصاعداً كمراجعات بدءاً من ${arRevColour(next, "noun")}.`,
  lockDefaults: (numbering: string, order: string): string =>
    `أرقام المشاهد ${iso(numbering)} · ${order}`,
  locked: (next: string): string =>
    `أُقفلت أرقام الصفحات وأرقام المشاهد. تُوسم التغييرات الآن بلون ${arRevColour(next, "noun")}.`,
  change: "تغيير",
  numberingChoices: { suffix: "12A", prefix: "A12" },
  lockTooltip: (next: string): string =>
    `أرقام الصفحات مقفلة. لا يزال بإمكانك التحرير؛ وينتقل النص الزائد إلى ${iso(next)}.`,
  lockMarkerName: "رقم الصفحة مقفل",
  pagesTab: "الصفحات",
  omittedMessage: (scene: string): string =>
    `حُذف المشهد ${iso(scene)}. يبقى رقمه ظاهراً وموسوماً بعبارة «محذوف».`,
  broughtBack: (scene: string): string =>
    `عادت إضافة المشهد ${iso(scene)}، وهو موسوم كمُراجع.`,
  bringBackScene: "إعادة المشهد",
  unlockTitle: "فتح أقفال أرقام الصفحات؟",
  unlockButton: "فتح أقفال أرقام الصفحات",
  unlockBody: (script: string): string =>
    `ستتحرك أرقام الصفحات مجدداً مع تغيّر ${iso(script)} لدى الجميع. وتبقى أرقام المشاهد والمراجعات والتخطيط المثبّت. ويُحفظ النص كما هو الآن كمسودة باسم «قبل فتح القفل».`,
  endTitle: "إنهاء الإنتاج؟",
  endButton: "إنهاء الإنتاج",
  endBody: (active: string, script: string): string =>
    `يتوقف إقفال أرقام الصفحات والمشاهد وتنتهي المراجعة ${arRevColour(active, "fem")} دون توزيع، لدى الجميع في ${iso(script)}. وتعود إعدادات النص قابلة للتعديل، ويُحفظ النص كما هو الآن كمسودة باسم «قبل إنهاء الإنتاج».`,
  changeLayoutTitle: (what: string): string => `تغيير ${what}؟`,
  changeLayoutButton: (what: string): string => `تغيير ${what}`,
  changeLayoutBody: (gain: number, short: number, active: string): string => {
    const parts = [
      gain === 0 ? null : arPlural(gain, AR_GAIN_CLAUSE),
      short === 0 ? null : arPlural(short, AR_SHORT_CLAUSE),
    ].filter((part): part is string => part !== null);
    const stays = `تبقى أرقام الصفحات والمشاهد مقفلة، وتُوسم كل صفحة متأثرة بلون ${arRevColour(active, "noun")}.`;
    return parts.length === 0 ? stays : `${parts.join("، و")}. ${stays}`;
  },
  tintInFile: "تلوين الصفحات المُراجعة داخل الملف",
  issueTitle: (name: string): string => `توزيع ${arRevColour(name, "noun")}`,
  recallTitle: (name: string): string => `سحب ${arRevColour(name, "noun")}`,
  lastIssued: (nameCaps: string, when: string): string =>
    `آخر توزيع: ${arRevColour(nameCaps, "noun")}، ${when}`,
  checkNumbersUnchanged: "أرقام المشاهد لم تتغيّر",
  checkPagesIntact: "أرقام الصفحات المقفلة سليمة",
  checkNumbersChanged: (scenes: string): string =>
    `أرقام المشاهد المتغيّرة: ${iso(scenes)}`,
  checkPagesChanged: (pages: string): string =>
    `أرقام الصفحات المقفلة المتغيّرة: ${iso(pages)}`,
  checkOverflow: (page: string, next: string): string =>
    `ص. ${iso(page)} تتجاوز السعة الآن ← تُنشئ ${iso(next)}`,
  checkFragments: (first: string, last: string): string =>
    `ص. ${iso(first)}–${iso(last)} مجزأة ← دمجها في ${iso(first)}؟`,
  checkOmitted: (scenes: readonly string[]): string =>
    scenes.length === 1
      ? `محذوف: المشهد ${iso(scenes[0] ?? "")}`
      : `محذوفة: المشاهد ${arJoin(scenes.map(iso))}`,
  checkEmpty: (page: string): string =>
    `ص. ${iso(page)} فارغة الآن ← تُطبع كصفحة محذوفة`,
  seePage: "عرض الصفحة",
  consolidate: "دمج",
  changedPages: (n: number, scenes: number, added: string): string =>
    `الصفحات المتغيّرة (${arCount(n)}) · ${arPlural(scenes, AR_SCENES_NOM)}${added === "" ? "" : ` · أُضيفت ${iso(added)}`}`,
  nothingSince: (name: string): string =>
    `لم يتغيّر شيء منذ ${arRevColour(name, "noun")}.`,
  fullDraft: (name: string): string => {
    const noun = arRevColour(name, "noun");
    return noun !== iso(name)
      ? `المسودة ${arRevColour(name, "fem")} الكاملة`
      : `المسودة الكاملة: ${iso(name)}`;
  },
  pdfMarked: "ملف PDF بعلامات النجمة",
  pdfClean: "ملف PDF نظيف",
  people: (n: number): string => arPlural(n, AR_PEOPLE_NOM),
  colourLine: (nameCaps: string, order: string): string =>
    `${arRevColour(nameCaps, "noun")}      الترتيب: ${order}`,
  startsNext: (name: string, next: string): string =>
    `يبدأ توزيع ${arRevColour(name, "noun")} المراجعة ${arRevColour(next, "fem")}: وتُوسم التعديلات بعدها بلون ${arRevColour(next, "noun")}.`,
  edit: "تعديل",
  packet: (pages: number, name: string): string =>
    `حزمة التوزيع · مذكرة + ${arPlural(pages, AR_PAGES_NOM)} · ${arRevColour(name, "noun")}`,
  issueButton: (name: string): string => `توزيع ${arRevColour(name, "noun")}`,
  issuingButton: (name: string): string =>
    `جارٍ توزيع ${arRevColour(name, "noun")}…`,
  issued: (name: string, n: number): string =>
    `تم توزيع ${arRevColour(name, "noun")} على ${arPlural(n, AR_PEOPLE_OBL)}.`,
  alreadyIssued: (
    byName: string,
    name: string,
    time: string,
    next: string,
  ): string =>
    `وزّع ${iso(byName)} ${arRevColour(name, "noun")} عند ${time}. راجع ما تغيّر منذ ذلك الحين ثم وزّع ${arRevColour(next, "noun")}.`,
  waitingReason,
  connectionReason: "يتطلب اتصالاً بالشبكة",
  recallButton: (name: string): string => `سحب ${arRevColour(name, "noun")}`,
  recallingButton: (name: string): string =>
    `جارٍ سحب ${arRevColour(name, "noun")}…`,
  corrected,
  sentCorrected: (name: string, n: number): string =>
    `أُرسلت نسخة ${corrected(name)} إلى ${arPlural(n, AR_PEOPLE_OBL)}.`,
  recallRow: (
    name: string,
    byName: string,
    time: string,
    pages: number,
  ): string =>
    `${arRevColour(name, "noun")} · سحبها ${iso(byName)} عند ${time} · صُحّحت ${arPlural(pages, AR_PAGES_NOM)}`,
  issuedOffline: (byName: string, name: string, active: string): string =>
    `أثناء انقطاع اتصالك، وزّع ${iso(byName)} ${arRevColour(name, "noun")}. تُوسم تغييراتك بعدها بلون ${arRevColour(active, "noun")}.`,
  frozenRow: (day: string): string =>
    `ثُبّتت عند إقفال أرقام الصفحات في ${day}.`,
  askToChangeLayout: "اطلب من شخص يملك صلاحية توزيع المراجعات تغيير التخطيط.",
  lockingButton: "جارٍ إقفال أرقام الصفحات…",
  unlockingButton: "جارٍ فتح أقفال أرقام الصفحات…",
  endingButton: "جارٍ إنهاء الإنتاج…",
  changingLayoutButton: (what: string): string => `جارٍ تغيير ${what}…`,
  lockRefused: "تعذّر إقفال أرقام الصفحات.",
  unlockRefused: "تعذّر فتح أقفال أرقام الصفحات.",
  endRefused: "تعذّر إنهاء الإنتاج.",
  changeLayoutRefused: (what: string): string => `تعذّر تغيير ${what}.`,
  issueRefused: (name: string): string =>
    `تعذّر توزيع ${arRevColour(name, "noun")}.`,
  recallRefused: (name: string): string =>
    `تعذّر سحب ${arRevColour(name, "noun")}.`,
  groupTitle: "الإنتاج",
  revisionRow: (
    name: string,
    date: string,
    mark: string,
    fullDraft: boolean,
  ): string =>
    `${arRevColour(name, "noun")} · ${date} · ${mark}${fullDraft ? " · مسودة كاملة" : ""}`,
  revisedDescription: (name: string): string =>
    `مُراجع، ${arRevColour(name, "noun")}`,
  selectedCount: (n: number): string => `${arCount(n)} محددة`,
  clearSelection: "مسح التحديد",
  activeRevision: "نشطة",
  applyLayoutValue: "تطبيق",
  cancelLayoutValue: "إلغاء",
  invalidLayoutValue: "أدخل رقماً آخر ضمن النطاق المسموح.",
  layoutCountsUpdated:
    "يحتفظ الخادم بأعداد صفحات أحدث. راجع الأعداد الجديدة قبل التغيير.",
  pagesGainingAPages: (pages: string): string => `تكتسب صفحات A: ${iso(pages)}`,
  pagesEndingEarly: (pages: string): string => `تنتهي مبكراً: ${iso(pages)}`,
});

export const AR_PRODUCTION_OUTPUTS: UiWordTables["productionOutputs"] =
  Object.freeze({
    sides: "صفحات التصوير",
    rangeOfScenes: "نطاق من المشاهد",
    firstScene: "المشهد الأول",
    lastScene: "المشهد الأخير",
    sceneChoice: (number: string, heading: string): string =>
      heading === ""
        ? `مشهد ${iso(number)}`
        : `مشهد ${iso(number)} · ${iso(heading)}`,
    sidesFileName: (title: string, first: string, last: string): string =>
      first === last
        ? `${iso(title)} — صفحات التصوير ${iso(first)}`
        : `${iso(title)} — صفحات التصوير ${iso(first)}–${iso(last)}`,
    includeInSides: "تضمين في صفحات التصوير…",
    noScenesForSides: "لا توجد مشاهد للاختيار منها بعد.",
  });
