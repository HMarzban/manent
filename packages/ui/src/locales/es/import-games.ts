// Textos en español de importación, elementos conservados/no leídos, Ink, exportación de juegos y gráficos.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { fmtCount, fmtJoin, pluralEs, quotedEs } from "./helpers.ts";

const DOCUMENT_PARTS_ES: Readonly<Record<string, string>> = Object.freeze({
  HeaderAndFooter: "Encabezado y pie de página",
  PageLayout: "Diseño de página",
  ElementSettings: "Ajustes de elementos",
  SmartType: "Listas de SmartType",
  MoresAndContinueds: "Ajustes de (MORE) y (CONT'D)",
  SceneNumberOptions: "Ajustes de números de escena",
  TagData: "Etiquetas de desglose",
  ListItems: "Tarjetas del tablero",
  DisplayBoards: "Tableros",
  AltCollection: "Líneas alternativas",
  Actors: "Voces de lectura en voz alta",
  Cast: "Voces de lectura en voz alta",
  CastList: "Lista de reparto",
  Macros: "Macros",
  WindowState: "Disposición de ventana",
  TextState: "Disposición de ventana",
  SplitState: "Disposición de ventana",
  ScriptNavigatorPreferences: "Disposición de ventana",
  Navigator: "Disposición de ventana",
  SpellCheckIgnoreLists: "Excepciones de ortografía",
  Watermarking: "Marca de agua",
  Writers: "Guionistas",
  WriterMarkup: "Guionistas",
  Characters: "Perfiles de personajes",
  Images: "Imágenes",
  Outlines: "Esquema",
  CharacterHighlighting: "Resaltado de personajes",
  TargetScriptLength: "Extensión objetivo",
  UnanchoredScriptNotes: "Notas sin texto asociado",
  ScriptNoteDefinitions: "Tipos de nota",
  Revisions: "Ajustes de visualización de revisiones",
});

export const ES_KEPT_LABELS: UiWordTables["keptLabels"] = Object.freeze({
  title_page: "Portada",
  document_part: (name: string): string =>
    Object.hasOwn(DOCUMENT_PARTS_ES, name)
      ? DOCUMENT_PARTS_ES[name]!
      : `Datos de Final Draft: ${name}`,
  paragraph_part: "Ajustes de párrafo",
  run_part: "Tipografías y estilos de texto",
  element_type: (name: string): string =>
    `Elementos que Manent no tiene: ${name}`,
  scene_number: "Números de escena del archivo",
  note_part: "Detalles de notas",
  boneyard: "Descartes de Fountain",
  fountain_markup: "Marcado de Fountain",
});

export const ES_UNREAD_LABELS: UiWordTables["unreadLabels"] = Object.freeze({
  page_furniture: "Números de página, encabezados, pies, (MORE) y (CONT'D)",
  image: "Imágenes",
  table: "Tablas",
  footnote: "Notas al pie",
  comment: "Comentarios hechos en el archivo",
  style: (name: string): string =>
    `Texto con el estilo de Word ${quotedEs(name)}, importado como Acción`,
});

