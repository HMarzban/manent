// Textos en español de Preferencias: paneles, búsqueda, idioma, Este dispositivo, Acerca de y atajos.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { fmtCount, pluralEs, quotedEs } from "./helpers.ts";

export const ES_PREFERENCES: UiWordTables["preferences"] = Object.freeze({
  title: "Preferencias",
  writing: "Escritura",
  appearance: "Apariencia",
  language: "Idioma",
  keyboard: "Teclado",
  account: "Cuenta",
  device: (desktop: boolean): string =>
    desktop ? "Este dispositivo" : "Este navegador",
  search: "Buscar…",
  setByYouLabel: "Cambiado por ti",
  setByYouCount: (n: number): string => `Cambiado por ti · ${fmtCount(n)}`,
  yoursLine:
    "Tuyas. Te acompañan en todos tus dispositivos y no afectan a nadie más.",
  languageLine:
    "Tuyas. Elige el idioma y el calendario de los menús, controles y fechas.",
  calendarAutoNow: (label: string): string => `Automático (${label})`,
  calendarSwitched: (name: string): string => `El calendario ahora es ${name}.`,
  calendarLunarNote:
    "El calendario hijri lunar sigue la tabla de Umm al-Qura y puede variar un día según tu región.",
  languagePreviewHeading: "Formato regional",
  languageScriptNote:
    "El idioma de la interfaz no cambia lo que escribes ni cómo se imprimen las páginas.",
  languageSpellingNote: "La ortografía sigue el idioma de tu sistema.",
  languageOfflineRetry: (name: string): string =>
    `Conéctate una vez para cargar ${name}.`,
  languageReadyReload: (name: string): string =>
    `${name} estará listo al recargar.`,
  languageSwitched: (name: string): string => `El idioma ahora es ${name}.`,
  keyboardLine:
    "Tuyos. Te acompañan en todos tus dispositivos y no afectan a nadie más. ⌘ es Ctrl en Windows y Linux.",
  deviceLine: (desktop: boolean, where: string | null): string => {
    const place = desktop
      ? "Se guarda solo en este dispositivo"
      : "Se guarda solo en este navegador";
    return where === null ? `${place}.` : `${place} — ${where}.`;
  },
  setByYou: (
    date: string,
    defaultLabel: string,
    from: string | null,
  ): string =>
    from === null
      ? `Cambiado por ti el ${date} · Predeterminado: ${defaultLabel}`
      : `Cambiado por ti el ${date} · Predeterminado: ${defaultLabel}, desde ${from}`,
  defaultIs: (label: string): string => `Predeterminado: ${label}`,
  reset: "Restablecer",
  resetAll: "Restablecer todas las preferencias",
  resetShortcuts: "Restablecer atajos",
  undoVisit: "Deshacer",
  undoVisitCount: (n: number): string => `Deshacer (${fmtCount(n)})`,
  undoVisitTitle: (keys: string): string => `Deshacer (${keys})`,
  preferencesGroup: "Preferencias",
  shortcutsGroup: "Atajos",
  filterShortcuts: "Filtrar atajos…",
  filterShortcutsLabel: "Filtrar atajos",
  customOnlyCount: (n: number): string =>
    `Solo personalizados (${fmtCount(n)})`,
  clearFilter: "Quitar filtro",
  noMatchingShortcuts: (q: string): string =>
    `Ningún atajo coincide con ${quotedEs(q)}.`,
  workspacesGroup: "Tus espacios de trabajo",
  allDefault: "Todo está en su valor predeterminado.",
  resultsCount: (n: number): string =>
    pluralEs(n, "preferencia", "preferencias"),
  noMatch: (q: string): string =>
    `Ninguna preferencia coincide con ${quotedEs(q)}.`,
  elsewhere: "En otro lugar",
  searchAllCommands: (q: string): string =>
    `Buscar ${quotedEs(q)} en todos los comandos`,
  notSavedHere: "Sin guardar en este dispositivo",
  systemNow: (label: string): string => `Sistema (ahora ${label})`,
  contrastNote:
    "Los colores de contraste de tu sistema están activos. Esto se aplica cuando se desactivan.",
  accountSaved: (state: "synced" | "waiting"): string =>
    state === "synced"
      ? "Guardado en este dispositivo · Sincronizado con tu cuenta"
      : "Guardado en este dispositivo · Esperando sincronización",
  accountNotSignedIn:
    "Sin sesión iniciada. Tus preferencias se guardan en este dispositivo.",
  demoAndTourGroup: "Demo y Recorrido",
  demoAndTourOffBody:
    "La demo y el Recorrido están desactivados. Vuelve a activarlos para probar los espacios de muestra, guionistas en vivo y el Recorrido. Tus propios guiones siguen donde están.",
  restoreDemoAndTour: "Volver a activar Demo y Recorrido",
  signIn: "Iniciar sesión para sincronizar",
  switchPerson: "Cambiar de persona",
  fromSystem: "Desde tu sistema",
  motion: "Movimiento",
  motionFull: "Completo",
  motionReduced: "Reducido",
  contrast: "Contraste",
  contrastStandard: "Estándar",
  contrastMore: "Mayor",
  contrastForced: "Colores de contraste del sistema",
  changeInSystem: "Cambia estos valores en tu sistema.",
  storedHere: "Guardado aquí",
  browserMayClear:
    "Guardado en este navegador. Puede borrar los datos de Manent.",
  askToKeep: "Pedir al navegador que lo conserve",
  browserKeeps:
    "Guardado en este navegador. El navegador ha aceptado conservarlo.",
  offlineRow: "Sin conexión",
  offlineReady: "Listo — se abre sin conexión",
  offlinePreparing: "Preparando…",
  offlineDataSaver: "En pausa con Ahorro de datos",
  offlineOnlineOnly: "Solo con conexión en este navegador",
  offlineNoticeLabel: "Estado sin conexión",
  offlineNoticePreparing: "Preparando para trabajar sin conexión…",
  offlineNoticeInstallingBody: "Preparando Manent en este navegador.",
  offlineNoticeWarmingBody:
    "Guardando para uso sin conexión en este navegador.",
  offlineNoticeProgress: (cached: number, total: number): string =>
    `${fmtCount(cached)} de ${fmtCount(total)} listos`,
  offlineNoticeReadyTitle: "Listo sin conexión",
  offlineNoticeReadyBody: "Manent ahora funciona sin conexión.",
  offlineNoticeDismiss: "Cerrar aviso de estado sin conexión",
  offlineAnnouncePreparing:
    "Preparando Manent para uso sin conexión. Puedes seguir trabajando.",
  offlineAnnounceReady:
    "Listo sin conexión — Manent ahora funciona sin conexión.",
  spaceUsedRow: "Espacio usado",
  spaceUsedValue: (bytes: number): string => {
    if (bytes < 1_000_000) {
      const kb = bytes <= 0 ? 0 : Math.max(1, Math.round(bytes / 1_000));
      return `${fmtCount(kb)} KB`;
    }
    return `${fmtCount(Math.round(bytes / 1_000_000))} MB`;
  },
  personalRecovery:
    "No se pudo confirmar el estudio de origen. Este espacio se mantiene sin conexión. Exporta tus guiones y abre las copias en un espacio limpio con un perfil nuevo del navegador.",
  backupBrowser: "Guardar copia de los proyectos de guion",
  backupScope:
    "Se exportan los guiones de este perfil guardados aquí, con los borradores con nombre y las imágenes disponibles. Se excluyen los esquemas, el historial completo y los proyectos con escaletas. Exporta cada escaleta por separado.",
  backupBrowserDone: (n: number): string =>
    n === 1
      ? "Se exportó 1 proyecto."
      : `Se exportaron ${fmtCount(n)} proyectos.`,
  backupPartial: (
    count: number,
    expected: number,
    unreadable: number,
  ): string =>
    `La exportación está incompleta. Se ${count === 1 ? "exportó" : "exportaron"} ${fmtCount(count)} de ${fmtCount(expected)} ${expected === 1 ? "proyecto" : "proyectos"}.${unreadable ? ` No se ${unreadable === 1 ? "pudo" : "pudieron"} leer ${fmtCount(unreadable)} ${unreadable === 1 ? "espacio" : "espacios"} de trabajo.` : ""} Revisa los archivos antes de borrar datos.`,
  backupBrowserEmpty: "No se encontraron proyectos de guion en este navegador.",
  safariEvictionNote:
    "Safari puede borrar los datos tras 7 días sin abrir Manent, salvo que esté instalado.",
  installGroup: "Instalar",
  installChromium: "Abre Manent en su propia ventana y desde tus aplicaciones.",
  installManent: "Instalar Manent",
  installMacSafari:
    "En Safari, elige Archivo → Añadir al Dock para abrir Manent en su propia ventana.",
  installIosSafari:
    "En Safari, elige Compartir → Añadir a pantalla de inicio para abrir Manent como aplicación.",
  scriptsStored: (n: number, size: string): string =>
    `${pluralEs(n, "guion", "guiones")} · ${size}`,
  showInLibrary: "Mostrar en la Biblioteca",
  showFolder: "Mostrar carpeta",
  exportEverything: "Exportar proyectos de guion…",
  exportingProjects: (n: number): string =>
    `Exportando ${pluralEs(n, "proyecto", "proyectos")}…`,
  exportedProjects: (n: number, folder: string): string =>
    n === 1
      ? `Se exportó 1 proyecto a ${quotedEs(folder)}.`
      : `Se exportaron ${fmtCount(n)} proyectos a ${quotedEs(folder)}.`,
  exportEverythingRefused:
    "No se pudo completar la exportación. Conserva tus datos y revisa los archivos.",
  about: "Acerca de",
  version: (v: string): string => `Manent ${v}`,
  unversioned: "Manent — demo",
  channelStable: "Estable",
  channelCanary: "Canary",
  layoutEngine: (n: number): string => `Motor de maquetación ${fmtCount(n)}`,
  checkForUpdates: "Buscar actualizaciones",
  checkingForUpdates: "Buscando actualizaciones…",
  upToDate: "Manent está actualizado.",
  updateReady:
    "Actualización lista — se instalará la próxima vez que se abra Manent",
  webUpdateReady:
    "Actualización lista — recarga para usarla o cierra todas las pestañas de Manent.",
  webUpdateReadyMessage: "Hay una actualización lista.",
  reloadToUpdate: "Recargar para actualizar",
  updateCheckFailed:
    "No se pudieron buscar actualizaciones. Inténtalo más tarde.",
  noUsageData: "Manent no envía datos de uso.",
  aiPledge:
    "Manent no tiene funciones que escriban por ti y tus guiones nunca se usan para entrenar IA.",
  readAiPledge: "Leer el compromiso sobre IA",
  aiPledgeFull:
    "Manent no tiene funciones que escriban por ti: no genera escenas, líneas, resúmenes ni sugerencias. Tus guiones nunca se usan para entrenar IA, ni por Manent ni por nadie con quien trabaje Manent.",
  findByKeys: "Buscar pulsando teclas",
  capture: "Pulsa el nuevo atajo. Esc cancela, Supr lo quita.",
  noShortcut: "Sin atajo",
  fixedFlow: "Fijo. El flujo de Intro y Tab es igual para todas las personas.",
  fixedPicker:
    "Fijo. Las teclas del selector de elementos son iguales para todas las personas.",
  fixedClipboard:
    "Fijo. Copiar, cortar, pegar y deshacer usan las teclas de tu sistema.",
  voiceOverNote:
    "VoiceOver usa Control-Opción para sus propios comandos, por lo que puede no llegar a Manent mientras VoiceOver esté activo.",
  clash: (keys: string, holder: string, _wanting: string): string =>
    `${keys} ya corresponde a ${holder}.`,
  useItFor: (label: string): string => `Usarlo para ${label}`,
  keep: (label: string): string => `Mantener ${label}`,
  warn: (keys: string, effect: string): string =>
    `${keys} ${effect} en este navegador y podría no llegar a Manent.`,
  useAnyway: "Usar de todos modos",
  chooseAnother: "Elegir otro",
  leaves: (keys: string, effect: string): string =>
    `${keys} ${effect} en el navegador. No se ofrece en la web porque una pulsación perdida te sacaría del guion.`,
  typesCharacter: (keys: string, char: string): string =>
    `${keys} escribe ${char} en este teclado. Añade ⌘.`,
  mayNotWork: (keys: string, effect: string): string =>
    `Puede que no funcione aquí: ${keys} ${effect} en este navegador.`,
  alwaysWorksElement: (path: string): string => `${path} funciona siempre.`,
  alwaysWorksCommand: (keys: string): string =>
    `${keys}, y luego su nombre, funciona siempre.`,
});
