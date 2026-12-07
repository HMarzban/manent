// Textos en español de Biblioteca, tarjetas de proyecto nuevo, carpetas/Papelera y búsqueda.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import type { NEW_PROJECT_CARDS } from "../../words/library.ts";
import { fmtCount, pluralEs, quotedEs } from "./helpers.ts";

type Kind = (typeof NEW_PROJECT_CARDS)[number]["kind"];

export const ES_NEW_PROJECT_CARDS: UiWordTables["newProjectCards"] = [
  { kind: "film", label: "Película", description: "Un guion y su esquema" },
  { kind: "series", label: "Serie", description: "Temporadas y episodios" },
  {
    kind: "show",
    label: "Programa",
    description: "Una escaleta por día de emisión",
  },
  {
    kind: "news",
    label: "Noticias",
    description: "Una escaleta por informativo",
  },
  {
    kind: "podcast",
    label: "Pódcast",
    description: "Episodios con duración calculada",
  },
  { kind: "book", label: "Libro", description: "Un manuscrito con capítulos" },
  { kind: "game", label: "Videojuego", description: "Guion de juego e Ink" },
  {
    kind: "stage_play",
    label: "Obra de teatro",
    description: "Un guion para escena y su esquema",
  },
] as const;

const UNTITLED_PROJECT: Readonly<Record<Kind, string>> = Object.freeze({
  film: "Película sin título",
  series: "Serie sin título",
  show: "Programa sin título",
  news: "Proyecto de noticias sin título",
  podcast: "Pódcast sin título",
  book: "Libro sin título",
  game: "Videojuego sin título",
  stage_play: "Obra de teatro sin título",
});

const seeding = (done: number, total: number): string =>
  `preparando, ${fmtCount(done)} de ${fmtCount(total)} proyectos`;

export const ES_LIBRARY: UiWordTables["library"] = Object.freeze({
  title: "Biblioteca",
  continueHeading: "Continuar",
  favouritesHeading: "Favoritos",
  privateHeading: "Privado",
  trashHeading: "Papelera",
  favouritesEmpty:
    "Los guiones que marques como favoritos aparecen aquí y solo tú los ves. Continuar muestra los guiones que abriste últimamente.",
  privateEmpty:
    "Los guiones que guardes en tu carpeta Privado aparecen aquí, donde solo tú puedes verlos. Los guiones del espacio de trabajo están en Proyectos.",
  trashEmpty:
    "Los guiones movidos a la Papelera permanecen aquí 30 días y se pueden restaurar durante ese tiempo.",
  search: "Buscar en este espacio de trabajo",
  searchPlaceholder: "Buscar en este espacio de trabajo…",
  clearSearch: "Limpiar búsqueda",
  searchHeading: (query: string): string =>
    `Resultados para ${quotedEs(query)}`,
  searchNone: (query: string): string =>
    `Ningún proyecto de este espacio de trabajo contiene ${quotedEs(query)} en su nombre. Comprueba la ortografía o limpia la búsqueda para ver todos los proyectos.`,
  projectsHeading: "Proyectos",
  projectsRegion: "Proyectos",
  kindColumn: "Tipo",
  lastEditedColumn: "Última edición",
  statusColumn: "Estado",
  empty: "Aún no hay guiones",
  problem:
    "No se pudo cargar la lista. Se muestra lo guardado en este dispositivo.",
  notOnDevice: "No está en este dispositivo",
  changedSinceOpened: "Cambiado desde que lo abriste",
  onDevice: (n: number, m: number): string =>
    `${fmtCount(n)} de ${fmtCount(m)} proyectos están en este dispositivo`,
  seeding,
  gettingReady: (workspace: string, done: number, total: number): string =>
    `${workspace}: ${seeding(done, total)}.`,
  workspaceLine: (count: number, lastTitle: string | null): string => {
    const projects = pluralEs(count, "proyecto", "proyectos");
    return lastTitle === null ? projects : `${projects} · ${lastTitle}`;
  },
  yourDesk: "Tu escritorio",
  newScript: "Nuevo guion",
  newProject: "Nuevo proyecto",
  addPart: "Añadir parte",
  bookPart: (n: number): string => `Parte ${fmtCount(n)}`,
  untitledScript: "Guion sin título",
  untitledProject: (kind: Kind, n = 1): string =>
    n === 1
      ? UNTITLED_PROJECT[kind]
      : `${UNTITLED_PROJECT[kind]} ${fmtCount(n)}`,
  edited: (name: string, when: string): string => `${name}, ${when}`,
  synced: "Sincronizado",
  onServer: "En el servidor",
  waiting: (n: number): string => `${fmtCount(n)} pendientes`,
  neverSynced: (desktop: boolean): string =>
    desktop ? "Solo en este dispositivo" : "Solo en este navegador",
  signIn: "Iniciar sesión para sincronizar",
  navigation: "Menú de la Biblioteca",
  closeNavigation: "Cerrar menú de la Biblioteca",
  otherWorkspaces: "Otros espacios de trabajo",
  localeStudioBanner: (studio: string): string =>
    `${studio} está listo en este idioma.`,
  openStudio: (studio: string): string => `Abrir ${studio}`,
  dismissNotice: "Cerrar",
  preparingStudio: (studio: string): string => `Preparando ${studio}…`,
});

