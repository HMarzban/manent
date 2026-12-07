// Native Persian (fa) UI catalogs: editor elements/placeholders/export/print, header/footer, layout settings and graphics.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, iso, q } from "./helpers.ts";

export const FA_EDITOR: UiWordTables["editor"] = Object.freeze({
  elements: {
    scene_heading: "عنوان صحنه",
    action: "توضیح صحنه",
    character: "شخصیت",
    parenthetical: "توضیح اجرا",
    dialogue: "دیالوگ",
    transition: "گذار",
    shot: "نما",
    general: "متن آزاد",
    slug: "بند",
    bracket: "دستور فنی",
    emote: "واکنش",
    camera: "دوربین",
    engine: "دستور موتور",
    chapter: "فصل",
    subheading: "زیرعنوان",
    epigraph: "سرلوحه",
    body: "متن اصلی",
    quote: "نقل‌قول",
    break: "جداکننده",
    group: "سرفصل",
    page_break: "صفحه‌شکن",
    ink_line: "سطر Ink",
  },
  actBreaks: {
    new_act: "پردهٔ جدید",
    end_of_act: "پایان پرده",
    teaser: "تیزر",
    tag: "صحنهٔ پایانی",
  },
  stagePlay: { scene_heading: "صحنه", action: "توضیح نمایشی" },
  podcast: { slug: "آیتم", bracket: "فرمان صوتی" },
  placeholders: {
    scene_heading: "عنوان صحنه — داخلی. یا خارجی. (یا INT. / EXT.) بنویسید",
    action: "توضیح صحنه · کلید Tab برای شخصیت",
    character: "شخصیت — نامی بنویسید",
    parenthetical: "توضیح اجرا — شیوهٔ بیان سطر",
    dialogue: "دیالوگ — آنچه شخصیت می‌گوید",
    transition: "گذار — مثلاً: برش به:",
    shot: "نما — مثلاً: نمای بسته از",
    general: "متن آزاد — متن بدون چیدمان ویژه",
    group: "سرفصل — نامی برای گروهی از صحنه‌ها؛ چاپ نمی‌شود",
    slug: "بند — این بخش از برنامه را نام‌گذاری کنید",
    bracket: "دستور فنی — راهنمای پخش؛ T=0:30 زمان آن را تنظیم می‌کند",
    emote: "واکنش — حالت و واکنش شخصیت",
    camera: "دوربین — حرکت و زاویهٔ دوربین",
    engine: "دستور موتور — فرمانی برای موتور بازی",
    chapter: "فصل — عنوان فصل",
    subheading: "زیرعنوان — بخشی در درون فصل",
    epigraph: "سرلوحه — نقل‌قول آغازین",
    body: "متن اصلی — متن فصل",
    quote: "نقل‌قول — قطعه‌ای جداشده از متن اصلی",
    break: "جداکننده — مکثی میان صحنه‌های یک فصل",
    ink_line: "سطر Ink — متن داستان؛ * گزینه و === گره می‌سازد",
  },
  actBreakPlaceholders: {
    new_act: "پردهٔ جدید — مثلاً: پردهٔ دوم",
    end_of_act: "پایان پرده — مثلاً: پایان پردهٔ اول",
    teaser: "تیزر — صحنه‌های پیش از پردهٔ اول",
    tag: "صحنهٔ پایانی — صحنهٔ پس از آخرین پرده",
  },
  stagePlayPlaceholders: {
    scene_heading: "صحنه — شماره و مکان رخداد",
    action: "توضیح نمایشی · کلید Tab برای شخصیت",
  },
  podcastPlaceholders: {
    slug: "آیتم — این بخش از قسمت را نام‌گذاری کنید",
    bracket:
      "فرمان صوتی — موسیقی، صدا یا راهنما؛ T=0:30 زمان آن را تنظیم می‌کند",
  },
  gameGeneralPlaceholder:
    "متن آزاد — متن، یا * برای گزینه و - برای نقطهٔ تلاقی",
  picker: "عنصر",
  titlePage: {
    title: "عنوان",
    credit: "نویسندگی",
    authors: "نویسندگان",
    source: "منبع",
    contact: "راه‌های تماس",
    draft: "پیش‌نویس",
    cast: "فهرست شخصیت‌ها",
    setting: "زمان و مکان",
    summary: "خلاصه",
  },
  bookMatter: {
    subtitle: "زیرعنوان کتاب",
    isbn: "ISBN",
    copyright: "حق نشر",
    dedication: "تقدیم‌نامه",
    acknowledgments: "سپاس‌گزاری",
    aboutAuthor: "دربارهٔ نویسنده",
    addCover: "افزودن تصویر جلد",
    replaceCover: "جایگزینی جلد",
    removeCover: "حذف جلد",
    addMatter: (label: string): string => `+ ${label}`,
  },
  elementButton: (label: string): string => `عنصر: ${label}`,
  reasons: {
    needsTwoSpeeches: "نیازمند دست‌کم دو دیالوگ است",
    notInFormat: (format: string): string => `بخشی از قالب ${format} نیست`,
    readOnly: "در صفحهٔ فقط خواندنی در دسترس نیست",
  },
  offFontNote:
    "خارج از قلم متن — ممکن است محل صفحه‌شکن‌ها در نزدیکی این بخش متفاوت باشد و به‌درستی چاپ نشود.",
  pageStart: (label: string): string => `صفحهٔ ${iso(label)}`,
  personArrived: (name: string): string => `${iso(name)} پیوست`,
  personLeft: (name: string): string => `${iso(name)} خارج شد`,
  pastComfortLimit: (title: string): string =>
    `طول ${q(title)} از محدودهٔ راحت این دستگاه بیشتر است و ممکن است تایپ کند شود.`,
  splitIntoParts: "تقسیم به چند بخش",
  layout: {
    group: "چیدمان",
    alignment: "تراز",
    indent: "تورفتگی",
    width: "عرض",
    spaceBefore: "فاصله پیش از بند",
    left: "چپ",
    centre: "وسط",
    right: "راست",
    inches: (n: string): string => `${iso(n)} اینچ`,
    lines: (n: number): string => faCounted(n, "سطر"),
  },
  send: {
    exportTitle: (files: number): string => `خروجی ${faCounted(files, "فایل")}`,
    printTitle: (pages: number): string => `چاپ ${faCounted(pages, "صفحه")}`,
    print: "چاپ",
    exporting: (files: number): string =>
      `در حال خروجی گرفتن از ${faCounted(files, "فایل")}…`,
    preparing: (pages: number): string =>
      `در حال آماده‌سازی ${faCounted(pages, "صفحه")}…`,
    wholeScript: "کل متن",
    wholeBook: "کل کتاب",
    viewSingle: "تک‌صفحه‌ای",
    viewSpread: "دوصفحه‌ای",
    pagesView: "نمای صفحه‌ها",
    cleanPdf: "فایل PDF پاکیزه",
    morePages: (n: number): string => `… و ${faCount(n)} مورد دیگر`,
    outsideFont: (count: number, characters: string): string =>
      count === 1
        ? `نویسهٔ ${iso(characters)} خارج از قلم متن است و به‌شکل مربع چاپ می‌شود`
        : `نویسه‌های ${iso(characters)} خارج از قلم متن هستند و به‌شکل مربع چاپ می‌شوند`,
    exportFailed: (title: string): string =>
      `خروجی گرفتن از ${q(title)} انجام نشد. دوباره امتحان کنید.`,
    printFailed: (title: string): string =>
      `آماده‌سازی ${q(title)} برای چاپ انجام نشد. دوباره امتحان کنید.`,
    exported: (title: string): string => `از ${q(title)} خروجی گرفته شد.`,
    progress: (page: number, pages: number): string =>
      `صفحهٔ ${faCount(page)} از ${faCount(pages)}`,
  },
  zoom: {
    fitWidth: "هم‌عرض صفحه",
    percent: (n: number): string => `${faCount(n)}٪`,
    announce: (label: string): string => `بزرگ‌نمایی: ${label}`,
  },
});

