// Pre-page and native-menu strings for the desktop shell across all five locales (zero UI package dependency).
import type { DesktopWords, LocaleId } from "./types.ts";

export const DESKTOP_WORDS_EN: DesktopWords = Object.freeze({
  twoFolders: "Two folders may contain different edits",
  lastFolder: "Last used folder",
  thisFolder: "This version’s folder",
  copyFolderHint:
    "Opening a folder keeps the two histories separate. Copying brings the last edits forward and moves this version’s folder to a dated backup. Export both copies before combining edits.",
  olderFolderHint:
    "This version can only open its older copy. Use the newer app to export recent work first.",
  openFolder: "Open this version’s folder",
  copyFolder: "Copy last used folder",
  newerStoreTitle: "Update Manent to open your scripts",
  newerStoreBody:
    "The scripts on this computer were last opened by a newer Manent. This one can't read them and has changed nothing.",
  getLatest: "Get the latest Manent",
  quit: "Quit",
  newerStoreLine: "Manent cannot open data from a newer version.",
  aboutMenu: "About Manent",
  editMenu: "Edit",
  windowMenu: "Window",
  aboutWindowTitle: "About Manent",
  unavailableStoreTitle: "Manent couldn’t open your data folder",
  unavailableStoreBody:
    "Keep all copies of your work. Check that this folder is available and that you have enough free space, then try again.",
});

