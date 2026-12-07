// Native Persian (fa) UI catalogs: brand identity, studio themes UI, format palette labels and Studio Desk chooser.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, iso } from "./helpers.ts";

export const FA_BRAND: UiWordTables["brand"] = Object.freeze({
  name: "Manent",
  ligatureTail: "anent",
  motto: "Scripta manent",
  tagline: "هرجا بنویسید. هیچ‌چیز از دست ندهید.",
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
    "هر شخصی را انتخاب کنید. هر زمان می‌توانید تغییر دهید و هر زبانهٔ مرورگر می‌تواند کاربر جداگانه‌ای باشد.",
  chooseHintDesktop:
    "هر شخصی را انتخاب کنید. هر زمان می‌توانید تغییر دهید و نوشته‌هایتان روی همین دستگاه محفوظ می‌ماند.",
  chooseUnreachable:
    "دسترسی به Manent ممکن نیست. سرور را روشن کنید و دوباره انتخاب کنید.",
  chosen: "انتخاب‌شده",
  youName: "شما",
  personaTitle: (userId: string, fallback: string): string =>
    FA_PERSONA_TITLES[userId] ?? fallback,
  deskRegion: "میز کار",
  themeSwitchLabel: "حالت",
  languageSwitchLabel: "زبان",
  footerLabel: "دریافت Manent",
  footerDesktopTitle: "برنامهٔ دسکتاپ",
  footerDesktopBody: "Mac، Windows و Linux",
  footerPwaInstalled: "برنامهٔ نصب‌شده",
  footerPwaFallback: "آفلاین در همین مرورگر کار می‌کند",
  footerGithubTitle: "GitHub",
  footerGithubBody: "کد منبع و نسخه‌های عمومی",
  pillarsLabel: "درون Manent",
  pillars: [
    {
      title: "صفحه‌ها همان‌گونه که چاپ می‌شوند",
      body: "همهٔ قالب‌ها از یک چیدمان واحد برای نمایشگر، چاپ و PDF بهره می‌برند.",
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
  tourTip:
    "پس از ورود، تور راهنما را از پانل کناری باز کنید — یا زبانهٔ دومی با کاربر دیگر باز کنید تا مکان‌نماهای زنده را ببینید.",
  rundownRows: [
    { code: "01", label: "بخش خبری", time: "01:30" },
    { code: "02", label: "گزارش بندر", time: "02:15" },
    { code: "03", label: "پایان‌بندی استودیو", time: "00:45" },
  ],
  rundownTotal: "04:30",
  rundownBadge: "روی پرامپتر",
  blankOpening: "داخلی. میز استودیو - روز",
  cleanWorkspaceTitle: "شروع با فضای کار پاکیزه",
  cleanWorkspaceName: "فضای کار پاکیزه",
  cleanWorkspaceBodyWeb:
    "نوار نمایش آزمایشی و تور راهنما را کنار می‌گذارد — فضای کار خالی، ذخیره‌شده در همین مرورگر.",
  cleanWorkspaceBodyDesktop:
    "نوار نمایش آزمایشی و تور راهنما را کنار می‌گذارد — فضای کار خالی، ذخیره‌شده روی همین دستگاه.",
  cleanWorkspaceOpening: "در حال باز کردن فضای کار شما…",
  fallback: {
    deskTitle: "میز استودیو",
    revisionLabel: "پیش‌نویس سفید",
    workspaceSummary: "آماده برای باز کردن",
    craftLine:
      "این کاربر را انتخاب کنید تا کتابخانه باز شود و نوشتن را شروع کنید.",
    tags: ["ابتدا محلی", "همگام‌سازی فوری"],
    sheetPage: "1.",
    sheetHeading: "داخلی. میز استودیو - روز",
    sheetLine: "برگهٔ پاکیزه روی میز آماده است.",
    sheetSpeaker: "نویسنده",
    sheetDialogue: "هر واژه ابتدا روی همین دستگاه محفوظ می‌ماند.",
    sheetNote: "",
  },
  personas: {
    dana: {
      deskTitle: "اتاق نویسندگان · The Long Night",
      revisionLabel: "پیش‌نویس سفید",
      workspaceSummary: "اتاق نویسندگان · ۴۶ پروژه",
      craftLine:
        "تنظیم نقش‌های فضای کار، سبک‌های مشترک، دورهای بازبینی و فهرست پروژه‌های استودیو.",
      tags: ["مالک فضای کار", "تخته و طرح کلی", "دورهای بازبینی"],
      sheetPage: "14.",
      sheetHeading: "داخلی. اتاق نویسندگان - روز",
      sheetLine:
        "کارت‌ها روی تخته چیده شده‌اند. دو مکان‌نما هم‌زمان روی یک صفحه حرکت می‌کنند.",
      sheetSpeaker: "دانا",
      sheetDialogue:
        "گام بندر را نگه دار — چرخش داستان را برای پردهٔ دوم بگذار.",
      sheetNote: "",
    },
    sam: {
      deskTitle: "میز سام · فیلم، کتاب و نمایش",
      revisionLabel: "نسخهٔ کاری",
      workspaceSummary: "میز سام · اتاق نویسندگان",
      craftLine:
        "نگارش در فیلم، کتاب، پادکست، نمایش‌نامه و Ink همراه با جایگزین‌ها و نسخهٔ خصوصی.",
      tags: ["فیلم و کتاب", "جایگزین‌ها", "نسخهٔ خصوصی"],
      sheetPage: "1.",
      sheetHeading: "خارجی. بندر - سپیده‌دم",
      sheetLine: "مه دریا از روی شیشه‌های سنگی می‌گذرد. نور آرام فانوس.",
      sheetSpeaker: "سام",
      sheetDialogue: "پیش از آنکه نخستین نور به اسکله برسد، راه بیفت.",
      sheetNote: "ذخیره‌شده روی این دستگاه",
    },
    priya: {
      deskTitle: "The Long Night · صفحه‌های آبی",
      revisionLabel: "بازنگری آبی",
      workspaceSummary: "اتاق نویسندگان · ۴۶ پروژه",
      craftLine:
        "قفل صفحه‌ها و صحنه‌ها، صدور پیش‌نویس‌های بازنگری و خروجی PDF صفحات فیلم‌برداری.",
      tags: ["قفل صفحه‌ها", "رنگ‌های بازنگری", "صفحات فیلم‌برداری PDF"],
      sheetPage: "42A.",
      sheetHeading: "34A  داخلی. اتاق بندر - شب  34A",
      sheetLine: "باران سرد از روی شیشهٔ بیرونی سرازیر می‌شود.",
      sheetSpeaker: "پریا",
      sheetDialogue:
        "شمارهٔ صفحه‌ها قفل بماند — صفحه‌های آبی تا پنج دقیقهٔ دیگر صادر می‌شوند.",
      sheetNote: "*",
    },
    leo: {
      deskTitle: "اتاق نویسندگان · دور دیدگاه‌ها",
      revisionLabel: "مجاز به دیدگاه",
      workspaceSummary: "اتاق نویسندگان · ۶ پروژه",
      craftLine:
        "خواندن پیش‌نویس‌ها، ثبت دیدگاه در دورهای بازبینی و دنبال کردن جدول‌های پخش زنده به‌صورت فقط خواندنی.",
      tags: ["مجاز به دیدگاه", "دورهای بازبینی", "جدول پخش فقط خواندنی"],
      sheetPage: "28.",
      sheetHeading: "داخلی. اتاق - عصر",
      sheetLine: "باران بر شیشه می‌بارد. سکوتی آرام روی میز نشسته است.",
      sheetSpeaker: "لئو",
      sheetDialogue: "هیچ‌کس پس از پیش‌نویس آخر برگه را امضا نکرده است.",
      sheetNote: "چرخش تیز — این گام را زودتر در صحنهٔ ۶ بیاورید.",
    },
    ana: {
      deskTitle: "اخبار · بخش خبری عصر",
      revisionLabel: "جدول پخش زنده",
      workspaceSummary: "اتاق نویسندگان · اخبار",
      craftLine:
        "زمان‌سنجی جدول‌های پخش زندهٔ برنامه و اخبار، درج گرافیک و کنترل پرامپتر.",
      tags: ["جدول پخش زمان‌دار", "گرافیک", "پرامپتر"],
      sheetPage: "LIVE",
      sheetHeading: "بخش خبری عصر",
      sheetLine: "زمان‌سنجی زنده و ارسال فوری به پرامپتر.",
      sheetSpeaker: "آنا",
      sheetDialogue: "راس ساعت — سامانهٔ بارشی سراسر بندر را دربر می‌گیرد.",
      sheetNote: "04:30",
    },
    you: {
      deskTitle: "میز شما · صفحهٔ سفید",
      revisionLabel: "فضای کار خالی",
      workspaceSummary: "میز شما · خالی",
      craftLine:
        "متنی تازه آغاز کنید یا فایل FDX، Fountain، Word یا متن ساده را روی میزی آرام وارد کنید.",
      tags: ["فضای کار خالی", "ورودی فایل", "روی این دستگاه"],
      sheetPage: "1.",
      sheetHeading: "داخلی. میز استودیو - روز",
      sheetLine:
        "برگهٔ پاکیزه‌ای روی میز خودتان. هیچ‌چیز از این دستگاه خارج نمی‌شود.",
      sheetSpeaker: "",
      sheetDialogue: "",
      sheetNote: "",
    },
  },
});
