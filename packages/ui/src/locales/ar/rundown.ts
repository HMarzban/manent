// GCC Arabic UI catalog: broadcast rundown grid, columns, live timing, presence and Library rows.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_ROWS_NOM,
  AR_ROWS_OBL,
  arCount,
  arJoin,
  arPlural,
  iso,
  nounForms,
  q,
} from "./helpers.ts";

type RestoredRowPlace =
  | { readonly kind: "row"; readonly number: number }
  | { readonly kind: "header"; readonly title: string };

const AR_HEADER_ROWS_OBL = nounForms({
  zero: "0 صفوف عنوان",
  one: "صف عنوان واحد",
  two: "صفّي عنوان",
  few: "صفوف عنوان",
  many: "صف عنوان",
  other: "صف عنوان",
});

const AR_SCRIPTS_OBL = nounForms({
  zero: "0 نصوص",
  one: "نص واحد",
  two: "نصّين",
  few: "نصوص",
  many: "نصاً",
  other: "نص",
});

const SHOW_COLUMN_LABELS = Object.freeze({
  number: "#",
  segment: "الفقرة",
  writer: "الكاتب",
  dur: "المدة",
  cume: "التراكمي",
  start: "البداية",
  back: "التوقيت العكسي",
  prompter: "الملقّن",
});

const NEWS_COLUMN_LABELS = Object.freeze({
  number: "#",
  story: "الخبر",
  presenter: "المذيع",
  type: "النوع",
  dur: "المدة",
  cume: "التراكمي",
  start: "البداية",
  back: "التوقيت العكسي",
  prompter: "الملقّن",
});

const COLUMN_LABELS = Object.freeze({
  ...SHOW_COLUMN_LABELS,
  ...NEWS_COLUMN_LABELS,
});

function pastedRows(rows: number, scripts: number): string {
  const base = `لُصق ${arPlural(rows, AR_ROWS_OBL)}`;
  if (scripts === 0) return `${base}.`;
  if (scripts === 1) return `${base}، مع نسخة جديدة من نصه.`;
  return `${base}، مع نسخ جديدة من ${arPlural(scripts, AR_SCRIPTS_OBL)}.`;
}

function splitIntoRows(title: string, rows: number, headers: number): string {
  const rowPart = arPlural(rows, AR_ROWS_OBL);
  if (headers === 0) return `قُسّم ${q(title)} إلى ${rowPart}.`;
  return `قُسّم ${q(title)} إلى ${rowPart} و${arPlural(headers, AR_HEADER_ROWS_OBL)}.`;
}