export const DESKTOP_WORDS_BY_LOCALE: Readonly<Record<LocaleId, DesktopWords>> =
  Object.freeze({
    en: DESKTOP_WORDS_EN,
    ar: Object.freeze({
      twoFolders: "قد يحتوي المجلدان على تعديلات مختلفة",
      lastFolder: "آخر مجلد استُخدم",
      thisFolder: "مجلد هذا الإصدار",
      copyFolderHint:
        "يبقى السجلان منفصلين عند الفتح. ينسخ هذا الخيار آخر التعديلات ويحفظ مجلد هذا الإصدار في نسخة احتياطية مؤرخة. صدّر النسختين قبل دمج التعديلات.",
      olderFolderHint:
        "لا يفتح هذا الإصدار إلا نسخته القديمة. صدّر العمل الحديث من التطبيق الأحدث أولاً.",
      openFolder: "فتح مجلد هذا الإصدار",
      copyFolder: "نسخ آخر مجلد استُخدم",
      newerStoreTitle: "حدّث Manent لفتح نصوصك",
      newerStoreBody:
        "فُتحت النصوص على هذا الجهاز آخر مرة بإصدار أحدث من Manent. لا يستطيع هذا الإصدار قراءتها ولم يغيّر شيئاً.",
      getLatest: "احصل على أحدث إصدار من Manent",
      quit: "إنهاء",
      newerStoreLine: "لا يستطيع Manent فتح بيانات من إصدار أحدث.",
      aboutMenu: "حول Manent",
      editMenu: "تحرير",
      windowMenu: "نافذة",
      aboutWindowTitle: "حول Manent",
      unavailableStoreTitle: "تعذّر على Manent فتح مجلد بياناتك",
      unavailableStoreBody:
        "احتفظ بجميع نسخ عملك. تأكّد من أن هذا المجلد متاح ومن وجود مساحة كافية، ثم حاول مرة أخرى.",
    }),
    fr: Object.freeze({
      twoFolders:
        "Deux dossiers peuvent contenir des modifications différentes",
      lastFolder: "Dernier dossier utilisé",
      thisFolder: "Dossier de cette version",
      copyFolderHint:
        "Ouvrir laisse les historiques séparés. Copier reprend les dernières modifications et déplace le dossier de cette version dans une sauvegarde datée. Exportez les deux copies avant de réunir les modifications.",
      olderFolderHint:
        "Cette version peut uniquement ouvrir son ancienne copie. Exportez d’abord le travail récent depuis la version plus récente.",
      openFolder: "Ouvrir le dossier de cette version",
      copyFolder: "Copier le dernier dossier utilisé",
      newerStoreTitle: "Mettez Manent à jour pour ouvrir vos scripts",
      newerStoreBody:
        "Les scripts sur cet ordinateur ont été ouverts en dernier avec une version plus récente de Manent. Celle-ci ne peut pas les lire et n’a rien modifié.",
      getLatest: "Obtenir la dernière version de Manent",
      quit: "Quitter",
      newerStoreLine:
        "Manent ne peut pas ouvrir des données d’une version plus récente.",
      aboutMenu: "À propos de Manent",
      editMenu: "Édition",
      windowMenu: "Fenêtre",
      aboutWindowTitle: "À propos de Manent",
      unavailableStoreTitle:
        "Manent n’a pas pu ouvrir votre dossier de données",
      unavailableStoreBody:
        "Conservez toutes les copies de votre travail. Vérifiez que ce dossier est accessible et que vous disposez de suffisamment d’espace libre, puis réessayez.",
    }),
    es: Object.freeze({
      twoFolders: "Dos carpetas pueden contener cambios distintos",
      lastFolder: "Última carpeta utilizada",
      thisFolder: "Carpeta de esta versión",
      copyFolderHint:
        "Abrir mantiene los historiales separados. Copiar trae los últimos cambios y guarda la carpeta de esta versión en una copia de seguridad con fecha. Exporta ambas copias antes de combinar los cambios.",
      olderFolderHint:
        "Esta versión solo puede abrir su copia anterior. Exporta primero el trabajo reciente desde la versión más nueva.",
      openFolder: "Abrir la carpeta de esta versión",
      copyFolder: "Copiar la última carpeta utilizada",
      newerStoreTitle: "Actualiza Manent para abrir tus guiones",
      newerStoreBody:
        "Los guiones de este equipo se abrieron por última vez con una versión más reciente de Manent. Esta versión no puede leerlos y no ha cambiado nada.",
      getLatest: "Obtener la última versión de Manent",
      quit: "Salir",
      newerStoreLine:
        "Manent no puede abrir datos de una versión más reciente.",
      aboutMenu: "Acerca de Manent",
      editMenu: "Edición",
      windowMenu: "Ventana",
      aboutWindowTitle: "Acerca de Manent",
      unavailableStoreTitle: "Manent no pudo abrir tu carpeta de datos",
      unavailableStoreBody:
        "Conserva todas las copias de tu trabajo. Comprueba que puedas acceder a esta carpeta y que tengas suficiente espacio libre. Luego vuelve a intentarlo.",
    }),
    fa: Object.freeze({
      twoFolders: "ممکن است دو پوشه ویرایش‌های متفاوتی داشته باشند",
      lastFolder: "آخرین پوشهٔ استفاده‌شده",
      thisFolder: "پوشهٔ این نسخه",
      copyFolderHint:
        "با باز کردن پوشه، تاریخچه‌ها جدا می‌مانند. با کپی کردن، آخرین ویرایش‌ها منتقل می‌شوند و پوشهٔ این نسخه در پشتیبانی تاریخ‌دار ذخیره می‌شود. پیش از ادغام ویرایش‌ها از هر دو نسخه خروجی بگیرید.",
      olderFolderHint:
        "این نسخه فقط کپی قدیمی خود را باز می‌کند. ابتدا با نسخهٔ جدیدتر از کارهای اخیر خروجی بگیرید.",
      openFolder: "باز کردن پوشهٔ این نسخه",
      copyFolder: "کپی آخرین پوشهٔ استفاده‌شده",
      newerStoreTitle: "برای باز کردن متن‌هایتان، Manent را به‌روز کنید",
      newerStoreBody:
        "متن‌های این رایانه آخرین بار با نسخهٔ جدیدتری از Manent باز شده‌اند. این نسخه نمی‌تواند آن‌ها را بخواند و هیچ تغییری نداده است.",
      getLatest: "دریافت آخرین نسخهٔ Manent",
      quit: "خروج",
      newerStoreLine: "Manent نمی‌تواند داده‌های نسخهٔ جدیدتر را باز کند.",
      aboutMenu: "دربارهٔ Manent",
      editMenu: "ویرایش",
      windowMenu: "پنجره",
      aboutWindowTitle: "دربارهٔ Manent",
      unavailableStoreTitle: "Manent نتوانست پوشهٔ داده‌های شما را باز کند",
      unavailableStoreBody:
        "همهٔ نسخه‌های کارتان را نگه دارید. مطمئن شوید که این پوشه در دسترس است و فضای خالی کافی دارید، سپس دوباره تلاش کنید.",
    }),
  });

export function desktopWordsFor(locale: LocaleId): DesktopWords {
  return DESKTOP_WORDS_BY_LOCALE[locale];
}
