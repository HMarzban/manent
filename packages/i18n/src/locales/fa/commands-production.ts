// Native Persian (fa) overlays for production, rundown, prompter, Ink, writing tools, submenus, whyNot clauses and key labels.
import { createFormatters } from "../../format.ts";
import { resolveLocale } from "../../negotiate.ts";
import type {
  CommandOverlay,
  I18nFormatters,
  WhyNotDynamicOverlay,
} from "../../types.ts";

let faFmt: I18nFormatters | null = null;
const faCount = (n: number): string => {
  if (faFmt === null) faFmt = createFormatters(resolveLocale("fa"));
  return faFmt.formatNumber(n);
};

export const FA_COMMANDS_PRODUCTION: Readonly<Record<string, CommandOverlay>> =
  Object.freeze({
    "production.lock": {
      label: "قفل برای تولید…",
      keywords: ["قفل", "صدور", "صفحه‌های آبی", "بازنگری", "تولید"],
    },
    "production.issue": { label: "صدور بازنگری…" },
    "production.recall": { label: "پس‌گرفتن بازنگری…" },
    "production.markRevised": { label: "نشانه‌گذاری به‌عنوان بازنگری‌شده" },
    "production.clearRevised": { label: "پاک کردن نشانهٔ بازنگری" },
    "production.lockPages": { label: "قفل یا باز کردن شمارهٔ صفحه‌ها" },
    "production.lockAPages": { label: "قفل صفحه‌های A" },
    "production.renumber": { label: "شماره‌گذاری دوباره" },
    "production.omitScene": { label: "حذف صحنه با حفظ شماره" },
    "production.bringBackScene": { label: "برگرداندن صحنه" },
    "production.changeLayout": { label: "تغییر چیدمان…" },
    "production.unlock": { label: "باز کردن قفل…" },
    "production.end": { label: "پایان تولید…" },
    "production.includeInSides": {
      label: "گنجاندن در صفحات فیلم‌برداری…",
      keywords: ["صفحات فیلم‌برداری", "سایدز", "ساید", "sides"],
    },
    "view.marks.collated": { label: "نشانه‌های بازنگری: گردآوری‌شده" },
    "view.marks.this_revision": {
      label: "نشانه‌های بازنگری: فقط همین بازنگری",
    },
    "view.marks.all": { label: "نشانه‌های بازنگری: همهٔ بازنگری‌ها" },
    "view.marks.since_full_draft": {
      label: "نشانه‌های بازنگری: از آخرین پیش‌نویس کامل",
    },
    "view.marks.none": { label: "نشانه‌های بازنگری: هیچ" },
    "view.colourRevised": { label: "رنگ‌آمیزی صفحه‌های بازنگری‌شده" },
    "timing.exclude": { label: "حذف از زمان‌سنجی", keywords: ["زمان‌سنجی"] },
    "timing.include": {
      label: "گنجاندن در زمان‌سنجی",
      keywords: ["زمان‌سنجی"],
    },
    "rundown.addRow": {
      label: "افزودن ردیف",
      keywords: ["جدول پخش", "راندان", "کنداکتور", "ردیف"],
    },
    "rundown.addHeaderRow": {
      label: "افزودن ردیف سرتیتر",
      keywords: ["جدول پخش", "راندان", "کنداکتور", "سرتیتر", "بخش"],
    },
    "rundown.deleteRows": {
      label: "حذف",
      keywords: ["جدول پخش", "راندان", "پاک کردن", "ردیف"],
    },
    "rundown.moveUp": {
      label: "انتقال به بالا",
      keywords: ["جدول پخش", "چینش", "ردیف"],
    },
    "rundown.moveDown": {
      label: "انتقال به پایین",
      keywords: ["جدول پخش", "چینش", "ردیف"],
    },
    "rundown.copyRows": { label: "کپی", keywords: ["جدول پخش", "ردیف"] },
    "rundown.pasteRows": { label: "چسباندن", keywords: ["جدول پخش", "ردیف"] },
    "rundown.openBeside": {
      label: "باز کردن در کنار متن",
      keywords: ["جدول پخش", "خبر", "متن"],
    },
    "rundown.importRows": {
      label: "وارد کردن ردیف‌ها از متن",
      keywords: ["جدول پخش", "بند", "تقسیم"],
    },
    "rundown.splitBySlug": { label: "تقسیم به ردیف‌ها بر پایهٔ بند" },
    "rundown.startScript": {
      label: "شروع متن",
      keywords: ["جدول پخش", "خبر", "آیتم", "اسکریپت"],
    },
    "rundown.previousValue": {
      label: "مقدار قبلی",
      keywords: ["جدول پخش", "سلول", "سابقه"],
    },
    "rundown.restorePrevious": {
      label: "بازگردانی",
      keywords: ["جدول پخش", "قبلی", "سلول"],
    },
    "rundown.columns": {
      label: "ستون‌ها",
      keywords: ["جدول پخش", "نمایش", "پنهان"],
    },
    "rundown.new": {
      label: "جدول پخش جدید",
      keywords: ["جدول پخش", "راندان", "کنداکتور", "برنامه", "اخبار"],
    },
    "rundown.leaveUnnumbered": {
      label: "بدون شماره بماند",
      keywords: ["جدول پخش", "ردیف", "شماره"],
    },
    "rundown.numberRow": {
      label: "شماره‌گذاری این ردیف",
      keywords: ["جدول پخش", "ردیف", "شماره"],
    },
    "prompter.send": {
      label: "ارسال به پرامپتر",
      keywords: ["پرامپتر", "تله‌پرامپتر", "اتوکیو", "متن‌خوان", "ارسال"],
    },
    "prompter.sendPrevious": {
      label: "ارسال نسخهٔ قبلی",
      keywords: ["پرامپتر", "تله‌پرامپتر"],
    },
    "view.presentOnPrompter": {
      label: "نمایش روی پرامپتر",
      keywords: ["پرامپتر", "تله‌پرامپتر", "اتوکیو", "متن‌خوان"],
    },
    "prompter.files": { label: "فایل‌های پرامپتر…" },
    "prompter.reopenFiles": { label: "فایل‌های پرامپتر…" },
    "prompter.stopFiles": { label: "توقف" },
    "prompter.takeControl": {
      label: "برعهده گرفتن کنترل",
      keywords: ["پرامپتر", "کنترل", "پیمایش"],
    },
    "prompter.takeOver": { label: "تحویل گرفتن کنترل" },
    "prompter.stopControlling": {
      label: "توقف کنترل",
      keywords: ["پرامپتر", "کنترل", "توقف"],
    },
    "prompter.jumpHere": {
      label: "پرش پرامپتر به اینجا",
      keywords: ["پرامپتر", "پرش", "پیمایش"],
    },
    "ink.play": {
      label: "اجرا",
      keywords: ["ink", "اینک", "بازی", "اجراکننده", "پلیر"],
    },
    "ink.playFromHere": {
      label: "اجرا از اینجا",
      keywords: ["ink", "اینک", "بازی", "گره", "صحنه"],
    },
    "ink.back": { label: "بازگشت", keywords: ["ink", "بازی", "اجراکننده"] },
    "ink.restart": {
      label: "شروع دوباره",
      keywords: ["ink", "بازی", "اجراکننده"],
    },
    "script.renameCharacter": {
      label: "تغییر نام شخصیت",
      keywords: ["شخصیت", "کاراکتر", "جایگزینی"],
    },
    "readAloud.start": {
      label: "روخوانی",
      keywords: ["خواندن با صدای بلند", "صدا", "شنیدن"],
    },
    "readAloud.stop": { label: "توقف" },
    "script.goal": {
      label: "هدف نگارش",
      keywords: ["هدف روزانه", "صفحه‌ها", "کلمه‌ها"],
    },
    "sprint.start": {
      label: "شروع نشست نگارش",
      keywords: ["اسپرینت", "تایمر", "شمارش معکوس", "دقیقه"],
    },
    "sprint.end": { label: "پایان" },
    "script.numbers": {
      label: "آمار",
      keywords: ["اعداد", "صفحه‌ها", "صحنه‌ها", "زمان اجرا", "دیالوگ"],
    },
    "script.reports": {
      label: "گزارش‌ها…",
      keywords: [
        "گزارش شخصیت‌ها",
        "گزارش صحنه‌ها",
        "گزارش لوکیشن‌ها",
        "csv",
        "pdf",
        "سطرهای ضبط دوباره",
      ],
    },
    "template.save": { label: "ذخیرهٔ الگو…" },
    "setting._turnOn": { label: "روشن کردن" },
    "setting._turnOff": { label: "خاموش کردن" },
  });

