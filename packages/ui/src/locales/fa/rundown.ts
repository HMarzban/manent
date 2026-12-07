// Native Persian (fa) UI catalog: broadcast rundown grid, columns, live timing, presence and Library rows.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, faJoin, iso, q } from "./helpers.ts";

type RestoredRowPlace =
  | { readonly kind: "row"; readonly number: number }
  | { readonly kind: "header"; readonly title: string };

const SHOW_COLUMN_LABELS = Object.freeze({
  number: "#",
  segment: "آیتم",
  writer: "نویسنده",
  dur: "مدت",
  cume: "تجمعی",
  start: "شروع",
  back: "معکوس",
  prompter: "پرامپتر",
});

const NEWS_COLUMN_LABELS = Object.freeze({
  number: "#",
  story: "خبر",
  presenter: "مجری",
  type: "نوع",
  dur: "مدت",
  cume: "تجمعی",
  start: "شروع",
  back: "معکوس",
  prompter: "پرامپتر",
});

const COLUMN_LABELS = Object.freeze({
  ...SHOW_COLUMN_LABELS,
  ...NEWS_COLUMN_LABELS,
});

function pastedRows(rows: number, scripts: number): string {
  const base = `${faCounted(rows, "ردیف")} جای‌گذاری شد`;
  if (scripts === 0) return `${base}.`;
  if (scripts === 1) return `${base}، همراه با رونوشت تازه‌ای از متن آن.`;
  return `${base}، همراه با رونوشت تازه‌ای از ${faCounted(scripts, "متن")}.`;
}

function splitIntoRows(title: string, rows: number, headers: number): string {
  const rowPart = faCounted(rows, "ردیف");
  if (headers === 0) return `${q(title)} به ${rowPart} تقسیم شد.`;
  return `${q(title)} به ${rowPart} و ${faCounted(headers, "ردیف عنوان")} تقسیم شد.`;
}

