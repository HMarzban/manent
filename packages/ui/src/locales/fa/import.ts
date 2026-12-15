// Native Persian (fa) UI catalogs: import, kept FDX/Fountain parts and unread parts.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  faBranched,
  faCounted,
  faJoin,
  faRevColour,
  iso,
  q,
} from "./helpers.ts";

const DOC_PARTS: Readonly<Record<string, string>> = Object.freeze({
  HeaderAndFooter: "سرصفحه و پاصفحه",
  PageLayout: "چیدمان صفحه",
  ElementSettings: "تنظیمات عنصرها",
  SmartType: "فهرست‌های SmartType",
  MoresAndContinueds: "تنظیمات (MORE) و (CONT'D)",
  SceneNumberOptions: "تنظیمات شمارهٔ صحنه‌ها",
  TagData: "برچسب‌های تفکیک تولید",
  ListItems: "کارت‌های تختهٔ گام‌ها",
  DisplayBoards: "تخته‌ها",
  AltCollection: "سطرهای جایگزین",
  Actors: "صداهای روخوانی",
  Cast: "صداهای روخوانی",
  CastList: "فهرست شخصیت‌ها",
  Macros: "ماکروها",
  WindowState: "چیدمان پنجره",
  TextState: "چیدمان پنجره",
  SplitState: "چیدمان پنجره",
  ScriptNavigatorPreferences: "چیدمان پنجره",
  Navigator: "چیدمان پنجره",
  SpellCheckIgnoreLists: "استثناهای بررسی املا",
  Watermarking: "واترمارک",
  Writers: "نویسندگان",
  WriterMarkup: "نویسندگان",
  Characters: "پروندهٔ شخصیت‌ها",
  Images: "تصویرها",
  Outlines: "طرح کلی",
  CharacterHighlighting: "برجسته‌سازی شخصیت‌ها",
  TargetScriptLength: "طول هدف",
  UnanchoredScriptNotes: "یادداشت‌های بی‌جایگاه",
  ScriptNoteDefinitions: "انواع یادداشت‌ها",
  Revisions: "تنظیمات نمایش بازنگری‌ها",
});

export const FA_KEPT_LABELS: UiWordTables["keptLabels"] = Object.freeze({
  title_page: "صفحهٔ عنوان",
  document_part: (name: string): string =>
    Object.hasOwn(DOC_PARTS, name)
      ? DOC_PARTS[name]!
      : `داده‌های Final Draft: ${iso(name)}`,
  paragraph_part: "تنظیمات بند",
  run_part: "قلم‌ها و سبک‌های متن",
  element_type: (name: string): string =>
    `عنصرهایی که در Manent نیستند: ${iso(name)}`,
  scene_number: "شمارهٔ صحنه‌ها از فایل",
  note_part: "جزئیات یادداشت‌ها",
  boneyard: "بخش‌های کنارگذاشته",
  fountain_markup: "نشانه‌گذاری Fountain",
});

export const FA_UNREAD_LABELS: UiWordTables["unreadLabels"] = Object.freeze({
  page_furniture:
    "شمارهٔ صفحه‌ها، سرصفحه‌ها، پاصفحه‌ها و نشانه‌های (MORE) و (CONT'D)",
  image: "تصویرها",
  table: "جدول‌ها",
  footnote: "پاورقی‌ها",
  comment: "دیدگاه‌های درون فایل",
  style: (name: string): string =>
    `متن با سبک Word ${q(name)}، به‌صورت توضیح صحنه آورده شد`,
});

