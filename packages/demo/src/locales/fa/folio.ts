// ChooseScreen miniature folio previews for all six personas in «استودیو نگارش» (Persian RTL).
import type { LocaleFolioSpec } from "../types.ts";

export const FA_FOLIO: LocaleFolioSpec = Object.freeze({
  studioSummaryBadge: "استودیو نگارش · ۵ پروژه",
  blankOpening: "داخلی. میز استودیو - روز",
  rundownRows: Object.freeze([
    { code: "۰۱", label: "قطار برقی حومهٔ تهران و کرج", time: "۰۱:۴۵" },
    { code: "۰۲", label: "نمایشگاه نسخ خطی کتابخانهٔ ملی", time: "۰۱:۵۰" },
    { code: "۰۳", label: "تنظیم ساعت آفتابی بازار اصفهان", time: "۰۰:۵۵" },
  ]),
  rundownTotal: "۰۴:۳۰",
  rundownBadge: "روی پرامپتر",
  personas: Object.freeze({
    dana: Object.freeze({
      deskTitle: "استودیو نگارش · ایستگاه آخر باران",
      revisionLabel: "پیش‌نویس سفید",
      workspaceSummary: "استودیو نگارش · ۵ پروژه",
      sheetPage: "۱۴.",
      sheetHeading: "داخلی. آپاراتخانهٔ سینما خورشید - شب",
      sheetLine:
        "صدای باران از نورگیر سقفی می‌پیچد. فرهاد حلقهٔ ۳۵ میلی‌متری را زیر نور می‌گیرد.",
      sheetSpeaker: "فرهاد",
      sheetDialogue:
        "این حلقه را با عجله نبند مهتاب، نیمی از صدای شهر توی همین نوار مانده.",
      sheetNote: "",
    }),
    sam: Object.freeze({
      deskTitle: "استودیو نگارش · کوچهٔ بادگیرها",
      revisionLabel: "نسخهٔ کاری",
      workspaceSummary: "استودیو نگارش · سریال و کتاب",
      sheetPage: "۱.",
      sheetHeading: "خارجی. حیاط کارگاه کاشی، یزد - صبح",
      sheetLine:
        "سایهٔ بادگیر روی حوض فیروزه‌ای می‌افتد. سهراب دفترچهٔ تقسیم آب را ورق می‌زند.",
      sheetSpeaker: "نرگس",
      sheetDialogue:
        "اگر دفتر قنات را تحویل بدهیم، هیچ‌کس جای سنگاب قدیم را به یاد نمی‌آورد.",
      sheetNote: "ذخیره‌شده روی این دستگاه",
    }),
    priya: Object.freeze({
      deskTitle: "ایستگاه آخر باران · صفحه‌های آبی",
      revisionLabel: "بازنگری آبی",
      workspaceSummary: "استودیو نگارش · ۵ پروژه",
      sheetPage: "۴۲الف.",
      sheetHeading: "۱۲الف  خارجی. خیابان لاله‌زار - شب  ۱۲الف",
      sheetLine: "چراغ‌های سردر سینما روی آسفالت خیس می‌لرزند.",
      sheetSpeaker: "مهتاب",
      sheetDialogue:
        "قفل صفحه‌ها را نگه دار، نسخهٔ آبی پنج دقیقهٔ دیگر صادر می‌شود.",
      sheetNote: "*",
    }),
    leo: Object.freeze({
      deskTitle: "استودیو نگارش · دور دیدگاه‌ها",
      revisionLabel: "مجاز به دیدگاه",
      workspaceSummary: "استودیو نگارش · خواندن و دیدگاه",
      sheetPage: "۲۸.",
      sheetHeading: "داخلی. سکوی چهار راه‌آهن - سپیده‌دم",
      sheetLine:
        "بخار چای در هوای سرد می‌پیچد. قطار شمال آهسته وارد سکو می‌شود.",
      sheetSpeaker: "فرهاد",
      sheetDialogue: "کلید بایگانی را فقط به کسی می‌دهم که بلد باشد گوش بدهد.",
      sheetNote: "مکث پیش از دیالوگ فرهاد صحنه را عمیق‌تر می‌کند؛ نگهش دارید.",
    }),
    ana: Object.freeze({
      deskTitle: "بخش خبری ساعت ۲۱ · جدول پخش زنده",
      revisionLabel: "جدول پخش زنده",
      workspaceSummary: "استودیو نگارش · اخبار",
      sheetPage: "زنده",
      sheetHeading: "بخش خبری ساعت ۲۱",
      sheetLine: "زمان‌سنجی زنده و ارسال فوری به پرامپتر.",
      sheetSpeaker: "آرش",
      sheetDialogue:
        "حرکت آزمایشی قطار برقی حومهٔ تهران و کرج از بامداد امروز آغاز شد.",
      sheetNote: "۰۴:۳۰",
    }),
    you: Object.freeze({
      deskTitle: "میز شما · فضای کار پاکیزه",
      revisionLabel: "فضای کار خالی",
      workspaceSummary: "میز شما · خالی",
      sheetPage: "۱.",
      sheetHeading: "داخلی. میز استودیو - روز",
      sheetLine:
        "برگهٔ پاکیزه‌ای روی میز خودتان. هیچ‌چیز از این دستگاه خارج نمی‌شود.",
      sheetSpeaker: "",
      sheetDialogue: "",
      sheetNote: "",
    }),
  }),
});
