// Pre-page and native-menu strings for the desktop shell across all five locales (zero UI package dependency).
import type { DesktopWords, LocaleId } from "./types.ts";

export const DESKTOP_WORDS_EN: DesktopWords = Object.freeze({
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
});

export const DESKTOP_WORDS_BY_LOCALE: Readonly<Record<LocaleId, DesktopWords>> =
  Object.freeze({
    en: DESKTOP_WORDS_EN,
    ar: Object.freeze({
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
    }),
    fr: Object.freeze({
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
    }),
    es: Object.freeze({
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
    }),
    fa: Object.freeze({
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
    }),
  });

export function desktopWordsFor(locale: LocaleId): DesktopWords {
  return DESKTOP_WORDS_BY_LOCALE[locale];
}
