// Textos en español de la paleta de comandos, centro de sincronización, revisión sin conexión, cierre y enlaces.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { fmtCount, fmtJoin, pluralEs, quotedEs } from "./helpers.ts";

const inSceneEs = (scene: string | null, text: string): string =>
  scene === null ? text : `${scene} · ${text}`;

export const ES_PALETTE: UiWordTables["palette"] = Object.freeze({
  placeholder: "Buscar comandos, preferencias y guiones",
  placeholderPlaces: "Ir a una página, rótulo de página o escena",
  placeholderIn: (menu: string): string => `Buscar en ${menu}`,
  placeholderScope: (scope: string): string => `Buscar en ${scope}`,
  back: "‹ Menús",
  clearSearch: "Limpiar búsqueda",
  suggested: "Sugerido aquí",
  jumpTo: "Ir a",
  quickSettings: "Ajustes aquí",
  ask: Object.freeze({
    linesPerPage: (defaultLines: number, maxLines: number): string =>
      `Líneas por página (10–${maxLines}, vacío para ${defaultLines})`,
    readRate: "Velocidad de lectura (1–50 caracteres por segundo)",
    targetPages: "Extensión objetivo en páginas (1–999, vacío sin objetivo)",
    targetPagesRange: "La extensión objetivo es un número del 1 al 999.",
  }),
  recent: "Usados recientemente",
  menus: "Menús",
  scopes: Object.freeze({
    all: "Todo",
    commands: "Comandos",
    settings: "Ajustes",
    places: "Ir a",
    documents: "Guiones",
  }),
  scopeListLabel: "Filtrar por tipo",
  sections: Object.freeze({
    command: "Comandos",
    setting: "Preferencias y ajustes",
    place: "En este guion",
    document: "Guiones y proyectos",
    person: "Personas",
  }),
  noMatch: (query: string): string => `Nada coincide con ${quotedEs(query)}.`,
  noMatchIn: (menu: string, query: string): string =>
    `Nada en ${menu} coincide con ${quotedEs(query)}.`,
  noPlace: (query: string): string =>
    `Ninguna página, rótulo de página ni escena coincide con ${quotedEs(query)}.`,
  whyNotSuffix: (reason: string): string => ` — ${reason}`,
  scopeSeparator: (scope: string): string => ` · ${scope}`,
  settingChanged: (label: string, value: string): string =>
    `${label}: ${value}`,
  chosen: ", elegido",
  keys: Object.freeze({
    move: "Mover",
    choose: "Elegir",
    open: "Abrir",
    change: "Cambiar",
    scope: "Filtrar",
    back: "Atrás",
    close: "Cerrar",
  }),
  scope: Object.freeze({
    personal: "tuyo",
    device: (desktop: boolean): string =>
      desktop ? "este dispositivo" : "este navegador",
    script: "este guion",
    project: "este proyecto",
  }),
  context: Object.freeze({
    library: "Biblioteca",
    board: "Tablero de serie",
    history: "Historial de versiones",
    preferences: "Preferencias",
    projectSettings: "Ajustes del proyecto",
    workspaceSettings: "Ajustes del espacio de trabajo",
    send: "Enviar y exportar",
    rundown: "Escaleta",
    titlePage: "Portada",
    offline: "Sin conexión",
    readOnly: "Solo lectura",
    commenter: "Puede comentar",
    privateCopy: "Copia privada",
    suggestions: "Sugerencias",
    inTrash: "En la Papelera",
    locked: (revision: string): string => `Bloqueado · ${revision}`,
    joined: (head: string, tail: string): string => `${head} · ${tail}`,
  }),
});

export const ES_SYNC_CENTRE: UiWordTables["syncCentre"] = Object.freeze({
  title: "Centro de sincronización",
  empty: "Todo está en el servidor.",
  neverSynced: (desktop: boolean): string =>
    desktop
      ? "Este guion está solo en este dispositivo, así que no tiene copia en el servidor ni puedes abrirlo en otro lugar. Inicia sesión para sincronizarlo."
      : "Este guion está solo en este navegador, así que no tiene copia en el servidor ni puedes abrirlo en otro lugar. Inicia sesión para sincronizarlo.",
  signIn: "Iniciar sesión para sincronizar",
  signInExpired:
    "Vuelve a iniciar sesión para sincronizar tus cambios en este dispositivo.",
  serverOld:
    "El servidor ejecuta una versión anterior de Manent a la que necesita esta aplicación. Tus cambios están guardados aquí y se sincronizarán cuando se actualice.",
  unreachable:
    "Tus cambios están guardados aquí y se sincronizarán en cuanto se pueda conectar con Manent.",
  appOld:
    "Esta aplicación es anterior a la que acepta el servidor. Tus cambios están guardados aquí y se sincronizarán cuando actualices Manent.",
  toReview: (n: number): string => `${fmtCount(n)} por revisar`,
  review: "Revisar",
  waitingInScene: (scene: string, n: number): string =>
    `Esc. ${scene} · ${fmtCount(n)} pendientes`,
  exportCopy: "Exportar una copia",
});

