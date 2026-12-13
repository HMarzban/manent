// Native Persian (fa) UI catalogs: Demo bar/controls and Tour panel.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faBranched, faCount, faCounted, iso } from "./helpers.ts";
import { FA_LIBRARY } from "./library.ts";

export const FA_DEMO: UiWordTables["demo"] = Object.freeze({
  demo: "نمایش آزمایشی",
  person: (name: string): string => `کاربر: ${iso(name)}`,
  connection: "اتصال",
  online: "آنلاین",
  offline: "آفلاین",
  slow: "کند",
  addWriters: "افزودن نویسندگان",
  writersChoice: "نویسندگانی که در صحنه‌های دیگر می‌نویسند",
  writersHereChoice: "نویسندگانی که در همین صحنه می‌نویسند",
  writersOtherScenes: "صحنه‌های دیگر",
  writersThisScene: "همین صحنه",
  writersWhereLabel: "محل نوشتن نویسندگان",
  stopWriters: "توقف نویسندگان",
  writersTyping: (n: number): string =>
    faBranched(n, {
      zero: "۰ نویسنده در حال نوشتن",
      one: "۱ نویسنده در حال نوشتن است",
      other: (c) => `${c} نویسنده در حال نوشتن هستند`,
    }),
  writersShort: (count: number, asked: number): string =>
    `${faCount(count)} از ${faCount(asked)} نویسنده در حال نوشتن هستند — هر نویسنده به صحنهٔ جداگانه نیاز دارد`,
  needsScript: "نیازمند باز بودن یک متن است",
  needsConnection: "نیازمند اتصال به شبکه است",
  needsServer: "نیازمند روشن بودن سرور است",
  needsEdit: "نیازمند دسترسی ویرایش است",
  needsSyncedScript: "نیازمند متن همگام‌شده است",
  stopServer: "توقف سرور",
  startServer: "راه‌اندازی سرور",
  serverStopped:
    "سرور متوقف شد. پیش از بارگذاری دوبارهٔ این زبانه، آن را روشن کنید.",
  serverStarting: "در حال راه‌اندازی سرور…",
  serverFailed: "راه‌اندازی سرور انجام نشد. ترمینال را بررسی کنید.",
  demoUnreachable:
    "نمایش آزمایشی در حال اجرا نیست. دوباره make demo را اجرا کنید.",
  stopServerHint:
    "سرور را فوراً متوقف می‌کند. هیچ تغییر همگام‌شده‌ای از دست نمی‌رود و همهٔ پنجره‌ها خودکار دوباره وصل می‌شوند.",
  timings: "زمان‌سنجی‌ها",
  timingsHint: "زمان تایپ، صفحه‌بندی و همگام‌سازی زنده برای همین پنجره.",
  timingRows: [
    "کلید تا فریم",
    "زمان صفحه‌بندی",
    "رفت‌وبرگشت همگام‌سازی",
    "اندازهٔ سند",
  ],
  stats: (p50: number, p95: number, n: number): string =>
    `p50 ${p50.toFixed(1)} ms · p95 ${p95.toFixed(1)} ms · ${faCounted(n, "نمونه")}`,
  bytes: (kb: number): string =>
    `${kb < 10 ? kb.toFixed(1) : String(Math.round(kb))} KB`,
  nothingMeasured: "—",
  reset: "بازنشانی",
  resetHint: "بازنشانی فضاهای کار آزمایشی برای همه",
  resetTitle: "بازنشانی نمایش آزمایشی؟",
  resetAction: "بازنشانی نمایش آزمایشی",
  resetting: "در حال بازنشانی نمایش آزمایشی…",
  resettingBody:
    "فضاهای کار آزمایشی در حال بازنشانی‌اند. پس از پایان کار، این زبانه دوباره بارگذاری می‌شود.",
  resetBody:
    "بازنشانی نمایش آزمایشی روی همه اثر می‌گذارد. ممکن است کارهایی را که در نقش یکی از شخصیت‌های نمایش انجام داده‌اید از دست بدهید، از جمله ویرایش‌ها و فایل‌هایی که در حالت آفلاین وارد کرده‌اید. پیش از بازنشانی، از هرچه می‌خواهید نگه دارید خروجی بگیرید.",
  seedingFailed:
    "آماده‌سازی انجام نشد. برای امتحان دوباره، نمایش آزمایشی را بازنشانی کنید.",
  chooseStageHint:
    "شخصی را برای شروع انتخاب کنید — هر زمان خواستید زبانهٔ دومی باز کنید تا ادغام زندهٔ تغییرها را ببینید.",
  chooseStageHintDesktop:
    "شخصی را برای شروع انتخاب کنید — روی این دستگاه آفلاین کار می‌کند و هنگام اتصال همگام می‌شود.",
  proofLab: "کنترل‌های آزمایشی",
  proofLabSubtitle: "مرتب‌شده بر پایهٔ دامنهٔ اثر هر کنترل.",
  scopeWindow: "۰۱ · این پنجره",
  scopeWindowHint: "فقط همین زبانه",
  scopeScript: "۰۲ · این متن",
  scopeScriptHint: "فقط همین متن",
  scopeAll: "۰۳ · همهٔ پنجره‌ها",
  scopeAllHint: "مشترک",
  switchDesk: "تغییر کاربر",
  allPeople: "همهٔ افراد نمایش آزمایشی…",
  openSecondWindowHint:
    "مکان‌نماهای زنده و ادغام هم‌زمان تغییرها را در کنار هم ببینید.",
  popupBlocked:
    "برای باز شدن پنجرهٔ دوم اجازهٔ پنجرهٔ بازشو بدهید، یا در زبانهٔ تازه‌ای باز کنید.",
  live: "زنده",
  localLabel: "روی این دستگاه",
  reconnect: "اتصال دوباره",
  backToNormal: "عادی",
  connectionHeading: "اتصال این پنجره",
  offlineBanner: "آفلاین — تغییرها روی همین دستگاه ذخیره می‌مانند",
  slowBanner: "اتصال کند — تایپ روی همین دستگاه سریع می‌ماند",
  speedHeading: "زمان‌سنجی زنده",
  speedBudget: "سقف فریم: 16.6 ms",
  speedNote:
    "تایپ و صفحه‌بندی روی همین دستگاه انجام می‌شود و به سرور یا شبکه وابسته نیست.",
  pausedOffline: "در حالت آفلاین متوقف است",
  pausedServer: "در زمان توقف سرور متوقف است",
  openScriptPrompt: "یک متن باز کنید",
  hideDemoBar: "پنهان کردن نوار آزمایشی",
  showDemoBar: "نمایش نوار آزمایشی",
  writersRefused: "تغییر نویسندگان آزمایشی هم‌اکنون انجام نشد.",
  serverRefused: "دسترسی به نمایش آزمایشی هم‌اکنون ممکن نیست.",
  resetRefused: "دسترسی به نمایش آزمایشی برای بازنشانی ممکن نیست.",
  resettingAction: "در حال بازنشانی…",
  allWindowsNote: "بر همهٔ پنجره‌های باز و برنامهٔ دسکتاپ اثر می‌گذارد.",
  serverLive: "سرور روشن است",
  serverPaused: "سرور متوقف است",
  stop: "توقف",
  msShort: (ms: number): string => `${ms.toFixed(1)} ms`,
  trackProgress: (done: number, total: number): string =>
    `${faCount(done)} از ${faCount(total)} بررسی شد`,
  trackOverviewTitle: "نکات برجسته",
  trackOverviewBody:
    "صفحه‌ها همان‌گونه که چاپ می‌شوند، نویسندگان زنده، ارائه به اتاق، نگارش آفلاین، قفل شمارهٔ صفحه‌ها و جدول‌های پخش زنده.",
  trackScreenwriterTitle: "نگارش و خروجی",
  trackScreenwriterBody:
    "صفحه‌های مطابق چاپ، طرح کلی، تغییر نام شخصیت‌ها و خروجی PDF.",
  trackShowrunnerTitle: "سرپرست و اتاق نویسندگان",
  trackShowrunnerBody: "تخته، مکان‌نماهای زنده، دیدگاه‌ها و پنجرهٔ اتاق.",
  trackCoordinatorTitle: "تولید و قفل صفحه‌ها",
  trackCoordinatorBody:
    "قفل شمارهٔ صفحه‌ها، ویرایش صفحهٔ قفل‌شده، صدور صفحه‌های آبی و خروجی صفحات فیلم‌برداری.",
  trackBroadcastTitle: "پخش و اخبار",
  trackBroadcastBody:
    "زمان‌سنجی پخش زنده، نمایش روی پرامپتر، ارسال خبرها و کنترل پرامپتر.",
  trackGameTitle: "بازی‌ها و Ink",
  trackGameBody: "عنصرهای متن بازی، سطرها و داستان تعاملی Ink در کنار متن شما.",
  trackResilienceTitle: "آفلاین و متن‌های بلند",
  trackResilienceBody:
    "بازبینی آفلاین، توقف سرور، بیست نویسنده و یک کتاب بلند.",
  openInNewTab: "باز کردن در زبانهٔ جدید",
  continueTrack: (title: string): string => `گام بعدی در ${title}`,
});

