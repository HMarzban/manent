// GCC Arabic UI catalogs: Ink player/compiler, Game exports and Command Palette.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_LINES_NOM,
  AR_PROBLEMS_NOM,
  arCount,
  arJoin,
  arPlural,
  iso,
  nounForms,
  q,
} from "./helpers.ts";

const AR_KNOTS_NOM = nounForms({
  zero: "0 عُقد",
  one: "عقدة واحدة",
  two: "عقدتان",
  few: "عُقد",
  many: "عقدة",
  other: "عقدة",
});

export const AR_INK: UiWordTables["ink"] = Object.freeze({
  checkProblem: (line: number, message: string): string =>
    `السطر ${arCount(line)}: ${message}`,
  seeLine: "عرض السطر",
  problemOnLine: (line: number): string => `مشكلة في السطر ${arCount(line)}`,
  visited: "مُزارة",
  pressPlay: "اضغط «تشغيل» لبدء القصة.",
  upToDate: "محدّث",
  compiling: "جارٍ الترجمة البرمجية…",
  problemsCount: (n: number): string => arPlural(n, AR_PROBLEMS_NOM),
  storyChanged: "تغيّرت القصة هنا — اختر مجدداً",
  playingLastGood: "يتم تشغيل آخر إصدار ترجمته سليمة",
  variablesEdited: "تم تعديل المتغيرات",
  theEnd: "النهاية",
  back: "رجوع",
  backUnavailable: "لا يوجد خيار للرجوع إليه.",
  restart: "إعادة البدء",
  restartUnavailable: "لا يوجد ما يُعاد بدؤه بعد.",
  variablesToggle: (n: number): string => `المتغيرات (${arCount(n)})`,
  play: "تشغيل",
  closePlayer: "إغلاق المشغّل",
  playerReadyTitle: "جاهز للتشغيل",
  playWithProblems: (n: number): string =>
    `تشغيل · ${arPlural(n, AR_PROBLEMS_NOM)}`,
  playerStoppedTitle: "توقف مشغّل القصة",
  playerStoppedDetail: "أعد تشغيل المشغّل للمحاولة مجدداً. لم يتغيّر نصك.",
  restartPlayer: "إعادة تشغيل المشغّل",
  playFromHere: "التشغيل من هنا",
  place: (knot: string, stitch: string | null): string =>
    stitch === null ? iso(knot) : `${iso(knot)} · ${iso(stitch)}`,
  takenChoice: (text: string): string => `› ${iso(text)}`,
  besideTitle: (title: string): string => `${iso(title)} ◂ المشغّل`,
  stoppedAtPrefix: "توقفت القصة عند",
  lineLink: (line: number): string => `السطر ${arCount(line)}`,
  stoppedWithoutLine: "توقفت القصة.",
  nothingCompiled: "لم تُترجم القصة بعد، لذا لا يوجد شيء لتشغيله.",
  needsCaretInKnot: "يتطلب وضع المؤشر داخل عقدة",
  transcriptLabel: "القصة حتى الآن",
  choicesLabel: "الخيارات",
  choiceLabel: (n: number, text: string): string =>
    `الخيار ${arCount(n)}: ${iso(text)}`,
  lineDescription: (line: number): string => `السطر ${arCount(line)}`,
  flagsToggle: (n: number): string => `الرايات (${arCount(n)})`,
  flagsEdited: "تم تعديل الرايات",
  cuesToggle: "الإشارات",
  cuesShowLabel: "إظهار إشارات التعبير والكاميرا والمحرك",
  cuesHideLabel: "إخفاء إشارات التعبير والكاميرا والمحرك",
  sceneSelectLabel: "مشهد البداية",
  sceneOption: (n: number, heading: string): string =>
    heading === "" ? "الافتتاحية" : `${arCount(n)}. ${iso(heading)}`,
  needsCaretInScene: "يتطلب وضع المؤشر داخل مشهد",
  emptyGameScriptTitle: "لا يوجد ما يُشغّل بعد",
  emptyGameScriptDetail:
    "اكتب مشهداً أو حواراً أو خيارات على الصفحة لتشغيلها هنا.",
  cueEmote: "تعبير انفعالي",
  cueCamera: "كاميرا",
  cueEngine: "المحرك",
  cueCondition: "عندما",
  cueSet: "تعيين",
  cueTag: "وسم",
  jumpToBlock: "عرض في النص",
});