export const FA_IMPORT: UiWordTables["import"] = Object.freeze({
  summary: (
    title: string,
    pages: number,
    scenes: number,
    notes: number,
  ): string =>
    `${q(title)} وارد شد: ${faCounted(pages, "صفحه")}، ${faCounted(scenes, "صحنه")}، ${faCounted(notes, "یادداشت")}.`,
  finalDraftClause: "ممکن است تعداد صفحه‌ها با Final Draft تفاوت داشته باشد.",
  pdfClause: "ممکن است تعداد صفحه‌ها با فایل PDF تفاوت داشته باشد.",
  shortcutsClause: "میان‌برها از الگوی Final Draft پیروی می‌کنند.",
  seeShortcuts: "مشاهدهٔ میان‌برها",
  lockWaiting: "شمارهٔ صفحه‌ها به محض همگام‌سازی قفل می‌شود.",
  pastedAs: (n: number): string =>
    `به‌صورت ${faCounted(n, "عنصر")} چسبانده شد. برای چسباندن به‌عنوان متن ساده، واگرد بزنید.`,
  reopened: (title: string, day: string): string =>
    `${q(title)}، واردشده در ${day}، باز شد.`,
  importAgain: "وارد کردن دوباره به‌عنوان متن جدید",
  retryFromLibrary: "فایلی وارد نشد. از کتابخانه دوباره تلاش کنید.",
  notImportable: (name: string, extensions: readonly string[]): string =>
    `باز کردن ${q(name)} انجام نشد: Manent فایل‌های ${faJoin(extensions.map(iso))} را باز می‌کند.`,
  tooLarge: (name: string): string =>
    `باز کردن ${q(name)} انجام نشد: حجم فایل بیش از 32 MB است.`,
  pdfNoText: (name: string): string =>
    `باز کردن ${q(name)} انجام نشد: این فایل تصویر صفحه‌ها است و متنی ندارد که Manent بتواند بخواند.`,
  docxTooLarge: (name: string): string =>
    `باز کردن ${q(name)} انجام نشد: حجم فایل پس از باز شدن بیش از 64 MB است.`,
  unreadable: (name: string, format: string): string =>
    `باز کردن ${q(name)} انجام نشد: Manent نتوانست آن را به‌عنوان فایل ${format} بخواند.`,
  notSaved: (name: string): string =>
    `افزودن ${q(name)} به کتابخانه انجام نشد. چیزی وارد نشد؛ دوباره امتحان کنید.`,
  fdrNotReadable: (name: string): string =>
    `باز کردن ${q(name)} انجام نشد: با Final Draft 7 یا قدیمی‌تر ذخیره شده است. آن را در Final Draft 8 یا جدیدتر باز کنید، به‌صورت .fdx ذخیره کنید و سپس وارد کنید.`,
  formatNames: {
    fdx: "Final Draft",
    fountain: "Fountain",
    fdr: "Final Draft",
    text: "متن ساده",
    pdf: "PDF",
    docx: "Word",
    ink: "Ink",
    markdown: "Markdown",
  },
  groupTitle: "ورودی",
  importedFrom: (fileName: string, day: string): string =>
    `واردشده از ${q(fileName)} در ${day}.`,
  lockedPages:
    "شمارهٔ صفحه‌ها قفل‌شده وارد شدند: صفحه‌ها از همان‌جا آغاز می‌شوند که Final Draft آغاز کرده بود، نه جایگاه Manent.",
  overflowing: (labels: readonly string[]): string =>
    labels.length === 1
      ? `صفحهٔ ${iso(labels[0] ?? "")} سرریز دارد و در صفحهٔ A ادامه می‌یابد.`
      : `صفحه‌های ${faJoin(labels.map(iso))} سرریز دارند و در صفحه‌های A ادامه می‌یابند.`,
  unplaced: (labels: readonly string[]): string =>
    labels.length === 1
      ? `جای‌گذاری قفل صفحهٔ ${iso(labels[0] ?? "")} ممکن نبود و کنار گذاشته شد.`
      : `جای‌گذاری قفل صفحه‌های ${faJoin(labels.map(iso))} ممکن نبود و کنار گذاشته شدند.`,
  marks: (names: readonly string[]): string =>
    names.length === 1
      ? `نشانه‌های بازنگری با رنگ ${faRevColour(names[0] ?? "")} وارد شدند و به‌صورت نشانه‌گذاری دستی نمایش داده می‌شوند.`
      : `نشانه‌های بازنگری با رنگ‌های ${faJoin(names.map(faRevColour))} وارد شدند و به‌صورت نشانه‌گذاری دستی نمایش داده می‌شوند.`,
  colours: (n: number): string =>
    faBranched(n, {
      zero: "هیچ رنگ متنی تغییر نکرد.",
      one: "۱ رنگ متن به نزدیک‌ترین رنگ Manent تبدیل شد.",
      other: (c) => `${c} رنگ متن به نزدیک‌ترین رنگ‌های Manent تبدیل شدند.`,
    }),
  notShownTitle: "واردشده، نمایش‌داده‌نشده",
  notShownLine: (format: string): string =>
    `همراه متن نگهداری می‌شود و هنگام خروجی گرفتن در قالب ${format} دوباره نوشته می‌شود.`,
  notBroughtInTitle: "وارد نشده",
  kept: FA_KEPT_LABELS,
  unread: FA_UNREAD_LABELS,
  asFdx: "FDX",
  asFountain: "Fountain",
  asDocx: "Word (.docx)",
  asEpub: "EPUB (.epub)",
  asMarkdown: "Markdown (.md)",
  leftOut: (names: string, format: string): string =>
    `! نوشتن ${iso(names)} در قالب ${format} ممکن نیست و از فایل کنار گذاشته شد`,
  leftOutOne: (name: string, format: string): string =>
    `! نوشتن ${iso(name)} در قالب ${format} ممکن نیست و از فایل کنار گذاشته شد`,
});