export const ES_LIBRARY_FILES: UiWordTables["libraryFiles"] = Object.freeze({
  continueHeading: "Continuar",
  continueHint: "Guiones que abriste últimamente",
  continueNote: "Abiertos últimamente",
  favouritesHeading: "Favoritos",
  favouritesHint:
    "Proyectos y guiones que marcas como favoritos — solo tú los ves",
  favouritesNote:
    "Proyectos y guiones que marcas como favoritos — solo tú los ves.",
  privateHeading: "Privado",
  privateHint:
    "Guiones y proyectos privados — solo tú los ves hasta que los compartas",
  projectsHeading: "Proyectos",
  trashHeading: "Papelera",
  trashHint: "Guiones movidos a la Papelera — se conservan 30 días",
  trashNote:
    "Los guiones movidos a la Papelera se conservan 30 días y pueden restaurarse hasta entonces.",
  folderSummary: (folders: number, projects: number): string => {
    if (folders === 0 && projects === 0) return "Vacía";
    if (folders === 0) return pluralEs(projects, "proyecto", "proyectos");
    if (projects === 0) return pluralEs(folders, "carpeta", "carpetas");
    return `${pluralEs(folders, "carpeta", "carpetas")} · ${pluralEs(projects, "proyecto", "proyectos")}`;
  },
  folderPath: (names: readonly string[]): string => names.join(" › "),
  newFolder: "Nueva carpeta",
  untitledFolder: "Carpeta sin título",
  renameFolder: "Cambiar nombre",
  moveToFolder: "Mover a carpeta",
  noFolder: "Sin carpeta",
  movedToFolder: (title: string, folder: string): string =>
    `Se movió ${quotedEs(title)} a ${folder}.`,
  movedOutOfFolder: (title: string, folder: string): string =>
    `Se sacó ${quotedEs(title)} de ${folder}.`,
  undo: "Deshacer",
  renameEmpty: (name: string): string =>
    `No se pudo renombrar ${quotedEs(name)}: la carpeta necesita un nombre.`,
  renameTooLong: (name: string): string =>
    `No se pudo renombrar ${quotedEs(name)}: el nombre de una carpeta admite hasta 200 caracteres.`,
  makeFolderRefused: "No se pudo crear la carpeta. Inténtalo de nuevo.",
  moveRefused: (title: string): string =>
    `No se pudo mover ${quotedEs(title)}. Inténtalo de nuevo.`,
  folderEmptyTitle: "Esta carpeta está vacía",
  folderEmpty:
    "Arrastra un proyecto aquí o elige Mover a carpeta en su menú de fila.",
  dropToRemoveFromFolder: "Suelta aquí para sacar de la carpeta",
  moveOutOfFolderLabel: "Proyectos",
  favourite: "Favorito",
  removeFromFavourites: "Quitar de Favoritos",
  favouritesProjects: "Proyectos",
  favouritesScripts: "Guiones",
  favouritesEmpty:
    "Abre el menú de fila de un proyecto o guion y elige Favorito para tenerlo aquí.",
  privateNote:
    "Solo tú puedes ver lo que empieces aquí, hasta que lo compartas.",
  privateEmpty:
    "Aún no hay nada aquí. Elige Nuevo guion o Nuevo proyecto para empezar algo que solo tú puedas ver.",
  moveToTrash: "Mover a la Papelera",
  moveToTrashOfflineReason: "requiere conexión",
  moveToTrashNeverSyncedReason: "requiere sincronizar primero este guion",
  moveToTrashTitle: (title: string): string =>
    `¿Mover ${quotedEs(title)} a la Papelera?`,
  moveToTrashBody: (people: string): string =>
    `${people} no podrá abrirlo mientras esté en la Papelera. Se conserva allí 30 días y puede restaurarse hasta entonces.`,
  moveToTrashConfirm: (title: string): string =>
    `Mover ${quotedEs(title)} a la Papelera`,
  movedToTrash: (title: string): string =>
    `Se movió ${quotedEs(title)} a la Papelera.`,
  restore: "Restaurar",
  restoredFromTrash: (title: string): string =>
    `Se restauró ${quotedEs(title)} de la Papelera.`,
  movedBy: (name: string, when: string): string =>
    `Movido por ${name}, ${when}`,
  daysLeft: (days: number, underOneDay: boolean): string =>
    underOneDay
      ? "Queda menos de un día"
      : days === 1
        ? "Queda 1 día"
        : `Quedan ${fmtCount(days)} días`,
  trashEmpty:
    "No hay nada en la Papelera. Los guiones movidos aquí se conservan 30 días.",
  trashOffline: "La Papelera requiere conexión.",
  trashProblem: "No se pudo cargar la Papelera.",
  tryAgain: "Intentar de nuevo",
  restoreRefused: (title: string): string =>
    `No se pudo restaurar ${quotedEs(title)}. Inténtalo de nuevo.`,
  moveToTrashRefused: (title: string): string =>
    `No se pudo mover ${quotedEs(title)} a la Papelera. Inténtalo de nuevo.`,
  trashedByOther: (name: string, title: string): string =>
    `${name} movió ${quotedEs(title)} a la Papelera. Tus cambios se conservan y puede restaurarse durante 30 días.`,
  untrashedByOther: (name: string, title: string): string =>
    `${name} restauró ${quotedEs(title)} de la Papelera.`,
  moveToTrashNoPermission: (title: string, workspace: string): string =>
    `No se pudo mover ${quotedEs(title)} a la Papelera: ya no puedes eliminar en ${workspace}.`,
});