export const ES_IMPORT: UiWordTables["import"] = Object.freeze({
  summary: (
    title: string,
    pages: number,
    scenes: number,
    notes: number,
  ): string =>
    `Se importó ${quotedEs(title)}: ${pluralEs(pages, "página", "páginas")}, ${pluralEs(scenes, "escena", "escenas")}, ${pluralEs(notes, "nota", "notas")}.`,
  finalDraftClause: "El conteo de páginas puede diferir del de Final Draft.",
  pdfClause: "El conteo de páginas puede diferir del del PDF.",
  shortcutsClause: "Los atajos siguen a Final Draft.",
  seeShortcuts: "Ver atajos",
  lockWaiting: "Sus números de página se bloquearán en cuanto se sincronice.",
  pastedAs: (n: number): string =>
    `Pegado como ${pluralEs(n, "elemento", "elementos")}. Deshaz para pegar como texto sin formato.`,
  reopened: (title: string, day: string): string =>
    `Se abrió ${quotedEs(title)}, importado el ${day}.`,
  importAgain: "Importar de nuevo como guion nuevo",
  retryFromLibrary:
    "No se importó ningún archivo. Vuelve a intentarlo desde la Biblioteca.",
  notImportable: (name: string, extensions: readonly string[]): string =>
    `No se pudo abrir ${quotedEs(name)}: Manent abre archivos ${fmtJoin(extensions)}.`,
  tooLarge: (name: string): string =>
    `No se pudo abrir ${quotedEs(name)}: supera los 32 MB.`,
  pdfNoText: (name: string): string =>
    `No se pudo abrir ${quotedEs(name)}: contiene imágenes de páginas y ningún texto que Manent pueda leer.`,
  docxTooLarge: (name: string): string =>
    `No se pudo abrir ${quotedEs(name)}: al descomprimirse supera los 64 MB.`,
  unreadable: (name: string, format: string): string =>
    `No se pudo abrir ${quotedEs(name)}: Manent no pudo leerlo como archivo ${format}.`,
  notSaved: (name: string): string =>
    `No se pudo añadir ${quotedEs(name)} a la Biblioteca. No se importó nada; inténtalo de nuevo.`,
  fdrNotReadable: (name: string): string =>
    `No se pudo abrir ${quotedEs(name)}: se guardó con Final Draft 7 o anterior. Ábrelo en Final Draft 8 o posterior, guárdalo como archivo .fdx e importa ese archivo.`,
  formatNames: Object.freeze({
    fdx: "Final Draft",
    fountain: "Fountain",
    fdr: "Final Draft",
    text: "de texto",
    pdf: "PDF",
    docx: "Word",
    ink: "Ink",
    markdown: "Markdown",
  }),
  groupTitle: "Importación",
  importedFrom: (fileName: string, day: string): string =>
    `Importado desde ${quotedEs(fileName)} el ${day}.`,
  lockedPages:
    "Los números de página llegaron bloqueados: las páginas empiezan donde las empezó Final Draft, no donde las ubicaría Manent.",
  overflowing: (labels: readonly string[]): string =>
    labels.length === 1
      ? `La página ${fmtJoin(labels)} excede el espacio y continúa en una página A.`
      : `Las páginas ${fmtJoin(labels)} exceden el espacio y continúan en páginas A.`,
  unplaced: (labels: readonly string[]): string =>
    labels.length === 1
      ? `El bloqueo de la página ${fmtJoin(labels)} no se pudo ubicar y se omitió.`
      : `Los bloqueos de las páginas ${fmtJoin(labels)} no se pudieron ubicar y se omitieron.`,
  marks: (names: readonly string[]): string =>
    `Las marcas de revisión llegaron como ${fmtJoin(names)}, mostradas como marcadas a mano.`,
  colours: (n: number): string =>
    n === 1
      ? "1 color de texto se cambió al color más cercano de Manent."
      : `${fmtCount(n)} colores de texto se cambiaron al color más cercano de Manent.`,
  notShownTitle: "Importado, no mostrado",
  notShownLine: (format: string): string =>
    `Se conserva con el guion y se vuelve a escribir al exportar como ${format}.`,
  notBroughtInTitle: "No importado",
  kept: ES_KEPT_LABELS,
  unread: ES_UNREAD_LABELS,
  asFdx: "FDX",
  asFountain: "Fountain",
  asDocx: "Word (.docx)",
  asEpub: "EPUB (.epub)",
  asMarkdown: "Markdown (.md)",
  leftOut: (names: string, format: string): string =>
    `! ${names} no se pueden escribir en ${format} y quedan fuera del archivo`,
  leftOutOne: (name: string, format: string): string =>
    `! ${name} no se puede escribir en ${format} y queda fuera del archivo`,
});

export const ES_INK: UiWordTables["ink"] = Object.freeze({
  checkProblem: (line: number, message: string): string =>
    `Línea ${line}: ${message}`,
  seeLine: "Ver línea",
  problemOnLine: (line: number): string => `Problema en la línea ${line}`,
  visited: "Visitado",
  pressPlay: "Pulsa Reproducir para iniciar la historia.",
  upToDate: "Actualizado",
  compiling: "Compilando…",
  problemsCount: (n: number): string => pluralEs(n, "problema", "problemas"),
  storyChanged: "La historia cambió aquí — elige de nuevo",
  playingLastGood: "Reproduciendo la última versión que compiló",
  variablesEdited: "Variables editadas",
  theEnd: "Fin",
  back: "Atrás",
  backUnavailable: "No hay ninguna opción anterior a la que volver.",
  restart: "Reiniciar",
  restartUnavailable: "Aún no hay nada que reiniciar.",
  variablesToggle: (n: number): string => `Variables (${fmtCount(n)})`,
  play: "Reproducir",
  closePlayer: "Cerrar reproductor",
  playerReadyTitle: "Listo para reproducir",
  playWithProblems: (n: number): string =>
    `Reproducir · ${pluralEs(n, "problema", "problemas")}`,
  playerStoppedTitle: "El reproductor de historia se detuvo",
  playerStoppedDetail:
    "Reinicia el reproductor para intentarlo de nuevo. Tu guion no cambió.",
  restartPlayer: "Reiniciar reproductor",
  playFromHere: "Reproducir desde aquí",
  place: (knot: string, stitch: string | null): string =>
    stitch === null ? knot : `${knot} · ${stitch}`,
  takenChoice: (text: string): string => `› ${text}`,
  besideTitle: (title: string): string => `${title} ▸ Reproductor`,
  stoppedAtPrefix: "La historia se detuvo en",
  lineLink: (line: number): string => `línea ${line}`,
  stoppedWithoutLine: "La historia se detuvo.",
  nothingCompiled:
    "Aún no ha compilado nada, así que no hay historia que reproducir.",
  needsCaretInKnot: "requiere el cursor dentro de un nodo",
  transcriptLabel: "La historia hasta ahora",
  choicesLabel: "Opciones",
  choiceLabel: (n: number, text: string): string => `Opción ${n}: ${text}`,
  lineDescription: (line: number): string => `Línea ${line}`,
  flagsToggle: (n: number): string => `Indicadores (${fmtCount(n)})`,
  flagsEdited: "Indicadores editados",
  cuesToggle: "Pautas",
  cuesShowLabel: "Mostrar pautas de expresión, cámara y motor",
  cuesHideLabel: "Ocultar pautas de expresión, cámara y motor",
  sceneSelectLabel: "Escena inicial",
  sceneOption: (n: number, heading: string): string =>
    heading === "" ? "Inicio" : `${n}. ${heading}`,
  needsCaretInScene: "requiere el cursor dentro de una escena",
  emptyGameScriptTitle: "Aún no hay nada para reproducir",
  emptyGameScriptDetail:
    "Escribe una escena, diálogo u opciones en la página para probarlos aquí.",
  cueEmote: "Expresión",
  cueCamera: "Cámara",
  cueEngine: "Motor",
  cueCondition: "Cuando",
  cueSet: "Fijar",
  cueTag: "Etiqueta",
  jumpToBlock: "Ver en el guion",
});