export const FA_HEADER_FOOTER: UiWordTables["headerFooter"] = Object.freeze({
  headerPresets: Object.freeze({
    page_number: "شمارهٔ صفحه",
    title_and_page_number: "عنوان و شمارهٔ صفحه",
    book_and_chapter: "کتاب و فصل",
    none: "هیچ",
    custom: "سفارشی",
  }),
  footerPresets: Object.freeze({
    none: "هیچ",
    title: "عنوان",
    draft_name_and_date: "نام پیش‌نویس و تاریخ",
    custom: "سفارشی",
  }),
  slots: Object.freeze({
    left: "چپ",
    center: "وسط",
    right: "راست",
  }),
  slotKinds: Object.freeze({
    none: "هیچ",
    page_number: "شمارهٔ صفحه",
    page_of_total: "صفحه از کل",
    date: "تاریخ",
    title: "عنوان",
    section: "سرفصل",
    duration: "زمان اجرا",
    revision_label: "نام پیش‌نویس",
    verso_title_recto_chapter: "عنوان کتاب و فصل",
    custom: "متن سفارشی",
  }),
  slotTextField: "متن این بخش",
  firstPage: "روی صفحهٔ اول نیز باشد",
  chapterOpeningPages: "روی صفحه‌های آغاز فصل نیز باشد",
  rule: "با خط جداکننده",
  headerRuleLine: "خطی نازک زیر سرصفحه.",
  footerRuleLine: "خطی نازک بالای پاصفحه.",
});

