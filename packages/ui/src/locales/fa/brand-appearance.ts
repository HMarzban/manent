// Native Persian (fa) UI catalogs: brand identity, studio themes UI, format palette labels and Studio Desk chooser.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, iso } from "./helpers.ts";

export const FA_BRAND: UiWordTables["brand"] = Object.freeze({
  name: "Manent",
  ligatureTail: "anent",
  motto: "Scripta manent",
  tagline: "آفلاین بنویسید. PDF به اشتراک بگذارید.",
});

export const FA_STUDIO_CATEGORY_LABELS: UiWordTables["studioCategoryLabels"] =
  Object.freeze({
    all: "همه",
    film: "فیلم",
    tv: "تلویزیون و برنامه",
    news: "اخبار",
    books: "کتاب",
    stage: "نمایش‌نامه",
    podcast: "پادکست",
    games: "بازی",
  });

export const FA_FORMAT_PALETTE_LABELS: UiWordTables["formatPaletteLabels"] =
  Object.freeze({
    screenplay: "فیلم‌نامه",
    multicam: "چنددوربینه",
    stage: "نمایش‌نامه",
    manuscript: "دست‌نویس",
    animation: "انیمیشن",
    variety: "برنامهٔ ترکیبی و پادکست",
    game: "متن بازی",
    ink: "Ink",
    show: "جدول پخش برنامه",
    news: "جدول پخش اخبار",
  });

export const FA_APPEARANCE_STUDIO: UiWordTables["appearanceStudio"] =
  Object.freeze({
    schemeHeading: "حالت",
    schemeLead: "انتخاب کنید Manent چگونه روی میز کار شما بنشیند.",
    darkMode: "تاریک",
    lightMode: "روشن",
    followSystem: "پیروی از سیستم",
    manualScheme: (label: string): string => `دستی (${label})`,
    whitePageLabel: "صفحهٔ سفید در حالت تاریک",
    whitePageLead: "برگهٔ روزروشن روی میز تاریک.",
    whitePageLightHint: "در حالت تاریک اعمال می‌شود.",
    gemsLabel: "نشان‌های پنهان پوسته",
    gemsLead: "نشان‌های کلکسیونی آرام و زمزمه‌های ادبی هر ژانر.",
    paletteHeading: "پوستهٔ برنامه",
    paletteLead:
      "تنظیم‌شده برای نشست‌های طولانی نگارش: سطوح کم‌خیرگی، کنتراست یکنواخت و تیرگی‌های ملایم.",
    filterLabel: "فیلتر پوسته‌ها بر پایهٔ دسته",
    proofHeading: "صحنهٔ ۱۴",
    proofSelected: "انتخاب‌شده",
    proofComment: "دیدگاه",
    proofAdded: "افزوده‌شده",
    proofRemoved: "حذف‌شده",
    autoFormatLabel: "هماهنگی با قالب هر پروژه",
    autoFormatLead:
      "پوسته را به‌طور خودکار متناسب با نوع متنی که باز می‌کنید تغییر می‌دهد.",
    formatMapHeading: "پوسته برای هر قالب",
    projectOverridesHeading: "پوسته‌های شخصی پروژه",
    projectOverridesNote:
      "فقط برای شما — همکاران پوستهٔ انتخابی خود را حفظ می‌کنند.",
    projectOverridesEmpty:
      "همهٔ پروژه‌ها هم‌اکنون از پوستهٔ قالب خود پیروی می‌کنند.",
    matchFormatAction: "هماهنگ با قالب",
    iconCreditsHeading: "حقوق آیکون‌ها",
    iconCreditsLead:
      "نشان‌های پنهان پوسته از game-icons.net با پروانهٔ CC BY 3.0.",
    iconCreditsToggle: "نمایش حقوق آیکون‌ها",
    paginationGuarantee:
      "پوسته‌ها تنها رنگ‌ها و نشان‌های ظریف را تغییر می‌دهند؛ محل شکستن سطرها، حاشیه‌ها و تعداد صفحه‌ها در همهٔ پوسته‌ها یکسان می‌ماند و چاپ همیشه روی کاغذ سفید آرشیوی انجام می‌شود.",
    newProjectThemeHint: (themeName: string): string => `پوسته: ${themeName}`,
    gemTrigger: (themeName: string): string => `نشان پنهان پوستهٔ ${themeName}`,
    gemReplay: "پخش دوباره",
    gemOpenAppearance: "تغییر پوسته",
    gemApplyTheme: "اعمال پوسته",
    gemPrevious: "پوستهٔ قبلی",
    gemNext: "پوستهٔ بعدی",
    gemSoundOn: "صدا روشن",
    gemSoundOff: "صدا خاموش",
    gemKeptCount: (kept: number, total: number): string =>
      kept >= total
        ? `هر ${faCount(total)} نشان گردآوری شد`
        : `${faCount(kept)} از ${faCount(total)} گردآوری‌شده`,
    gemClose: "بستن",
    gemEdition: (index: number, total: number): string =>
      `\u2066${String(index).padStart(2, "0")} / ${String(total).padStart(2, "0")}\u2069`,
    gemCredit: (author: string): string => `${iso(author)} · CC BY 3.0`,
  });

