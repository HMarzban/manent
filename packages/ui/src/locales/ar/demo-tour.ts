// GCC Arabic UI catalogs: Demo bar/controls and Tour panel.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { arCount, arPlural, iso, nounForms } from "./helpers.ts";
import { AR_LIBRARY } from "./library.ts";

const AR_WRITERS_TYPING = nounForms({
  zero: "0 كُتّاب يكتبون",
  one: "كاتب واحد يكتب",
  two: "كاتبان يكتبان",
  few: "كُتّاب يكتبون",
  many: "كاتباً يكتبون",
  other: "كاتب يكتب",
});

const AR_SAMPLES_NOM = nounForms({
  zero: "0 عينات",
  one: "عينة واحدة",
  two: "عينتان",
  few: "عينات",
  many: "عينة",
});

const AR_WINDOWS_NOM = nounForms({
  zero: "0 نوافذ",
  one: "نافذة واحدة",
  two: "نافذتان",
  few: "نوافذ",
  many: "نافذة",
});

export const AR_DEMO: UiWordTables["demo"] = Object.freeze({
  demo: "عرض تجريبي",
  person: (name: string): string => `الشخص: ${iso(name)}`,
  connection: "الاتصال",
  online: "متصل",
  offline: "دون اتصال",
  slow: "بطيء",
  addWriters: "إضافة كُتّاب",
  writersChoice: "كُتّاب يكتبون في مشاهد أخرى",
  writersHereChoice: "كُتّاب يكتبون في هذا المشهد",
  writersOtherScenes: "مشاهد أخرى",
  writersThisScene: "هذا المشهد",
  writersWhereLabel: "موضع كتابة الكُتّاب",
  stopWriters: "إيقاف الكُتّاب",
  writersTyping: (n: number): string => arPlural(n, AR_WRITERS_TYPING),
  writersShort: (count: number, asked: number): string =>
    `${arCount(count)} من ${arCount(asked)} كاتب يكتبون — يحتاج كل كاتب إلى مشهد خاص به`,
  needsScript: "يتطلب فتح نص",
  needsConnection: "يتطلب اتصالاً بالشبكة",
  needsServer: "يتطلب تشغيل الخادم",
  needsEdit: "يتطلب صلاحية التحرير",
  needsSyncedScript: "يتطلب نصاً متزامناً",
  stopServer: "إيقاف الخادم",
  startServer: "تشغيل الخادم",
  serverStopped: "توقف الخادم. شغّله قبل إعادة تحميل علامة التبويب هذه.",
  serverStarting: "جارٍ تشغيل الخادم…",
  serverFailed: "تعذّر تشغيل الخادم. راجع الطرفية.",
  demoUnreachable: "العرض التجريبي غير قيد التشغيل. شغّل make demo مجدداً.",
  stopServerHint:
    "يوقف الخادم فوراً. لا يُفقد أي تغيير متزامن، وتعاود كل نافذة الاتصال تلقائياً.",
  timings: "القياسات الزمنية",
  timingsHint: "أزمنة الكتابة وترقيم الصفحات والمزامنة لهذه النافذة لحظياً.",
  timingRows: [
    "من الضغطة إلى الإطار",
    "زمن ترقيم الصفحات",
    "دورة المزامنة",
    "حجم المستند",
  ],
  stats: (p50: number, p95: number, n: number): string =>
    `p50 ${p50.toFixed(1)} ms · p95 ${p95.toFixed(1)} ms · ${arPlural(n, AR_SAMPLES_NOM)}`,
  bytes: (kb: number): string =>
    `${kb < 10 ? kb.toFixed(1) : arCount(Math.round(kb))} KB`,
  nothingMeasured: "—",
  reset: "إعادة ضبط",
  resetHint:
    "تعود كل مساحة عمل إلى حالتها الأولية لجميع مستخدمي هذا العرض التجريبي.",
  resetTitle: "إعادة ضبط العرض التجريبي؟",
  resetAction: "إعادة ضبط العرض التجريبي",
  resetting: "جارٍ إعادة ضبط العرض التجريبي…",
  resettingBody:
    "تعود كل مساحة عمل إلى حالتها الأولية. سيعاد تحميل علامة التبويب هذه فور الجاهزية.",
  resetBody:
    "تعود كل مساحة عمل إلى حالتها الأولية لجميع مستخدمي هذا العرض التجريبي، ولن تُحفظ التغييرات اللاحقة. يمسح كل متصفح وتطبيق سطح المكتب نسخته عند الاتصال التالي.",
  seedingFailed: "تعذّر التجهيز. أعد ضبط العرض التجريبي للمحاولة مجدداً.",
  chooseStageHint:
    "اختر شخصاً للبدء — افتح علامة تبويب ثانية في أي وقت لمشاهدة التغييرات تندمج مباشرةً.",
  chooseStageHintDesktop:
    "اختر شخصاً للبدء — يعمل دون اتصال على هذا الجهاز ويتزامن عند عودة الاتصال.",
  proofLab: "عناصر التحكم التجريبية",
  proofLabSubtitle: "مرتّبة بحسب نطاق تأثير كل عنصر تحكم.",
  scopeWindow: "01 · هذه النافذة",
  scopeWindowHint: "علامة التبويب هذه فقط",
  scopeScript: "02 · هذا النص",
  scopeScriptHint: "هذا النص فقط",
  scopeAll: "03 · كل النوافذ",
  scopeAllHint: "مشترك",
  switchDesk: "تبديل الشخص",
  allPeople: "كل أشخاص العرض التجريبي…",
  openSecondWindowHint:
    "شاهد المؤشرات المباشرة والتغييرات تندمج جنباً إلى جنب.",
  popupBlocked:
    "اسمح بالنوافذ المنبثقة لفتح نافذة ثانية، أو افتحها في علامة تبويب جديدة.",
  live: "مباشر",
  localLabel: "على هذا الجهاز",
  reconnect: "العودة للاتصال",
  backToNormal: "عادي",
  connectionHeading: "اتصال هذه النافذة",
  offlineBanner: "دون اتصال — تبقى التغييرات محفوظة على هذا الجهاز",
  slowBanner: "اتصال بطيء — تبقى الكتابة سريعة على هذا الجهاز",
  speedHeading: "القياسات اللحظية",
  speedBudget: "حد الإطار: 16.6 ms",
  speedNote:
    "تبقى الكتابة وترقيم الصفحات على هذا الجهاز ولا تحتاج إلى الخادم أو الاتصال.",
  pausedOffline: "متوقف مؤقتاً دون اتصال",
  pausedServer: "متوقف مؤقتاً أثناء توقف الخادم",
  openScriptPrompt: "افتح نصاً",
  hideDemoBar: "إخفاء شريط العرض التجريبي",
  showDemoBar: "إظهار شريط العرض التجريبي",
  writersRefused: "تعذّر تغيير كُتّاب العرض التجريبي الآن.",
  serverRefused: "تعذّر الوصول إلى العرض التجريبي الآن.",
  resetRefused: "تعذّر الوصول إلى العرض التجريبي لإعادة الضبط.",
  resettingAction: "جارٍ إعادة الضبط…",
  allWindowsNote: "يسري على كل نافذة مفتوحة وعلى تطبيق سطح المكتب.",
  serverLive: "الخادم يعمل",
  serverPaused: "الخادم متوقف",
  stop: "إيقاف",
  msShort: (ms: number): string => `${ms.toFixed(1)} ms`,
  trackProgress: (done: number, total: number): string =>
    `تم التحقق من ${arCount(done)} من ${arCount(total)}`,
  trackOverviewTitle: "أبرز المزايا",
  trackOverviewBody:
    "صفحات كما تُطبع، وكُتّاب مباشرون، وعروض الغرفة، والكتابة دون اتصال، وإقفال أرقام الصفحات، وجداول البث المباشرة.",
  trackScreenwriterTitle: "الكتابة والتصدير",
  trackScreenwriterBody:
    "صفحات كما تُطبع، ومخططات، وإعادة تسمية الشخصيات، وتصدير PDF.",
  trackShowrunnerTitle: "المشرف الدرامي والغرفة",
  trackShowrunnerBody: "اللوحة، والمؤشرات المباشرة، والتعليقات، ونافذة الغرفة.",
  trackCoordinatorTitle: "الإنتاج والأقفال",
  trackCoordinatorBody:
    "إقفال أرقام الصفحات، وتحرير صفحة مقفلة، وتوزيع الصفحات الزرقاء، وتصدير صفحات التصوير.",
  trackBroadcastTitle: "البث والأخبار",
  trackBroadcastBody:
    "توقيت البث المباشر، وعرض الملقّن، وإرسال الأخبار، والتحكم في الملقّن.",
  trackGameTitle: "الألعاب وInk",
  trackGameBody: "عناصر نص اللعبة وسطورة وقصة Ink تفاعلية بجانب نصك.",
  trackResilienceTitle: "العمل دون اتصال والنصوص الطويلة",
  trackResilienceBody:
    "المراجعة دون اتصال، وتوقف الخادم، وعشرون كاتباً، وكتاب طويل.",
  openInNewTab: "فتح في علامة تبويب جديدة",
  continueTrack: (title: string): string => `التالي في ${title}`,
});

