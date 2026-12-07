// GCC Arabic UI catalogs: editor elements/placeholders/export/print, header/footer, layout settings and graphics.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_FILES_OBL,
  AR_LINES_NOM,
  AR_PAGES_OBL,
  arCount,
  arPlural,
  iso,
  q,
} from "./helpers.ts";

export const AR_EDITOR: UiWordTables["editor"] = Object.freeze({
  elements: {
    scene_heading: "عنوان المشهد",
    action: "وصف",
    character: "شخصية",
    parenthetical: "توجيه أدائي",
    dialogue: "حوار",
    transition: "انتقال",
    shot: "لقطة",
    general: "عام",
    slug: "بند",
    bracket: "توجيه تقني",
    emote: "تعبير انفعالي",
    camera: "كاميرا",
    engine: "توجيه محرك اللعبة",
    chapter: "فصل",
    subheading: "عنوان فرعي",
    epigraph: "اقتباس استهلالي",
    body: "متن",
    quote: "اقتباس",
    break: "فاصل",
    group: "قسم",
    page_break: "فاصل صفحات",
    ink_line: "سطر Ink",
  },
  actBreaks: {
    new_act: "فصل درامي جديد",
    end_of_act: "نهاية الفصل الدرامي",
    teaser: "مقدمة تشويقية",
    tag: "مشهد ختامي",
  },
  stagePlay: { scene_heading: "مشهد", action: "إرشاد مسرحي" },
  podcast: { slug: "فقرة", bracket: "إشارة" },
  placeholders: {
    scene_heading: "عنوان المشهد — اكتب INT. أو EXT.",
    action: "وصف · اضغط Tab لإدراج شخصية",
    character: "شخصية — اكتب اسماً",
    parenthetical: "توجيه أدائي — طريقة نطق السطر",
    dialogue: "حوار — ما تقوله الشخصية",
    transition: "انتقال — مثلاً: قطع إلى:",
    shot: "لقطة — مثلاً: لقطة قريبة على",
    general: "عام — نص بلا تخطيط خاص",
    group: "قسم — اسم لمجموعة مشاهد، ولا يُطبع",
    slug: "بند — سمِّ هذا الجزء من البرنامج",
    bracket: "توجيه تقني — تعليمات البث؛ يضبط T=0:30 مدتها",
    emote: "تعبير انفعالي — رد فعل الشخصية",
    camera: "كاميرا — حركة الكاميرا",
    engine: "توجيه محرك اللعبة — تعليمة للمحرك",
    chapter: "فصل — عنوان الفصل",
    subheading: "عنوان فرعي — قسم داخل الفصل",
    epigraph: "اقتباس استهلالي — عبارة مفتتحة",
    body: "متن — نص الفصل",
    quote: "اقتباس — مقطع مميز عن المتن",
    break: "فاصل — وقفة بين المشاهد داخل الفصل",
    ink_line: "سطر Ink — نص القصة؛ تبدأ * خياراً وتبدأ === عقدة",
  },
  actBreakPlaceholders: {
    new_act: "فصل درامي جديد — مثلاً: الفصل الثاني",
    end_of_act: "نهاية الفصل الدرامي — مثلاً: نهاية الفصل الأول",
    teaser: "مقدمة تشويقية — المشاهد قبل الفصل الأول",
    tag: "مشهد ختامي — المشهد بعد الفصل الأخير",
  },
  stagePlayPlaceholders: {
    scene_heading: "مشهد — رقمه ومكان وقوعه",
    action: "إرشاد مسرحي · اضغط Tab لإدراج شخصية",
  },
  podcastPlaceholders: {
    slug: "فقرة — سمِّ هذا الجزء من الحلقة",
    bracket: "إشارة — موسيقى أو صوت أو توجيه؛ يضبط T=0:30 مدتها",
  },
  gameGeneralPlaceholder: "عام — نص، أو * لإدراج خيار و- لإدراج نقطة التقاء",
  picker: "العنصر",
  titlePage: {
    title: "العنوان",
    credit: "التنسيب",
    authors: "المؤلفون",
    source: "المصدر",
    contact: "بيانات التواصل",
    draft: "المسودة",
    cast: "قائمة الشخصيات",
    setting: "الزمان والمكان",
    summary: "الملخص",
  },
  bookMatter: {
    subtitle: "العنوان الفرعي",
    isbn: "ISBN",
    copyright: "حقوق النشر",
    dedication: "الإهداء",
    acknowledgments: "الشكر والتقدير",
    aboutAuthor: "عن المؤلف",
    addCover: "إضافة صورة غلاف",
    replaceCover: "استبدال الغلاف",
    removeCover: "إزالة الغلاف",
    addMatter: (label: string): string => `+ ${label}`,
  },
  elementButton: (label: string): string => `العنصر: ${label}`,
  reasons: {
    needsTwoSpeeches: "يتطلب حوارين على الأقل",
    notInFormat: (format: string): string => `ليس جزءاً من تنسيق ${format}`,
    readOnly: "غير متاح في صفحة للقراءة فقط",
  },
  offFontNote:
    "خارج خط النص المعتمد — قد تختلف فواصل الصفحات قرب هذا النص ولن يُطبع بالشكل الصحيح.",
  pageStart: (label: string): string => `الصفحة ${iso(label)}`,
  personArrived: (name: string): string => `انضم ${iso(name)}`,
  personLeft: (name: string): string => `غادر ${iso(name)}`,
  pastComfortLimit: (title: string): string =>
    `يتجاوز طول ${q(title)} الحد المريح لهذا الجهاز، لذا قد تبطؤ الكتابة.`,
  splitIntoParts: "تقسيم إلى أجزاء",
  layout: {
    group: "التخطيط",
    alignment: "المحاذاة",
    indent: "المسافة البادئة",
    width: "العرض",
    spaceBefore: "مسافة قبل الفقرة",
    left: "يسار",
    centre: "وسط",
    right: "يمين",
    inches: (n: string): string => `${iso(n)} بوصة`,
    lines: (n: number): string => arPlural(n, AR_LINES_NOM),
  },
  send: {
    exportTitle: (files: number): string =>
      `تصدير ${arPlural(files, AR_FILES_OBL)}`,
    printTitle: (pages: number): string =>
      `طباعة ${arPlural(pages, AR_PAGES_OBL)}`,
    print: "طباعة",
    exporting: (files: number): string =>
      `جارٍ تصدير ${arPlural(files, AR_FILES_OBL)}…`,
    preparing: (pages: number): string =>
      `جارٍ تجهيز ${arPlural(pages, AR_PAGES_OBL)}…`,
    wholeScript: "النص كاملاً",
    wholeBook: "الكتاب كاملاً",
    viewSingle: "صفحة واحدة",
    viewSpread: "صفحتان متقابلتان",
    pagesView: "عرض الصفحات",
    cleanPdf: "ملف PDF نظيف",
    morePages: (n: number): string => `… و${arCount(n)} إضافية`,
    outsideFont: (count: number, characters: string): string =>
      count === 1
        ? `الحرف ${iso(characters)} خارج خط النص ويُطبع كمربع`
        : `الأحرف ${iso(characters)} خارج خط النص وتُطبع كمربعات`,
    exportFailed: (title: string): string =>
      `تعذّر تصدير ${q(title)}. حاول مجدداً.`,
    printFailed: (title: string): string =>
      `تعذّر تجهيز ${q(title)} للطباعة. حاول مجدداً.`,
    exported: (title: string): string => `تم تصدير ${q(title)}.`,
    progress: (page: number, pages: number): string =>
      `الصفحة ${arCount(page)} من ${arCount(pages)}`,
  },
  zoom: {
    fitWidth: "ملاءمة العرض",
    percent: (n: number): string => `${arCount(n)}%`,
    announce: (label: string): string => `التكبير: ${label}`,
  },
});

