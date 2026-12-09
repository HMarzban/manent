// GCC Arabic overlay for all 47 Manent settings.
import type { SettingOverlay } from "../../types.ts";

const COLOUR_ORDER_CHOICES: Readonly<Record<string, string>> = Object.freeze({
  standard:
    "الأبيض ← الأزرق ← الوردي ← الأصفر ← الأخضر ← الذهبي ← العاجي ← السلموني ← الكرزي",
  extended:
    "الأبيض ← الأزرق ← الوردي ← الأصفر ← الأخضر ← الذهبي ← العاجي ← السلموني ← الكرزي ← الرملي",
});

const DATE_FORMAT_CHOICES: Readonly<Record<string, string>> = Object.freeze({
  day_month_year: "17 نوفمبر 2026",
  month_day_year: "نوفمبر 17، 2026",
  iso: "2026-11-17",
});

const NUMBERING_CHOICES: Readonly<Record<string, string>> = Object.freeze({
  suffix: "12A",
  prefix: "A12",
});

export const AR_SETTINGS: Readonly<Record<string, SettingOverlay>> =
  Object.freeze({
    "writing.enterAfterDialogue": {
      label: "العنصر بعد الحوار عند ضغط Enter",
      choices: { action: "وصف", character: "شخصية" },
      keywords: ["حوار", "وصف", "شخصية"],
    },
    "writing.typewriterScrolling": {
      label: "التمرير على نمط الآلة الكاتبة",
      description: "يبقي السطر الذي تكتبه على الارتفاع نفسه في النافذة.",
      keywords: ["آلة كاتبة", "تمرير", "تركيز"],
    },
    "writing.checkSpelling": {
      label: "التدقيق الإملائي أثناء الكتابة",
      description:
        "يسطّر الأغلاط الإملائية والأسماء القريبة من أسماء المشروع. وتواصل الفحوصات سرد كل شيء قبل الإرسال.",
      keywords: ["إملاء", "تدقيق إملائي", "تهجئة"],
    },
    "writing.showCursors": {
      label: "إظهار مؤشرات الآخرين",
      description:
        "يخفي مؤشراتهم وبطاقات أسمائهم عند الإيقاف. تبقى صور الهامش ظاهرة، ويواصل الآخرون رؤية مؤشرك.",
      keywords: ["مؤشرات", "متعاونون", "حضور"],
    },
    "writing.announce": {
      label: "الإعلان الصوتي أثناء الكتابة",
      description:
        "لقارئات الشاشة. يقرأ أمر «أين أنا؟» الموضع كاملاً عند الطلب، مهما كان اختيارك هنا.",
      choices: {
        elements: "تغيّر العناصر",
        elements_pages: "تغيّر العناصر وبدايات الصفحات",
        elements_pages_people:
          "تغيّر العناصر وبدايات الصفحات وانضمام الأشخاص أو مغادرتهم",
      },
      keywords: ["إمكانية الوصول", "قارئ الشاشة", "إعلان"],
    },
    "appearance.theme": {
      label: "المظهر",
      choices: { system: "النظام", light: "فاتح", dark: "داكن" },
      keywords: ["الوضع الليلي", "فاتح", "داكن", "سمة"],
    },
    "appearance.palette": {
      label: "سمة التطبيق",
      description:
        "معايرة لجلسات الكتابة الطويلة: أسطح مريحة للعين وتباين ثابت.",
      noun: "سمة التطبيق",
      keywords: ["سمة", "ألوان", "لوحة ألوان", "استوديو"],
    },
    "appearance.whitePage": {
      label: "صفحة بيضاء في المظهر الداكن",
      keywords: ["ورقة بيضاء", "صفحة بيضاء", "داكن"],
    },
    "appearance.gems": {
      label: "رموز السمات المخفية",
      description: "رموز تذكارية هادئة وهمسات أدبية خفيفة.",
      keywords: ["رموز", "أيقونات", "همسات", "خزانة الرموز"],
    },
    "appearance.autoByFormat": {
      label: "مطابقة تنسيق كل مشروع",
      description: "يبدّل السمة تلقائياً لتلائم نوع النص الذي تفتحه.",
      keywords: ["تنسيق", "تلقائي", "مشروع", "سمة"],
    },
    "appearance.formatPalettes": {
      label: "سمة لكل تنسيق",
      keywords: ["تنسيق", "سمة", "ألوان"],
    },
    "appearance.projectPalettes": {
      label: "سمات المشاريع الشخصية",
      keywords: ["مشروع", "تخصيص", "سمة"],
    },
    "appearance.language": {
      label: "لغة الواجهة",
      description: "لغة القوائم وعناصر التحكم والتواريخ. لا تغيّر ما تكتبه.",
      noun: "لغة الواجهة",
      choices: {
        system: "النظام",
        en: "English",
        ar: "العربية",
        fr: "Français",
        es: "Español",
        fa: "الفارسية",
      },
      keywords: [
        "اللغة",
        "لغة",
        "العربية",
        "عربي",
        "إنجليزية",
        "فرنسية",
        "إسبانية",
        "الفارسية",
        "فارسي",
        "language",
        "locale",
        "arabic",
        "english",
        "french",
        "spanish",
        "persian",
        "farsi",
      ],
    },
    "appearance.calendar": {
      label: "التقويم",
      description:
        "التقويم المستخدم لعرض التواريخ في أنحاء Manent. لا يغيّر ما تكتبه.",
      noun: "التقويم",
      choices: {
        auto: "تلقائي",
        gregory: "ميلادي",
        persian: "هجري شمسي",
        "islamic-umalqura": "هجري قمري",
      },
      keywords: [
        "التقويم",
        "تقويم",
        "تاريخ",
        "ميلادي",
        "هجري",
        "قمري",
        "شمسي",
        "أم القرى",
        "calendar",
        "hijri",
        "gregorian",
        "jalali",
      ],
    },
    "device.interfaceSize": {
      label: "حجم الواجهة",
      description:
        "النص وعناصر التحكم حول الصفحة. وللصفحة تكبيرها الخاص في قائمة عرض.",
      choices: {
        "100": "100%",
        "125": "125%",
        "150": "150%",
        "200": "200%",
      },
      keywords: ["حجم", "تكبير", "واجهة"],
    },
    "script.format": {
      label: "التنسيق",
      noun: "التنسيق",
      choices: {
        screenplay: "سيناريو",
        multicam: "متعدد الكاميرات",
        animation: "رسوم متحركة",
        variety: "منوعات",
        game: "نص لعبة",
        ink: "Ink",
        manuscript: "مخطوطة",
        stage_play: "مسرحية",
      },
      keywords: ["تنسيق", "سيناريو", "مخطوطة", "مسرحية", "منوعات"],
    },
    "script.paper": {
      label: "الورق",
      noun: "مقاس الورق",
      choices: {
        letter: "US Letter",
        a4: "A4",
        trade_5x8: "كتاب 5×8″",
        trade_5_5x8_5: "كتاب 5.5×8.5″",
        trade_6x9: "كتاب 6×9″",
      },
      keywords: ["ورق", "مقاس الورق", "A4", "Letter"],
    },
    "script.direction": {
      label: "اتجاه النص",
      description:
        "الجهة التي تبدأ منها الفقرات في هذا النص. ويتبع الخيار التلقائي لغة النص.",
      noun: "اتجاه النص",
      choices: {
        ltr: "من اليسار إلى اليمين",
        rtl: "من اليمين إلى اليسار",
        auto: "تلقائي",
      },
      keywords: [
        "اتجاه",
        "اتجاه النص",
        "يمين إلى يسار",
        "عربي",
        "rtl",
        "ltr",
        "direction",
      ],
    },
    "script.moresAtBreaks": {
      label: "علامتا (MORE) و(CONT'D) عند فواصل الصفحات",
      noun: "علامتا (MORE) و(CONT'D) عند فواصل الصفحات",
    },
    "script.sameSpeakerContd": {
      label: "علامة (CONT'D) لنفس المتحدث",
      noun: "علامة (CONT'D) لنفس المتحدث",
    },
    "script.sceneContinued": {
      label: "علامة CONTINUED للمشاهد",
      noun: "علامة CONTINUED للمشاهد",
    },
    "script.numbering": {
      label: "نظام الترقيم",
      noun: "نظام الترقيم",
      choices: NUMBERING_CHOICES,
    },
    "script.colourOrder": {
      label: "ترتيب الألوان",
      noun: "ترتيب الألوان",
      choices: COLOUR_ORDER_CHOICES,
    },
    "script.lineSpacing": {
      label: "تباعد الأسطر",
      noun: "تباعد الأسطر",
      choices: { double: "مزدوج", single: "مفرد" },
      keywords: ["تباعد", "مفرد", "مزدوج"],
    },
    "script.mirrorMargins": {
      label: "هوامش اليمين واليسار",
      noun: "هوامش اليمين واليسار",
      keywords: ["هوامش", "تجليد", "كتاب", "صفحات متقابلة"],
    },
    "script.rectoChapters": {
      label: "بدء الفصول على الصفحات اليمنى",
      description: "يضيف صفحة يسرى فارغة قبل أي فصل يبدأ على اليسار",
      noun: "بداية صفحات الفصول",
      keywords: ["فصل", "صفحة فردية", "كتاب"],
    },
    "script.includeToc": {
      label: "جدول المحتويات",
      description: "يضيف صفحة محتويات قبل الفصل الأول عند التصدير",
      noun: "جدول المحتويات",
      keywords: ["محتويات", "فهرس", "فصول", "كتاب"],
    },
    "script.tocSubheadings": {
      label: "تضمين العناوين الفرعية في المحتويات",
      noun: "العناوين الفرعية في المحتويات",
      keywords: ["محتويات", "فهرس", "عناوين فرعية", "كتاب"],
    },
    "script.linesPerPage": {
      label: "الأسطر في كل صفحة",
      noun: "الأسطر في كل صفحة",
      keywords: ["أسطر", "طول الصفحة"],
    },
    "script.sceneNumbers": {
      label: "عرض أرقام المشاهد",
      noun: "أرقام المشاهد",
      choices: {
        none: "بلا",
        left: "يسار",
        right: "يمين",
        both: "يسار ويمين",
      },
      keywords: ["أرقام المشاهد", "ترقيم المشاهد"],
    },
    "script.engineVersion": {
      label: "محرك التخطيط",
      noun: "محرك التخطيط",
    },
    "script.header": { label: "الترويسة", noun: "الترويسة" },
    "script.footer": { label: "التذييل", noun: "التذييل" },
    "script.dateFormat": {
      label: "تنسيق التاريخ",
      noun: "تنسيق التاريخ",
      choices: DATE_FORMAT_CHOICES,
    },
    "script.style": { label: "نمط العناصر", noun: "نمط العناصر" },
    "project.template": {
      label: "القالب",
      noun: "القالب",
      choices: {
        screenplay: "سيناريو",
        drama: "دراما",
        single_camera: "كاميرا واحدة",
        multi_camera: "متعدد الكاميرات",
        animation: "رسوم متحركة",
        variety: "منوعات",
        news: "أخبار",
        podcast: "بودكاست",
        manuscript: "مخطوطة",
        game: "نص لعبة",
        stage_play: "مسرحية",
        custom: "مخصّص",
      },
    },
    "project.style": { label: "نمط العناصر", noun: "نمط العناصر" },
    "project.titlePage": { label: "صفحة العنوان", noun: "صفحة العنوان" },
    "project.header": { label: "الترويسة", noun: "الترويسة" },
    "project.footer": { label: "التذييل", noun: "التذييل" },
    "project.acts": {
      label: "بنية الفصول الدرامية",
      noun: "بنية الفصول الدرامية",
    },
    "project.numbering": {
      label: "نظام الترقيم",
      noun: "نظام الترقيم",
      choices: NUMBERING_CHOICES,
    },
    "project.colourOrder": {
      label: "ترتيب الألوان",
      noun: "ترتيب الألوان",
      choices: COLOUR_ORDER_CHOICES,
    },
    "project.targetPages": { label: "الطول المستهدف", noun: "الطول المستهدف" },
    "project.dateFormat": {
      label: "تنسيق التاريخ",
      noun: "تنسيق التاريخ",
      choices: DATE_FORMAT_CHOICES,
    },
    "project.ladder": { label: "مسار المسودات", noun: "مسار المسودات" },
    "project.readRate": {
      label: "معدل القراءة",
      description: "عدد الأحرف في الثانية لتوقيت نصوص المنوعات.",
      noun: "معدل القراءة",
      keywords: ["سرعة القراءة", "توقيت", "ملقن"],
    },
  });
