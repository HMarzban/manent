// GCC Arabic UI catalog: unified 11-chapter live Demo Tour rail, chooser CTA, popovers and mid-demo banners.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { arCount, arPlural, iso, nounForms } from "./helpers.ts";

const AR_WRITERS_JOINED = nounForms({
  zero: "انضم 0 كُتّاب إلى هذا النص",
  one: "انضم كاتب واحد إلى هذا النص — راقب مؤشره يتحرك بينما تبقى الكتابة سريعة.",
  two: "انضم كاتبان إلى هذا النص — راقب مؤشريهما يتحركان بينما تبقى الكتابة سريعة.",
  few: "كُتّاب انضموا إلى هذا النص — راقب المؤشرات تتحرك بينما تبقى الكتابة سريعة.",
  many: "كاتباً انضموا إلى هذا النص — راقب المؤشرات تتحرك بينما تبقى الكتابة سريعة.",
});

const SHOWCASE_CHAPTERS = {
  "showcase-true-pages": {
    title: "صفحات كما تُطبع",
    caption:
      "شاهد Sam يكتب المشهد 14 بينما تتحدث فواصل الصفحات وإشارات الشخصيات لحظياً.",
  },
  "showcase-organise-studio": {
    title: "نظّم الأستوديو الخاص بك",
    caption:
      "نظّم المجلدات وابحث في المشاريع واستكشف المفضلة والخاص وسلة المهملات.",
  },
  "showcase-writers-room": {
    title: "غرفة الكُتّاب مباشرةً",
    caption:
      "شاهد المؤشرات المباشرة والبدائل المطروحة وتعليقات الغرفة تتحرك على صفحة واحدة.",
  },
  "showcase-series-board": {
    title: "لوحة المسلسل والمخططات",
    caption:
      "صفِّ الخط الدرامي للموسم واستعرض المشاهد المرتبطة وأضف نبضة جديدة.",
  },
  "showcase-locked-pages": {
    title: "إقفال الصفحات والمراجعات",
    caption:
      "شاهد Priya تراجع الصفحة المقفلة 18 بينما تمتد السطور الجديدة إلى 18A.",
  },
  "showcase-history-diffs": {
    title: "سجل الإصدارات والفروقات",
    caption: "قارن المسودات جنباً إلى جنب وتتبّع من كتب كل سطر متغيّر.",
  },
  "showcase-book-studio": {
    title: "أستوديو نشر الكتب",
    caption:
      "بدّل مقاسات الكتاب واستعرض الصفحات المتقابلة وانتقل مباشرةً إلى الحواشي الأرشيفية.",
  },
  "showcase-broadcast-prompter": {
    title: "البث والملقّن المباشر",
    caption: "عدّل توقيت جدول البث وأرسل خبراً مُراجعاً وشاهد الملقّن يتمرر.",
  },
  "showcase-game-ink": {
    title: "نص اللعبة وInk المباشر",
    caption:
      "جرّب الخيارات المتفرعة بجانب النص وشاهد تعديلات Ink تُترجم لحظياً.",
  },
  "showcase-offline-scale": {
    title: "العمل دون اتصال والمخطوطات الطويلة",
    caption:
      "انتقل لوضع دون اتصال في مخطوطة طويلة وواصل الكتابة ثم ادمج عند عودة الاتصال.",
  },
  "showcase-commands-themes": {
    title: "الأوامر و24 مظهراً",
    caption: "جرّب مظاهر الأستوديو والأوامر دون إزاحة فاصل سطر واحد.",
  },
} as const;

