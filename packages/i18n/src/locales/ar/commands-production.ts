// GCC Arabic overlays for production, rundown, prompter, Ink, writing tools, submenus, whyNot clauses and key labels.
import { createFormatters } from "../../format.ts";
import { resolveLocale } from "../../negotiate.ts";
import { selectPlural } from "../../plural.ts";
import type {
  ArabicPluralForms,
  CommandOverlay,
  I18nFormatters,
  WhyNotDynamicOverlay,
} from "../../types.ts";

let arFmt: I18nFormatters | null = null;
const arCount = (n: number): string => {
  if (arFmt === null) arFmt = createFormatters(resolveLocale("ar"));
  return arFmt.formatCount(n);
};

const AR_WAITING_CHANGES: ArabicPluralForms = Object.freeze({
  zero: "0 تغييرات",
  one: "تغيير واحد",
  two: "تغييرين",
  few: (c: string) => `${c} تغييرات`,
  many: (c: string) => `${c} تغييراً`,
  other: (c: string) => `${c} تغيير`,
});

export const AR_COMMANDS_PRODUCTION: Readonly<Record<string, CommandOverlay>> =
  Object.freeze({
    "production.lock": {
      label: "إقفال للإنتاج…",
      keywords: ["إقفال", "توزيع", "صفحات زرقاء", "مراجعة"],
    },
    "production.issue": { label: "توزيع المراجعة…" },
    "production.recall": { label: "سحب المراجعة…" },
    "production.markRevised": { label: "وسم كمعدّل" },
    "production.clearRevised": { label: "إزالة وسم التعديل" },
    "production.lockPages": { label: "إقفال أو فتح أرقام الصفحات" },
    "production.lockAPages": { label: "إقفال صفحات A" },
    "production.renumber": { label: "إعادة الترقيم" },
    "production.omitScene": { label: "حذف المشهد مع إبقاء رقمه" },
    "production.bringBackScene": { label: "إرجاع المشهد" },
    "production.changeLayout": { label: "تغيير التخطيط…" },
    "production.unlock": { label: "فتح الأقفال…" },
    "production.end": { label: "إنهاء الإنتاج…" },
    "production.includeInSides": {
      label: "تضمين في صفحات التصوير…",
      keywords: ["صفحات التصوير", "سايدز", "sides"],
    },
    "view.marks.collated": { label: "علامات المراجعة: مجمّعة" },
    "view.marks.this_revision": { label: "علامات المراجعة: هذه المراجعة فقط" },
    "view.marks.all": { label: "علامات المراجعة: جميع المراجعات" },
    "view.marks.since_full_draft": {
      label: "علامات المراجعة: منذ آخر مسودة كاملة",
    },
    "view.marks.none": { label: "علامات المراجعة: بلا" },
    "view.colourRevised": { label: "تلوين الصفحات المعدّلة" },
    "timing.exclude": { label: "استبعاد من التوقيت", keywords: ["توقيت"] },
    "timing.include": { label: "تضمين في التوقيت", keywords: ["توقيت"] },
    "rundown.addRow": {
      label: "إضافة صف",
      keywords: ["جدول البث", "رنداون", "صف"],
    },
    "rundown.addHeaderRow": {
      label: "إضافة صف عنوان",
      keywords: ["جدول البث", "رنداون", "عنوان", "قسم"],
    },
    "rundown.deleteRows": {
      label: "حذف",
      keywords: ["جدول البث", "رنداون", "إزالة", "صف"],
    },
    "rundown.moveUp": {
      label: "تحريك للأعلى",
      keywords: ["جدول البث", "ترتيب", "صف"],
    },
    "rundown.moveDown": {
      label: "تحريك للأسفل",
      keywords: ["جدول البث", "ترتيب", "صف"],
    },
    "rundown.copyRows": { label: "نسخ", keywords: ["جدول البث", "صف"] },
    "rundown.pasteRows": { label: "لصق", keywords: ["جدول البث", "صف"] },
    "rundown.openBeside": {
      label: "فتح بجانبه",
      keywords: ["جدول البث", "خبر", "نص"],
    },
    "rundown.importRows": {
      label: "استيراد صفوف من النص",
      keywords: ["جدول البث", "بند", "تقسيم"],
    },
    "rundown.splitBySlug": { label: "تقسيم إلى صفوف حسب البند" },
    "rundown.startScript": {
      label: "بدء نص",
      keywords: ["جدول البث", "خبر", "فقرة"],
    },
    "rundown.previousValue": {
      label: "القيمة السابقة",
      keywords: ["جدول البث", "خلية", "سجل"],
    },
    "rundown.restorePrevious": {
      label: "استعادة",
      keywords: ["جدول البث", "سابق", "خلية"],
    },
    "rundown.columns": {
      label: "الأعمدة",
      keywords: ["جدول البث", "إخفاء", "إظهار"],
    },
    "rundown.new": {
      label: "جدول بث جديد",
      keywords: ["جدول البث", "رنداون", "برنامج", "أخبار"],
    },
    "rundown.leaveUnnumbered": {
      label: "ترك بدون رقم",
      keywords: ["جدول البث", "صف", "رقم"],
    },
    "rundown.numberRow": {
      label: "ترقيم هذا الصف",
      keywords: ["جدول البث", "صف", "رقم"],
    },
    "prompter.send": {
      label: "إرسال إلى الملقّن",
      keywords: ["ملقن", "برومبتر", "أوتوكيو", "إرسال"],
    },
    "prompter.sendPrevious": {
      label: "إرسال السابق",
      keywords: ["ملقن", "برومبتر"],
    },
    "view.presentOnPrompter": {
      label: "العرض على الملقّن",
      keywords: ["ملقن", "برومبتر", "شاشة التلقين"],
    },
    "prompter.files": { label: "ملفات الملقّن…" },
    "prompter.reopenFiles": { label: "ملفات الملقّن…" },
    "prompter.stopFiles": { label: "إيقاف" },
    "prompter.takeControl": {
      label: "تولّي التحكم",
      keywords: ["ملقن", "تحكم", "تمرير"],
    },
    "prompter.takeOver": { label: "استلام التحكم" },
    "prompter.stopControlling": {
      label: "إيقاف التحكم",
      keywords: ["ملقن", "تحكم", "إيقاف"],
    },
    "prompter.jumpHere": {
      label: "نقل الملقّن إلى هنا",
      keywords: ["ملقن", "قفز", "تمرير"],
    },
    "ink.play": {
      label: "تشغيل",
      keywords: ["ink", "لعبة", "مشغّل", "تجربة"],
    },
    "ink.playFromHere": {
      label: "التشغيل من هنا",
      keywords: ["ink", "لعبة", "عقدة", "مشهد"],
    },
    "ink.back": { label: "رجوع", keywords: ["ink", "لعبة", "مشغّل"] },
    "ink.restart": {
      label: "إعادة التشغيل",
      keywords: ["ink", "لعبة", "مشغّل"],
    },
    "script.renameCharacter": {
      label: "إعادة تسمية شخصية",
      keywords: ["شخصية", "إشارة", "استبدال"],
    },
    "readAloud.start": {
      label: "القراءة بصوت عالٍ",
      keywords: ["قراءة", "صوت", "استماع"],
    },
    "readAloud.stop": { label: "إيقاف" },
    "script.goal": {
      label: "الهدف",
      keywords: ["هدف الكتابة", "يومي", "صفحات", "كلمات"],
    },
    "sprint.start": {
      label: "بدء جلسة كتابة",
      keywords: ["مؤقت", "جلسة كتابة", "عد تنازلي", "دقائق"],
    },
    "sprint.end": { label: "إنهاء" },
    "script.numbers": {
      label: "الأرقام",
      keywords: ["إحصاءات", "صفحات", "مشاهد", "مدة العرض", "حوار"],
    },
    "script.reports": {
      label: "التقارير…",
      keywords: [
        "تقرير الشخصيات",
        "تقرير المشاهد",
        "تقرير المواقع",
        "csv",
        "pdf",
        "سطور إعادة التسجيل",
      ],
    },
    "template.save": { label: "حفظ القالب…" },
    "setting._turnOn": { label: "تفعيل" },
    "setting._turnOff": { label: "إيقاف" },
  });

