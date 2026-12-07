// Textos en español del marco de documento, barra de formato de libro, menús y barra de estado.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import type { NEW_PROJECT_CARDS } from "../../words/library.ts";
import { fmtCount, pluralEs } from "./helpers.ts";

type Kind = (typeof NEW_PROJECT_CARDS)[number]["kind"];

function scenesEmpty(
  format: string,
  kind: Kind | null,
  pickerKey: string,
): string {
  if (format === "stage_play")
    return `Las escenas aparecen aquí mientras escribes. Pulsa ${pickerKey} y luego 1 para añadir una escena.`;
  if (format === "variety" && kind === "podcast")
    return `Los segmentos aparecen aquí mientras escribes. Pulsa ${pickerKey} y luego 1 para añadir un segmento.`;
  if (format === "variety")
    return `Los bloques aparecen aquí mientras escribes. Pulsa ${pickerKey} y luego 1 para añadir un bloque.`;
  if (format === "manuscript")
    return `Los capítulos aparecen aquí mientras escribes. Pulsa ${pickerKey} y luego 1 para añadir un capítulo.`;
  if (format === "ink")
    return "Los nodos aparecen aquí mientras escribes. Escribe === y un nombre en una línea nueva.";
  return "Las escenas aparecen aquí mientras escribes. Escribe INT. o EXT. en una línea nueva.";
}

function leftTab(format: string): string {
  if (format === "manuscript") return "Capítulos";
  if (format === "ink") return "Nodos";
  return "Escenas";
}

