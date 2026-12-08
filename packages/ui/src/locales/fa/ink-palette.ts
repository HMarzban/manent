// Native Persian (fa) UI catalogs: Ink player/compiler, Game exports and Command Palette.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, faJoin, iso, q } from "./helpers.ts";

export const FA_INK: UiWordTables["ink"] = Object.freeze({
  checkProblem: (line: number, message: string): string =>
    `سطر ${faCount(line)}: ${message}`,
  seeLine: "مشاهدهٔ سطر",
  problemOnLine: (line: number): string => `ایراد در سطر ${faCount(line)}`,
  visited: "دیده‌شده",
  pressPlay: "برای آغاز داستان، «اجرا» را بزنید.",
  upToDate: "به‌روز",
  compiling: "در حال ترجمهٔ کد…",
  problemsCount: (n: number): string => faCounted(n, "ایراد"),
  storyChanged: "داستان در اینجا تغییر کرده است — دوباره انتخاب کنید",
  playingLastGood: "در حال اجرای آخرین نسخهٔ سالم",
  variablesEdited: "متغیرها ویرایش شدند",
  theEnd: "پایان",
  back: "بازگشت",
  backUnavailable: "گزینه‌ای برای بازگشت وجود ندارد.",
  restart: "شروع دوباره",
  restartUnavailable: "هنوز چیزی برای شروع دوباره وجود ندارد.",
  variablesToggle: (n: number): string => `متغیرها (${faCount(n)})`,
  play: "اجرا",
  closePlayer: "بستن اجراکننده",
  playerReadyTitle: "آماده برای اجرا",
  playWithProblems: (n: number): string => `اجرا · ${faCounted(n, "ایراد")}`,
  playerStoppedTitle: "اجراکنندهٔ داستان متوقف شد",
  playerStoppedDetail:
    "برای تلاش دوباره، اجراکننده را از نو شروع کنید. متن شما تغییر نکرده است.",
  restartPlayer: "شروع دوبارهٔ اجراکننده",
  playFromHere: "اجرا از اینجا",
  place: (knot: string, stitch: string | null): string =>
    stitch === null ? iso(knot) : `${iso(knot)} · ${iso(stitch)}`,
  takenChoice: (text: string): string => `› ${iso(text)}`,
  besideTitle: (title: string): string => `${iso(title)} ◂ اجراکننده`,
  stoppedAtPrefix: "داستان متوقف شد در",
  lineLink: (line: number): string => `سطر ${faCount(line)}`,
  stoppedWithoutLine: "داستان متوقف شد.",
  nothingCompiled: "هنوز چیزی ترجمه نشده تا اجرا شود.",
  needsCaretInKnot: "نیازمند قرار گرفتن مکان‌نما درون یک گره است",
  transcriptLabel: "داستان تا اینجا",
  choicesLabel: "گزینه‌ها",
  choiceLabel: (n: number, text: string): string =>
    `گزینهٔ ${faCount(n)}: ${iso(text)}`,
  lineDescription: (line: number): string => `سطر ${faCount(line)}`,
  flagsToggle: (n: number): string => `پرچم‌ها (${faCount(n)})`,
  flagsEdited: "پرچم‌ها ویرایش شدند",
  cuesToggle: "فرمان‌ها",
  cuesShowLabel: "نمایش فرمان‌های واکنش، دوربین و موتور",
  cuesHideLabel: "پنهان کردن فرمان‌های واکنش، دوربین و موتور",
  sceneSelectLabel: "صحنهٔ آغازین",
  sceneOption: (n: number, heading: string): string =>
    heading === "" ? "آغاز" : `${faCount(n)}. ${iso(heading)}`,
  needsCaretInScene: "نیازمند قرار گرفتن مکان‌نما درون یک صحنه است",
  emptyGameScriptTitle: "هنوز چیزی برای اجرا نیست",
  emptyGameScriptDetail:
    "صحنه، دیالوگ یا گزینه‌ای روی صفحه بنویسید تا اینجا اجرا شود.",
  cueEmote: "واکنش",
  cueCamera: "دوربین",
  cueEngine: "موتور",
  cueCondition: "زمانی که",
  cueSet: "تنظیم",
  cueTag: "برچسب",
  jumpToBlock: "نمایش در متن",
});