export const AR_SUBMENUS: Readonly<Record<string, string>> = Object.freeze({
  Theme: "المظهر",
  theme: "المظهر",
  "Interface size": "حجم الواجهة",
  interfaceSize: "حجم الواجهة",
  interface_size: "حجم الواجهة",
  Zoom: "التكبير",
  zoom: "التكبير",
  "Revision marks": "علامات المراجعة",
  revisionMarks: "علامات المراجعة",
  revision_marks: "علامات المراجعة",
  Writing: "الكتابة",
  writing: "الكتابة",
  "Start a … from this…": "البدء من هذا…",
  startFrom: "البدء من هذا…",
  start_from: "البدء من هذا…",
  Outline: "المخطط",
  outline: "المخطط",
  Tools: "الأدوات",
  tools: "الأدوات",
});

export const AR_WHY_NOT: Readonly<Record<string, string>> = Object.freeze({
  "needs a connection": "يتطلب اتصالاً بالشبكة",
  "needs a document open": "يتطلب فتح مستند",
  "needs a selection": "يتطلب تحديد نص",
  "needs edit access": "يتطلب صلاحية التحرير",
  "needs edit access to this workspace":
    "يتطلب صلاحية التحرير في مساحة العمل هذه",
  "needs edit access to this board": "يتطلب صلاحية التحرير في هذه اللوحة",
  "needs the workspace to be ready": "يتطلب اكتمال تجهيز مساحة العمل",
  "needs you signed in": "يتطلب تسجيل الدخول",
  "needs this script synced first": "يتطلب مزامنة هذا النص أولاً",
  "needs this rundown synced first": "يتطلب مزامنة جدول البث هذا أولاً",
  "needs a script row selected": "يتطلب تحديد صف نص",
  "needs an earlier version sent to the prompter":
    "يتطلب وجود إصدار سابق مُرسل إلى الملقّن",
  "this row has nothing on the prompter": "لا يوجد نص لهذا الصف على الملقّن",
  "needs pages selected in the Pages tab": "يتطلب تحديد صفحات في تبويب الصفحات",
  "needs someone presenting to the room": "يتطلب وجود شخص يعرض للغرفة",
  "needs someone driving": "يتطلب وجود شخص يتولى التحكم",
  "works when someone else is driving": "يعمل عندما يتولى شخص آخر التحكم",
  "needs the caret in a speech": "يتطلب وضع المؤشر داخل حوار",
  "needs the driver's caret in a speech": "يتطلب وجود مؤشر المتحكم داخل حوار",
  "needs an empty script whose outline has beats":
    "يتطلب نصاً فارغاً يحتوي مخططه على نبضات",
  "needs rows copied from a rundown": "يتطلب نسخ صفوف من جدول بث",
  "needs a cell with a previous value": "يتطلب خلية لها قيمة سابقة",
  "can't change while page numbers are locked":
    "لا يمكن تغييره بينما أرقام الصفحات مقفلة",
  "isn't part of the Ink format": "ليس جزءاً من تنسيق Ink",
  "works on a manuscript": "يعمل في المخطوطات فقط",
  "works on a script": "يعمل في النصوص فقط",
  "works in the Library": "يعمل في المكتبة فقط",
  "isn't running": "غير قيد التشغيل",
  "is already running": "قيد التشغيل بالفعل",
  "isn't available while a sprint is on": "غير متاح أثناء سير جلسة كتابة",
  "isn't available on the first row": "غير متاح في الصف الأول",
  "isn't available on the last row": "غير متاح في الصف الأخير",
  "isn't available at 50\u00a0%": "غير متاح عند 50%",
  "isn't available at 300\u00a0%": "غير متاح عند 300%",
});

export const AR_WHY_NOT_DYNAMIC: WhyNotDynamicOverlay = Object.freeze({
  waitingChanges: (count: number): string =>
    `يتطلب مزامنة ${selectPlural("ar", count, AR_WAITING_CHANGES, arCount)} قيد الانتظار على هذا الجهاز أولاً`,
  driverCaretInSpeech: (name: string): string =>
    `يتطلب وجود مؤشر \u2068${name}\u2069 داخل حوار`,
});

export const AR_KEY_LABELS: Readonly<Record<string, string>> = Object.freeze({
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
