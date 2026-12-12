// GCC Arabic UI catalogs: brand identity, studio themes UI, format palette labels and Studio Desk chooser.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { AR_PROJECTS_NOM, arCount, arPlural, iso } from "./helpers.ts";

export const AR_BRAND: UiWordTables["brand"] = Object.freeze({
  name: "Manent",
  ligatureTail: "anent",
  motto: "Scripta manent",
  tagline: "اكتب بلا اتصال. شارك ملف PDF.",
});

export const AR_STUDIO_CATEGORY_LABELS: UiWordTables["studioCategoryLabels"] =
  Object.freeze({
    all: "الكل",
    film: "أفلام",
    tv: "تلفزيون وبرامج",
    news: "أخبار",
    books: "كتب",
    stage: "مسرحية",
    podcast: "بودكاست",
    games: "ألعاب",
  });

export const AR_FORMAT_PALETTE_LABELS: UiWordTables["formatPaletteLabels"] =
  Object.freeze({
    screenplay: "سيناريو",
    multicam: "متعدد الكاميرات",
    stage: "مسرحية",
    manuscript: "مخطوطة",
    animation: "رسوم متحركة",
    variety: "منوعات وبودكاست",
    game: "نص لعبة",
    ink: "Ink",
    show: "جدول بث برنامج",
    news: "جدول بث نشرة",
  });

export const AR_APPEARANCE_STUDIO: UiWordTables["appearanceStudio"] =
  Object.freeze({
    schemeHeading: "المظهر",
    schemeLead: "اختر كيف يظهر Manent على مكتبك.",
    darkMode: "داكن",
    lightMode: "فاتح",
    followSystem: "اتّباع النظام",
    manualScheme: (label: string): string => `يدوي (${label})`,
    whitePageLabel: "صفحة بيضاء في المظهر الداكن",
    whitePageLead: "ورقة نهارية على مكتب داكن.",
    whitePageLightHint: "يُطبّق عند تفعيل المظهر الداكن.",
    gemsLabel: "رموز السمات المخفية",
    gemsLead: "رموز تذكارية هادئة وهمسات أدبية خفيفة.",
    paletteHeading: "سمة التطبيق",
    paletteLead:
      "معايرة لجلسات الكتابة الطويلة: أسطح هادئة وتباين ثابت وداكن لطيف.",
    filterLabel: "تصفية السمات حسب الفئة",
    proofHeading: "المشهد 14",
    proofSelected: "محدّد",
    proofComment: "تعليق",
    proofAdded: "مُضاف",
    proofRemoved: "مُزال",
    autoFormatLabel: "مطابقة تنسيق كل مشروع",
    autoFormatLead: "يبدّل السمة تلقائياً لتلائم نوع النص الذي تفتحه.",
    formatMapHeading: "سمة لكل تنسيق",
    projectOverridesHeading: "سمات المشاريع الشخصية",
    projectOverridesNote: "خاصة بك فقط — يحتفظ المتعاونون بسماتهم الخاصة.",
    projectOverridesEmpty: "كل مشروع يتبع حالياً سمة تنسيقه.",
    matchFormatAction: "مطابقة التنسيق",
    iconCreditsHeading: "حقوق الأيقونات",
    iconCreditsLead: "رموز السمات المخفية من game-icons.net برخصة CC BY 3.0.",
    iconCreditsToggle: "عرض حقوق الأيقونات",
    paginationGuarantee:
      "تغيّر السمات الألوان والرموز الخفيفة فقط — وتبقى فواصل الأسطر والهوامش وعدد الصفحات متطابقة في كل سمة، كما تُطبع الأوراق دائماً على ورق أرشيفي أبيض.",
    newProjectThemeHint: (themeName: string): string => `السمة: ${themeName}`,
    gemTrigger: (themeName: string): string => `الرمز المخفي لسمة ${themeName}`,
    gemReplay: "إعادة العرض",
    gemOpenAppearance: "تغيير السمة",
    gemApplyTheme: "تطبيق السمة",
    gemPrevious: "السمة السابقة",
    gemNext: "السمة التالية",
    gemSoundOn: "الصوت قيد التشغيل",
    gemSoundOff: "الصوت متوقف",
    gemKeptCount: (kept: number, total: number): string =>
      kept >= total
        ? `تم اقتناء الكل (${arCount(total)})`
        : `${arCount(kept)} من ${arCount(total)} مقتناة`,
    gemClose: "إغلاق",
    gemEdition: (index: number, total: number): string =>
      `\u2066${String(index).padStart(2, "0")} / ${String(total).padStart(2, "0")}\u2069`,
    gemCredit: (author: string): string => `${iso(author)} · CC BY 3.0`,
  });