export const ES_SEARCH: UiWordTables["search"] = Object.freeze({
  placeholder: "Buscar en este espacio de trabajo…",
  fieldLabel: "Buscar en este espacio de trabajo",
  commandLabel: "Buscar en este espacio de trabajo…",
  clearSearch: "Limpiar búsqueda",
  count: (n: number): string => pluralEs(n, "documento", "documentos"),
  limitNotice: (limit: number): string =>
    `Se muestran las ${fmtCount(limit)} mejores coincidencias. Añade una palabra o un filtro para afinar.`,
  empty: (workspace: string, query: string): string =>
    `Nada en ${workspace} coincide con ${quotedEs(query)}.`,
  emptyFiltered: (workspace: string, query: string): string =>
    `Nada en ${workspace} coincide con ${quotedEs(query)}. Quita un filtro para encontrar más.`,
  noMatchesTitle: "Sin coincidencias",
  requestRefused:
    "No se pudo buscar dentro de los guiones. Se muestran los títulos de este dispositivo que coinciden.",
  offlineNotice:
    "Sin conexión, la búsqueda encuentra solo títulos y sin el filtro Modificado.",
  tooLong: "No se pudo buscar: la búsqueda admite un máximo de 500 caracteres.",
  filterButton: "Filtrar",
  filterGroups: Object.freeze({
    kind: "Tipo",
    changed: "Modificado",
    folder: "Carpeta",
  }),
  anyKind: "Cualquier tipo",
  documentsSubheading: "Documentos",
  projectsSubheading: "Proyectos",
  docKinds: Object.freeze({
    script: "Guion",
    outline: "Esquema",
    ink: "Ink",
    room_log: "Registro de sala",
    rundown: "Escaleta",
  }),
  projectKinds: Object.freeze({
    film: "Película",
    series: "Serie",
    show: "Programa",
    news: "Noticias",
    podcast: "Pódcast",
    book: "Libro",
    game: "Videojuego",
    stage_play: "Obra de teatro",
  }),
  changed: Object.freeze({
    any: "Cualquier fecha",
    today: "Hoy",
    last7: "En los últimos 7 días",
    last30: "En los últimos 30 días",
    thisYear: "Este año",
  }),
  anyFolder: "Cualquier carpeta",
  folderPath: (names: readonly string[]): string => names.join(" › "),
  resultMeta: (project: string | null, kind: string, when: string): string =>
    project === null ? `${kind} · ${when}` : `${project} · ${kind} · ${when}`,
  paletteOtherWorkspace: (project: string, workspace: string): string =>
    `${project} · ${workspace}`,
  paletteBodyHome: (
    project: string | null,
    workspace: string | null,
  ): string => {
    const parts = [
      ...(project === null ? [] : [project]),
      ...(workspace === null ? [] : [workspace]),
      "en el texto",
    ];
    return parts.join(" · ");
  },
});
