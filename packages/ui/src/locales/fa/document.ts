// Native Persian (fa) UI catalogs: document frame, menus, readout, selection, focus mode and beside pane.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faBranched, faCount, faCounted, iso } from "./helpers.ts";

function scenesEmpty(
  format: string,
  kind:
    | "film"
    | "series"
    | "show"
    | "news"
    | "podcast"
    | "book"
    | "game"
    | "stage_play"
    | null,
  pickerKey: string,
): string {
  const key = iso(pickerKey);
  if (format === "stage_play") {
    return `صحنه‌ها هنگام نوشتن اینجا ظاهر می‌شوند. برای افزودن صحنه ${key} و سپس 1 بزنید.`;
  }
  if (format === "variety" && kind === "podcast") {
    return `آیتم‌ها هنگام نوشتن اینجا ظاهر می‌شوند. برای افزودن آیتم ${key} و سپس 1 بزنید.`;
  }
  if (format === "variety") {
    return `بندها هنگام نوشتن اینجا ظاهر می‌شوند. برای افزودن بند ${key} و سپس 1 بزنید.`;
  }
  if (format === "manuscript") {
    return `فصل‌ها هنگام نوشتن اینجا ظاهر می‌شوند. برای افزودن فصل ${key} و سپس 1 بزنید.`;
  }
  if (format === "ink") {
    return "گره‌ها هنگام نوشتن اینجا ظاهر می‌شوند. در سطر تازه === و سپس نام گره را بنویسید.";
  }
  return "صحنه‌ها هنگام نوشتن اینجا ظاهر می‌شوند. در سطر تازه INT. یا EXT. بنویسید.";
}

function leftTab(format: string): string {
  if (format === "manuscript") return "فصل‌ها";
  if (format === "ink") return "گره‌ها";
  return "صحنه‌ها";
}