export const FA_SUBMENUS: Readonly<Record<string, string>> = Object.freeze({
  Theme: "حالت",
  theme: "حالت",
  "Interface size": "اندازهٔ رابط کاربری",
  interfaceSize: "اندازهٔ رابط کاربری",
  interface_size: "اندازهٔ رابط کاربری",
  Zoom: "بزرگ‌نمایی",
  zoom: "بزرگ‌نمایی",
  "Revision marks": "نشانه‌های بازنگری",
  revisionMarks: "نشانه‌های بازنگری",
  revision_marks: "نشانه‌های بازنگری",
  Writing: "نگارش",
  writing: "نگارش",
  "Start a … from this…": "شروع از این متن…",
  startFrom: "شروع از این متن…",
  start_from: "شروع از این متن…",
  Outline: "طرح کلی",
  outline: "طرح کلی",
  Tools: "ابزارها",
  tools: "ابزارها",
});

export const FA_WHY_NOT: Readonly<Record<string, string>> = Object.freeze({
  "needs a connection": "نیازمند اتصال به شبکه است",
  "needs a document open": "نیازمند باز بودن یک سند است",
  "needs a selection": "نیازمند انتخاب بخشی از متن است",
  "needs edit access": "نیازمند دسترسی ویرایش است",
  "needs edit access to this workspace":
    "نیازمند دسترسی ویرایش در این فضای کار است",
  "needs edit access to this board": "نیازمند دسترسی ویرایش در این تخته است",
  "needs the workspace to be ready": "نیازمند آماده شدن فضای کار است",
  "needs you signed in": "نیازمند ورود به حساب کاربری است",
  "needs this script synced first": "نیازمند همگام‌سازی این متن پیش از آن است",
  "needs this rundown synced first":
    "نیازمند همگام‌سازی این جدول پخش پیش از آن است",
  "needs a script row selected": "نیازمند انتخاب یک ردیف دارای متن است",
  "needs an earlier version sent to the prompter":
    "نیازمند نسخهٔ قبلی ارسال‌شده به پرامپتر است",
  "this row has nothing on the prompter":
    "هیچ متنی از این ردیف روی پرامپتر نیست",
  "needs pages selected in the Pages tab":
    "نیازمند انتخاب صفحه‌ها در زبانهٔ صفحه‌ها است",
  "needs someone presenting to the room": "نیازمند ارائهٔ شخصی به اتاق است",
  "needs someone driving": "نیازمند حضور یک گرداننده است",
  "works when someone else is driving":
    "زمانی کار می‌کند که شخص دیگری گرداننده باشد",
  "needs the caret in a speech": "نیازمند قرار گرفتن مکان‌نما در یک دیالوگ است",
  "needs the driver's caret in a speech":
    "نیازمند قرار گرفتن مکان‌نمای گرداننده در یک دیالوگ است",
  "needs an empty script whose outline has beats":
    "نیازمند متن خالی است که طرح کلی آن گام داشته باشد",
  "needs rows copied from a rundown":
    "نیازمند ردیف‌های کپی‌شده از جدول پخش است",
  "needs a cell with a previous value": "نیازمند سلولی با مقدار قبلی است",
  "can't change while page numbers are locked":
    "تا زمانی که شمارهٔ صفحه‌ها قفل است قابل تغییر نیست",
  "isn't part of the Ink format": "بخشی از قالب Ink نیست",
  "works on a manuscript": "فقط روی دست‌نویس کار می‌کند",
  "works on a script": "فقط روی متن کار می‌کند",
  "works in the Library": "فقط در کتابخانه کار می‌کند",
  "isn't running": "در حال اجرا نیست",
  "is already running": "هم‌اکنون در حال اجرا است",
  "isn't available while a sprint is on": "در میانهٔ نشست نگارش در دسترس نیست",
  "isn't available on the first row": "در ردیف اول در دسترس نیست",
  "isn't available on the last row": "در ردیف آخر در دسترس نیست",
  "isn't available at 50\u00a0%": "در بزرگ‌نمایی ۵۰٪ در دسترس نیست",
  "isn't available at 300\u00a0%": "در بزرگ‌نمایی ۳۰۰٪ در دسترس نیست",
});

export const FA_WHY_NOT_DYNAMIC: WhyNotDynamicOverlay = Object.freeze({
  waitingChanges: (count: number): string =>
    `نیازمند همگام‌سازی ${faCount(count)} تغییر در انتظار روی این دستگاه است`,
  driverCaretInSpeech: (name: string): string =>
    `نیازمند قرار گرفتن مکان‌نمای \u2068${name}\u2069 در یک دیالوگ است`,
});

export const FA_KEY_LABELS: Readonly<Record<string, string>> = Object.freeze({
  Mod: "Ctrl",
  Control: "Ctrl",
  Ctrl: "Ctrl",
  Alt: "Alt",
  Shift: "Shift",
  Enter: "Enter",
  Backspace: "Backspace",
  Delete: "Delete",
  Escape: "Esc",
  Esc: "Esc",
  Tab: "Tab",
  Space: "Space",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
});
