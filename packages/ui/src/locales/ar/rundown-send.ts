// GCC Arabic UI catalogs: rundown version history and rundown Send/Export screen.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_FILES_OBL,
  AR_PAGES_OBL,
  arCount,
  arJoin,
  arPlural,
  iso,
  q,
} from "./helpers.ts";

type MissingStoryRow =
  | { readonly kind: "numbered"; readonly number: number }
  | { readonly kind: "unnumbered"; readonly title: string };

const FILE_TYPE_LABELS = Object.freeze({
  rundown_pdf: "ملف PDF لجدول البث",
  rundown_scripts: "جميع النصوص في ملف PDF واحد",
  variety_two_column: "ملف PDF بعمودين",
  prompter_text: "نص الملقّن",
  brackets_list: "قائمة التوجيهات التقنية",
  rundown_json: "جدول البث (JSON)",
});

function missingOnDevice(entries: readonly MissingStoryRow[]): string {
  const [only] = entries;
  if (only === undefined) return "";
  if (entries.length === 1) {
    const subject =
      only.kind === "numbered" ? `الصف ${arCount(only.number)}` : q(only.title);
    return `${subject} غير محفوظ على هذا الجهاز واستُبعد من الملفات`;
  }
  const allNumbered = entries.every((entry) => entry.kind === "numbered");
  if (allNumbered) {
    const numbers = entries.map((entry) =>
      arCount(entry.kind === "numbered" ? entry.number : 0),
    );
    return `الصفوف ${arJoin(numbers)} غير محفوظة على هذا الجهاز واستُبعدت من الملفات`;
  }
  const labels = entries.map((entry) =>
    entry.kind === "numbered"
      ? `الصف ${arCount(entry.number)}`
      : q(entry.title),
  );
  return `${arJoin(labels)} غير محفوظة على هذا الجهاز واستُبعدت من الملفات`;
}

export const AR_RUNDOWN_HISTORY: UiWordTables["rundownHistory"] = Object.freeze(
  {
    modes: ["في الجدول", "جنباً إلى جنب", "كما كان"] as const,
    added: "مضاف",
    removed: "محذوف",
    movedUpFrom: (n: number): string => `↑ من ${arCount(n)}`,
    movedDownFrom: (n: number): string => `↓ من ${arCount(n)}`,
    wasValue: (value: string): string => `كان ${iso(value)}`,
    wasEmpty: "كان فارغاً",
    emptyValue: "فارغ",
    sideBySideTooNarrow: "يتطلب نافذة أوسع",
    restoreTitle: (ref: string): string => `استعادة ${ref}؟`,
    restoreButton: (ref: string): string => `استعادة ${ref}`,
    restoreBody: "يُحفظ جدول البث كما هو الآن باسم «قبل الاستعادة».",
    restoreRowTitle: (n: number, ref: string): string =>
      `استعادة الصف ${arCount(n)} من ${ref}؟`,
    restoreRowButton: (n: number): string => `استعادة الصف ${arCount(n)}`,
    restoreRowBody: (n: number): string =>
      `يُحفظ الصف ${arCount(n)} كما هو الآن في «قبل الاستعادة»، ويبقى سائر جدول البث دون تغيير.`,
    restoreHeaderTitle: (title: string, ref: string): string =>
      `استعادة ${q(title)} من ${ref}؟`,
    restoreHeaderButton: (title: string): string => `استعادة ${q(title)}`,
    restoreHeaderBody: (title: string): string =>
      `يُحفظ ${q(title)} كما هو الآن في «قبل الاستعادة»، ويبقى سائر جدول البث دون تغيير.`,
    inAirWindow: "ضمن نافذة البث — يبقى نص الملقّن كما هو حتى ترسله.",
    changeAnnouncement: (
      i: number,
      n: number,
      rowNum: number,
      title: string,
      column: string,
      oldVal: string,
      newVal: string,
    ): string =>
      `التغيير ${arCount(i)} من ${arCount(n)}: الصف ${arCount(rowNum)}، ${iso(title)}، تغيّر ${column} من ${iso(oldVal)} إلى ${iso(newVal)}.`,
    rowAddedAnnouncement: (
      i: number,
      n: number,
      rowNum: number,
      title: string,
    ): string =>
      `التغيير ${arCount(i)} من ${arCount(n)}: أُضيف الصف ${arCount(rowNum)}، ${iso(title)}.`,
    rowRemovedAnnouncement: (
      i: number,
      n: number,
      rowNum: number,
      title: string,
    ): string =>
      `التغيير ${arCount(i)} من ${arCount(n)}: أُزيل الصف ${arCount(rowNum)}، ${iso(title)}.`,
    rowMovedAnnouncement: (
      i: number,
      n: number,
      rowNum: number,
      title: string,
      fromNum: number,
    ): string =>
      `التغيير ${arCount(i)} من ${arCount(n)}: نُقل الصف ${arCount(rowNum)}، ${iso(title)}، من ${arCount(fromNum)}.`,
  },
);

export const AR_RUNDOWN_SEND: UiWordTables["rundownSend"] = Object.freeze({
  types: FILE_TYPE_LABELS,
  exportTitle: (files: number): string =>
    files === 0 ? "تصدير" : `تصدير ${arPlural(files, AR_FILES_OBL)}`,
  exporting: (files: number): string =>
    `جارٍ تصدير ${arPlural(files, AR_FILES_OBL)}…`,
  needsFileType: "يتطلب اختيار نوع ملف واحد على الأقل تحت «بصيغة»",
  print: "طباعة",
  printTitle: (pages: number): string =>
    `طباعة ${arPlural(pages, AR_PAGES_OBL)}`,
  preparing: (pages: number): string =>
    `جارٍ تجهيز ${arPlural(pages, AR_PAGES_OBL)}…`,
  printFailed: (title: string): string =>
    `تعذّر تجهيز ${q(title)} للطباعة. حاول مجدداً.`,
  rows: "الصفوف",
  columns: "الأعمدة",
  allRows: "كل الصفوف",
  rowsRange: (from: string, to: string): string =>
    `الصفوف من ${iso(from)} إلى ${iso(to)}`,
  firstRow: "الصف الأول",
  lastRow: "الصف الأخير",
  rowOutOfRange: (raw: string, total: number): string =>
    `${iso(raw)} ليس صفاً في جدول البث هذا — يضم صفوفاً من 1 إلى ${arCount(total)}.`,
  firstBeforeLast: "يجب أن يسبق الصف الأول الصف الأخير.",
  columnsApply: "تنطبق الأعمدة على ملف PDF لجدول البث.",
  missingOnDevice,
  exportFailed: (title: string): string =>
    `تعذّر تصدير ${q(title)}. حاول مجدداً.`,
  exported: (title: string): string => `تم تصدير ${q(title)}.`,
});
