// Native localised SEO metadata for static locale pages (ar, fa, fr, es).
// Checked against ADR 0032 banned-word hygiene across every locale.
import type { PageId, StaticLocaleId } from "./locale-seo.ts";

export interface HowToStepCopy {
  readonly name: string;
  readonly text: string;
}

export interface LocaleSeoCopy {
  readonly ogAlt: Readonly<Record<PageId, string>>;
  readonly appAlternateName: string;
  readonly appSubCategory: string;
  readonly compareListName: string;
  readonly themesListName: string;
  readonly videoDescription: string;
  readonly howTo: {
    readonly name: string;
    readonly description: string;
    readonly steps: readonly [
      Pick<HowToStepCopy, "name">,
      HowToStepCopy,
      HowToStepCopy,
    ];
  };
}

export const LOCALE_SEO_COPY: Readonly<Record<StaticLocaleId, LocaleSeoCopy>> =
  {
    ar: {
      ogAlt: {
        index:
          "اكتب دون اتصال. شارك ملف PDF. جملة نيكو بعد التعديل في The Last Ferry هي “Two minutes.”",
        compare:
          "مقارنة Manent ميزةً بميزة مع 11 أداة لكتابة السيناريو والمستندات وغرف الأخبار مع مصادر رسمية.",
        "design-system":
          "24 سمة وخمس لغات. شعار Manent وعيّنات ألوان ونصوص بالإنجليزية والفرنسية والإسبانية والعربية والفارسية.",
      },
      appAlternateName: "تطبيق Manent لكتابة السيناريو والكتب",
      appSubCategory: "برنامج كتابة السيناريو والكتب",
      compareListName: "أدوات السيناريو والمستندات والأخبار المقارنة مع Manent",
      themesListName: "24 سمة استوديو معايرة في Manent",
      videoDescription:
        "تسجيل حقيقي للاستوديو في 105 ثوانٍ: كتابة سيناريو سريعة بلوحة المفاتيح مع الحوار المزدوج، والكتابة المشتركة الحية دون اتصال، ولوحة الأوامر ⌘K، والمراجعات الإنتاجية، وتخطيط الكتب بخط Source Serif 4، وقصص Ink التفاعلية، ونشرة أخبار حية و24 سمة استوديو.",
      howTo: {
        name: "ابدأ الكتابة دون اتصال في Manent",
        description:
          "افتح نسخة من سيناريو غير مقفل بصيغة Fountain أو FDX مكتوب من اليسار إلى اليمين. قد يغيّر الاستيراد فواصل الصفحات. راجع الأسماء والصفحات ثم صدّر الملف على جهازك.",
        steps: [
          {
            name: "حمّل تطبيق سطح المكتب",
          },
          {
            name: "ابدأ بمساحة فارغة أو استكشف الاستوديو التجريبي",
            text: "افتح مساحة عمل نظيفة لنصوصك مباشرةً، أو جرّب غرفة الكتّاب التجريبية المكوّنة من ستة أشخاص مع جولة إرشادية.",
          },
          {
            name: "اكتب في أي مكان وصدّر ملفات نظيفة",
            text: "نعم. اجمع الفصول وراجع الفهرس والصفحات المتقابلة وافحص الكتاب ثم صدّره دون اتصال. استخدم Word أو EPUB 3 للكتب من اليمين إلى اليسار. تتطلب الطباعة وملفات PDF المرقّمة نصاً من اليسار إلى اليمين.",
          },
        ],
      },
    },
    fa: {
      ogAlt: {
        index:
          "آفلاین بنویسید. PDF بفرستید. دیالوگ ویرایش‌شدهٔ نیکو در The Last Ferry به «Two minutes.» تغییر کرده است.",
        compare:
          "مقایسهٔ قابلیت به قابلیت Manent در کنار ۱۱ ابزار فیلم‌نامه‌نویسی، ویرایش سند و تحریریهٔ خبر با ارجاع به منابع رسمی.",
        "design-system":
          "۲۴ پوسته و پنج زبان. نشان Manent در کنار نمونه‌های رنگ و قلم برای انگلیسی، فرانسوی، اسپانیایی، عربی و فارسی.",
      },
      appAlternateName: "نرم‌افزار فیلم‌نامه‌نویسی و کتاب‌نویسی Manent",
      appSubCategory: "نرم‌افزار فیلم‌نامه‌نویسی و نگارش کتاب",
      compareListName: "۱۱ ابزار فیلم‌نامه، سند و خبر مقایسه‌شده با Manent",
      themesListName: "۲۴ پوستهٔ میزان‌شدهٔ استودیو در Manent",
      videoDescription:
        "ضبط واقعی استودیوی Manent در ۱۰۵ ثانیه: فیلم‌نامه‌نویسی با صفحه‌کلید و گفت‌وگوی دوتایی، هم‌نویسی زنده و آفلاین، تختهٔ فرمان ⌘K، بازنگری‌های آبی قفل‌شده، صفحه‌آرایی کتاب با فونت Source Serif 4، اجرای زندهٔ Ink، جدول پخش خبر زنده و ۲۴ پوستهٔ استودیو.",
      howTo: {
        name: "شروع نگارش آفلاین در Manent",
        description:
          "یک کپی از فیلم‌نامهٔ قفل‌نشدهٔ چپ‌به‌راست با قالب Fountain یا FDX باز کنید. ورود فایل ممکن است صفحه‌بندی را تغییر دهد. نام‌ها و صفحات را بررسی کنید و روی رایانهٔ خود خروجی بگیرید.",
        steps: [
          {
            name: "برنامهٔ دسکتاپ را دانلود کنید",
          },
          {
            name: "با فضای کار پاکیزه یا استودیوی نمونه شروع کنید",
            text: "مستقیم وارد فضای کار خالی برای متن‌های خودتان شوید یا اتاق نویسندگان نمونه با شش نقش و راهنمای قدم‌به‌قدم را بیازمایید.",
          },
          {
            name: "هرجا بنویسید و خروجی پاکیزه بگیرید",
            text: "بله. فصل‌ها را ترکیب کنید، فهرست و صفحات روبه‌رو را بررسی کنید و آفلاین خروجی بگیرید. برای کتاب راست‌به‌چپ از Word یا EPUB 3 استفاده کنید. چاپ و PDF صفحه‌بندی‌شده به متن چپ‌به‌راست نیاز دارند.",
          },
        ],
      },
    },
    fr: {
      ogAlt: {
        index:
          "Écrivez hors ligne. Partagez un PDF. Dans The Last Ferry, la réplique de Nico devient « Two minutes. »",
        compare:
          "Comparatif détaillé de Manent face à 11 outils de scénario, de traitement de texte et de rédaction télévisée, sources officielles à l’appui.",
        "design-system":
          "24 thèmes et cinq langues. Le logo Manent, des couleurs et des exemples de caractères en anglais, français, espagnol, arabe et persan.",
      },
      appAlternateName: "Logiciel de scénario et de livre Manent",
      appSubCategory: "Logiciel d’écriture de scénario",
      compareListName:
        "Outils de scénario, de rédaction et de salle de rédaction comparés à Manent",
      themesListName: "Les 24 thèmes de studio calibrés de Manent",
      videoDescription:
        "Enregistrement réel de la démo Manent en 105 secondes : écriture clavier avec dialogues parallèles, coécriture en direct et hors ligne, palette ⌘K, révisions de tournage verrouillées, mise en page Livre en Source Serif 4, lecteur Ink interactif, conducteur d’actualités et 24 thèmes de studio.",
      howTo: {
        name: "Commencer à écrire hors ligne dans Manent",
        description:
          "Ouvrez une copie d’un scénario Fountain ou FDX non verrouillé, écrit de gauche à droite. L’import peut modifier les sauts de page. Vérifiez les crédits et les pages avant d’exporter sur votre ordinateur.",
        steps: [
          {
            name: "Téléchargez l’application de bureau",
          },
          {
            name: "Ouvrez un espace vierge ou explorez la démo",
            text: "Démarrez directement dans une bibliothèque vide pour vos propres textes, ou parcourez la salle d’écriture de six personnes avec visite guidée.",
          },
          {
            name: "Écrivez partout et exportez proprement",
            text: "Oui. Assemblez les chapitres, vérifiez la table des matières et les pages en vis-à-vis, lancez les contrôles et exportez hors ligne. Utilisez Word ou EPUB 3 pour les livres de droite à gauche. Impression et PDF paginé nécessitent un texte de gauche à droite.",
          },
        ],
      },
    },
    es: {
      ogAlt: {
        index:
          "Escribe sin conexión. Comparte un PDF. En The Last Ferry, Nico ahora dice «Two minutes.»",
        compare:
          "Comparativa función a función de Manent junto a 11 herramientas de guion, edición de documentos y redacción informativa con fuentes oficiales.",
        "design-system":
          "24 temas y cinco idiomas. El logotipo de Manent, una paleta de colores y muestras tipográficas en inglés, francés, español, árabe y persa.",
      },
      appAlternateName: "Aplicación de guion y libros Manent",
      appSubCategory: "Software de escritura de guiones",
      compareListName:
        "Herramientas de guion, documentos y redacción comparadas con Manent",
      themesListName: "Los 24 temas de estudio calibrados de Manent",
      videoDescription:
        "Grabación real de la demo de Manent en 105 segundos: escritura de guion desde el teclado con diálogo doble, coescritura en vivo sin conexión, paleta ⌘K, revisiones de rodaje bloqueadas, maquetación de libros en Source Serif 4, lector interactivo de Ink, escaleta en vivo y 24 temas de estudio.",
      howTo: {
        name: "Empieza a escribir sin conexión en Manent",
        description:
          "Abre una copia de un guion Fountain o FDX sin bloquear, escrito de izquierda a derecha. La importación puede cambiar los saltos de página. Revisa créditos y páginas antes de exportar en tu ordenador.",
        steps: [
          {
            name: "Descarga la aplicación de escritorio",
          },
          {
            name: "Abre un espacio limpio o prueba la demo",
            text: "Empieza en una biblioteca vacía con tus propios textos o entra en la sala de guionistas de seis personas con recorrido guiado.",
          },
          {
            name: "Escribe donde quieras y exporta sin fricción",
            text: "Sí. Reúne capítulos, revisa el índice y las páginas enfrentadas, comprueba el libro y exporta sin conexión. Usa Word o EPUB 3 para libros de derecha a izquierda. La impresión y el PDF paginado requieren texto de izquierda a derecha.",
          },
        ],
      },
    },
  };