export const FA_LAYOUT_SETTINGS: UiWordTables["layoutSettings"] = Object.freeze(
  {
    formatFigure: (lines: number): string =>
      `${faCount(lines)} (مقدار استاندارد قالب)`,
    theFormatsFigure: "مقدار استاندارد قالب",
    paperHoldsAtMost: (paper: string, max: number): string =>
      `کاغذ ${iso(paper)} حداکثر ${faCounted(max, "سطر")} جا می‌گیرد؛ بنابراین صفحه‌ها از ${faCount(max)} استفاده می‌کنند.`,
    linesRangeError: (max: number): string =>
      `تعداد سطر در صفحه عددی صحیح بین ۱۰ تا ${faCount(max)} است.`,
    lockedSceneNumbersNote:
      "شمارهٔ صفحه‌ها قفل است؛ بنابراین شمارهٔ صحنه‌ها همیشه دیده می‌شود و گزینهٔ «هیچ» به‌صورت چپ و راست نمایش داده می‌شود.",
    multicamSceneNumbersNote:
      "متن چنددوربینه حروف صحنه‌ها را در هر دو سمت نمایش می‌دهد.",
    engineLine: (version: number): string => `موتور چیدمان ${faCount(version)}`,
    engineAvailable: (version: number, before: number, after: number): string =>
      `موتور چیدمان ${faCount(version)} در دسترس است · از ${faCount(before)} به ${faCount(after)} صفحه`,
    engineCounting: (version: number): string =>
      `موتور چیدمان ${faCount(version)} در دسترس است · در حال شمارش صفحه‌ها…`,
    updateEngine: "به‌روزرسانی موتور چیدمان",
    updateRefused: "به‌روزرسانی موتور چیدمان انجام نشد. دوباره امتحان کنید.",
    sceneNumbersNow: (valueLabel: string): string =>
      `شمارهٔ صحنه‌ها اکنون ${valueLabel} است.`,
    directionReflowNote:
      "متن راست‌به‌چپ در نمای پیوسته نمایش داده می‌شود تا اتصال حروف فارسی و عربی دقیق بماند.",
    switchToReflowView: "رفتن به نمای پیوسته",
    undo: "واگرد",
  },
);

export const FA_GRAPHICS: UiWordTables["graphics"] = Object.freeze({
  graphic: "گرافیک",
  kinds: Object.freeze({
    image: "تصویر",
    lower_third: "نوار زیرنویس",
    ots: "قاب شانه‌ای",
    full_screen: "تمام‌صفحه",
  }),
  commands: Object.freeze({
    insertImage: "درج تصویر",
    insertLowerThird: "درج نوار زیرنویس",
    insertOts: "درج قاب شانه‌ای",
    insertFullScreen: "درج تمام‌صفحه",
  }),
  chooseImage: "انتخاب تصویر…",
  replaceImage: "جایگزینی تصویر…",
  removeImage: "حذف تصویر",
  height: "ارتفاع",
  kindLabel: "نوع",
  decreaseHeight: "کاهش ارتفاع",
  increaseHeight: "افزایش ارتفاع",
  lines: (n: number): string => faCounted(n, "سطر"),
  cueTag: "برچسب فرمان",
  figureLabel: "برچسب نگاره",
  description: "توضیح تصویر",
  cueTagPlaceholder: "اختیاری، مثلاً: فرمان ۱",
  figureLabelPlaceholder: "اختیاری، مثلاً: نگارهٔ ۱",
  descriptionPlaceholder: "تصویر را برای خوانندگان و صفحه‌خوان‌ها توصیف کنید",
  notOnDevice: "هنوز روی این دستگاه نیست",
  tryAgain: "دوباره امتحان کنید",
  refusals: Object.freeze({
    tooLarge:
      "درج تصویر انجام نشد: حجم آن بیش از 5 MB است. فایل PNG، JPEG یا WebP کوچک‌تری انتخاب کنید.",
    unsupportedType:
      "درج تصویر انجام نشد: از فایل PNG، JPEG یا WebP استفاده کنید.",
    dimensionsExceeded:
      "درج تصویر انجام نشد: عرض یا ارتفاع آن بیش از 4,096 px است. اندازهٔ آن را کوچک کنید و دوباره امتحان کنید.",
    quotaExceeded:
      "درج تصویر انجام نشد: این پروژه به سقف 200 MB تصویر رسیده است.",
  }),
});
