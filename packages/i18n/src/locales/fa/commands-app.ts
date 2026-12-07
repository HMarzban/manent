// Native Persian (fa) command overlays: app, navigation, library, series, board, outline, workspace and project commands.
import type { CommandOverlay } from "../../types.ts";

export const FA_COMMANDS_APP: Readonly<Record<string, CommandOverlay>> =
  Object.freeze({
    "app.palette": {
      label: "فرمان‌ها",
      keywords: ["فهرست فرمان‌ها", "جست‌وجو", "پالت"],
    },
    "app.goTo": {
      label: "رفتن به",
      keywords: ["برو به", "صفحه", "صحنه", "فصل"],
    },
    "app.preferences": {
      label: "ترجیحات",
      keywords: ["تنظیمات شخصی", "تنظیمات", "ترجیحات", "گزینه‌ها"],
    },
    "app.shortcuts": {
      label: "میان‌برهای صفحه‌کلید",
      keywords: ["ترجیحات صفحه‌کلید", "میان‌بر", "شورتکات"],
    },
    "app.aiPledge": {
      label: "تعهد هوش مصنوعی",
      keywords: ["حریم خصوصی", "هوش مصنوعی"],
    },
    "app.benchmarkReport": {
      label: "گزارش عملکرد",
      keywords: ["عملکرد", "سرعت", "زمان‌سنجی"],
    },
    "app.nextRegion": { label: "ناحیهٔ بعدی" },
    "app.previousRegion": { label: "ناحیهٔ قبلی" },
    "app.library": { label: "کتابخانه", keywords: ["پروژه‌ها", "خانه"] },
    "app.syncCentre": {
      label: "مرکز همگام‌سازی",
      keywords: ["همگام‌سازی", "سینک", "وضعیت"],
    },
    "app.signInToSync": { label: "ورود برای همگام‌سازی" },
    "app.switchPerson": { label: "تغییر کاربر", keywords: ["حساب", "شخص"] },
    "app.reloadToUpdate": { label: "بارگذاری دوباره برای به‌روزرسانی" },
    "app.install": { label: "نصب Manent", keywords: ["برنامه", "نصب"] },
    "app.preferencesWriting": {
      label: "ترجیحات: نگارش",
      keywords: ["نگارش", "نوشتن", "املا", "ماشین‌تحریر"],
    },
    "app.preferencesAppearance": {
      label: "ترجیحات: ظاهر",
      keywords: ["ظاهر", "پوسته", "حالت", "رنگ‌ها"],
    },
    "app.preferencesLanguage": {
      label: "ترجیحات: زبان",
      keywords: [
        "زبان",
        "تقویم",
        "خورشیدی",
        "میلادی",
        "قمری",
        "فارسی",
        "انگلیسی",
        "عربی",
        "فرانسوی",
        "اسپانیایی",
        "language",
        "calendar",
        "persian",
        "farsi",
        "locale",
      ],
    },
    "app.preferencesAccount": {
      label: "ترجیحات: حساب",
      keywords: ["حساب", "همگام‌سازی", "ورود"],
    },
    "app.preferencesDevice": {
      label: "ترجیحات: این مرورگر",
      labelActive: "ترجیحات: این دستگاه",
      keywords: ["دستگاه", "مرورگر", "ذخیره‌سازی", "درباره", "به‌روزرسانی"],
    },
    "app.openInBrowser": { label: "باز کردن در مرورگر" },
    "app.signOut": { label: "خروج از حساب" },
    "edit.undo": { label: "واگرد", keywords: ["آندو", "برگشت"] },
    "edit.redo": { label: "ازنو", keywords: ["ریدو"] },
    "edit.find": { label: "جست‌وجو", keywords: ["پیدا کردن", "جایگزینی"] },
    "settings.undo": { label: "واگرد" },
    "view.leftPanel": { label: "پانل کناری اول" },
    "view.sidePanel": { label: "پانل کناری" },
    "history.open": {
      label: "سابقه",
      keywords: ["سابقه نسخه‌ها", "تاریخچه", "هیستوری", "نسخه‌ها"],
    },
    "view.scenes": {
      label: "صحنه‌ها",
      keywords: ["صحنه‌ها", "سکانس", "فصل‌ها", "گره‌ها", "طرح کلی"],
    },
    "view.cuts": {
      label: "بریده‌ها",
      keywords: ["بریده‌ها", "کات‌ها", "بخش‌های بریده", "حذف‌شده‌ها"],
    },
    "view.details": {
      label: "جزئیات",
      keywords: ["جزئیات", "مشخصات", "اطلاعات"],
    },
    "view.comments": {
      label: "دیدگاه‌ها",
      keywords: ["دیدگاه", "نظر", "کامنت", "یادداشت", "گفت‌وگو"],
    },
    "view.pages": { label: "صفحه‌ها" },
    "view.focusMode": {
      label: "حالت تمرکز",
      keywords: ["تمرکز", "پنهان کردن پانل‌ها", "آرامش"],
    },
    "doc.scriptSettings": { label: "تنظیمات متن" },
    "doc.rename": { label: "تغییر نام" },
    "doc.linesPerPage": {
      label: "سطرها در هر صفحه",
      keywords: ["طول صفحه", "تعداد سطر"],
    },
    "doc.export": {
      label: "خروجی گرفتن…",
      keywords: ["pdf", "خروجی", "اکسپورت", "فایل"],
    },
    "doc.print": { label: "چاپ…" },
    "doc.openBeside": { label: "باز کردن در کنار متن" },
    "doc.duplicate": { label: "تکثیر", keywords: ["رونوشت", "کپی"] },
    "doc.duplicateVersion": { label: "تکثیر" },
    "doc.copyLink": {
      label: "کپی پیوند",
      keywords: ["پیوند", "لینک", "نشانی"],
    },
    "doc.moveToTrash": {
      label: "انتقال به زباله‌دان",
      keywords: ["زباله‌دان", "سطل زباله", "سطل بازیافت", "حذف"],
    },
    "nav.nextScene": { label: "صحنهٔ بعدی" },
    "nav.previousScene": { label: "صحنهٔ قبلی" },
    "nav.whereAmI": { label: "کجا هستم؟" },
    "library.newScript": {
      label: "متن جدید",
      keywords: ["اسکریپت", "فیلم‌نامه جدید"],
    },
    "library.newProject": { label: "پروژهٔ جدید" },
    "library.exportProject": { label: "خروجی گرفتن…" },
    "library.newFolder": {
      label: "پوشهٔ جدید",
      keywords: ["پوشه", "فولدر"],
    },
    "library.renameFolder": { label: "تغییر نام" },
    "library.moveToFolder": { label: "انتقال به پوشه", keywords: ["فولدر"] },
    "library.favourite": { label: "برگزیده", keywords: ["برگزیده‌ها", "نشان"] },
    "library.restore": { label: "بازگردانی", keywords: ["بازیابی"] },
    "library.search": { label: "جست‌وجو در این فضای کار" },
    "file.import": {
      label: "وارد کردن…",
      keywords: ["ورودی", "ایمپورت", "fdx", "fountain", "word", "pdf"],
    },
    "file.open": {
      label: "باز کردن…",
      keywords: ["باز کردن", "fdx", "fountain"],
    },
    "file.importAgain": { label: "وارد کردن دوباره به‌عنوان متن جدید" },
    "workspace.settings": {
      label: "تنظیمات فضای کار",
      keywords: [
        "فضای کار",
        "تنظیمات",
        "افراد",
        "اعلان‌ها",
        "پخش",
        "پرامپتر",
        "تله‌پرامپتر",
        "اتوکیو",
        "mos",
      ],
    },
    "project.openSettings": {
      label: "تنظیمات پروژه",
      keywords: ["پروژه", "تنظیمات"],
    },
    "project.readRate": {
      label: "نرخ خوانش",
      keywords: ["زمان‌سنجی", "سرعت خواندن", "نویسه در ثانیه"],
    },
    "project.targetPages": {
      label: "طول هدف",
      keywords: ["صفحه‌های هدف", "طول قسمت"],
    },
    "series.openBoard": {
      label: "تخته",
      keywords: ["تخته سریال", "بورد", "قسمت‌ها", "خطوط داستانی", "کارت‌ها"],
    },
    "board.addStoryline": {
      label: "افزودن خط داستانی",
      keywords: ["خط داستانی", "آرک", "ردیف"],
    },
    "board.addCard": {
      label: "افزودن کارت",
      keywords: ["کارت", "گام", "بیت", "بی‌ت"],
    },
    "board.linkScene": { label: "پیوند به صحنه", keywords: ["صحنه", "پیوند"] },
    "board.moveCardUp": { label: "انتقال کارت به بالا" },
    "board.moveCardDown": { label: "انتقال کارت به پایین" },
    "board.moveCardLeft": { label: "انتقال کارت به قسمت قبلی" },
    "board.moveCardRight": { label: "انتقال کارت به قسمت بعدی" },
    "board.print": {
      label: "چاپ تخته",
      keywords: ["چاپ", "تخته", "افقی", "pdf"],
    },
    "outline.startScript": {
      label: "شروع متن از طرح کلی",
      keywords: ["طرح کلی", "اوت‌لاین", "گام‌ها", "بیت", "عنوان صحنه"],
    },
    "demo.tour": { label: "تور راهنما", keywords: ["تور", "نمایش آزمایشی"] },
  });
