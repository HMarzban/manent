// GCC Arabic studio workspace folders and ChooseScreen miniature folio previews across all six personas.
import type { LocaleFolderSpec, LocaleFolioSpec } from "../types.ts";

export const AR_FOLDERS: readonly LocaleFolderSpec[] = Object.freeze([
  Object.freeze({
    slug: "scripted",
    name: "الدراما والكتابة",
    parentSlug: null,
    projectSlugs: Object.freeze([]),
  }),
  Object.freeze({
    slug: "scripted/cinema-series",
    name: "السينما والمسلسلات",
    parentSlug: "scripted",
    projectSlugs: Object.freeze(["rimal-al-khor", "sahil-al-doha"]),
  }),
  Object.freeze({
    slug: "scripted/books-stage",
    name: "الكتب والمسرح",
    parentSlug: "scripted",
    projectSlugs: Object.freeze(["daftar-al-lulu", "qahwa-ala-al-corniche"]),
  }),
  Object.freeze({
    slug: "broadcast",
    name: "الأخبار والبث المباشر",
    parentSlug: null,
    projectSlugs: Object.freeze(["nashrat-al-khaleej"]),
  }),
]);

export const AR_FOLIO: LocaleFolioSpec = Object.freeze({
  studioSummaryBadge: "استوديو الخليج · 5 مشاريع",
  blankOpening: "داخلي. مكتب الاستوديو - نهار",
  rundownRows: Object.freeze([
    Object.freeze({
      code: "01",
      label: "قطار الخليج: تجارب الدوحة والرياض",
      time: "01:45",
    }),
    Object.freeze({
      code: "02",
      label: "دبي: أرشيف الخليج السينمائي",
      time: "01:50",
    }),
    Object.freeze({
      code: "03",
      label: "ختام: ساعة البحرين البحرية",
      time: "00:55",
    }),
  ]),
  rundownTotal: "04:30",
  rundownBadge: "على الملقّن",
  personas: Object.freeze({
    dana: Object.freeze({
      deskTitle: "استوديو الخليج · رمال الخور",
      revisionLabel: "المسودة البيضاء",
      workspaceSummary: "استوديو الخليج · 5 مشاريع",
      sheetPage: "14.",
      sheetHeading: "خارجي. رصيف خور دبي - فجر",
      sheetLine:
        "ضباب الفجر يلامس خشب «البوم» القديم. راشد يضبط المسجّل قرب الماء.",
      sheetSpeaker: "راشد",
      sheetDialogue:
        "أصغِ للخشب قبل أن تصل الحفارات — الدفتر ما زال في المخزن السفلي.",
      sheetNote: "",
    }),
    sam: Object.freeze({
      deskTitle: "استوديو الخليج · ساحل الدوحة",
      revisionLabel: "نسخة العمل",
      workspaceSummary: "استوديو الخليج · مسلسل وكتاب",
      sheetPage: "1.",
      sheetHeading: "خارجي. مرسى الوكرة - صباح",
      sheetLine:
        "مراكب الصيد تصطف بمحاذاة الرصيف الحجري. مريم تراجع سجل المدّ والجزر.",
      sheetSpeaker: "طارق",
      sheetDialogue: "المرسى ليس مجرد أرصفة يا مريم — هذه خريطة العائلة كلها.",
      sheetNote: "محفوظ على هذا الجهاز",
    }),
    priya: Object.freeze({
      deskTitle: "رمال الخور · الصفحات الزرقاء",
      revisionLabel: "المراجعة الزرقاء",
      workspaceSummary: "استوديو الخليج · 5 مشاريع",
      sheetPage: "42A.",
      sheetHeading: "12A  داخلي. ورشة السفن الخشبية - ليل  12A",
      sheetLine: "نشارة خشب الساج تغطي المنضدة. ضوء مصباح واحد فوق الخريطة.",
      sheetSpeaker: "نورة",
      sheetDialogue:
        "أبقِ إقفال الصفحات ثابتاً — الصفحات الزرقاء جاهزة للتوزيع.",
      sheetNote: "*",
    }),
    leo: Object.freeze({
      deskTitle: "استوديو الخليج · جولة تعليقات",
      revisionLabel: "يمكنه التعليق",
      workspaceSummary: "استوديو الخليج · قراءة وتعليق",
      sheetPage: "28.",
      sheetHeading: "داخلي. غرفة الأرشيف الصوتي - مساء",
      sheetLine: "شريط البكرة يدور ببطء. صوت الموج يتداخل مع نداء البحارة.",
      sheetSpeaker: "نورة",
      sheetDialogue: "لا أحد وقّع تصريح إغلاق الرصيف قبل الفجر.",
      sheetNote: "ملاحظة ممتازة — أبقِ وقفة الشريط الصوتي قبل دخول نورة.",
    }),
    ana: Object.freeze({
      deskTitle: "نشرة الخليج المسائية · جدول بث مباشر",
      revisionLabel: "جدول بث مباشر",
      workspaceSummary: "استوديو الخليج · أخبار",
      sheetPage: "مباشر",
      sheetHeading: "نشرة الخليج المسائية",
      sheetLine: "موقّتة مباشرةً ومُرسلة فوراً إلى الملقّن.",
      sheetSpeaker: "خالد",
      sheetDialogue:
        "انطلقت فجر اليوم التجارب التشغيلية لقطار الخليج بين الدوحة والرياض.",
      sheetNote: "04:30",
    }),
    you: Object.freeze({
      deskTitle: "مكتبك · مساحة عمل نظيفة",
      revisionLabel: "مساحة عمل فارغة",
      workspaceSummary: "مكتبك · فارغة",
      sheetPage: "1.",
      sheetHeading: "داخلي. مكتب الاستوديو - نهار",
      sheetLine: "صفحة نظيفة على مكتبك الخاص. لا شيء يغادر هذا الجهاز.",
      sheetSpeaker: "",
      sheetDialogue: "",
      sheetNote: "",
    }),
  }),
});