export const AR_HEADER_FOOTER: UiWordTables["headerFooter"] = Object.freeze({
  headerPresets: Object.freeze({
    page_number: "رقم الصفحة",
    title_and_page_number: "العنوان ورقم الصفحة",
    book_and_chapter: "الكتاب والفصل",
    none: "بلا",
    custom: "مخصّص",
  }),
  footerPresets: Object.freeze({
    none: "بلا",
    title: "العنوان",
    draft_name_and_date: "اسم المسودة والتاريخ",
    custom: "مخصّص",
  }),
  slots: Object.freeze({
    left: "يسار",
    center: "وسط",
    right: "يمين",
  }),
  slotKinds: Object.freeze({
    none: "بلا",
    page_number: "رقم الصفحة",
    page_of_total: "الصفحة من الإجمالي",
    date: "التاريخ",
    title: "العنوان",
    section: "القسم",
    duration: "مدة العرض",
    revision_label: "اسم المسودة",
    verso_title_recto_chapter: "عنوان الكتاب والفصل",
    custom: "نص مخصّص",
  }),
  slotTextField: "نص هذا الموضع",
  firstPage: "على الصفحة الأولى أيضاً",
  chapterOpeningPages: "على الصفحات الافتتاحية للفصول أيضاً",
  rule: "مع سطر فاصل",
  headerRuleLine: "سطر رفيع أسفل الترويسة.",
  footerRuleLine: "سطر رفيع أعلى التذييل.",
});