export const FA_DOCUMENT: UiWordTables["document"] = Object.freeze({
  back: "کتابخانه",
  opening: "در حال باز کردن…",
  leftPanel: "پانل کناری اول",
  sidePanel: "پانل کناری",
  closeLeftPanel: "بستن پانل کناری اول",
  closeSidePanel: "بستن پانل کناری",
  closeBeside: (title: string): string => `بستن ${iso(title)}`,
  resizeLeftPanel: "تغییر عرض پانل کناری اول",
  resizeSidePanel: "تغییر عرض پانل کناری",
  dismiss: "بستن",
  rowMenuName: (title: string): string => `${iso(title)} — منوی ردیف`,
  leftTab,
  detailsTab: "جزئیات",
  tourTab: "تور راهنما",
  scenesEmpty,
  panelProblem: "ساخت این فهرست انجام نشد. متن شما بدون تغییر مانده است.",
  reloadPanel: "بارگذاری دوبارهٔ پانل",
  noAccess: "دیگر به این سند دسترسی ندارید",
  viewMenu: "نمایش",
  titleMenu: (title: string): string => title,
  commandsButton: "فرمان‌ها",
  scriptScope: "متن",
  bookScope: "کتاب",
  selectionScope: "بخش انتخاب‌شده",
  sceneScope: "صحنه",
  chapterScope: "فصل",
  chapterTarget: "هدف کلمه",
  chapterTargetPlaceholder: "بدون هدف",
  chapterWordsOf: (words: number, target: number): string =>
    `${faCount(words)} از ${faCount(target)} کلمه`,
  chapterTargetReached: "هدف محقق شد",
  footnotesHeading: "پاورقی‌ها",
  footnotesEmpty: "هنوز پاورقی‌ای در این کتاب ثبت نشده است.",
  footnotesShowAll: (n: number): string => `نمایش همه (${faCount(n)})`,
  footnoteEdit: "ویرایش",
  footnoteSave: "ذخیره",
  footnoteCancel: "انصراف",
  footnoteRemove: "حذف",
  footnoteJump: (n: number): string => `رفتن به پاورقی ${faCount(n)}`,
  rundownScope: "جدول پخش",
  scriptSettingsHeading: "تنظیمات متن",
  bookSettingsHeading: "تنظیمات کتاب",
  bookToolbar: Object.freeze({
    label: "قالب‌بندی کتاب",
    element: "عنصر",
    bold: "ضخیم",
    italic: "کج",
    underline: "زیرخط",
    strike: "خط‌خورده",
    caps: "حروف بزرگ",
    superscript: "بالانویس",
    subscript: "زیرنویس",
    colourAndHighlight: "رنگ و برجسته‌سازی",
    colour: "رنگ متن",
    highlight: "برجسته‌سازی",
    none: "هیچ",
    colourChoice: (name: string): string => `رنگ متن: ${name}`,
    highlightChoice: (name: string): string => `برجسته‌سازی: ${name}`,
    textColours: Object.freeze({
      red: "قرمز",
      orange: "نارنجی",
      green: "سبز",
      blue: "آبی",
      violet: "بنفش",
    }),
    highlightColours: Object.freeze({
      yellow: "زرد",
      green: "سبز",
      pink: "صورتی",
      orange: "نارنجی",
      violet: "بنفش",
    }),
    clearStyle: "پاک کردن سبک",
    moreStyles: "سبک‌های بیشتر متن",
    textStyle: "سبک متن",
    link: "پیوند",
    linkAddress: "نشانی پیوند",
    linkPlaceholder: "https://example.com",
    applyLink: "اعمال پیوند",
    removeLink: "حذف پیوند",
    linkInvalid: "از نشانی https://، http:// یا ایمیل استفاده کنید.",
    footnote: "پاورقی",
    footnoteText: "متن پاورقی",
    footnotePlaceholder: "توضیحی برای خوانندگان بنویسید…",
    saveFootnote: "ذخیرهٔ پاورقی",
    removeFootnote: "حذف پاورقی",
    dropCap: "حرف آغازین بزرگ",
    dropCapHint: "حرف آغازین بزرگ — روی متن اصلی عمل می‌کند",
    raisedCap: "حرف آغازین برجسته",
    opening: "آغاز بند",
    indented: "تورفتگی",
    flushLeft: "تراز ابتدا",
    alignment: "تراز",
    spaceAndIndent: "فاصله و تورفتگی",
    spaceBefore: "فاصله پیش از بند",
    decreaseSpaceBefore: "کاهش فاصله پیش از بند",
    increaseSpaceBefore: "افزایش فاصله پیش از بند",
    indent: "تورفتگی",
    decreaseIndent: "کاهش تورفتگی",
    increaseIndent: "افزایش تورفتگی",
    width: "عرض",
    decreaseWidth: "کاهش عرض",
    increaseWidth: "افزایش عرض",
    resetLayout: "بازنشانی چیدمان",
    ruler: "خط‌کش",
    insertFigure: "نگاره",
    insert: "درج",
    subheading: "زیرعنوان",
    epigraph: "سرلوحه",
    quote: "نقل‌قول",
    sceneBreak: "جداکننده",
    pageBreak: "صفحه‌شکن",
    newChapter: "فصل جدید",
    pageLayout: "چیدمان صفحه",
    paperSize: "کاغذ",
    paperLetter: "US Letter",
    paperA4: "A4",
    paperTrade5x8: "5×8″",
    paperTrade55x85: "5.5×8.5″",
    paperTrade6x9: "6×9″",
    bookPublishing: "چیدمان کتاب",
    bookPublishingNote: "Source Serif 4، قطع کتاب و حاشیه‌های چپ و راست",
    mirrorMargins: "حاشیه‌های چپ و راست",
    lineSpacing: "فاصلهٔ سطرها",
    singleSpacing: "تک",
    doubleSpacing: "دوبرابر",
    linesPerPage: "سطرها در هر صفحه",
    decreaseLines: "کاهش سطرها در صفحه",
    increaseLines: "افزایش سطرها در صفحه",
    defaultLines: (n: number): string => `پیش‌فرض (${faCount(n)})`,
    runningHeader: "سرصفحهٔ جاری",
    headerChapterAndPage: "فصل و شمارهٔ صفحه",
    headerBookAndChapter: "کتاب و فصل",
    rectoChapters: "آغاز فصل‌ها در صفحه‌های فرد",
    includeToc: "فهرست مطالب",
    whitePage: "صفحهٔ سفید در حالت تاریک",
    headerAndFooter: "سرصفحه و پاصفحه…",
    titlePage: "صفحهٔ عنوان…",
    bookStyle: "سبک کتاب…",
    moreControls: "قالب‌بندی بیشتر",
    layoutSummary: (paper: string, lines: number): string =>
      `${iso(paper)} · ${faCounted(lines, "سطر")}`,
    layoutTooltip: (paper: string, lines: number): string =>
      `چیدمان صفحه · ${iso(paper)} · ${faCounted(lines, "سطر")}`,
  }),
  scriptScopeLine: (title: string): string =>
    `مشترک. همهٔ افراد در ${iso(title)} این تنظیمات را می‌بینند. تغییر آن‌ها ممکن است جای صفحه‌شکن‌ها را جابه‌جا کند.`,
  pageSetup: "تنظیم صفحه",
  mores: "نشانه‌های ادامه (MORE) و (CONT'D)",
  sceneNumbersGroup: "شمارهٔ صحنه‌ها",
  revisionsGroup: "بازنگری‌ها",
  headerFooterGroup: "سرصفحه و پاصفحه",
  layoutEngineGroup: "موتور چیدمان",
  paperFromRegion: "بر پایهٔ منطقه هنگام ساخت این متن تنظیم شده است.",
  historyTab: "سابقه",
  versionHistory: "سابقهٔ نسخه‌ها",
  closeVersionHistory: "بستن سابقهٔ نسخه‌ها",
  omitted: "حذف‌شده",
  revisedName: (name: string): string => `${iso(name)}، بازنگری‌شده`,
  setBy: (name: string, date: string, was: string): string =>
    `تنظیم‌شده توسط ${iso(name)} در ${date} · پیش‌تر: ${was}`,
  readOnlySettings: "فقط ویراستاران می‌توانند تنظیمات متن را تغییر دهند.",
  ownPreferences: "ترجیحات شخصی شما",
  moreAvatars: (n: number): string => `+${faCount(n)}`,
  moreAvatarsName: (n: number): string => `${faCounted(n, "نفر")} دیگر`,
  moreViewers: (n: number): string => `+${faCounted(n, "بیننده")}`,
  moreViewersName: (n: number): string => faCounted(n, "بیننده"),
  switchOn: "روشن",
  switchOff: "خاموش",
});

