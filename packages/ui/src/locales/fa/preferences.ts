// Native Persian (fa) UI catalog: preferences panel.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, iso, q } from "./helpers.ts";

export const FA_PREFERENCES: UiWordTables["preferences"] = Object.freeze({
  title: "ترجیحات",
  writing: "نگارش",
  appearance: "ظاهر",
  language: "زبان",
  keyboard: "صفحه‌کلید",
  account: "حساب",
  device: (desktop: boolean): string => (desktop ? "این دستگاه" : "این مرورگر"),
  search: "جست‌وجو…",
  setByYouLabel: "تنظیم‌شده توسط شما",
  setByYouCount: (n: number): string => `تنظیم‌شده توسط شما · ${faCount(n)}`,
  yoursLine:
    "شخصی. در همهٔ دستگاه‌هایتان همراه شما می‌مانند و بر کس دیگری اثر نمی‌گذارند.",
  languageLine: "شخصی. زبان و تقویم منوها، کنترل‌ها و تاریخ‌ها را انتخاب کنید.",
  calendarAutoNow: (label: string): string => `خودکار (${label})`,
  calendarSwitched: (name: string): string => `تقویم اکنون ${name} است.`,
  calendarLunarNote:
    "تقویم قمری بر پایهٔ تقویم ام‌القری محاسبه می‌شود و ممکن است با رؤیت هلال در منطقهٔ شما یک روز اختلاف داشته باشد.",
  languagePreviewHeading: "قالب منطقه‌ای",
  languageScriptNote:
    "زبان رابط کاربری نه متن نوشته‌های شما را تغییر می‌دهد و نه شیوهٔ چاپ صفحه‌ها را.",
  languageSpellingNote: "بررسی املا از زبان سیستم شما پیروی می‌کند.",
  languageOfflineRetry: (name: string): string =>
    `برای بارگذاری ${iso(name)} یک بار به شبکه متصل شوید.`,
  languageReadyReload: (name: string): string =>
    `${iso(name)} پس از بارگذاری دوباره آماده خواهد شد.`,
  languageSwitched: (name: string): string => `زبان اکنون ${iso(name)} است.`,
  keyboardLine:
    "شخصی. در همهٔ دستگاه‌هایتان همراه شما می‌مانند و بر کس دیگری اثر نمی‌گذارند. ⌘ در Windows و Linux برابر Ctrl است.",
  deviceLine: (desktop: boolean, where: string | null): string => {
    const place = desktop
      ? "فقط روی همین دستگاه نگهداری می‌شود"
      : "فقط در همین مرورگر نگهداری می‌شود";
    return where === null ? `${place}.` : `${place} — ${iso(where)}.`;
  },
  setByYou: (
    date: string,
    defaultLabel: string,
    from: string | null,
  ): string =>
    from === null
      ? `تنظیم‌شده توسط شما در ${date} · پیش‌فرض: ${defaultLabel}`
      : `تنظیم‌شده توسط شما در ${date} · پیش‌فرض: ${defaultLabel}، از ${iso(from)}`,
  defaultIs: (label: string): string => `پیش‌فرض: ${label}`,
  reset: "بازنشانی",
  resetAll: "بازنشانی همهٔ ترجیحات",
  resetShortcuts: "بازنشانی میان‌برها",
  undoVisit: "واگرد",
  undoVisitCount: (n: number): string => `واگرد (${faCount(n)})`,
  undoVisitTitle: (keys: string): string => `واگرد (${iso(keys)})`,
  preferencesGroup: "ترجیحات",
  shortcutsGroup: "میان‌برها",
  filterShortcuts: "فیلتر میان‌برها…",
  filterShortcutsLabel: "فیلتر میان‌برها",
  customOnlyCount: (n: number): string => `فقط سفارشی (${faCount(n)})`,
  clearFilter: "پاک کردن فیلتر",
  noMatchingShortcuts: (query: string): string =>
    `هیچ میان‌بری با ${q(query)} هم‌خوانی ندارد.`,
  workspacesGroup: "فضاهای کار شما",
  allDefault: "همه‌چیز روی حالت پیش‌فرض است.",
  resultsCount: (n: number): string => faCounted(n, "ترجیح"),
  noMatch: (query: string): string =>
    `هیچ ترجیحی با ${q(query)} هم‌خوانی ندارد.`,
  elsewhere: "در بخش دیگر",
  searchAllCommands: (query: string): string =>
    `جست‌وجوی ${q(query)} در همهٔ فرمان‌ها`,
  notSavedHere: "روی این دستگاه ذخیره نشده است",
  systemNow: (label: string): string => `سیستم (اکنون ${iso(label)})`,
  contrastNote:
    "رنگ‌های کنتراست سیستم شما فعال است. این گزینه هنگام خاموش بودن آن‌ها اعمال می‌شود.",
  accountSaved: (state: "synced" | "waiting"): string =>
    state === "synced"
      ? "ذخیره‌شده روی این دستگاه · همگام با حساب شما"
      : "ذخیره‌شده روی این دستگاه · در انتظار همگام‌سازی",
  accountNotSignedIn:
    "وارد حساب نشده‌اید. ترجیحات شما روی همین دستگاه نگهداری می‌شوند.",
  demoAndTourGroup: "نمایش آزمایشی و تور راهنما",
  demoAndTourOffBody:
    "نمایش آزمایشی و تور راهنما خاموش هستند. برای آزمودن فضاهای کار آزمایشی، نویسندگان زنده و تور، دوباره آن‌ها را روشن کنید. متن‌های خودتان دست‌نخورده می‌مانند.",
  restoreDemoAndTour: "روشن کردن دوبارهٔ نمایش آزمایشی و تور",
  signIn: "ورود برای همگام‌سازی",
  switchPerson: "تغییر کاربر",
  fromSystem: "از سیستم شما",
  motion: "حرکت",
  motionFull: "کامل",
  motionReduced: "کاهش‌یافته",
  contrast: "کنتراست",
  contrastStandard: "استاندارد",
  contrastMore: "بیشتر",
  contrastForced: "رنگ‌های کنتراست سیستم شما",
  changeInSystem: "این موارد را در تنظیمات سیستم خود تغییر دهید.",
  storedHere: "ذخیره‌شده در اینجا",
  browserMayClear:
    "در این مرورگر نگهداری می‌شود و ممکن است مرورگر داده‌های Manent را پاک کند.",
  askToKeep: "درخواست نگهداری دائمی از مرورگر",
  browserKeeps:
    "در این مرورگر نگهداری می‌شود. مرورگر با حفظ دائمی آن موافقت کرده است.",
  offlineRow: "آفلاین",
  offlineReady: "آماده — بدون اتصال به شبکه باز می‌شود",
  offlinePreparing: "در حال آماده‌سازی…",
  offlineDataSaver: "به دلیل صرفه‌جویی در مصرف داده متوقف شده است",
  offlineOnlineOnly: "در این مرورگر فقط به‌صورت آنلاین کار می‌کند",
  offlineNoticeLabel: "وضعیت آفلاین",
  offlineNoticePreparing: "در حال آماده‌سازی برای کار آفلاین…",
  offlineNoticeInstallingBody: "در حال آماده کردن Manent در این مرورگر.",
  offlineNoticeWarmingBody: "در حال ذخیره برای استفادهٔ آفلاین در این مرورگر.",
  offlineNoticeProgress: (cached: number, total: number): string =>
    `${faCount(cached)} از ${faCount(total)} آماده`,
  offlineNoticeReadyTitle: "آماده برای کار آفلاین",
  offlineNoticeReadyBody: "Manent اکنون بدون اتصال به شبکه نیز کار می‌کند.",
  offlineNoticeDismiss: "بستن وضعیت آفلاین",
  offlineAnnouncePreparing:
    "در حال آماده‌سازی Manent برای کار آفلاین. می‌توانید به نوشتن ادامه دهید.",
  offlineAnnounceReady:
    "آماده برای کار آفلاین — Manent اکنون بدون اتصال به شبکه نیز کار می‌کند.",
  spaceUsedRow: "فضای استفاده‌شده",
  spaceUsedValue: (bytes: number): string => {
    if (bytes < 1_000_000) {
      const kb = bytes <= 0 ? 0 : Math.max(1, Math.round(bytes / 1_000));
      return `${kb} KB`;
    }
    return `${Math.round(bytes / 1_000_000)} MB`;
  },
  personalRecovery:
    "استودیوی اصلی تأیید نشد. این فضای کار آفلاین می‌ماند. از متن‌هایتان خروجی بگیرید، سپس نسخه‌ها را در یک فضای کار خالی در نمایهٔ جدید مرورگر باز کنید.",
  backupBrowser: "پشتیبان‌گیری از پروژه‌های متن",
  backupScope:
    "فقط متن‌های این کاربر که اینجا ذخیره شده‌اند، همراه با پیش‌نویس‌های نام‌گذاری‌شده و تصاویر در دسترس در خروجی می‌آیند. طرح‌های کلی، تاریخچهٔ کامل و پروژه‌های دارای جدول پخش در خروجی نمی‌آیند. از هر جدول پخش جداگانه خروجی بگیرید.",
  backupBrowserDone: (n: number): string =>
    `از ${faCounted(n, "پروژه")} خروجی گرفته شد.`,
  backupPartial: (
    count: number,
    expected: number,
    unreadable: number,
  ): string =>
    `خروجی ناقص است. از ${faCount(expected)} پروژه، برای ${faCount(count)} پروژه خروجی گرفته شد.${unreadable ? ` خواندن ${faCount(unreadable)} فضای کاری ممکن نبود.` : ""} پیش از حذف داده‌ها پرونده‌ها را بررسی کنید.`,
  backupBrowserEmpty: "در این مرورگر پروژهٔ متنی پیدا نشد.",
  safariEvictionNote:
    "اگر Manent نصب نشده باشد، Safari ممکن است پس از ۷ روز باز نکردن آن داده‌ها را پاک کند.",
  installGroup: "نصب",
  installChromium:
    "Manent را در پنجرهٔ اختصاصی خود و از فهرست برنامه‌هایتان باز کنید.",
  installManent: "نصب Manent",
  installMacSafari:
    "در Safari مسیر فایل ← افزودن به Dock را انتخاب کنید تا Manent در پنجرهٔ اختصاصی باز شود.",
  installIosSafari:
    "در Safari مسیر اشتراک‌گذاری ← افزودن به صفحهٔ اصلی را انتخاب کنید تا Manent مانند برنامه باز شود.",
  scriptsStored: (n: number, size: string): string =>
    `${faCounted(n, "متن")} · ${size}`,
  showInLibrary: "نمایش در کتابخانه",
  showFolder: "نمایش پوشه",
  exportEverything: "خروجی گرفتن از پروژه‌های متن…",
  exportingProjects: (n: number): string =>
    `در حال خروجی گرفتن از ${faCounted(n, "پروژه")}…`,
  exportedProjects: (n: number, folder: string): string =>
    `از ${faCounted(n, "پروژه")} در ${q(folder)} خروجی گرفته شد.`,
  exportEverythingRefused:
    "خروجی کامل نشد. داده‌هایتان را نگه دارید و پرونده‌ها را بررسی کنید.",
  about: "درباره",
  version: (v: string): string => `Manent ${iso(v)}`,
  unversioned: "Manent — نمایش آزمایشی",
  channelStable: "پایدار",
  channelCanary: "آزمایشی",
  layoutEngine: (n: number): string => `موتور چیدمان ${faCount(n)}`,
  checkForUpdates: "بررسی به‌روزرسانی‌ها",
  checkingForUpdates: "در حال بررسی به‌روزرسانی‌ها…",
  upToDate: "Manent به‌روز است.",
  updateReady: "به‌روزرسانی آماده است — در اجرای بعدی Manent نصب می‌شود",
  webUpdateReady:
    "به‌روزرسانی آماده است — برای استفاده، صفحه را دوباره بارگذاری کنید یا همهٔ زبانه‌های Manent را ببندید.",
  webUpdateReadyMessage: "یک به‌روزرسانی آماده است.",
  reloadToUpdate: "بارگذاری دوباره برای به‌روزرسانی",
  updateCheckFailed: "بررسی به‌روزرسانی انجام نشد. کمی بعد دوباره امتحان کنید.",
  noUsageData: "Manent هیچ دادهٔ استفاده‌ای ارسال نمی‌کند.",
  aiPledge:
    "Manent هیچ امکانی ندارد که به‌جای شما بنویسد و متن‌های شما هرگز برای آموزش هوش مصنوعی به‌کار نمی‌روند.",
  readAiPledge: "خواندن تعهد هوش مصنوعی",
  aiPledgeFull:
    "Manent هیچ امکانی ندارد که به‌جای شما بنویسد: هیچ صحنه، سطر، خلاصه یا پیشنهادی نمی‌نویسد. متن‌های شما هرگز برای آموزش هوش مصنوعی به‌کار نمی‌روند؛ نه در Manent و نه نزد هیچ‌یک از همکاران آن.",
  findByKeys: "یافتن با فشردن کلیدها",
  capture: "میان‌بر جدید را فشار دهید. Esc برای انصراف و Delete برای حذف.",
  noShortcut: "بدون میان‌بر",
  fixedFlow: "ثابت. روند Enter و Tab برای همه یکسان است.",
  fixedPicker: "ثابت. کلیدهای انتخابگر عنصر برای همه یکسان است.",
  fixedClipboard:
    "ثابت. کپی، برش، چسباندن و واگرد از کلیدهای سیستم شما پیروی می‌کنند.",
  voiceOverNote:
    "VoiceOver از Control-Option برای فرمان‌های خود استفاده می‌کند؛ بنابراین هنگام روشن بودن VoiceOver ممکن است این کلید به Manent نرسد.",
  clash: (keys: string, holder: string): string =>
    `${iso(keys)} برای «${holder}» تنظیم شده است.`,
  useItFor: (label: string): string => `استفاده برای «${label}»`,
  keep: (label: string): string => `نگه‌داشتن «${label}»`,
  warn: (keys: string, effect: string): string =>
    `${iso(keys)} در این مرورگر ${effect} و ممکن است به Manent نرسد.`,
  useAnyway: "به‌هرحال استفاده شود",
  chooseAnother: "انتخاب کلید دیگر",
  leaves: (keys: string, effect: string): string =>
    `${iso(keys)} در مرورگر ${effect}. در نسخهٔ وب پیشنهاد نمی‌شود، چون فشردن ناخواستهٔ آن ممکن است از متن شما خارج شود.`,
  typesCharacter: (keys: string, char: string): string =>
    `${iso(keys)} روی این صفحه‌کلید ${iso(char)} می‌نویسد. ⌘ را اضافه کنید.`,
  mayNotWork: (keys: string, effect: string): string =>
    `ممکن است اینجا کار نکند: ${iso(keys)} در این مرورگر ${effect}.`,
  alwaysWorksElement: (path: string): string =>
    `${iso(path)} همیشه کار می‌کند.`,
  alwaysWorksCommand: (keys: string): string =>
    `${iso(keys)} و سپس نام فرمان، همیشه کار می‌کند.`,
});