export const ES_DOCUMENT: UiWordTables["document"] = Object.freeze({
  back: "‹ Biblioteca",
  opening: "Abriendo…",
  leftPanel: "Panel izquierdo",
  sidePanel: "Panel lateral",
  closeLeftPanel: "Cerrar panel izquierdo",
  closeSidePanel: "Cerrar panel lateral",
  closeBeside: (title: string): string => `Cerrar ${title}`,
  resizeLeftPanel: "Redimensionar panel izquierdo",
  resizeSidePanel: "Redimensionar panel lateral",
  dismiss: "Cerrar",
  rowMenuName: (title: string): string => `${title} — menú de fila`,
  leftTab,
  detailsTab: "Detalles",
  tourTab: "Recorrido",
  scenesEmpty,
  panelProblem: "No se pudo construir esta lista. Tu guion está intacto.",
  reloadPanel: "Recargar panel",
  noAccess: "Ya no tienes acceso",
  viewMenu: "Ver",
  titleMenu: (title: string): string => title,
  commandsButton: "Comandos",
  scriptScope: "Guion",
  bookScope: "Libro",
  selectionScope: "Selección",
  sceneScope: "Escena",
  chapterScope: "Capítulo",
  chapterTarget: "Objetivo de palabras",
  chapterTargetPlaceholder: "Sin objetivo",
  chapterWordsOf: (words: number, target: number): string =>
    `${fmtCount(words)} de ${fmtCount(target)} palabras`,
  chapterTargetReached: "Objetivo alcanzado",
  footnotesHeading: "Notas al pie",
  footnotesEmpty: "Aún no hay notas al pie en este libro.",
  footnotesShowAll: (n: number): string => `Mostrar las ${fmtCount(n)}`,
  footnoteEdit: "Editar",
  footnoteSave: "Guardar",
  footnoteCancel: "Cancelar",
  footnoteRemove: "Quitar",
  footnoteJump: (n: number): string => `Ir a la nota al pie ${fmtCount(n)}`,
  rundownScope: "Escaleta",
  scriptSettingsHeading: "Ajustes del guion",
  bookSettingsHeading: "Ajustes del libro",
  bookToolbar: Object.freeze({
    label: "Formato de libro",
    element: "Elemento",
    bold: "Negrita",
    italic: "Cursiva",
    underline: "Subrayado",
    strike: "Tachado",
    caps: "Mayúsculas",
    superscript: "Superíndice",
    subscript: "Subíndice",
    colourAndHighlight: "Color y resaltado",
    colour: "Color de texto",
    highlight: "Resaltado",
    none: "Ninguno",
    colourChoice: (name: string): string => `Color de texto: ${name}`,
    highlightChoice: (name: string): string => `Resaltado: ${name}`,
    textColours: Object.freeze({
      red: "Rojo",
      orange: "Naranja",
      green: "Verde",
      blue: "Azul",
      violet: "Violeta",
    }),
    highlightColours: Object.freeze({
      yellow: "Amarillo",
      green: "Verde",
      pink: "Rosa",
      orange: "Naranja",
      violet: "Violeta",
    }),
    clearStyle: "Quitar estilo",
    moreStyles: "Más estilos de texto",
    textStyle: "Estilo de texto",
    link: "Enlace",
    linkAddress: "Dirección del enlace",
    linkPlaceholder: "https://ejemplo.com",
    applyLink: "Aplicar enlace",
    removeLink: "Quitar enlace",
    linkInvalid: "Usa una dirección https://, http:// o de correo electrónico.",
    footnote: "Nota al pie",
    footnoteText: "Texto de la nota al pie",
    footnotePlaceholder: "Añade una nota para lectores…",
    saveFootnote: "Guardar nota al pie",
    removeFootnote: "Quitar nota al pie",
    dropCap: "Letra capitular",
    dropCapHint: "Letra capitular — funciona en texto de cuerpo",
    raisedCap: "Capitular elevada",
    opening: "Inicio de párrafo",
    indented: "Sangría",
    flushLeft: "Sin sangría",
    alignment: "Alineación",
    spaceAndIndent: "Espacio y sangría",
    spaceBefore: "Espacio anterior",
    decreaseSpaceBefore: "Menos espacio anterior",
    increaseSpaceBefore: "Más espacio anterior",
    indent: "Sangría",
    decreaseIndent: "Menos sangría",
    increaseIndent: "Más sangría",
    width: "Ancho",
    decreaseWidth: "Menos ancho",
    increaseWidth: "Más ancho",
    resetLayout: "Restablecer diseño",
    ruler: "Regla",
    insertFigure: "Figura",
    insert: "Insertar",
    subheading: "Subtítulo",
    epigraph: "Epígrafe",
    quote: "Cita",
    sceneBreak: "Separador",
    pageBreak: "Salto de página",
    newChapter: "Capítulo nuevo",
    pageLayout: "Diseño de página",
    paperSize: "Papel",
    paperLetter: "Carta EE. UU.",
    paperA4: "A4",
    paperTrade5x8: "5×8″",
    paperTrade55x85: "5,5×8,5″",
    paperTrade6x9: "6×9″",
    bookPublishing: "Maquetación de libro",
    bookPublishingNote:
      "Source Serif 4, formatos de libro, márgenes izquierdo y derecho",
    mirrorMargins: "Márgenes izquierdo y derecho",
    lineSpacing: "Interlineado",
    singleSpacing: "Sencillo",
    doubleSpacing: "Doble",
    linesPerPage: "Líneas por página",
    decreaseLines: "Menos líneas por página",
    increaseLines: "Más líneas por página",
    defaultLines: (n: number): string => `Predeterminado (${fmtCount(n)})`,
    runningHeader: "Encabezado corrido",
    headerChapterAndPage: "Capítulo y número de página",
    headerBookAndChapter: "Libro y capítulo",
    rectoChapters: "Empezar capítulos en página derecha",
    includeToc: "Índice de contenidos",
    whitePage: "Página blanca en tema oscuro",
    headerAndFooter: "Encabezado y pie de página…",
    titlePage: "Portada…",
    bookStyle: "Estilo del libro…",
    moreControls: "Más formato",
    layoutSummary: (paper: string, lines: number): string =>
      `${paper} · ${pluralEs(lines, "línea", "líneas")}`,
    layoutTooltip: (paper: string, lines: number): string =>
      `Diseño de página · ${paper} · ${pluralEs(lines, "línea", "líneas")}`,
  }),
  scriptScopeLine: (title: string): string =>
    `Compartidos. Todas las personas en ${title} ven estos ajustes. Cambiarlos puede mover los saltos de página.`,
  pageSetup: "Configuración de página",
  mores: "Continuaciones (MORE / CONT'D)",
  sceneNumbersGroup: "Números de escena",
  revisionsGroup: "Revisiones",
  headerFooterGroup: "Encabezado y pie de página",
  layoutEngineGroup: "Motor de maquetación",
  paperFromRegion: "Según la región al crear este guion.",
  historyTab: "Historial",
  versionHistory: "Historial de versiones",
  closeVersionHistory: "Cerrar historial de versiones",
  omitted: "OMITIDA",
  revisedName: (name: string): string => `${name}, revisada`,
  setBy: (name: string, date: string, was: string): string =>
    `Definido por ${name} el ${date} · antes ${was}`,
  readOnlySettings:
    "Solo quienes pueden editar pueden cambiar los ajustes del guion.",
  ownPreferences: "Tus propias preferencias",
  moreAvatars: (n: number): string => `+${fmtCount(n)}`,
  moreAvatarsName: (n: number): string =>
    n === 1 ? "1 persona más" : `${fmtCount(n)} personas más`,
  moreViewers: (n: number): string =>
    n === 1 ? "+1 lector" : `+${fmtCount(n)} lectores`,
  moreViewersName: (n: number): string =>
    n === 1 ? "1 lector" : `${fmtCount(n)} lectores`,
  switchOn: "activado",
  switchOff: "desactivado",
});

export const ES_MENU: UiWordTables["menu"] = Object.freeze({
  app: "Manent",
  file: "Archivo",
  edit: "Edición",
  view: "Ver",
  format: "Formato",
  script: "Guion",
  production: "Producción",
  window: "Ventana",
  help: "Ayuda",
  homeScriptSettings: "Detalles → Guion",
  homeMenu: (menu: string, submenu: string | null): string =>
    submenu === null ? menu : `${menu} → ${submenu}`,
  homePreferences: (pane: string): string => `Preferencias → ${pane}`,
  homeBeforeLock: "las revisiones comienzan al bloquear los números de página",
});

export const ES_READOUT: UiWordTables["readout"] = Object.freeze({
  page: (label: string, count: number): string =>
    `Página ${label} de ${fmtCount(count)}`,
  pageWithRevision: (
    label: string,
    revision: string,
    n: number,
    count: number,
  ): string =>
    `Página ${label} · ${revision} (${fmtCount(n)} de ${fmtCount(count)})`,
  scene: (n: string): string => `Escena ${n}`,
  words: (n: number): string => pluralEs(n, "palabra", "palabras"),
  commandsHint: "Comandos",
  unavailable: (label: string, reason: string): string =>
    `${label.replace(/…$/, "")} — ${reason}`,
  valueOn: "Activado",
  valueOff: "Desactivado",
});