const SHOWCASE_CAPTIONS: Readonly<Record<string, string>> = {
  "showcase-true-pages:intro": SHOWCASE_CHAPTERS["showcase-true-pages"].caption,
  "truePages.typing": "Sam يكتب…",
  "truePages.autocomplete": "إكمال تلقائي: LILY",
  "truePages.cards": "المشاهد: بطاقات",

  "showcase-organise-studio:intro":
    SHOWCASE_CHAPTERS["showcase-organise-studio"].caption,
  "organise.folders": "مجلدات متداخلة: Scripted › Features",
  "organise.moved": "نُقل The Lamp Room إلى Features",
  "organise.favourites": "المفضلة عبر المشاريع والنصوص",
  "organise.private": "المسودات الخاصة محفوظة على مكتبك",
  "organise.search": "البحث في مساحة العمل: Harbour",
  "organise.trash": "سلة المهملات · قابلة للاستعادة لمدة 30 يوماً",

  "showcase-writers-room:intro":
    SHOWCASE_CHAPTERS["showcase-writers-room"].caption,
  "writersRoom.writers": "5 كُتّاب يكتبون",
  "writersRoom.alternates": "تجربة اقتراح Sam البديل",
  "writersRoom.comment": "تم إغلاق التعليق",
  "writersRoom.caret": "متعاون مباشر في المشهد 6",

  "showcase-series-board:intro":
    SHOWCASE_CHAPTERS["showcase-series-board"].caption,
  "seriesBoard.filter": "مُصفّى: C — Finn",
  "seriesBoard.peek": "قراءة 204 · مشهد 11",
  "seriesBoard.card": "أُضيفت بطاقة: C — Finn · 205",
  "seriesBoard.outline": "فتح مخطط 206 · The Bar",

  "showcase-locked-pages:intro":
    SHOWCASE_CHAPTERS["showcase-locked-pages"].caption,
  "lockedPages.lock": "أُقفلت ص. 18",
  "lockedPages.revising": "Priya تراجع…",
  "lockedPages.overflow": "امتدّت إلى 18A · الوردي",
  "lockedPages.preflight": "توزيع الوردي · فحوصات ما قبل الإرسال",

  "showcase-history-diffs:intro":
    SHOWCASE_CHAPTERS["showcase-history-diffs"].caption,
  "historyDiffs.baseline": "منذ: مسودة التصوير",
  "historyDiffs.sideBySide": "جنباً إلى جنب",
  "historyDiffs.author": "مُصفّى: Sam Okafor",

  "showcase-book-studio:intro":
    SHOWCASE_CHAPTERS["showcase-book-studio"].caption,
  "bookStudio.engine": "تخطيط الكتاب · المحرك 3",
  "bookStudio.trim": "المقاس: 6×9″",
  "bookStudio.footnotes": "حاشية [2] · Captain Mara Kerr",
  "bookStudio.spread": "التخطيط: صفحتان متقابلتان",

  "showcase-broadcast-prompter:intro":
    SHOWCASE_CHAPTERS["showcase-broadcast-prompter"].caption,
  "broadcast.timing": "مدة العرض +0:15",
  "broadcast.sent": "07 على الملقّن",
  "broadcast.control": "مشغّل الملقّن نشط",
  "broadcast.prompter": "الملقّن · تمرير مباشر",

  "showcase-game-ink:intro": SHOWCASE_CHAPTERS["showcase-game-ink"].caption,
  "gameInk.gameChoice": "الراية: finn_found",
  "gameInk.inkChoice": "خيار · trust = 1",
  "gameInk.recompile": "محدّث",
  "gameInk.knots": "مخطط العُقد",

  "showcase-offline-scale:intro":
    SHOWCASE_CHAPTERS["showcase-offline-scale"].caption,
  "offlineScale.offline": "دون اتصال · على هذا الجهاز",
  "offlineScale.timings": "محفوظ · 1 قيد الانتظار",
  "offlineScale.synced": "عاد الاتصال · متزامن",

  "showcase-commands-themes:intro":
    SHOWCASE_CHAPTERS["showcase-commands-themes"].caption,
  "commandsThemes.palette": "الأوامر · مظهر التطبيق",
  "commandsThemes.themes": "المظهر: مجلّد بالقماش",
  "commandsThemes.dark": "فواصل الصفحات دون تغيير",
  "commandsThemes.gem": "خزانة الرموز",
  "commandsThemes.finale":
    "انتهت الجولة — واصل الكتابة هنا، أو أعد البدء، أو افتح مساحة عمل فارغة.",
};