export const FA_MENU: UiWordTables["menu"] = Object.freeze({
  app: "Manent",
  file: "فایل",
  edit: "ویرایش",
  view: "نمایش",
  format: "قالب",
  script: "متن",
  production: "تولید",
  window: "پنجره",
  help: "راهنما",
  homeScriptSettings: "جزئیات ← متن",
  homeMenu: (menu: string, submenu: string | null): string =>
    submenu === null ? menu : `${menu} ← ${submenu}`,
  homePreferences: (pane: string): string => `ترجیحات ← ${pane}`,
  homeBeforeLock: "بازنگری‌ها پس از قفل شدن شمارهٔ صفحه‌ها آغاز می‌شوند",
});

export const FA_READOUT: UiWordTables["readout"] = Object.freeze({
  page: (label: string, count: number): string =>
    `صفحهٔ ${iso(label)} از ${faCount(count)}`,
  pageWithRevision: (
    label: string,
    revision: string,
    n: number,
    count: number,
  ): string =>
    `صفحهٔ ${iso(label)} · ${revision} (${faCount(n)} از ${faCount(count)})`,
  scene: (n: string): string => `صحنهٔ ${iso(n)}`,
  words: (n: number): string =>
    faBranched(n, {
      zero: "بدون کلمه",
      one: "۱ کلمه",
      other: (c) => `${c} کلمه`,
    }),
  commandsHint: "فرمان‌ها",
  unavailable: (label: string, reason: string): string =>
    `${label.replace(/…$/, "")} — ${reason}`,
  valueOn: "روشن",
  valueOff: "خاموش",
});

export const FA_SELECTION: UiWordTables["selection"] = Object.freeze({
  toolbar: "نوار انتخاب",
  more: "بیشتر",
  textColour: "رنگ متن",
  highlight: "برجسته‌سازی",
  hereNow: "افراد حاضر",
  noOneElse: "هم‌اکنون کس دیگری اینجا نیست.",
  share: "اشتراک‌گذاری",
});

export const FA_FOCUS_MODE: UiWordTables["focusMode"] = Object.freeze({
  label: "حالت تمرکز",
});

export const FA_BESIDE: UiWordTables["beside"] = Object.freeze({
  choose: "سندی را برای باز کردن در کنار متن انتخاب کنید",
  noAccess: "اجازهٔ باز کردن این سند را ندارید",
  deleted: "این سند حذف شده است.",
  opening: "در حال باز کردن…",
  needsConnection: "باز کردن این سند نیازمند اتصال به شبکه است.",
  regionLabel: (title: string): string => `در کنار متن: ${iso(title)}`,
  resizeLabel: "تغییر عرض نمای کنارهم",
  close: "بستن نمای کنارهم",
});