export const AR_RUNDOWN: UiWordTables["rundown"] = Object.freeze({
  showColumns: SHOW_COLUMN_LABELS,
  newsColumns: NEWS_COLUMN_LABELS,
  columns: COLUMN_LABELS,
  rowNumber: "رقم الصف",
  columnsHeading: "خاصة بك، في جدول البث هذا",
  columnsButton: "الأعمدة",
  resetColumns: "إعادة تعيين الأعمدة",
  openBesideRow: (title: string): string => `فتح ${q(title)} بجانب النص`,
  totalRuntime: (duration: string): string => `الإجمالي ${iso(duration)}`,
  prompterSentSummary: (sent: number, total: number): string =>
    `${arCount(sent)} من ${arCount(total)} على الملقّن`,
  prompterChangedCount: (count: number): string => `${arCount(count)} تغيّر`,
  sectionTotal: (duration: string): string => `إجمالي القسم ${iso(duration)}`,
  expandRundown: (date: string): string => `إظهار صفوف ${date}`,
  collapseRundown: (date: string): string => `إخفاء صفوف ${date}`,
  timingSummary: "التوقيت",
  totalLabel: "الإجمالي",
  overUnderText: (over: string): string =>
    over.startsWith("-")
      ? `أقل بمقدار ${iso(over.slice(1))}`
      : `أكثر بمقدار ${iso(over)}`,
  airWindowRange: (start: string, end: string): string =>
    `\u2066${start}–${end}\u2069`,
  inAirWindow: "ضمن نافذة البث",
  dateHasRundown: "يوجد جدول بث بالفعل",
  datePickerToday: "اليوم",
  datePickerPreviousMonth: "الشهر السابق",
  datePickerNextMonth: "الشهر التالي",
  datePickerPreviousYear: "السنة السابقة",
  datePickerNextYear: "السنة التالية",
  datePickerJumpToday: "الانتقال إلى اليوم",
  datePickerCalendarHint: (calendar: string): string => `التقويم: ${calendar}`,
  gridLabel: (date: string): string => `جدول البث ليوم ${date}`,
  resizeColumn: (column: string): string => `تغيير عرض عمود ${column}`,
  resizeValue: (px: number): string => `${arCount(px)} px`,
  rowHandle: (title: string): string => `${iso(title)} — قائمة الصف`,
  rowFallback: (n: number): string => `الصف ${arCount(n)}`,
  pickedUp: (label: string): string =>
    `تم التقاط ${iso(label)}. استخدم مفاتيح الأسهم لنقله، وSpace لإفلاته، وEsc للإلغاء.`,
  movedAfter: (label: string, after: string): string =>
    `نُقل ${iso(label)} بعد ${iso(after)}.`,
  movedToTop: (label: string): string => `نُقل ${iso(label)} إلى الأعلى.`,
  moveCancelled: (label: string): string => `بقي ${iso(label)} في موضعه.`,
  headerPlaceholder: "صف عنوان — مثلاً: الفاصل الأول",
  empty: "أضف صفاً أو اسحب نصاً إلى هنا",
  addRow: "إضافة صف",
  opening: "جارٍ الفتح…",
  dash: "—",
  viewOnly: "للعرض فقط",
  needsEditRundowns:
    "يمكنك تحرير نصوص جدول البث هذا. أما تعديل جدول البث نفسه فيتطلب صلاحية «تعديل جداول البث» ضمن «يمكنه أيضاً».",
  liveDuration: (duration: string): string =>
    `${iso(duration)}، مُوقَّت مباشرةً على هذا الجهاز`,
  typedOverScript: (scriptDuration: string): string =>
    `كُتبت فوق مدة النص البالغة ${iso(scriptDuration)}. امسحها لاستخدام مدة النص.`,
  invalidDuration: (raw: string): string =>
    `${iso(raw)} ليست مدة صالحة — اكتب الدقائق وثانيتين رقميتين مثل 2:07.`,
  rowReadout: (n: number, total: number, title: string | null): string =>
    title !== null && title !== ""
      ? `الصف ${arCount(n)} من ${arCount(total)} · ${iso(title)}`
      : `الصف ${arCount(n)} من ${arCount(total)}`,
  rowsSelected: (count: number): string =>
    `محدّد: ${arPlural(count, AR_ROWS_NOM)}`,
  titleBar: (project: string, date: string): string =>
    `${iso(project)} · ${date}`,
  timingLine: (air: string, target: string, over: string): string => {
    const delta = over.startsWith("-")
      ? `أقل ${iso(over.slice(1))}`
      : `أكثر ${iso(over)}`;
    return `البث ${iso(air)} · المستهدف ${iso(target)} · ${delta}`;
  },
  airWindow: "ضمن نافذة البث — لا يتغيّر نص الملقّن إلا عند إرساله.",
  editingCell: (names: readonly string[]): string =>
    names.length === 1
      ? `${iso(names[0] ?? "")} يحرّر هذه الخلية`
      : `${arJoin(names.map(iso))} يحرّرون هذه الخلية`,
  scriptOpen: (names: readonly string[]): string =>
    names.length === 1
      ? `${iso(names[0] ?? "")} يفتح هذا النص`
      : `${arJoin(names.map(iso))} يفتحون هذا النص`,
  changedAt: (name: string, time: string): string =>
    `غيّره ${iso(name)} عند ${time}`,
  previousValue: (who: string, when: string): string =>
    `القيمة السابقة — ${iso(who)} ${when}`,
  you: "أنت",
  restore: "استعادة",
  wasValue: (value: string | null): string =>
    value === null || value === "" ? "كانت فارغة" : `كانت ${iso(value)}`,
  deletedRows: (count: number): string =>
    `حُذف ${arPlural(count, AR_ROWS_NOM)}.`,
  pastedRows,
  droppedScript: (title: string): string => `أُضيف ${q(title)} كصف.`,
  droppedImport: (fileName: string): string =>
    `استُورد ${q(fileName)} في صف جديد.`,
  cannotAddFile: (fileName: string): string =>
    `تعذّرت إضافة ${q(fileName)} إلى جدول البث: يمكن إضافة نص من Manent أو ملف يقبل Manent استيراده فقط.`,
  cannotAddOtherProject: (title: string, project: string): string =>
    `تعذّرت إضافة ${q(title)} إلى جدول البث: يجب أن يكون نص الصف ضمن مشروع ${iso(project)}.`,
  splitIntoRows,
  startedScript: (title: string): string => `بدأ نص جديد لصف ${q(title)}.`,
  restoredCell: (
    column: string,
    place: RestoredRowPlace,
    value: string,
  ): string =>
    place.kind === "header"
      ? `استُعيد عمود ${column} في ${q(place.title)} إلى ${iso(value)}.`
      : `استُعيد عمود ${column} في الصف ${arCount(place.number)} إلى ${iso(value)}.`,
  rowUnnumbered: (title: string): string => `أصبح ${q(title)} بلا رقم الآن.`,
  rowNumbered: (title: string, n: number): string =>
    `أصبح ${q(title)} الصف ${arCount(n)} الآن.`,
  undidAddRow: "تم التراجع: إضافة صف.",
  undidAddHeaderRow: "تم التراجع: إضافة صف عنوان.",
  undidDelete: "تم التراجع: حذف.",
  undidMoveRows: "تم التراجع: نقل صفوف.",
  undidPaste: "تم التراجع: لصق.",
  undidSplitBySlug: "تم التراجع: تقسيم إلى صفوف حسب البند.",
  undidImportRows: "تم التراجع: استيراد صفوف من نص.",
  undidRestore: "تم التراجع: استعادة.",
  undidCellChange: (column: string, rowNumber: number): string =>
    `تم التراجع: تعديل ${column} في الصف ${arCount(rowNumber)}.`,
  newRundownFor: (date: string): string => `جدول بث جديد ليوم ${date}.`,
  rundownScope: "جدول البث",
  dateLabel: "التاريخ",
  airLabel: "موعد البث",
  airHint: (date: string): string => `توقيت 24 ساعة في ${date}، مثل 23:35`,
  targetLabel: "المدة المستهدفة",
  targetHint: "دقائق وثوانٍ مثل 42:00، أو ساعات مثل 1:02:07",
  airWindowStartsLabel: "تبدأ نافذة البث قبل",
  airWindowUnit: "دقيقة من البث",
  airWindowStartsValue: (minutes: number): string =>
    `قبل البث بمدة ${arCount(minutes)} دقيقة`,
  invalidAirTime: (raw: string): string =>
    `${iso(raw)} ليس وقتاً صالحاً — اكتبه بنظام 24 ساعة مثل 23:35.`,
  invalidTarget: (raw: string): string =>
    `${iso(raw)} ليست مدة صالحة — اكتب دقائق وثانيتين رقميتين مثل 42:00 أو ساعات مثل 1:02:07.`,
  invalidAirWindow: (raw: string): string =>
    `${iso(raw)} ليس عدد دقائق صالحاً — اكتب رقماً صحيحاً بين 0 و240.`,
  airTimeRequired: "يتطلب جدول البث موعد بث.",
  targetRequired: "يتطلب جدول البث مدة مستهدفة.",
  dateAlreadyHasRundown: (date: string): string =>
    `يوجد جدول بث ليوم ${date} بالفعل.`,
  continueMeta: (date: string, air: string): string =>
    `${date} · البث ${iso(air)}`,
  libraryDate: "التاريخ",
  libraryAir: "موعد البث",
  libraryRows: "الصفوف",
  libraryLastEdited: "آخر تعديل",
  rowCount: (count: number): string => arPlural(count, AR_ROWS_NOM),
  storyRowLabel: (n: number): string => `الصف ${arCount(n)}`,
  noRundownsYet: "لا توجد جداول بث بعد",
  newRundown: "جدول بث جديد",
  cannotOpenWithRole:
    "لا يمكنك فتح جدول البث بصلاحية «يمكنه العرض» أو «يمكنه التعليق» بعد. يعرض «العرض على الملقّن» ما تم إرساله.",
  presentOnPrompter: "العرض على الملقّن",
});