export const AR_LAYOUT_SETTINGS: UiWordTables["layoutSettings"] = Object.freeze(
  {
    formatFigure: (lines: number): string =>
      `${arCount(lines)} (قيمة التنسيق المعتمدة)`,
    theFormatsFigure: "قيمة التنسيق المعتمدة",
    paperHoldsAtMost: (paper: string, max: number): string =>
      `يتسع ورق ${iso(paper)} لما يصل إلى ${arCount(max)} سطراً، لذا تستخدم الصفحات ${arCount(max)}.`,
    linesRangeError: (max: number): string =>
      `عدد الأسطر في الصفحة رقم صحيح بين 10 و${arCount(max)}.`,
    lockedSceneNumbersNote:
      "أرقام الصفحات مقفلة، لذا تظهر أرقام المشاهد دائماً: ويُعرض خيار «بلا» كيمين ويسار.",
    multicamSceneNumbersNote:
      "يعرض نص متعدد الكاميرات حروف المشاهد على الجانبين.",
    engineLine: (version: number): string => `محرك التخطيط ${arCount(version)}`,
    engineAvailable: (version: number, before: number, after: number): string =>
      `محرك التخطيط ${arCount(version)} متاح · من ${arCount(before)} إلى ${arCount(after)} صفحة`,
    engineCounting: (version: number): string =>
      `محرك التخطيط ${arCount(version)} متاح · جارٍ عدّ الصفحات…`,
    updateEngine: "تحديث محرك التخطيط",
    updateRefused: "تعذّر تحديث محرك التخطيط. حاول مجدداً.",
    sceneNumbersNow: (valueLabel: string): string =>
      `أصبحت أرقام المشاهد الآن: ${valueLabel}.`,
    directionReflowNote:
      "يُعرض النص المكتوب من اليمين إلى اليسار في العرض المرن كي تتصل الحروف العربية بوضوح.",
    switchToReflowView: "التبديل إلى العرض المرن",
    undo: "تراجع",
  },
);

export const AR_GRAPHICS: UiWordTables["graphics"] = Object.freeze({
  graphic: "عنصر رسومي",
  kinds: Object.freeze({
    image: "صورة",
    lower_third: "شريط سفلي",
    ots: "إطار جانبي",
    full_screen: "شاشة كاملة",
  }),
  commands: Object.freeze({
    insertImage: "إدراج صورة",
    insertLowerThird: "إدراج شريط سفلي",
    insertOts: "إدراج إطار جانبي",
    insertFullScreen: "إدراج شاشة كاملة",
  }),
  chooseImage: "اختيار صورة…",
  replaceImage: "استبدال الصورة…",
  removeImage: "إزالة الصورة",
  height: "الارتفاع",
  kindLabel: "النوع",
  decreaseHeight: "تقليل الارتفاع",
  increaseHeight: "زيادة الارتفاع",
  lines: (n: number): string => arPlural(n, AR_LINES_NOM),
  cueTag: "وسم الإشارة",
  figureLabel: "تسمية الشكل",
  description: "وصف الصورة",
  cueTagPlaceholder: "اختياري، مثل: إشارة 1",
  figureLabelPlaceholder: "اختياري، مثل: شكل 1",
  descriptionPlaceholder: "صِف الصورة للقرّاء ولقارئات الشاشة",
  notOnDevice: "غير محفوظ على هذا الجهاز بعد",
  tryAgain: "حاول مجدداً",
  refusals: Object.freeze({
    tooLarge:
      "تعذّر إدراج الصورة: يتجاوز حجمها 5 MB. اختر ملف PNG أو JPEG أو WebP أصغر.",
    unsupportedType: "تعذّر إدراج الصورة: استخدم ملف PNG أو JPEG أو WebP.",
    dimensionsExceeded:
      "تعذّر إدراج الصورة: يتجاوز عرضها أو ارتفاعها 4,096 px. صغّر أبعادها وحاول مجدداً.",
    quotaExceeded:
      "تعذّر إدراج الصورة: بلغ هذا المشروع الحد الأقصى للصور وهو 200 MB.",
  }),
});