const AR_PERSONA_TITLES: Readonly<Record<string, string>> = Object.freeze({
  dana: "المشرفة الدرامية، مالكة مساحة العمل",
  sam: "كاتب أساسي، محرر",
  priya: "منسقة النص، محررة بصلاحيات الإنتاج",
  leo: "مدير تنفيذي، قارئ ومعلّق",
  ana: "منتجة أخبار، محررة جداول البث",
  you: "شخص جديد بمساحة عمل فارغة",
});

export const AR_CHOOSE: UiWordTables["choose"] = Object.freeze({
  chooseTitle: "اختر هويتك",
  chooseHintWeb:
    "اكتب في هذا المتصفح أو جرّب الجولة أو اختر شخصية تجريبية. يمكنك استخدام شخصية مختلفة في كل علامة تبويب.",
  chooseHintDesktop:
    "اكتب على هذا الجهاز أو جرّب الجولة أو اختر شخصية تجريبية. يمكنك التبديل في أي وقت.",
  chooseUnreachable: "تعذّر الوصول إلى Manent. شغّل الخادم ثم اختر مجدداً.",
  chosen: "مختار",
  youName: "أنت",
  personaTitle: (userId: string, fallback: string): string =>
    AR_PERSONA_TITLES[userId] ?? fallback,
  deskRegion: "المكتب",
  themeSwitchLabel: "المظهر",
  languageSwitchLabel: "اللغة",
  stepLanguageLabel: "اللغة",
  stepPersonLabel: "اختر شخصاً",
  studioSeedSummary: (studio: string, count: number): string =>
    `${iso(studio)} · ${arPlural(count, AR_PROJECTS_NOM)}`,
  footerLabel: "احصل على Manent",
  footerDesktopTitle: "تطبيق سطح المكتب",
  footerDesktopBody: "Mac وWindows وLinux",
  footerPwaInstalled: "تطبيق مثبّت",
  footerPwaFallback: "يعمل دون اتصال في هذا المتصفح",
  footerGithubTitle: "GitHub",
  footerGithubBody: "الشيفرة المصدرية والإصدارات العامة",
  pillarsLabel: "ما بداخله",
  studioSpecs: ["8 تنسيقات", "5 لغات", "3 تقاويم", "24 سمة"],
  pillars: [
    {
      title: "الصفحات كما تُطبع",
      body: "تتوفر طباعة PDF للنصوص من اليسار إلى اليمين. استخدم Word أو EPUB للكتب العربية.",
    },
    {
      title: "محلي أولاً، ومزامنة فورية",
      body: "يُحفظ كل تغيير على هذا الجهاز أولاً ويتزامن عبر النوافذ المفتوحة.",
    },
    {
      title: "مبني لغرفة الكُتّاب",
      body: "إقفال الصفحات، ألوان المراجعات، السجل الكامل، جداول البث والملقّن.",
    },
  ],
  pillarsDesktop: [
    {
      title: "الصفحات كما تُطبع",
      body: "تتوفر طباعة PDF للنصوص من اليسار إلى اليمين. استخدم Word أو EPUB للكتب العربية.",
    },
    {
      title: "محلي أولاً، ومزامنة فورية",
      body: "يُحفظ كل تغيير على هذا الجهاز أولاً ويتزامن عندما يكون الخادم متصلاً.",
    },
    {
      title: "مبني لغرفة الكُتّاب",
      body: "إقفال الصفحات، ألوان المراجعات، السجل الكامل، جداول البث والملقّن.",
    },
  ],
  tourTip:
    "بمجرد الدخول، افتح الجولة من اللوحة الجانبية لاستكشاف Manent — أو افتح تبويباً ثانياً بشخص آخر لمشاهدة المؤشرات الحية.",
  tourTipDesktop:
    "بمجرد الدخول، افتح الجولة من اللوحة الجانبية لاستكشاف Manent — أو افتح Manent في متصفح لمشاهدة المؤشرات الحية جنباً إلى جنب.",
  rundownRows: [
    { code: "01", label: "افتتاحية نشرة الخليج", time: "01:30" },
    { code: "02", label: "ربط مباشر من الميناء", time: "02:15" },
    { code: "03", label: "اقتصاد الطاقة النظيفة", time: "00:45" },
  ],
  rundownTotal: "04:30",
  rundownBadge: "على الملقّن",
  blankOpening: "داخلي. مكتب الاستوديو - نهار",
  cleanWorkspaceTitle: "البدء في مساحة عمل نظيفة",
  cleanWorkspaceName: "مساحة عمل نظيفة",
  cleanWorkspaceBodyWeb:
    "يزيل شريط العرض التجريبي والجولة — مساحة عمل فارغة محفوظة في هذا المتصفح.",
  cleanWorkspaceBodyDesktop:
    "يزيل شريط العرض التجريبي والجولة — مساحة عمل فارغة محفوظة على هذا الجهاز.",
  cleanWorkspaceOpening: "جارٍ فتح مساحة عملك…",
  cleanSpotlightWeb: {
    deskTitle: "مكتبك · مساحة عمل نظيفة",
    revisionLabel: "مساحة عمل فارغة",
    workspaceSummary: "فارغ · دون شريط العرض أو الجولة",
    craftLine:
      "مكتب هادئ دون شريط العرض التجريبي أو الجولة أو نصوص العرض. يمكنك إعادة تفعيلها في أي وقت من التفضيلات.",
    tags: ["دون شريط العرض", "دون الجولة", "في هذا المتصفح"],
    sheetPage: "1.",
    sheetHeading: "داخلي. مكتب الاستوديو - نهار",
    sheetLine: "صفحة نظيفة على مكتبك الخاص، محفوظة في هذا المتصفح.",
    sheetSpeaker: "",
    sheetDialogue: "",
    sheetNote: "",
  },
  cleanSpotlightDesktop: {
    deskTitle: "مكتبك · مساحة عمل نظيفة",
    revisionLabel: "مساحة عمل فارغة",
    workspaceSummary: "فارغ · دون شريط العرض أو الجولة",
    craftLine:
      "مكتب هادئ دون شريط العرض التجريبي أو الجولة أو نصوص العرض. يمكنك إعادة تفعيلها في أي وقت من التفضيلات.",
    tags: ["دون شريط العرض", "دون الجولة", "على هذا الجهاز"],
    sheetPage: "1.",
    sheetHeading: "داخلي. مكتب الاستوديو - نهار",
    sheetLine: "صفحة نظيفة على مكتبك الخاص. لا شيء يغادر هذا الجهاز.",
    sheetSpeaker: "",
    sheetDialogue: "",
    sheetNote: "",
  },
  fallback: {
    deskTitle: "مكتب الاستوديو",
    revisionLabel: "المسودة البيضاء",
    workspaceSummary: "جاهز للفتح",
    craftLine: "اختر هذا الشخص لفتح المكتبة والبدء في الكتابة.",
    tags: ["محلي أولاً", "مزامنة فورية"],
    sheetPage: "1.",
    sheetHeading: "داخلي. مكتب الاستوديو - نهار",
    sheetLine: "ورقة نظيفة جاهزة على المكتب.",
    sheetSpeaker: "الكاتب",
    sheetDialogue: "تبقى كل كلمة محفوظة على هذا الجهاز أولاً.",
    sheetNote: "",
  },
  personas: {
    dana: {
      deskTitle: "استوديو الخليج · رياح الخور",
      revisionLabel: "المسودة البيضاء",
      workspaceSummary: "استوديو الخليج · 5 مشاريع",
      craftLine:
        "ضبط أدوار مساحة العمل والأنماط المشتركة وجولات المراجعة وقائمة مشاريع الاستوديو.",
      tags: ["مالكة مساحة العمل", "اللوحة والمخطط", "جولات المراجعة"],
      sheetPage: "14.",
      sheetHeading: "داخلي. مرسى خور دبي - فجر",
      sheetLine: "تنسدل الشبكة على رصيف الحجر. مركبان يصطفان في السكون.",
      sheetSpeaker: "دانا",
      sheetDialogue: "أبقِ مشهد المرسى في الفجر — التحول يبدأ مع الصبح.",
      sheetNote: "",
    },
    sam: {
      deskTitle: "استوديو الخليج · دفتر النوخذة",
      revisionLabel: "نسخة العمل",
      workspaceSummary: "استوديو الخليج · 5 مشاريع",
      craftLine:
        "اكتب في الأفلام والكتب والبودكاست والمسرح وInk مع البدائل والنسخ الخاصة.",
      tags: ["أفلام وكتب", "بدائل", "نسخة خاصة"],
      sheetPage: "1.",
      sheetHeading: "خارجي. سوق واقف، الدوحة - غسق",
      sheetLine: "فوانيس النحاس تشتعل فوق الممر القديم.",
      sheetSpeaker: "راشد",
      sheetDialogue: "الدفتر لا يُقرأ للغرباء يا سالم، يُقرأ للبحر.",
      sheetNote: "محفوظ على هذا الجهاز",
    },
    priya: {
      deskTitle: "خط الأفق · الصفحات الزرقاء",
      revisionLabel: "المراجعة الزرقاء",
      workspaceSummary: "استوديو الخليج · 5 مشاريع",
      craftLine:
        "إقفال الصفحات والمشاهد، توزيع مسودات المراجعة وتصدير صفحات التصوير PDF.",
      tags: ["إقفال الصفحات", "ألوان المراجعات", "صفحات التصوير PDF"],
      sheetPage: "42A.",
      sheetHeading: "34A  داخلي. مركز العمليات، الرياض - ليل  34A",
      sheetLine: "شاشات المراقبة تومض بلون أزرق هادئ.",
      sheetSpeaker: "بريا",
      sheetDialogue:
        "حافظ على إقفال الصفحات — الصفحات الزرقاء تُوزّع خلال خمس دقائق.",
      sheetNote: "*",
    },
    leo: {
      deskTitle: "استوديو الخليج · جولة تعليقات",
      revisionLabel: "يمكنه التعليق",
      workspaceSummary: "استوديو الخليج · 5 مشاريع",
      craftLine:
        "اقرأ المسودات، اترك تعليقات في جولات المراجعة وتابع جداول البث الحية للقراءة فقط.",
      tags: ["يمكنه التعليق", "جولات المراجعة", "جدول بث للقراءة فقط"],
      sheetPage: "28.",
      sheetHeading: "داخلي. مجلس قديم، الدوحة - مساء",
      sheetLine: "بخور العود يعلو ببطء فوق الطاولة الخشبية.",
      sheetSpeaker: "ليو",
      sheetDialogue: "لم يوقّع أحد الصفحة بعد المسودة الأخيرة.",
      sheetNote: "تحول حاد — قدّم هذه النبضة مبكراً في المشهد 6.",
    },
    ana: {
      deskTitle: "نشرة الخليج المسائية",
      revisionLabel: "جدول بث مباشر",
      workspaceSummary: "استوديو الخليج · أخبار",
      craftLine:
        "وقّت جداول بث البرامج والأخبار الحية، أضف الصور وتحكم في الملقّن.",
      tags: ["جدول بث موقّت", "صور", "الملقّن"],
      sheetPage: "مباشر",
      sheetHeading: "نشرة الخليج المسائية",
      sheetLine: "موقّتة مباشرة ومُرسلة فوراً إلى الملقّن.",
      sheetSpeaker: "آنا",
      sheetDialogue: "مساء الخير من الخليج — نبدأ بمشاريع الطاقة النظيفة.",
      sheetNote: "04:30",
    },
    you: {
      deskTitle: "مكتبك · صفحة فارغة",
      revisionLabel: "مساحة عمل فارغة",
      workspaceSummary: "مكتبك · فارغ",
      craftLine:
        "ابدأ نصاً فارغاً أو استورد FDX أو Fountain أو Word أو نصاً عادياً على مكتب هادئ.",
      tags: ["مساحة عمل فارغة", "استيراد ملفات", "على هذا الجهاز"],
      sheetPage: "1.",
      sheetHeading: "داخلي. مكتب الاستوديو - نهار",
      sheetLine: "صفحة نظيفة على مكتبك الخاص. لا شيء يغادر هذا الجهاز.",
      sheetSpeaker: "",
      sheetDialogue: "",
      sheetNote: "",
    },
  },
});