export const AR_GAME_EXPORTS: UiWordTables["gameExports"] = Object.freeze({
  lineDataJson: "بيانات السطور (JSON)",
  lineDataXml: "بيانات السطور (XML)",
  inkNoPrint: "ليس جزءاً من تنسيق Ink",
  inkSource: "Ink",
  inkProject: "المشروع كاملاً بصيغة Ink",
  inkJson: "ملف Ink مترجم (JSON)",
  joinedProblem: (line: number, message: string): string =>
    `! السطر ${arCount(line)} من الملف المدمج: ${message}`,
  joinedProblemsNotice: (n: number): string =>
    `يحتوي الملف المدمج على ${arPlural(n, AR_PROBLEMS_NOM)} مدرجة في الفحوصات، وقد كُتب كما هو.`,
  missingFromDevice: (titles: readonly string[]): string =>
    titles.length === 1
      ? `${q(titles[0] ?? "")} غير محفوظ على هذا الجهاز، لذا استُبعد من الملف.`
      : `${arJoin(titles.map(q))} غير محفوظة على هذا الجهاز، لذا استُبعدت من الملف.`,
  inkNotUtf8: (name: string): string =>
    `تعذّر فتح ${q(name)}: الملف غير محفوظ بترميز UTF-8.`,
  importedInk: (title: string, lines: number, knots: number): string => {
    const lineCount = arPlural(lines, AR_LINES_NOM);
    if (knots === 0) return `تم استيراد ${q(title)}: ${lineCount}.`;
    return `تم استيراد ${q(title)}: ${lineCount}، ${arPlural(knots, AR_KNOTS_NOM)}.`;
  },
});

export const AR_PALETTE: UiWordTables["palette"] = Object.freeze({
  placeholder: "ابحث في الأوامر والتفضيلات والنصوص",
  placeholderPlaces: "انتقل إلى صفحة أو رقم صفحة أو مشهد",
  placeholderIn: (menu: string): string => `البحث في ${menu}`,
  placeholderScope: (scope: string): string => `البحث في ${scope}`,
  back: "القوائم",
  clearSearch: "مسح البحث",
  suggested: "مقترح هنا",
  jumpTo: "الانتقال إلى",
  quickSettings: "إعدادات هنا",
  ask: Object.freeze({
    linesPerPage: (defaultLines: number, maxLines: number): string =>
      `الأسطر في الصفحة (10–${arCount(maxLines)}، اتركه فارغاً لقيمة ${arCount(defaultLines)})`,
    readRate: "سرعة القراءة (1–50 حرفاً في الثانية)",
    targetPages: "الطول المستهدف بالصفحات (1–999، اتركه فارغاً لبلا هدف)",
    targetPagesRange: "الطول المستهدف رقم صحيح بين 1 و999.",
  }),
  recent: "المستخدمة أخيراً",
  menus: "القوائم",
  scopes: Object.freeze({
    all: "الكل",
    commands: "الأوامر",
    settings: "الإعدادات",
    places: "انتقال",
    documents: "النصوص",
  }),
  scopeListLabel: "التصفية حسب النوع",
  sections: Object.freeze({
    command: "الأوامر",
    setting: "التفضيلات والإعدادات",
    place: "في هذا النص",
    document: "النصوص والمشاريع",
    person: "الأشخاص",
  }),
  noMatch: (query: string): string => `لا شيء يطابق ${q(query)}.`,
  noMatchIn: (menu: string, query: string): string =>
    `لا شيء في ${menu} يطابق ${q(query)}.`,
  noPlace: (query: string): string =>
    `لا توجد صفحة أو رقم صفحة أو مشهد يطابق ${q(query)}.`,
  whyNotSuffix: (reason: string): string => ` — ${reason}`,
  scopeSeparator: (scope: string): string => ` · ${scope}`,
  settingChanged: (label: string, value: string): string =>
    `${label}: ${value}`,
  chosen: "، محدد",
  keys: Object.freeze({
    move: "تنقل",
    choose: "اختيار",
    open: "فتح",
    change: "تغيير",
    scope: "تصفية",
    back: "رجوع",
    close: "إغلاق",
  }),
  scope: Object.freeze({
    personal: "خاصة بك",
    device: (desktop: boolean): string =>
      desktop ? "هذا الجهاز" : "هذا المتصفح",
    script: "هذا النص",
    project: "هذا المشروع",
  }),
  context: Object.freeze({
    library: "المكتبة",
    board: "لوحة المسلسل",
    history: "سجل الإصدارات",
    preferences: "التفضيلات",
    projectSettings: "إعدادات المشروع",
    workspaceSettings: "إعدادات مساحة العمل",
    send: "الإرسال والتصدير",
    rundown: "جدول البث",
    titlePage: "صفحة العنوان",
    offline: "دون اتصال",
    readOnly: "للعرض فقط",
    commenter: "يمكنه التعليق",
    privateCopy: "نسخة خاصة",
    suggestions: "اقتراحات",
    inTrash: "في سلة المهملات",
    locked: (revision: string): string => `مقفل · ${revision}`,
    joined: (head: string, tail: string): string => `${head} · ${tail}`,
  }),
});