export const AR_SHOWCASE: UiWordTables["showcase"] = Object.freeze({
  startLiveTour: "ابدأ الجولة المباشرة",
  startLiveTourLabel: (total: number): string =>
    `ابدأ الجولة المباشرة من ${arCount(total)} فصلاً`,
  startLiveTourSubtitle:
    "شاهد الكتابة المباشرة ومجلدات الاستوديو وتعاون الغرفة والتخطيطات والبث وInk و24 مظهراً.",
  idlePill: (total: number): string => `الجولة · 0/${arCount(total)}`,
  startTour: "ابدأ الجولة",
  startTourLabel: "ابدأ الجولة المباشرة من الفصل 1",
  chooseChapter: "اختر فصلاً",
  chooseChapterOf: (n: number, total: number): string =>
    `اختر فصلاً (${arCount(n)} من ${arCount(total)})`,
  chapterPill: (index: number, total: number, title: string): string =>
    `${String(index + 1).padStart(2, "0")}/${String(total).padStart(2, "0")} · ${title}`,
  prev: "السابق",
  prevLabel: "الفصل السابق",
  next: "التالي",
  nextLabel: "الفصل التالي",
  restart: "إعادة البدء",
  restartLabel: "إعادة بدء الجولة من الفصل 1",
  pause: "إيقاف مؤقت",
  pauseLabel: "إيقاف الجولة المباشرة مؤقتاً",
  resume: "استئناف",
  resumeLabel: "استئناف الجولة المباشرة",
  replay: "إعادة العرض",
  replayLabel: "إعادة عرض هذا الفصل",
  hide: "إخفاء",
  tourLandmark: "الجولة التجريبية",
  liveTourHeading: "الجولة المباشرة",
  replayChapter: "إعادة عرض هذا الفصل",
  allChecks: (total: number): string => `كل فحوصات الجولة (${arCount(total)})…`,
  allChecksLabel: (total: number): string =>
    `فتح كل فحوصات الجولة (${arCount(total)})`,
  acts: {
    craft: "الكتابة والغرفة",
    formats: "التنسيقات والبث",
    scale: "النطاق والأستوديو",
  },
  roles: {
    sam: { name: "Sam", role: "كاتب", chip: "Sam · كاتب" },
    dana: {
      name: "Dana",
      role: "المشرفة الدرامية",
      chip: "Dana · المشرفة الدرامية",
    },
    priya: {
      name: "Priya",
      role: "منسّقة الإنتاج",
      chip: "Priya · منسّقة الإنتاج",
    },
    ana: { name: "Ana", role: "منتجة", chip: "Ana · منتجة" },
    leo: { name: "Leo", role: "مسؤول تنفيذي", chip: "Leo · مسؤول تنفيذي" },
    you: { name: "أنت", role: "هذا الجهاز", chip: "أنت · هذا الجهاز" },
  },
  personChipLabel: (fullName: string): string =>
    `مسجّل الدخول باسم ${iso(fullName)} — تبديل الشخص`,
  idleHint: "استكشف بحرية — يمكنك بدء الجولة المباشرة في أي وقت.",
  popupBlocked:
    "اسمح بالنوافذ المنبثقة لفتح نافذة ثانية، أو افتحها في علامة تبويب جديدة.",
  serverStopped: "الخادم متوقف — تبقى تعديلاتك محفوظة على هذا الجهاز.",
  startServer: "تشغيل الخادم",
  offlineLocal: "دون اتصال — محفوظ على هذا الجهاز.",
  pausedYourTurn: "متوقفة مؤقتاً — دورك الآن",
  settled: "مباشر — استكشف هنا أو اختر التالي.",
  heavyPreparing:
    "الكتاب (291 صفحة) جاهز الآن — ويجري تجهيز 2,000 صفحة في الخلفية.",
  heavyReady: "الكتاب الطويل (2,000 صفحة) جاهز.",
  openHeavyBook: "فتح الكتاب الطويل (2,000 صفحة)",
  curtainCall:
    "انتهت الجولة — واصل الكتابة هنا، أو أعد البدء، أو افتح مساحة عمل فارغة.",
  cleanWorkspace: "مساحة عمل فارغة",
  startCleanWorkspace: "البدء في مساحة عمل فارغة",
  startCleanWorkspaceLabel: "إغلاق العرض التجريبي والجولة وفتح مكتبك",
  chapters: SHOWCASE_CHAPTERS,
  captions: SHOWCASE_CAPTIONS,
  controls: {
    trigger: "التحكم",
    triggerLabel: "عناصر التحكم المباشرة",
    themeHeading: "المظهر والوضع",
    themeLight: "فاتح",
    themeDark: "داكن",
    paletteStudio: "الأستوديو",
    paletteClothbound: "مجلّد بالقماش",
    paletteNightfreq: "تردد الليل",
    allPalettes: "الكل (24)…",
    themeHint: "خاص بك وحدك — يحتفظ كل متعاون بمظهره الخاص.",
    playback: "التشغيل",
    speedSlow: "0.75×",
    speedNormal: "1×",
    speedFast: "1.5×",
    autoAdvance: "الانتقال التلقائي بين الفصول",
    playbackHint: "يضبط إيقاع الجولة المباشرة.",
    openSecondWindow: (name: string): string =>
      `فتح نافذة ثانية باسم ${iso(name)}`,
    copyLink: "نسخ الرابط",
    copiedLink: "تم النسخ",
    copySecondWindowLinkLabel: (name: string): string =>
      `نسخ رابط للفتح باسم ${iso(name)} في نافذة خاصة أو متصفح آخر`,
    secondWindowSessionHint:
      "تُفتح في جلسة تبويب منفصلة، أو انسخ الرابط لنافذة خاصة أو متصفح آخر.",
    writersQuickIdle: "الكُتّاب",
    writersQuickActive: (count: number): string => `${arCount(count)} يكتبون`,
    writersNonScript: "ينطبق الكُتّاب المباشرون على النصوص المفتوحة.",
    jumpToWritersRoom: "الانتقال إلى الفصل 3: غرفة الكُتّاب",
    cleanWorkspaceHint: "يخفي العرض التجريبي والجولة ويفتح مكتبك.",
  },
  feedback: {
    offline: (hasWriters: boolean): string =>
      hasWriters
        ? "دون اتصال — تبقى التغييرات محفوظة على هذا الجهاز؛ وتوقّف الكُتّاب عن بُعد مؤقتاً."
        : "دون اتصال — تبقى التغييرات محفوظة على هذا الجهاز.",
    slow: "اتصال بطيء — تبقى الكتابة سريعة على هذا الجهاز بينما تتأخر المزامنة قليلاً.",
    online: "عاد الاتصال — اندمجت التغييرات المنتظرة بسلاسة.",
    writersJoined: (count: number): string =>
      arPlural(count, AR_WRITERS_JOINED),
    writersStopped: "توقّف كُتّاب العرض التجريبي.",
    serverStopped:
      "توقّف الخادم — لم يُفقد أي تغيير متزامن؛ واصل الكتابة على هذا الجهاز.",
    serverRunning:
      "عاد الخادم للعمل — جارٍ إعادة توصيل هذه النافذة ومزامنة التغييرات المنتظرة.",
    secondWindow: (name: string): string =>
      `فُتحت نافذة ثانية باسم ${iso(name)} — شاهد التغييرات تندمج جنباً إلى جنب.`,
    theme: (palette: string, polarity: string): string =>
      `تم التبديل إلى ${iso(palette)} (${polarity}) — خاص بك وحدك، وتبقى فواصل الصفحات ثابتة.`,
    speed: (label: string): string => `ضُبط إيقاع الجولة على ${iso(label)}.`,
    autoAdvance: (on: boolean): string =>
      on
        ? "الانتقال التلقائي مُفعّل — تتقدم الفصول تلقائياً."
        : "الانتقال التلقائي متوقف.",
    resetting:
      "جارٍ إعادة ضبط العرض التجريبي… تعود كل مساحة عمل إلى حالتها الأولية.",
  },
  sr: {
    popupBlocked: "مُنعت النافذة المنبثقة. استخدم «فتح في علامة تبويب جديدة».",
    serverStopped: "توقّف الخادم. تبقى تعديلاتك محفوظة على هذا الجهاز.",
    offline: "دون اتصال. تبقى التغييرات محفوظة على هذا الجهاز.",
    yourTurn: "توقفت الجولة مؤقتاً. المكتب لك الآن.",
    settled: "انتهى الفصل. استكشف هنا أو اختر التالي.",
    heavyPreparing:
      "الكتاب (291 صفحة) مفتوح بينما يجري تجهيز الكتاب الطويل (2,000 صفحة) في الخلفية.",
    heavyReady: "الكتاب الطويل (2,000 صفحة) جاهز للفتح.",
    curtainCall:
      "انتهت الجولة. واصل الكتابة، أو أعد البدء، أو افتح مساحة عمل فارغة.",
  },
  connectionToggle: {
    onlineLabel: "متصل — انقر للتبديل إلى دون اتصال",
    offlineLabel: "دون اتصال — انقر للعودة إلى الاتصال",
    slowLabel: "بطيء — انقر للعودة إلى الاتصال",
    onlineHint: "متصل حالياً — انقر للتبديل إلى دون اتصال.",
    offlineHint: "دون اتصال حالياً — انقر للعودة إلى الاتصال.",
    slowHint: "اتصال بطيء — انقر للعودة إلى الاتصال.",
  },
  spotlight: {
    putCaret: "ضع المؤشر هنا",
    typeHere: "اكتب هنا",
    toggleHere: "بدّل هنا",
    lookHere: "انظر هنا",
    clickHere: "انقر هنا",
    typing: (sample: string): string => `جارٍ كتابة ${iso(sample)}…`,
    clicking: (label: string): string => `جارٍ النقر على ${iso(label)}`,
    selecting: (sample: string): string => `جارٍ تحديد ${iso(sample)}`,
    toggling: (on: boolean): string => (on ? "جارٍ التفعيل" : "جارٍ الإيقاف"),
    movingTo: (dest: string): string => `جارٍ الانتقال إلى ${iso(dest)}`,
    editingHere: "جارٍ التحرير هنا",
  },
});