export const FA_RUNDOWN: UiWordTables["rundown"] = Object.freeze({
  showColumns: SHOW_COLUMN_LABELS,
  newsColumns: NEWS_COLUMN_LABELS,
  columns: COLUMN_LABELS,
  rowNumber: "شمارهٔ ردیف",
  columnsHeading: "فقط برای شما، در این جدول پخش",
  columnsButton: "ستون‌ها",
  resetColumns: "بازنشانی ستون‌ها",
  openBesideRow: (title: string): string => `باز کردن ${q(title)} در کنار متن`,
  totalRuntime: (duration: string): string => `مجموع ${iso(duration)}`,
  prompterSentSummary: (sent: number, total: number): string =>
    `${faCount(sent)} از ${faCount(total)} روی پرامپتر`,
  prompterChangedCount: (count: number): string =>
    `${faCount(count)} تغییریافته`,
  sectionTotal: (duration: string): string => `مجموع بخش ${iso(duration)}`,
  expandRundown: (date: string): string => `نمایش ردیف‌های ${date}`,
  collapseRundown: (date: string): string => `پنهان کردن ردیف‌های ${date}`,
  timingSummary: "زمان‌بندی",
  totalLabel: "مجموع",
  overUnderText: (over: string): string =>
    over.startsWith("-") ? `${iso(over.slice(1))} کمبود` : `${iso(over)} اضافه`,
  airWindowRange: (start: string, end: string): string =>
    `\u2066${start}–${end}\u2069`,
  inAirWindow: "در بازهٔ پخش",
  dateHasRundown: "جدول پخش از پیش وجود دارد",
  datePickerToday: "امروز",
  datePickerPreviousMonth: "ماه قبل",
  datePickerNextMonth: "ماه بعد",
  datePickerPreviousYear: "سال قبل",
  datePickerNextYear: "سال بعد",
  datePickerJumpToday: "رفتن به امروز",
  datePickerCalendarHint: (calendar: string): string => `تقویم: ${calendar}`,
  gridLabel: (date: string): string => `جدول پخش برای ${date}`,
  resizeColumn: (column: string): string => `تغییر پهنای ستون ${column}`,
  resizeValue: (px: number): string => `\u2066${px} px\u2069`,
  rowHandle: (title: string): string => `${iso(title)} — منوی ردیف`,
  rowFallback: (n: number): string => `ردیف ${faCount(n)}`,
  pickedUp: (label: string): string =>
    `${iso(label)} برداشته شد. با کلیدهای جهت‌دار جابه‌جا کنید، با Space رها کنید و با Esc لغو کنید.`,
  movedAfter: (label: string, after: string): string =>
    `${iso(label)} پس از ${iso(after)} قرار گرفت.`,
  movedToTop: (label: string): string => `${iso(label)} به بالا منتقل شد.`,
  moveCancelled: (label: string): string => `${iso(label)} در جای خود ماند.`,
  headerPlaceholder: "ردیف عنوان — برای نمونه: میان‌برنامهٔ اول",
  empty: "ردیفی بیفزایید یا متنی را به اینجا بکشید",
  addRow: "افزودن ردیف",
  opening: "در حال باز کردن…",
  dash: "—",
  viewOnly: "فقط خواندنی",
  needsEditRundowns:
    "می‌توانید متن‌های این جدول پخش را ویرایش کنید. برای تغییر خود جدول پخش، مجوز «ویرایش جدول‌های پخش» زیر «همچنین می‌تواند» لازم است.",
  liveDuration: (duration: string): string =>
    `${iso(duration)}، زمان‌گیری زنده روی این دستگاه`,
  typedOverScript: (scriptDuration: string): string =>
    `به‌جای مدت متن (${iso(scriptDuration)}) نوشته شده است. برای بازگشت به مدت متن، آن را پاک کنید.`,
  invalidDuration: (raw: string): string =>
    `${iso(raw)} مدت معتبری نیست — دقیقه و ثانیهٔ دورقمی بنویسید، مانند \u20662:07\u2069.`,
  rowReadout: (n: number, total: number, title: string | null): string =>
    title !== null && title !== ""
      ? `ردیف ${faCount(n)} از ${faCount(total)} · ${iso(title)}`
      : `ردیف ${faCount(n)} از ${faCount(total)}`,
  rowsSelected: (count: number): string =>
    `${faCounted(count, "ردیف")} انتخاب شده`,
  titleBar: (project: string, date: string): string =>
    `${iso(project)} · ${date}`,
  timingLine: (air: string, target: string, over: string): string => {
    const delta = over.startsWith("-")
      ? `${iso(over.slice(1))} کمبود`
      : `${iso(over)} اضافه`;
    return `پخش ${iso(air)} · زمان هدف ${iso(target)} · ${delta}`;
  },
  airWindow:
    "در بازهٔ پخش — متن پرامپتر تا زمانی که آن را نفرستید تغییر نمی‌کند.",
  editingCell: (names: readonly string[]): string =>
    names.length === 1
      ? `${iso(names[0] ?? "")} در حال ویرایش این خانه است`
      : `${faJoin(names.map(iso))} در حال ویرایش این خانه هستند`,
  scriptOpen: (names: readonly string[]): string =>
    names.length === 1
      ? `${iso(names[0] ?? "")} این متن را باز کرده است`
      : `${faJoin(names.map(iso))} این متن را باز کرده‌اند`,
  changedAt: (name: string, time: string): string =>
    `تغییریافته توسط ${iso(name)} در ${time}`,
  previousValue: (who: string, when: string): string =>
    `مقدار پیشین — ${iso(who)} ${when}`,
  you: "شما",
  restore: "بازگردانی",
  wasValue: (value: string | null): string =>
    value === null || value === ""
      ? "پیش‌تر خالی بود"
      : `پیش‌تر ${iso(value)} بود`,
  deletedRows: (count: number): string => `${faCounted(count, "ردیف")} حذف شد.`,
  pastedRows,
  droppedScript: (title: string): string =>
    `${q(title)} به‌عنوان ردیف افزوده شد.`,
  droppedImport: (fileName: string): string =>
    `${q(fileName)} در ردیف تازه‌ای درون‌ریزی شد.`,
  cannotAddFile: (fileName: string): string =>
    `افزودن ${q(fileName)} به جدول پخش ممکن نیست: تنها متن‌های Manent یا فایل‌های پشتیبانی‌شده را می‌توان افزود.`,
  cannotAddOtherProject: (title: string, project: string): string =>
    `افزودن ${q(title)} به جدول پخش ممکن نیست: متن هر ردیف باید متعلق به پروژهٔ ${iso(project)} باشد.`,
  splitIntoRows,
  startedScript: (title: string): string =>
    `متن تازه‌ای برای ردیف ${q(title)} آغاز شد.`,
  restoredCell: (
    column: string,
    place: RestoredRowPlace,
    value: string,
  ): string =>
    place.kind === "header"
      ? `ستون ${column} در ${q(place.title)} به ${iso(value)} بازگردانده شد.`
      : `ستون ${column} در ردیف ${faCount(place.number)} به ${iso(value)} بازگردانده شد.`,
  rowUnnumbered: (title: string): string => `${q(title)} اکنون بدون شماره است.`,
  rowNumbered: (title: string, n: number): string =>
    `${q(title)} اکنون ردیف ${faCount(n)} است.`,
  undidAddRow: "واگرد انجام شد: افزودن ردیف.",
  undidAddHeaderRow: "واگرد انجام شد: افزودن ردیف عنوان.",
  undidDelete: "واگرد انجام شد: حذف.",
  undidMoveRows: "واگرد انجام شد: جابه‌جایی ردیف‌ها.",
  undidPaste: "واگرد انجام شد: جای‌گذاری.",
  undidSplitBySlug: "واگرد انجام شد: تقسیم به ردیف‌ها بر پایهٔ بند.",
  undidImportRows: "واگرد انجام شد: درون‌ریزی ردیف‌ها از متن.",
  undidRestore: "واگرد انجام شد: بازگردانی.",
  undidCellChange: (column: string, rowNumber: number): string =>
    `واگرد انجام شد: تغییر ${column} در ردیف ${faCount(rowNumber)}.`,
  newRundownFor: (date: string): string => `جدول پخش تازه برای ${date}.`,
  rundownScope: "جدول پخش",
  dateLabel: "تاریخ",
  airLabel: "زمان پخش",
  airHint: (date: string): string =>
    `ساعت ۲۴ساعته در ${date}، مانند \u206623:35\u2069`,
  targetLabel: "مدت هدف",
  targetHint:
    "دقیقه و ثانیه مانند \u206642:00\u2069، یا ساعت مانند \u20661:02:07\u2069",
  airWindowStartsLabel: "آغاز بازهٔ پخش",
  airWindowUnit: "دقیقه پیش از پخش",
  airWindowStartsValue: (minutes: number): string =>
    `${faCounted(minutes, "دقیقه")} پیش از پخش`,
  invalidAirTime: (raw: string): string =>
    `${iso(raw)} زمان معتبری نیست — آن را با قالب ۲۴ساعته مانند \u206623:35\u2069 بنویسید.`,
  invalidTarget: (raw: string): string =>
    `${iso(raw)} مدت معتبری نیست — دقیقه و ثانیهٔ دورقمی مانند \u206642:00\u2069 یا ساعت مانند \u20661:02:07\u2069 بنویسید.`,
  invalidAirWindow: (raw: string): string =>
    `${iso(raw)} تعداد دقیقهٔ معتبری نیست — عدد صحیحی میان ۰ تا ۲۴۰ بنویسید.`,
  airTimeRequired: "جدول پخش به زمان پخش نیاز دارد.",
  targetRequired: "جدول پخش به مدت هدف نیاز دارد.",
  dateAlreadyHasRundown: (date: string): string =>
    `برای ${date} از پیش جدول پخش وجود دارد.`,
  continueMeta: (date: string, air: string): string =>
    `${date} · پخش ${iso(air)}`,
  libraryDate: "تاریخ",
  libraryAir: "پخش",
  libraryRows: "ردیف‌ها",
  libraryLastEdited: "آخرین ویرایش",
  rowCount: (count: number): string => faCounted(count, "ردیف"),
  storyRowLabel: (n: number): string => `ردیف ${faCount(n)}`,
  noRundownsYet: "هنوز جدول پخشی وجود ندارد",
  newRundown: "جدول پخش جدید",
  cannotOpenWithRole:
    "با دسترسی «می‌تواند ببیند» یا «می‌تواند دیدگاه بنویسد» هنوز نمی‌توان جدول پخش را باز کرد. «نمایش روی پرامپتر» آنچه فرستاده شده را نشان می‌دهد.",
  presentOnPrompter: "نمایش روی پرامپتر",
});
