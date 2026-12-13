// GCC Arabic UI catalog: preferences panel.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_PROJECTS_OBL,
  arCount,
  arPlural,
  iso,
  nounForms,
  q,
} from "./helpers.ts";

const AR_PREFS_COUNT = nounForms({
  zero: "0 تفضيلات",
  one: "تفضيل واحد",
  two: "تفضيلان",
  few: "تفضيلات",
  many: "تفضيلاً",
  other: "تفضيل",
});

const AR_SCRIPTS_COUNT = nounForms({
  zero: "0 نصوص",
  one: "نص واحد",
  two: "نصّان",
  few: "نصوص",
  many: "نصاً",
  other: "نص",
});

export const AR_PREFERENCES: UiWordTables["preferences"] = Object.freeze({
  title: "التفضيلات",
  writing: "الكتابة",
  appearance: "المظهر",
  language: "اللغة",
  keyboard: "لوحة المفاتيح",
  account: "الحساب",
  device: (desktop: boolean): string =>
    desktop ? "هذا الجهاز" : "هذا المتصفح",
  search: "بحث…",
  setByYouLabel: "من اختيارك",
  setByYouCount: (n: number): string => `من اختيارك · ${arCount(n)}`,
  yoursLine: "خاصة بك. تنتقل معك إلى كل جهاز ولا تؤثر في أي شخص آخر.",
  languageLine: "خاصة بك. اختر لغة وتقويم القوائم وعناصر التحكم والتواريخ.",
  calendarAutoNow: (label: string): string => `تلقائي (${label})`,
  calendarSwitched: (name: string): string => `التقويم الآن: ${name}.`,
  calendarLunarNote:
    "يعتمد التقويم الهجري القمري على تقويم أم القرى، وقد يختلف يوماً واحداً حسب رؤية الهلال في منطقتك.",
  languagePreviewHeading: "التنسيق الإقليمي",
  languageScriptNote: "لا تغيّر لغة الواجهة ما تكتبه ولا طريقة طباعة الصفحات.",
  languageSpellingNote: "يتبع التدقيق الإملائي لغة نظامك.",
  languageOfflineRetry: (name: string): string =>
    `اتصل بالشبكة مرة واحدة لتحميل ${iso(name)}.`,
  languageReadyReload: (name: string): string =>
    `${iso(name)} جاهزة بعد إعادة التحميل.`,
  languageSwitched: (name: string): string => `أصبحت اللغة الآن ${iso(name)}.`,
  keyboardLine:
    "خاصة بك. تنتقل معك إلى كل جهاز ولا تؤثر في أي شخص آخر. يعادل ⌘ مفتاح Ctrl على Windows وLinux.",
  deviceLine: (desktop: boolean, where: string | null): string => {
    const place = desktop
      ? "محفوظة على هذا الجهاز فقط"
      : "محفوظة في هذا المتصفح فقط";
    return where === null ? `${place}.` : `${place} — ${iso(where)}.`;
  },
  setByYou: (
    date: string,
    defaultLabel: string,
    from: string | null,
  ): string =>
    from === null
      ? `من اختيارك في ${date} · الافتراضي: ${defaultLabel}`
      : `من اختيارك في ${date} · الافتراضي: ${defaultLabel}، من ${iso(from)}`,
  defaultIs: (label: string): string => `الافتراضي: ${label}`,
  reset: "إعادة تعيين",
  resetAll: "إعادة تعيين جميع التفضيلات",
  resetShortcuts: "إعادة تعيين الاختصارات",
  undoVisit: "تراجع",
  undoVisitCount: (n: number): string => `تراجع (${arCount(n)})`,
  undoVisitTitle: (keys: string): string => `تراجع (${iso(keys)})`,
  preferencesGroup: "التفضيلات",
  shortcutsGroup: "الاختصارات",
  filterShortcuts: "تصفية الاختصارات…",
  filterShortcutsLabel: "تصفية الاختصارات",
  customOnlyCount: (n: number): string => `المخصّصة فقط (${arCount(n)})`,
  clearFilter: "مسح التصفية",
  noMatchingShortcuts: (query: string): string =>
    `لا يوجد اختصار يطابق ${q(query)}.`,
  workspacesGroup: "مساحات عملك",
  allDefault: "كل شيء على وضعه الافتراضي.",
  resultsCount: (n: number): string => arPlural(n, AR_PREFS_COUNT),
  noMatch: (query: string): string => `لا يوجد تفضيل يطابق ${q(query)}.`,
  elsewhere: "في مكان آخر",
  searchAllCommands: (query: string): string =>
    `البحث في جميع الأوامر عن ${q(query)}`,
  notSavedHere: "غير محفوظ على هذا الجهاز",
  systemNow: (label: string): string => `النظام (حالياً ${iso(label)})`,
  contrastNote:
    "ألوان التباين الخاصة بنظامك قيد الاستخدام. يُطبّق هذا عند إيقافها.",
  accountSaved: (state: "synced" | "waiting"): string =>
    state === "synced"
      ? "محفوظ على هذا الجهاز · متزامن مع حسابك"
      : "محفوظ على هذا الجهاز · بانتظار المزامنة",
  accountNotSignedIn: "غير مسجّل الدخول. تفضيلاتك محفوظة على هذا الجهاز.",
  demoAndTourGroup: "العرض التجريبي والجولة",
  demoAndTourOffBody:
    "العرض التجريبي والجولة متوقفان. أعد تشغيلهما لتجربة مساحات العمل التجريبية والكُتّاب المباشرين والجولة. تبقى نصوصك الخاصة كما هي.",
  restoreDemoAndTour: "إعادة تشغيل العرض التجريبي والجولة",
  signIn: "سجّل الدخول للمزامنة",
  switchPerson: "تبديل الشخص",
  fromSystem: "من نظامك",
  motion: "الحركة",
  motionFull: "كاملة",
  motionReduced: "مخففة",
  contrast: "التباين",
  contrastStandard: "قياسي",
  contrastMore: "أعلى",
  contrastForced: "ألوان التباين الخاصة بنظامك",
  changeInSystem: "غيّر هذه الإعدادات من نظامك.",
  storedHere: "محفوظ هنا",
  browserMayClear: "محفوظ في هذا المتصفح، وقد يمسح بيانات Manent لاحقاً.",
  askToKeep: "اطلب من المتصفح الاحتفاظ بها",
  browserKeeps: "محفوظ في هذا المتصفح. وافق المتصفح على الاحتفاظ بها.",
  offlineRow: "العمل دون اتصال",
  offlineReady: "جاهز — يفتح دون اتصال بالشبكة",
  offlinePreparing: "جارٍ التجهيز…",
  offlineDataSaver: "متوقف مؤقتاً بسبب توفير البيانات",
  offlineOnlineOnly: "يعمل بالاتصال فقط في هذا المتصفح",
  offlineNoticeLabel: "حالة العمل دون اتصال",
  offlineNoticePreparing: "جارٍ التجهيز للعمل دون اتصال…",
  offlineNoticeInstallingBody: "جارٍ إعداد Manent في هذا المتصفح.",
  offlineNoticeWarmingBody: "جارٍ الحفظ للاستخدام دون اتصال في هذا المتصفح.",
  offlineNoticeProgress: (cached: number, total: number): string =>
    `${arCount(cached)} من ${arCount(total)} جاهز`,
  offlineNoticeReadyTitle: "جاهز دون اتصال",
  offlineNoticeReadyBody: "يعمل Manent الآن دون اتصال بالشبكة.",
  offlineNoticeDismiss: "إغلاق حالة العمل دون اتصال",
  offlineAnnouncePreparing:
    "جارٍ تجهيز Manent للعمل دون اتصال. يمكنك مواصلة الكتابة.",
  offlineAnnounceReady: "جاهز دون اتصال — يعمل Manent الآن دون اتصال بالشبكة.",
  spaceUsedRow: "المساحة المستخدمة",
  spaceUsedValue: (bytes: number): string => {
    if (bytes < 1_000_000) {
      const kb = bytes <= 0 ? 0 : Math.max(1, Math.round(bytes / 1_000));
      return `${arCount(kb)} KB`;
    }
    return `${arCount(Math.round(bytes / 1_000_000))} MB`;
  },
  personalRecovery:
    "تعذّر التحقق من الاستوديو الأصلي. ستبقى مساحة العمل هذه دون اتصال. صدّر نصوصك ثم افتح النسخ في مساحة عمل فارغة باستخدام ملف شخصي جديد في المتصفح.",
  backupBrowser: "نسخ مشاريع النصوص احتياطياً",
  backupScope:
    "يُصدّر التطبيق النصوص المحفوظة هنا لهذا المستخدم مع المسودات المسمّاة والصور المتاحة. لا يشمل التصدير المخططات أو سجلّ النسخ الكامل أو المشاريع التي تتضمّن جداول بث. صدّر كل جدول بث على حدة.",
  backupBrowserDone: (n: number): string =>
    `تم تصدير ${arPlural(n, AR_PROJECTS_OBL)}.`,
  backupPartial: (
    count: number,
    expected: number,
    unreadable: number,
  ): string =>
    `التصدير غير مكتمل. تم تصدير ${arCount(count)} من أصل ${arCount(expected)} من المشاريع.${unreadable ? ` تعذّرت قراءة ${arCount(unreadable)} من مساحات العمل.` : ""} راجع الملفات قبل حذف أي بيانات.`,
  backupBrowserEmpty: "لم يُعثر على مشاريع نصوص في هذا المتصفّح.",
  safariEvictionNote:
    "قد يمسح Safari البيانات بعد 7 أيام دون فتح Manent ما لم يكن مثبّتاً.",
  installGroup: "التثبيت",
  installChromium: "افتح Manent في نافذته الخاصة ومن قائمة تطبيقاتك.",
  installManent: "تثبيت Manent",
  installMacSafari:
    "في Safari، اختر ملف ← إضافة إلى شريط التطبيقات لفتح Manent في نافذته الخاصة.",
  installIosSafari:
    "في Safari، اختر مشاركة ← إضافة إلى الشاشة الرئيسية لفتح Manent كتطبيق.",
  scriptsStored: (n: number, size: string): string =>
    `${arPlural(n, AR_SCRIPTS_COUNT)} · ${size}`,
  showInLibrary: "عرض في المكتبة",
  showFolder: "إظهار المجلد",
  exportEverything: "تصدير مشاريع النصوص…",
  exportingProjects: (n: number): string =>
    `جارٍ تصدير ${arPlural(n, AR_PROJECTS_OBL)}…`,
  exportedProjects: (n: number, folder: string): string =>
    `تم تصدير ${arPlural(n, AR_PROJECTS_OBL)} إلى ${q(folder)}.`,
  exportEverythingRefused: "تعذّر إكمال التصدير. احتفظ ببياناتك وراجع الملفات.",
  about: "حول",
  version: (v: string): string => `Manent ${iso(v)}`,
  unversioned: "Manent — عرض تجريبي",
  channelStable: "مستقر",
  channelCanary: "تجريبي",
  layoutEngine: (n: number): string => `محرك التخطيط ${arCount(n)}`,
  checkForUpdates: "التحقق من التحديثات",
  checkingForUpdates: "جارٍ التحقق من التحديثات…",
  upToDate: "Manent محدّث إلى آخر إصدار.",
  updateReady: "التحديث جاهز — يُثبّت عند تشغيل Manent في المرة القادمة",
  webUpdateReady:
    "التحديث جاهز — أعد التحميل لاستخدامه، أو أغلق جميع علامات تبويب Manent.",
  webUpdateReadyMessage: "يتوفر تحديث جاهز.",
  reloadToUpdate: "إعادة التحميل للتحديث",
  updateCheckFailed: "تعذّر التحقق من التحديثات. حاول لاحقاً.",
  noUsageData: "لا يرسل Manent أي بيانات استخدام.",
  aiPledge:
    "لا يحتوي Manent على أي ميزات تكتب نيابةً عنك، ولا تُستخدم نصوصك أبداً لتدريب الذكاء الاصطناعي.",
  readAiPledge: "اقرأ تعهد الذكاء الاصطناعي",
  aiPledgeFull:
    "لا يحتوي Manent على أي ميزات تكتب نيابةً عنك: لا يولّد مشاهد أو سطوراً أو ملخصات أو اقتراحات. ولا تُستخدم نصوصك أبداً لتدريب الذكاء الاصطناعي، لا من Manent ولا من أي جهة يعمل معها.",
  findByKeys: "البحث بضغط المفاتيح",
  capture: "اضغط الاختصار الجديد. Esc للإلغاء، Delete للإزالة.",
  noShortcut: "بلا اختصار",
  fixedFlow: "ثابت. تسلسل Enter وTab موحّد للجميع.",
  fixedPicker: "ثابت. مفاتيح منتقي العناصر موحّدة للجميع.",
  fixedClipboard: "ثابت. يستخدم النسخ والقص واللصق والتراجع مفاتيح نظامك.",
  voiceOverNote:
    "يستخدم VoiceOver مفتاحي Control-Option لأوامره الخاصة، لذا قد لا يصل هذا الاختصار إلى Manent أثناء تشغيل VoiceOver.",
  clash: (keys: string, holder: string): string =>
    `${iso(keys)} مخصّص لأمر ${holder}.`,
  useItFor: (label: string): string => `استخدامه لأمر ${label}`,
  keep: (label: string): string => `إبقاء ${label}`,
  warn: (keys: string, effect: string): string =>
    `${iso(keys)} ${effect} في هذا المتصفح وقد لا يصل إلى Manent.`,
  useAnyway: "استخدام على أي حال",
  chooseAnother: "اختيار اختصار آخر",
  leaves: (keys: string, effect: string): string =>
    `${iso(keys)} ${effect} في المتصفح. غير متاح على الويب لأن ضغطة غير مقصودة قد تغادر نصك.`,
  typesCharacter: (keys: string, char: string): string =>
    `${iso(keys)} يكتب ${iso(char)} على لوحة المفاتيح هذه. أضف ⌘.`,
  mayNotWork: (keys: string, effect: string): string =>
    `قد لا يعمل هنا: ${iso(keys)} ${effect} في هذا المتصفح.`,
  alwaysWorksElement: (path: string): string => `${iso(path)} يعمل دائماً.`,
  alwaysWorksCommand: (keys: string): string =>
    `${iso(keys)}، ثم اسمه، يعمل دائماً.`,
});
