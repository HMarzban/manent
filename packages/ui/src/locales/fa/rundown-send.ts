// Native Persian (fa) UI catalogs: rundown version history and rundown Send/Export screen.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, faJoin, iso, q } from "./helpers.ts";

type MissingStoryRow =
  | { readonly kind: "numbered"; readonly number: number }
  | { readonly kind: "unnumbered"; readonly title: string };

const FILE_TYPE_LABELS = Object.freeze({
  rundown_pdf: "فایل PDF جدول پخش",
  rundown_scripts: "همهٔ متن‌ها در یک فایل PDF",
  variety_two_column: "فایل PDF دوستونه",
  prompter_text: "متن پرامپتر",
  brackets_list: "فهرست دستورهای فنی",
  rundown_json: "جدول پخش (JSON)",
});

function missingOnDevice(entries: readonly MissingStoryRow[]): string {
  const [only] = entries;
  if (only === undefined) return "";
  if (entries.length === 1) {
    const subject =
      only.kind === "numbered" ? `ردیف ${faCount(only.number)}` : q(only.title);
    return `${subject} روی این دستگاه ذخیره نشده و در فایل‌ها نیامده است`;
  }
  const allNumbered = entries.every((entry) => entry.kind === "numbered");
  if (allNumbered) {
    const numbers = entries.map((entry) =>
      faCount(entry.kind === "numbered" ? entry.number : 0),
    );
    return `ردیف‌های ${faJoin(numbers)} روی این دستگاه ذخیره نشده‌اند و در فایل‌ها نیامده‌اند`;
  }
  const labels = entries.map((entry) =>
    entry.kind === "numbered"
      ? `ردیف ${faCount(entry.number)}`
      : q(entry.title),
  );
  return `${faJoin(labels)} روی این دستگاه ذخیره نشده‌اند و در فایل‌ها نیامده‌اند`;
}

export const FA_RUNDOWN_HISTORY: UiWordTables["rundownHistory"] = Object.freeze(
  {
    modes: ["در جدول", "در کنار هم", "همان‌گونه که بود"] as const,
    added: "افزوده‌شده",
    removed: "حذف‌شده",
    movedUpFrom: (n: number): string => `↑ از ${faCount(n)}`,
    movedDownFrom: (n: number): string => `↓ از ${faCount(n)}`,
    wasValue: (value: string): string => `پیش‌تر: ${iso(value)}`,
    wasEmpty: "پیش‌تر خالی بود",
    emptyValue: "خالی",
    sideBySideTooNarrow: "نیازمند پنجرهٔ پهن‌تر",
    restoreTitle: (ref: string): string => `بازگردانی ${ref}؟`,
    restoreButton: (ref: string): string => `بازگردانی ${ref}`,
    restoreBody:
      "جدول پخش به شکل کنونی‌اش با نام «پیش از بازگردانی» ذخیره می‌شود.",
    restoreRowTitle: (n: number, ref: string): string =>
      `بازگردانی ردیف ${faCount(n)} از ${ref}؟`,
    restoreRowButton: (n: number): string => `بازگردانی ردیف ${faCount(n)}`,
    restoreRowBody: (n: number): string =>
      `ردیف ${faCount(n)} به شکل کنونی‌اش در «پیش از بازگردانی» ذخیره می‌شود و باقی جدول پخش دست‌نخورده می‌ماند.`,
    restoreHeaderTitle: (title: string, ref: string): string =>
      `بازگردانی ${q(title)} از ${ref}؟`,
    restoreHeaderButton: (title: string): string => `بازگردانی ${q(title)}`,
    restoreHeaderBody: (title: string): string =>
      `${q(title)} به شکل کنونی‌اش در «پیش از بازگردانی» ذخیره می‌شود و باقی جدول پخش دست‌نخورده می‌ماند.`,
    inAirWindow:
      "در بازهٔ پخش — متن پرامپتر تا زمانی که آن را نفرستید تغییر نمی‌کند.",
    changeAnnouncement: (
      i: number,
      n: number,
      rowNum: number,
      title: string,
      column: string,
      oldVal: string,
      newVal: string,
    ): string =>
      `تغییر ${faCount(i)} از ${faCount(n)}: ردیف ${faCount(rowNum)}، ${iso(title)}، ستون ${column} از ${iso(oldVal)} به ${iso(newVal)} تغییر کرد.`,
    rowAddedAnnouncement: (
      i: number,
      n: number,
      rowNum: number,
      title: string,
    ): string =>
      `تغییر ${faCount(i)} از ${faCount(n)}: ردیف ${faCount(rowNum)}، ${iso(title)}، افزوده شد.`,
    rowRemovedAnnouncement: (
      i: number,
      n: number,
      rowNum: number,
      title: string,
    ): string =>
      `تغییر ${faCount(i)} از ${faCount(n)}: ردیف ${faCount(rowNum)}، ${iso(title)}، حذف شد.`,
    rowMovedAnnouncement: (
      i: number,
      n: number,
      rowNum: number,
      title: string,
      fromNum: number,
    ): string =>
      `تغییر ${faCount(i)} از ${faCount(n)}: ردیف ${faCount(rowNum)}، ${iso(title)}، از ردیف ${faCount(fromNum)} جابه‌جا شد.`,
  },
);

export const FA_RUNDOWN_SEND: UiWordTables["rundownSend"] = Object.freeze({
  types: FILE_TYPE_LABELS,
  exportTitle: (files: number): string =>
    files === 0 ? "خروجی" : `خروجی ${faCounted(files, "فایل")}`,
  exporting: (files: number): string =>
    `در حال خروجی گرفتن از ${faCounted(files, "فایل")}…`,
  needsFileType: "نیازمند انتخاب دست‌کم یک نوع فایل در بخش «با قالب»",
  print: "چاپ",
  printTitle: (pages: number): string => `چاپ ${faCounted(pages, "صفحه")}`,
  preparing: (pages: number): string =>
    `در حال آماده‌سازی ${faCounted(pages, "صفحه")}…`,
  printFailed: (title: string): string =>
    `آماده‌سازی ${q(title)} برای چاپ انجام نشد. دوباره تلاش کنید.`,
  rows: "ردیف‌ها",
  columns: "ستون‌ها",
  allRows: "همهٔ ردیف‌ها",
  rowsRange: (from: string, to: string): string =>
    `ردیف‌های ${iso(from)} تا ${iso(to)}`,
  firstRow: "نخستین ردیف",
  lastRow: "آخرین ردیف",
  rowOutOfRange: (raw: string, total: number): string =>
    `${iso(raw)} ردیفی در این جدول پخش نیست — این جدول ردیف‌های ۱ تا ${faCount(total)} را دارد.`,
  firstBeforeLast: "نخستین ردیف باید پیش از آخرین ردیف باشد.",
  columnsApply: "ستون‌ها بر فایل PDF جدول پخش اعمال می‌شوند.",
  missingOnDevice,
  exportFailed: (title: string): string =>
    `خروجی گرفتن از ${q(title)} انجام نشد. دوباره تلاش کنید.`,
  exported: (title: string): string => `خروجی ${q(title)} ذخیره شد.`,
});