export const ES_STATUS: UiWordTables["status"] = Object.freeze({
  viewOnly: "Solo lectura",
  readOnlyTooOld: "Solo lectura — actualiza Manent para editar",
  cantSaveOffline:
    "No se puede guardar en este dispositivo — exporta una copia",
  notSavedOnDevice: "No guardado en este dispositivo",
  saving: "Guardando…",
  saved: "Guardado",
  onThisDeviceOnly: "Solo en este dispositivo",
  onlyInThisBrowser: "Solo en este navegador — sin respaldo",
  accessRemoved: "Acceso retirado",
  accessRemovedNotSent: (n: number): string =>
    `Acceso retirado, ${fmtCount(n)} sin enviar`,
  deleted: "Eliminado",
  deletedNotSent: (n: number): string => `Eliminado, ${fmtCount(n)} sin enviar`,
  offline: "Sin conexión",
  offlineSinceDate: (date: string): string => `Sin conexión desde el ${date}`,
  offlineSinceDayTime: (day: string, time: string): string =>
    `Sin conexión desde ${day} ${time}`,
  signInToSync: "Inicia sesión para sincronizar",
  cantReachManent: "No se puede conectar con Manent",
  serverOutOfDate: "Servidor desactualizado",
  updateToSync: "Actualiza Manent para sincronizar",
  syncing: "Sincronizando…",
  synced: "Sincronizado",
  withWaiting: (head: string, n: number): string =>
    `${head}, ${pluralEs(n, "pendiente", "pendientes")}`,
  syncedToReview: (n: number): string =>
    `Sincronizado, ${fmtCount(n)} por revisar`,
});

export const ES_REVIEW: UiWordTables["review"] = Object.freeze({
  heading: "Por revisar",
  keepAsMerged: "Mantener combinado",
  useMine: "Usar la mía",
  useNamed: (names: readonly string[]): string =>
    `Usar la de ${fmtJoin(names)}`,
  useOther: "Usar la otra redacción",
  scene: (n: string): string => `Esc. ${n}`,
  bothChanged: (scene: string | null, name: string): string =>
    inSceneEs(scene, `tú y ${name} cambiaron esto`),
  severalChanged: (scene: string | null, names: readonly string[]): string =>
    inSceneEs(scene, `tú y ${fmtJoin(names)} cambiaron esto`),
  unknownChanged: (scene: string | null): string =>
    inSceneEs(scene, "cambiado aquí y en otro lugar"),
  recoveredRow: (scene: string | null): string =>
    inSceneEs(scene, "Texto recuperado de este dispositivo"),
  marginBar: "Por revisar",
  mineLabel: "Tuya",
  theirsLabel: (names: readonly string[]): string =>
    names.length > 0 && names.length < 3
      ? `De ${fmtJoin(names)}`
      : "Otra redacción",
  recoveredLabel: "Recuperado",
});

export const ES_CLOSE: UiWordTables["close"] = Object.freeze({
  title: "¿Exportar una copia antes de cerrar?",
  body: (time: string): string =>
    `Manent no puede guardar en este dispositivo, así que los cambios desde las ${time} solo están en esta ventana.`,
  closeWithout: "Cerrar sin exportar",
  exportCopy: "Exportar una copia",
});

export const ES_LINKS: UiWordTables["links"] = Object.freeze({
  copiedScript: (title: string): string =>
    `Se copió un enlace a ${quotedEs(title)}.`,
  copiedVersion: (ref: string): string => `Se copió un enlace a ${ref}.`,
  copiedChanges: (ref: string): string =>
    `Se copió un enlace a los cambios desde ${ref}.`,
  comparedEarlier: (name: string): string =>
    `Este enlace comparaba dos versiones anteriores, así que ${quotedEs(name)} se abrió tal como estaba.`,
  notInHistory:
    "No se pudo abrir este enlace: esa versión no está en el historial de este guion.",
  linkUnavailable: "Este enlace no se puede abrir",
  versionUnavailable: "Versión fuera del historial",
  backToLibrary: "Volver a la Biblioteca",
  openScript: "Abrir este guion",
});