const FA_PERSONA_TITLES: Readonly<Record<string, string>> = Object.freeze({
  dana: "سرپرست نویسندگان، مالک فضای کار",
  sam: "نویسندهٔ ثابت، ویراستار",
  priya: "هماهنگ‌کنندهٔ متن، ویراستار با مجوز تولید",
  leo: "مدیر اجرایی، خواننده و دیدگاه‌گذار",
  ana: "تهیه‌کنندهٔ خبر، ویراستار جدول‌های پخش",
  you: "کاربر تازه با فضای کار خالی",
});

export const FA_CHOOSE: UiWordTables["choose"] = Object.freeze({
  chooseTitle: "هویت خود را انتخاب کنید",
  chooseHintWeb:
    "در این مرورگر بنویسید، تور را ببینید یا یک شخصیت آزمایشی انتخاب کنید. هر زبانه می‌تواند شخصیت جداگانه‌ای داشته باشد.",
  chooseHintDesktop:
    "روی این دستگاه بنویسید، تور را ببینید یا یک شخصیت آزمایشی انتخاب کنید. هر زمان خواستید شخصیت را تغییر دهید.",
  chooseUnreachable:
    "دسترسی به Manent ممکن نیست. سرور را روشن کنید و دوباره انتخاب کنید.",
  chosen: "انتخاب‌شده",
  youName: "شما",
  personaTitle: (userId: string, fallback: string): string =>
    FA_PERSONA_TITLES[userId] ?? fallback,
  deskRegion: "میز کار",
  themeSwitchLabel: "حالت",
  languageSwitchLabel: "زبان",
  stepLanguageLabel: "زبان",
  stepPersonLabel: "شخصی را انتخاب کنید",
  studioSeedSummary: (studio: string, count: number): string =>
    `${iso(studio)} · ${faCounted(count, "پروژه")}`,
  footerLabel: "دریافت Manent",
  footerDesktopTitle: "برنامهٔ دسکتاپ",
  footerDesktopBody: "Mac، Windows و Linux",
  footerPwaInstalled: "برنامهٔ نصب‌شده",
  footerPwaFallback: "آفلاین در همین مرورگر کار می‌کند",
  footerGithubTitle: "GitHub",
  footerGithubBody: "کد منبع و نسخه‌های عمومی",
  pillarsLabel: "درون Manent",
  studioSpecs: ["۸ قالب", "۵ زبان", "۳ تقویم", "۲۴ پوسته"],
  pillars: [
    {
      title: "صفحه‌ها همان‌گونه که چاپ می‌شوند",
      body: "چاپ PDF برای متن‌های چپ‌به‌راست است. برای کتاب فارسی از Word یا EPUB استفاده کنید.",
    },
    {
      title: "ابتدا محلی، همگام‌سازی فوری",
      body: "هر تغییر ابتدا روی همین دستگاه ذخیره می‌شود و در پنجره‌های باز همگام می‌گردد.",
    },
    {
      title: "ساخته‌شده برای اتاق نویسندگان",
      body: "قفل صفحه‌ها، رنگ‌های بازنگری، سابقهٔ کامل، جدول‌های پخش و پرامپتر.",
    },
  ],
  pillarsDesktop: [
    {
      title: "صفحه‌ها همان‌گونه که چاپ می‌شوند",
      body: "چاپ PDF برای متن‌های چپ‌به‌راست است. برای کتاب فارسی از Word یا EPUB استفاده کنید.",
    },
    {
      title: "ابتدا محلی، همگام‌سازی فوری",
      body: "هر تغییر ابتدا روی همین دستگاه ذخیره می‌شود و هنگام اتصال سرور همگام می‌گردد.",
    },
    {
      title: "ساخته‌شده برای اتاق نویسندگان",
      body: "قفل صفحه‌ها، رنگ‌های بازنگری، سابقهٔ کامل، جدول‌های پخش و پرامپتر.",
    },
  ],
  tourTip:
    "پس از ورود، تور راهنما را از پانل کناری باز کنید یا زبانهٔ دومی با کاربر دیگر باز کنید تا مکان‌نماهای زنده را ببینید.",
  tourTipDesktop:
    "پس از ورود، تور راهنما را از پانل کناری باز کنید یا Manent را در مرورگر باز کنید تا مکان‌نماهای زنده را کنار هم ببینید.",
  rundownRows: [
    { code: "۰۱", label: "سرخط خبرهای شامگاهی", time: "01:30" },
    { code: "۰۲", label: "گزارش زنده از تئاتر شهر", time: "02:15" },
    { code: "۰۳", label: "هواشناسی و پایان‌بندی", time: "00:45" },
  ],
  rundownTotal: "04:30",
  rundownBadge: "روی پرامپتر",
  blankOpening: "داخلی. میز استودیو - روز",
  cleanWorkspaceTitle: "شروع با فضای کار پاکیزه",
  cleanWorkspaceName: "فضای کار پاکیزه",
  cleanWorkspaceBodyWeb:
    "نوار نمایش آزمایشی و تور راهنما را کنار می‌گذارد؛ فضای کار خالی، ذخیره‌شده در همین مرورگر.",
  cleanWorkspaceBodyDesktop:
    "نوار نمایش آزمایشی و تور راهنما را کنار می‌گذارد؛ فضای کار خالی، ذخیره‌شده روی همین دستگاه.",
  cleanWorkspaceOpening: "در حال باز کردن فضای کار شما…",
  cleanSpotlightWeb: {
    deskTitle: "میز شما · فضای کار پاکیزه",
    revisionLabel: "فضای کار خالی",
    workspaceSummary: "خالی · بدون نوار آزمایشی و تور",
    craftLine:
      "میزی آرام بدون نوار آزمایشی، تور راهنما و متن‌های نمونه. هر زمان خواستید می‌توانید آن‌ها را در ترجیحات دوباره روشن کنید.",
    tags: ["بدون نوار آزمایشی", "بدون تور", "در این مرورگر"],
    sheetPage: "۱.",
    sheetHeading: "داخلی. میز استودیو - روز",
    sheetLine: "برگهٔ پاکیزه‌ای روی میز خودتان، ذخیره‌شده در همین مرورگر.",
    sheetSpeaker: "",
    sheetDialogue: "",
    sheetNote: "",
  },
  cleanSpotlightDesktop: {
    deskTitle: "میز شما · فضای کار پاکیزه",
    revisionLabel: "فضای کار خالی",
    workspaceSummary: "خالی · بدون نوار آزمایشی و تور",
    craftLine:
      "میزی آرام بدون نوار آزمایشی، تور راهنما و متن‌های نمونه. هر زمان خواستید می‌توانید آن‌ها را در ترجیحات دوباره روشن کنید.",
    tags: ["بدون نوار آزمایشی", "بدون تور", "روی این دستگاه"],
    sheetPage: "۱.",
    sheetHeading: "داخلی. میز استودیو - روز",
    sheetLine:
      "برگهٔ پاکیزه‌ای روی میز خودتان. هیچ‌چیز از این دستگاه خارج نمی‌شود.",
    sheetSpeaker: "",
    sheetDialogue: "",
    sheetNote: "",
  },
  fallback: {
    deskTitle: "میز استودیو",
    revisionLabel: "پیش‌نویس سفید",
    workspaceSummary: "آماده برای باز کردن",
    craftLine:
      "این کاربر را انتخاب کنید تا کتابخانه باز شود و نوشتن را شروع کنید.",
    tags: ["ابتدا محلی", "همگام‌سازی فوری"],
    sheetPage: "۱.",
    sheetHeading: "داخلی. میز استودیو - روز",
    sheetLine: "برگهٔ پاکیزه روی میز آماده است.",
    sheetSpeaker: "نویسنده",
    sheetDialogue: "هر واژه ابتدا روی همین دستگاه محفوظ می‌ماند.",
    sheetNote: "",
  },
  personas: {
    dana: {
      deskTitle: "استودیو نگارش · بادگیرهای یزد",
      revisionLabel: "پیش‌نویس سفید",
      workspaceSummary: "استودیو نگارش · ۵ پروژه",
      craftLine:
        "تنظیم نقش‌های فضای کار، سبک‌های مشترک، دورهای بازبینی و فهرست پروژه‌های استودیو.",
      tags: ["مالک فضای کار", "تخته و طرح کلی", "دورهای بازبینی"],
      sheetPage: "۱۴.",
      sheetHeading: "داخلی. کارگاه سفالگری، یزد - روز",
      sheetLine: "نور آفتاب از پنجرهٔ مشبک روی میز چوبی می‌افتد.",
      sheetSpeaker: "دانا",
      sheetDialogue:
        "ریتم این صحنه را نگه دار؛ چرخش داستان بماند برای پردهٔ دوم.",
      sheetNote: "",
    },
    sam: {
      deskTitle: "استودیو نگارش · فصل‌های گم‌شده",
      revisionLabel: "نسخهٔ کاری",
      workspaceSummary: "استودیو نگارش · ۵ پروژه",
      craftLine:
        "نگارش در فیلم، کتاب، پادکست، نمایش‌نامه و Ink همراه با جایگزین‌ها و نسخهٔ خصوصی.",
      tags: ["فیلم و کتاب", "جایگزین‌ها", "نسخهٔ خصوصی"],
      sheetPage: "۱.",
      sheetHeading: "خارجی. حیاط خانهٔ قدیمی، شیراز - سپیده‌دم",
      sheetLine: "بوی بهارنارنج در هوای خنک حیاط می‌پیچد.",
      sheetSpeaker: "سهراب",
      sheetDialogue: "دفترچه را پیش از طلوع آفتاب از زیر پله بردار.",
      sheetNote: "ذخیره‌شده روی این دستگاه",
    },
    priya: {
      deskTitle: "کوچهٔ باران‌زده · صفحه‌های آبی",
      revisionLabel: "بازنگری آبی",
      workspaceSummary: "استودیو نگارش · ۵ پروژه",
      craftLine:
        "قفل صفحه‌ها و صحنه‌ها، صدور پیش‌نویس‌های بازنگری و خروجی PDF صفحات فیلم‌برداری.",
      tags: ["قفل صفحه‌ها", "رنگ‌های بازنگری", "صفحات فیلم‌برداری PDF"],
      sheetPage: "۴۲الف.",
      sheetHeading: "۳۴الف  داخلی. ایستگاه راه‌آهن - شب  ۳۴الف",
      sheetLine: "باران تند روی شیشهٔ سالن انتظار می‌کوبد.",
      sheetSpeaker: "پریا",
      sheetDialogue:
        "قفل صفحه‌ها را نگه دارید؛ صفحه‌های آبی تا پنج دقیقهٔ دیگر صادر می‌شود.",
      sheetNote: "*",
    },
    leo: {
      deskTitle: "استودیو نگارش · دور دیدگاه‌ها",
      revisionLabel: "مجاز به دیدگاه",
      workspaceSummary: "استودیو نگارش · ۵ پروژه",
      craftLine:
        "خواندن پیش‌نویس‌ها، ثبت دیدگاه در دورهای بازبینی و دنبال کردن جدول‌های پخش زنده به‌صورت فقط خواندنی.",
      tags: ["مجاز به دیدگاه", "دورهای بازبینی", "جدول پخش فقط خواندنی"],
      sheetPage: "۲۸.",
      sheetHeading: "داخلی. کتاب‌فروشی قدیمی، تهران - عصر",
      sheetLine: "باران روی شیشه می‌نشیند و سکوت اتاق را پر می‌کند.",
      sheetSpeaker: "لئو",
      sheetDialogue: "هیچ‌کس پس از پیش‌نویس آخر برگه را امضا نکرده است.",
      sheetNote: "چرخش دقیق: این لحظه را زودتر در صحنهٔ ۶ بیاورید.",
    },
    ana: {
      deskTitle: "بخش خبری شامگاهی",
      revisionLabel: "جدول پخش زنده",
      workspaceSummary: "استودیو نگارش · اخبار",
      craftLine:
        "زمان‌سنجی جدول‌های پخش زندهٔ برنامه و اخبار، درج گرافیک و کنترل پرامپتر.",
      tags: ["جدول پخش زمان‌دار", "گرافیک", "پرامپتر"],
      sheetPage: "زنده",
      sheetHeading: "بخش خبری شامگاهی",
      sheetLine: "زمان‌سنجی زنده و ارسال مستقیم به پرامپتر.",
      sheetSpeaker: "آنا",
      sheetDialogue:
        "درود و شب خوش؛ با گزارش ویژهٔ هواشناسی و فناوری آغاز می‌کنیم.",
      sheetNote: "04:30",
    },
    you: {
      deskTitle: "میز شما · صفحهٔ سفید",
      revisionLabel: "فضای کار خالی",
      workspaceSummary: "میز شما · خالی",
      craftLine:
        "متنی تازه آغاز کنید یا فایل FDX، Fountain، Word یا متن ساده را روی میزی آرام وارد کنید.",
      tags: ["فضای کار خالی", "وارد کردن فایل", "روی این دستگاه"],
      sheetPage: "۱.",
      sheetHeading: "داخلی. میز استودیو - روز",
      sheetLine:
        "برگهٔ پاکیزه‌ای روی میز خودتان. هیچ‌چیز از این دستگاه خارج نمی‌شود.",
      sheetSpeaker: "",
      sheetDialogue: "",
      sheetNote: "",
    },
  },
});