export const ES_GAME_EXPORTS: UiWordTables["gameExports"] = Object.freeze({
  lineDataJson: "Datos de líneas (JSON)",
  lineDataXml: "Datos de líneas (XML)",
  inkNoPrint: "no forma parte del formato Ink",
  inkSource: "Ink",
  inkProject: "Proyecto completo en Ink",
  inkJson: "Ink compilado (JSON)",
  joinedProblem: (line: number, message: string): string =>
    `! Línea ${line} del archivo unido: ${message}`,
  joinedProblemsNotice: (n: number): string =>
    n === 1
      ? "El archivo unido tiene 1 problema, listado en Revisiones. Se escribe tal como está."
      : `El archivo unido tiene ${fmtCount(n)} problemas, listados en Revisiones. Se escribe tal como está.`,
  missingFromDevice: (titles: readonly string[]): string =>
    titles.length === 1
      ? `${quotedEs(titles[0] ?? "")} no está en este dispositivo y queda fuera del archivo.`
      : `${fmtJoin(titles.map(quotedEs))} no están en este dispositivo y quedan fuera del archivo.`,
  inkNotUtf8: (name: string): string =>
    `No se pudo abrir ${quotedEs(name)}: no está guardado como texto UTF-8.`,
  importedInk: (title: string, lines: number, knots: number): string => {
    const lineCount = pluralEs(lines, "línea", "líneas");
    if (knots === 0) return `Se importó ${quotedEs(title)}: ${lineCount}.`;
    return `Se importó ${quotedEs(title)}: ${lineCount}, ${pluralEs(knots, "nodo", "nodos")}.`;
  },
});

export const ES_GRAPHICS: UiWordTables["graphics"] = Object.freeze({
  graphic: "Gráfico",
  kinds: Object.freeze({
    image: "Imagen",
    lower_third: "Rótulo inferior",
    ots: "Sobre el hombro",
    full_screen: "Pantalla completa",
  }),
  commands: Object.freeze({
    insertImage: "Insertar imagen",
    insertLowerThird: "Insertar rótulo inferior",
    insertOts: "Insertar sobre el hombro",
    insertFullScreen: "Insertar pantalla completa",
  }),
  chooseImage: "Elegir imagen…",
  replaceImage: "Reemplazar imagen…",
  removeImage: "Quitar imagen",
  height: "Altura",
  kindLabel: "Tipo",
  decreaseHeight: "Reducir la altura",
  increaseHeight: "Aumentar la altura",
  lines: (n: number): string => pluralEs(n, "línea", "líneas"),
  cueTag: "Etiqueta de pauta",
  figureLabel: "Rótulo de figura",
  description: "Descripción de la imagen",
  cueTagPlaceholder: "Opcional, p. ej. Pauta 1",
  figureLabelPlaceholder: "Opcional, p. ej. Figura 1",
  descriptionPlaceholder:
    "Describe la imagen para lectores y lectores de pantalla",
  notOnDevice: "Aún no está en este dispositivo",
  tryAgain: "Intentar de nuevo",
  refusals: Object.freeze({
    tooLarge:
      "No se pudo insertar la imagen: supera los 5 MB. Elige un archivo PNG, JPEG o WebP más pequeño.",
    unsupportedType:
      "No se pudo insertar la imagen: usa un archivo PNG, JPEG o WebP.",
    dimensionsExceeded:
      "No se pudo insertar la imagen: supera los 4096 px de ancho o alto. Redimensiónala e inténtalo de nuevo.",
    quotaExceeded:
      "No se pudo insertar la imagen: este proyecto alcanzó su límite de 200 MB en imágenes.",
  }),
});
