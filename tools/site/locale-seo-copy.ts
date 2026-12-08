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
    readonly steps: readonly [HowToStepCopy, HowToStepCopy, HowToStepCopy];
  };
}

export const LOCALE_SEO_COPY: Readonly<Record<StaticLocaleId, LocaleSeoCopy>> =
  {
    ar: {
      ogAlt: {
        index:
          "بطاقة Manent بالعربية: استوديو مجاني ومفتوح المصدر لكتابة السيناريو والكتب دون اتصال، بصفحات متطابقة و24 سمة استوديو.",
        compare:
          "مقارنة Manent ميزةً بميزة مع 11 أداة لكتابة السيناريو والمستندات وغرف الأخبار مع مصادر رسمية.",
        "design-system":
          "علامة M المجلدة في نظام تصميم Manent إلى جانب 24 سمة استوديو وتيبوغرافيا خمس لغات ومعيار راحة العين.",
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
          "ثبت Manent على macOS أو Windows أو Linux وابدأ أول سيناريو أو كتاب بحفظ محلي على جهازك وترقيم صفحات مطابق لملف PDF.",
        steps: [
          {
            name: "حمّل تطبيق سطح المكتب",
            text: "احصل على مثبت Manent لأنظمة macOS أو Windows أو Linux من إصدارات GitHub، أو استنسخ المستودع وشغّل make demo من الشيفرة المصدرية.",
          },
          {
            name: "ابدأ بمساحة فارغة أو استكشف الاستوديو التجريبي",
            text: "افتح مساحة عمل نظيفة لنصوصك مباشرةً، أو جرّب غرفة الكتّاب التجريبية المكوّنة من ستة أشخاص مع جولة إرشادية.",
          },
          {
            name: "اكتب في أي مكان وصدّر ملفات نظيفة",
            text: "كل حرف يُحفظ على قرصك أولاً. صدّر ملفات PDF جاهزة للطباعة أو FDX أو Fountain أو Word أو EPUB 3 أو Markdown دون اتصال متى شئت.",
          },
        ],
      },
    },
    fa: {
      ogAlt: {
        index:
          "کارت معرفی Manent به فارسی: استودیوی رایگان، متن‌باز و آفلاین فیلم‌نامه و کتاب با صفحه‌بندی یکسان و ۲۴ پوستهٔ استودیو.",
        compare:
          "مقایسهٔ قابلیت به قابلیت Manent در کنار ۱۱ ابزار فیلم‌نامه‌نویسی، ویرایش سند و تحریریهٔ خبر با ارجاع به منابع رسمی.",
        "design-system":
          "نشان «M» شیرازه‌بسته در سیستم طراحی Manent کنار ۲۴ پوستهٔ استودیو، تایپوگرافی پنج‌خطی و استاندارد سلامت چشم.",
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
          "Manent را روی Mac، Windows یا Linux نصب کنید و نخستین فیلم‌نامه یا کتابتان را با ذخیرهٔ محلی روی دیسک و صفحه‌بندی همسان با PDF بنویسید.",
        steps: [
          {
            name: "برنامهٔ دسکتاپ را دانلود کنید",
            text: "نصب‌کنندهٔ Manent را برای Mac، Windows یا Linux از بخش انتشارهای GitHub بگیرید، یا مخزن را کلون کرده و دستور make demo را اجرا کنید.",
          },
          {
            name: "با فضای کار پاکیزه یا استودیوی نمونه شروع کنید",
            text: "مستقیم وارد فضای کار خالی برای متن‌های خودتان شوید یا اتاق نویسندگان نمونه با شش نقش و راهنمای قدم‌به‌قدم را بیازمایید.",
          },
          {
            name: "هرجا بنویسید و خروجی پاکیزه بگیرید",
            text: "هر کلیدی نخست روی دیسک خودتان ذخیره می‌شود. هر زمان خواستید آفلاین خروجی PDF آمادهٔ چاپ، FDX، Fountain، Word، EPUB 3 یا Markdown بگیرید.",
          },
        ],
      },
    },
    fr: {
      ogAlt: {
        index:
          "Carte de présentation Manent en français : studio gratuit, open-source et hors ligne pour scénarios et livres, pagination identique et 24 thèmes.",
        compare:
          "Comparatif détaillé de Manent face à 11 outils de scénario, de traitement de texte et de rédaction télévisée, sources officielles à l’appui.",
        "design-system":
          "Le monogramme « M » relié du système de design Manent à côté de ses 24 thèmes de studio, sa typographie cinq écritures et son échelle de confort visuel.",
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
          "Installez Manent sur Mac, Windows ou Linux et écrivez votre premier scénario ou livre avec sauvegarde locale et pagination PDF exacte.",
        steps: [
          {
            name: "Téléchargez l’application de bureau",
            text: "Récupérez l’installeur Manent pour Mac, Windows ou Linux depuis GitHub Releases, ou clonez le dépôt et lancez make demo.",
          },
          {
            name: "Ouvrez un espace vierge ou explorez la démo",
            text: "Démarrez directement dans une bibliothèque vide pour vos propres textes, ou parcourez la salle d’écriture de six personnes avec visite guidée.",
          },
          {
            name: "Écrivez partout et exportez proprement",
            text: "Chaque frappe s’enregistre d’abord sur votre disque. Exportez hors ligne en PDF prêt à imprimer, FDX, Fountain, Word, EPUB 3 ou Markdown.",
          },
        ],
      },
    },
    es: {
      ogAlt: {
        index:
          "Tarjeta de Manent en español: estudio gratuito, abierto y sin conexión para guiones y libros, con paginación idéntica y 24 temas.",
        compare:
          "Comparativa función a función de Manent junto a 11 herramientas de guion, edición de documentos y redacción informativa con fuentes oficiales.",
        "design-system":
          "El monograma «M» encuadernado del sistema de diseño de Manent junto a sus 24 temas de estudio, tipografía en cinco escrituras y escala de descanso visual.",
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
          "Instala Manent en Mac, Windows o Linux y escribe tu primer guion o libro con guardado local y paginación exacta en PDF.",
        steps: [
          {
            name: "Descarga la aplicación de escritorio",
            text: "Obtén el instalador de Manent para Mac, Windows o Linux en GitHub Releases, o clona el repositorio y ejecuta make demo desde el código fuente.",
          },
          {
            name: "Abre un espacio limpio o prueba la demo",
            text: "Empieza en una biblioteca vacía con tus propios textos o entra en la sala de guionistas de seis personas con recorrido guiado.",
          },
          {
            name: "Escribe donde quieras y exporta sin fricción",
            text: "Cada tecla se guarda primero en tu disco. Exporta sin conexión a PDF listo para imprenta, FDX, Fountain, Word, EPUB 3 o Markdown.",
          },
        ],
      },
    },
  };