export const FA_TOUR: UiWordTables["tour"] = Object.freeze({
  setItUp: "آماده‌سازی این گام",
  setItUpAgain: "آماده‌سازی دوباره",
  whatToCheck: "چه چیزی را بررسی کنید",
  nowPerson: (name: string): string =>
    `این زبانه اکنون با حساب ${iso(name)} باز است، یعنی کاربر تعیین‌شده برای این بخش از تور.`,
  setupFailed: "آماده‌سازی این گام انجام نشد.",
  setupUnreachable:
    "دسترسی به Manent ممکن نیست. سرور را روشن کنید و دوباره آماده کنید.",
  setupUsed:
    "این گام پیش‌تر در نمایش آزمایشی انجام شده است. برای تجربهٔ دوباره، نمایش آزمایشی را بازنشانی کنید.",
  setupPopupBlocked:
    "مرورگر جلوی باز شدن پنجرهٔ دوم را گرفت. پنجرهٔ بازشو را برای این نشانی مجاز کنید و دوباره آماده کنید.",
  setupSeeding: (workspace: string, done: number, total: number): string =>
    `${FA_LIBRARY.gettingReady(workspace, done, total)} به محض آماده شدن باز می‌شود.`,
  setupSeedingFailed: (workspace: string): string =>
    `آماده‌سازی ${iso(workspace)} انجام نشد. برای تلاش دوباره، نمایش آزمایشی را بازنشانی کنید.`,
  desktopOnly:
    "این بخش به برنامهٔ دسکتاپ نیاز دارد. make desktop را اجرا کنید و تور را آنجا باز کنید.",
  progressLabel: "پیشرفت تور",
  progress: (ticked: number, total: number): string =>
    total > 0 && ticked === total
      ? `همهٔ ${faCount(total)} گام کامل شد`
      : `${faCount(ticked)} از ${faCount(total)} انجام شد`,
  filterLabel: "نمایش",
  filterAll: "همه",
  filterHighlights: "نکات برجسته",
  filterRemaining: "باقی‌مانده",
  inProgress: "در جریان",
  continueAction: "ادامه",
  allParts: "همهٔ بخش‌ها",
  previous: "قبلی",
  next: "بعدی",
  markTicked: "نشانه‌گذاری به‌عنوان انجام‌شده",
  markTickedAndNext: "انجام شد و گام بعدی",
  ticked: "انجام شد",
  windows: (count: number): string => faCounted(count, "پنجره"),
  desktopApp: "برنامهٔ دسکتاپ",
  ofSteps: (at: number, total: number): string =>
    `${faCount(at)} از ${faCount(total)}`,
  tabBecomes: (name: string): string =>
    `این زبانه به ${iso(name)} تغییر می‌کند`,
  opensWindow: (name: string): string =>
    `${iso(name)} در پنجرهٔ دیگری باز می‌شود`,
  tabAndWindow: (name: string, other: string): string =>
    `این زبانه به ${iso(name)} تغییر می‌کند و ${iso(other)} در پنجرهٔ دیگری باز می‌شود`,
  inWindow: (name: string): string => `در پنجرهٔ ${iso(name)}`,
  openTour: "باز کردن تور راهنما",
  closeFloating: "بستن",
  allTickedTitle: "موردی باقی نمانده است",
  allTickedBody: "همهٔ بخش‌های تور راهنما را تجربه کرده‌اید.",
  showAll: "نمایش همه",
});