export const AR_TOUR: UiWordTables["tour"] = Object.freeze({
  setItUp: "تجهيز الخطوة",
  setItUpAgain: "تجهيز الخطوة مجدداً",
  whatToCheck: "ما يمكنك التحقق منه",
  nowPerson: (name: string): string =>
    `أصبحت علامة التبويب هذه الآن بحساب ${iso(name)}، وهو الشخص المخصص لهذا الجزء من الجولة.`,
  setupFailed: "تعذّر تجهيز هذه الخطوة.",
  setupUnreachable: "تعذّر الوصول إلى Manent. شغّل الخادم ثم أعد تجهيز الخطوة.",
  setupUsed:
    "تم تنفيذ هذه الخطوة مسبقاً في العرض التجريبي. أعد ضبط العرض التجريبي لتجربتها مجدداً.",
  setupPopupBlocked:
    "منع المتصفح فتح النافذة الثانية. اسمح بالنوافذ المنبثقة لهذا العنوان ثم أعد التجهيز.",
  setupSeeding: (workspace: string, done: number, total: number): string =>
    `${AR_LIBRARY.gettingReady(workspace, done, total)} ستُفتح فور جاهزيتها.`,
  setupSeedingFailed: (workspace: string): string =>
    `تعذّر تجهيز ${iso(workspace)}. أعد ضبط العرض التجريبي للمحاولة مجدداً.`,
  desktopOnly:
    "يتطلب هذا الجزء تطبيق سطح المكتب. شغّل make desktop ثم افتح الجولة هناك.",
  progressLabel: "تقدم الجولة",
  progress: (ticked: number, total: number): string =>
    total > 0 && ticked === total
      ? `اكتملت كل الخطوات (${arCount(total)})`
      : `أُنجز ${arCount(ticked)} من ${arCount(total)}`,
  filterLabel: "عرض",
  filterAll: "الكل",
  filterHighlights: "أبرز المزايا",
  filterRemaining: "للتجربة",
  inProgress: "قيد التنفيذ",
  continueAction: "متابعة",
  allParts: "كل الأجزاء",
  previous: "السابق",
  next: "التالي",
  markTicked: "تمييز كمُنجز",
  markTickedAndNext: "تمييز كمُنجز والانتقال للتالي",
  ticked: "مُنجز",
  windows: (count: number): string => arPlural(count, AR_WINDOWS_NOM),
  desktopApp: "تطبيق سطح المكتب",
  ofSteps: (at: number, total: number): string =>
    `${arCount(at)} من ${arCount(total)}`,
  tabBecomes: (name: string): string => `تتحول هذه التبويبة إلى ${iso(name)}`,
  opensWindow: (name: string): string => `يفتح ${iso(name)} في نافذة أخرى`,
  tabAndWindow: (name: string, other: string): string =>
    `تتحول هذه التبويبة إلى ${iso(name)}، ويُفتح ${iso(other)} في نافذة أخرى`,
  inWindow: (name: string): string => `في نافذة ${iso(name)}`,
  openTour: "فتح الجولة",
  closeFloating: "إغلاق",
  allTickedTitle: "لا شيء متبقٍ للتجربة",
  allTickedBody: "لقد جرّبت كل أجزاء الجولة.",
  showAll: "عرض الكل",
});