export const FA_GAME_EXPORTS: UiWordTables["gameExports"] = Object.freeze({
  lineDataJson: "داده‌های سطرها (JSON)",
  lineDataXml: "داده‌های سطرها (XML)",
  inkNoPrint: "بخشی از قالب Ink نیست",
  inkSource: "Ink",
  inkProject: "کل پروژه در قالب Ink",
  inkJson: "فایل Ink ترجمه‌شده (JSON)",
  joinedProblem: (line: number, message: string): string =>
    `! سطر ${faCount(line)} از فایل یکپارچه: ${message}`,
  joinedProblemsNotice: (n: number): string =>
    `فایل یکپارچه ${faCounted(n, "ایراد")} فهرست‌شده در بررسی‌ها دارد و به همان شکل نوشته شد.`,
  missingFromDevice: (titles: readonly string[]): string =>
    titles.length === 1
      ? `${q(titles[0] ?? "")} روی این دستگاه نیست و از فایل کنار گذاشته شد.`
      : `${faJoin(titles.map(q))} روی این دستگاه نیستند و از فایل کنار گذاشته شدند.`,
  inkNotUtf8: (name: string): string =>
    `باز کردن ${q(name)} انجام نشد: رمزگذاری فایل UTF-8 نیست.`,
  importedInk: (title: string, lines: number, knots: number): string => {
    const lineCount = faCounted(lines, "سطر");
    if (knots === 0) return `${q(title)} وارد شد: ${lineCount}.`;
    return `${q(title)} وارد شد: ${lineCount}، ${faCounted(knots, "گره")}.`;
  },
});

export const FA_PALETTE: UiWordTables["palette"] = Object.freeze({
  placeholder: "جست‌وجو در فرمان‌ها، ترجیحات و متن‌ها",
  placeholderPlaces: "رفتن به صفحه، شمارهٔ صفحه یا صحنه",
  placeholderIn: (menu: string): string => `جست‌وجو در ${menu}`,
  placeholderScope: (scope: string): string => `جست‌وجو در ${scope}`,
  back: "منوها",
  clearSearch: "پاک کردن جست‌وجو",
  suggested: "پیشنهادی در اینجا",
  jumpTo: "رفتن به",
  quickSettings: "تنظیمات این بخش",
  ask: Object.freeze({
    linesPerPage: (defaultLines: number, maxLines: number): string =>
      `سطرها در صفحه (۱۰ تا ${faCount(maxLines)}، برای ${faCount(defaultLines)} خالی بگذارید)`,
    readRate: "نرخ خوانش (۱ تا ۵۰ نویسه در ثانیه)",
    targetPages: "طول هدف به صفحه (۱ تا ۹۹۹، برای بدون هدف خالی بگذارید)",
    targetPagesRange: "طول هدف عددی صحیح بین ۱ تا ۹۹۹ است.",
  }),
  recent: "اخیر",
  menus: "منوها",
  scopes: Object.freeze({
    all: "همه",
    commands: "فرمان‌ها",
    settings: "تنظیمات",
    places: "رفتن به",
    documents: "متن‌ها",
  }),
  scopeListLabel: "فیلتر بر پایهٔ نوع",
  sections: Object.freeze({
    command: "فرمان‌ها",
    setting: "ترجیحات و تنظیمات",
    place: "در این متن",
    document: "متن‌ها و پروژه‌ها",
    person: "افراد",
  }),
  noMatch: (query: string): string => `موردی هم‌خوان با ${q(query)} یافت نشد.`,
  noMatchIn: (menu: string, query: string): string =>
    `در ${menu} موردی هم‌خوان با ${q(query)} یافت نشد.`,
  noPlace: (query: string): string =>
    `هیچ صفحه، شمارهٔ صفحه یا صحنه‌ای هم‌خوان با ${q(query)} یافت نشد.`,
  whyNotSuffix: (reason: string): string => ` — ${reason}`,
  scopeSeparator: (scope: string): string => ` · ${scope}`,
  settingChanged: (label: string, value: string): string =>
    `${label}: ${value}`,
  chosen: "، انتخاب‌شده",
  keys: Object.freeze({
    move: "جابه‌جایی",
    choose: "انتخاب",
    open: "باز کردن",
    change: "تغییر",
    scope: "فیلتر",
    back: "بازگشت",
    close: "بستن",
  }),
  scope: Object.freeze({
    personal: "شخصی",
    device: (desktop: boolean): string =>
      desktop ? "این دستگاه" : "این مرورگر",
    script: "این متن",
    project: "این پروژه",
  }),
  context: Object.freeze({
    library: "کتابخانه",
    board: "تختهٔ سریال",
    history: "سابقهٔ نسخه‌ها",
    preferences: "ترجیحات",
    projectSettings: "تنظیمات پروژه",
    workspaceSettings: "تنظیمات فضای کار",
    send: "ارسال و خروجی",
    rundown: "جدول پخش",
    titlePage: "صفحهٔ عنوان",
    offline: "آفلاین",
    readOnly: "فقط خواندنی",
    commenter: "مجاز به دیدگاه",
    privateCopy: "نسخهٔ خصوصی",
    suggestions: "پیشنهادها",
    inTrash: "در زباله‌دان",
    locked: (revision: string): string => `قفل‌شده · ${revision}`,
    joined: (head: string, tail: string): string => `${head} · ${tail}`,
  }),
});
