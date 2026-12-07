// Textos en español del editor, encabezados/pies, maquetación, modo enfoque y barra de selección.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { fmtCount, pluralEs, quotedEs } from "./helpers.ts";

export const ES_EDITOR: UiWordTables["editor"] = Object.freeze({
  elements: Object.freeze({
    scene_heading: "Encabezado de escena",
    action: "Acción",
    character: "Personaje",
    parenthetical: "Paréntesis",
    dialogue: "Diálogo",
    transition: "Transición",
    shot: "Plano",
    general: "General",
    slug: "Bloque",
    bracket: "Indicación",
    emote: "Expresión",
    camera: "Cámara",
    engine: "Instrucción de motor",
    chapter: "Capítulo",
    subheading: "Subtítulo",
    epigraph: "Epígrafe",
    body: "Cuerpo",
    quote: "Cita",
    break: "Separador",
    group: "Sección",
    page_break: "Salto de página",
    ink_line: "Línea de Ink",
  }),
  actBreaks: Object.freeze({
    new_act: "Nuevo acto",
    end_of_act: "Fin de acto",
    teaser: "Prólogo",
    tag: "Escena final",
  }),
  stagePlay: Object.freeze({
    scene_heading: "Escena",
    action: "Acotación escénica",
  }),
  podcast: Object.freeze({ slug: "Segmento", bracket: "Pie" }),
  placeholders: Object.freeze({
    scene_heading: "Encabezado de escena — escribe INT. o EXT.",
    action: "Acción · Tab para Personaje",
    character: "Personaje — escribe un nombre",
    parenthetical: "Paréntesis — cómo se dice la línea",
    dialogue: "Diálogo — lo que dice",
    transition: "Transición — por ejemplo CORTE A:",
    shot: "Plano — por ejemplo PRIMER PLANO DE",
    general: "General — texto sin maquetación propia",
    group: "Sección — nombre para un grupo de escenas; no se imprime",
    slug: "Bloque — nombra esta parte del programa",
    bracket: "Indicación — una pauta; T=0:30 fija su duración",
    emote: "Expresión — cómo reacciona el personaje",
    camera: "Cámara — qué hace la cámara",
    engine: "Instrucción de motor — una orden para el juego",
    chapter: "Capítulo — su título",
    subheading: "Subtítulo — una sección del capítulo",
    epigraph: "Epígrafe — una cita inicial",
    body: "Cuerpo — el texto del capítulo",
    quote: "Cita — un pasaje destacado del texto",
    break: "Separador — una pausa entre escenas de un capítulo",
    ink_line: "Línea de Ink — texto; * inicia una opción, === un nodo",
  }),
  actBreakPlaceholders: Object.freeze({
    new_act: "Nuevo acto — por ejemplo ACTO DOS",
    end_of_act: "Fin de acto — por ejemplo FIN DEL ACTO UNO",
    teaser: "Prólogo — escenas antes del Acto Uno",
    tag: "Escena final — la escena tras el último acto",
  }),
  stagePlayPlaceholders: Object.freeze({
    scene_heading: "Escena — su número y dónde sucede",
    action: "Acotación escénica · Tab para Personaje",
  }),
  podcastPlaceholders: Object.freeze({
    slug: "Segmento — nombra esta parte del episodio",
    bracket: "Pie — música, sonido o indicación; T=0:30 fija su duración",
  }),
  gameGeneralPlaceholder:
    "General — texto, o * para una opción y - para un punto de unión",
  picker: "Elemento",
  titlePage: Object.freeze({
    title: "Título",
    credit: "Crédito",
    authors: "Autoría",
    source: "Fuente",
    contact: "Contacto",
    draft: "Borrador",
    cast: "Reparto",
    setting: "Ambientación",
    summary: "Sinopsis",
  }),
  bookMatter: Object.freeze({
    subtitle: "Subtítulo",
    isbn: "ISBN",
    copyright: "Derechos de autor",
    dedication: "Dedicatoria",
    acknowledgments: "Agradecimientos",
    aboutAuthor: "Sobre la autoría",
    addCover: "Añadir portada",
    replaceCover: "Cambiar portada",
    removeCover: "Quitar portada",
    addMatter: (label: string): string => `+ ${label}`,
  }),
  elementButton: (label: string): string => `Elemento: ${label}`,
  reasons: Object.freeze({
    needsTwoSpeeches: "requiere dos intervenciones seguidas",
    notInFormat: (format: string): string =>
      `no forma parte del formato ${format}`,
    readOnly: "no está disponible en una página de solo lectura",
  }),
  offFontNote:
    "Fuera de la tipografía del guion — los saltos de página cercanos pueden variar y no se imprimirá correctamente.",
  pageStart: (label: string): string => `Página ${label}`,
  personArrived: (name: string): string => `${name} entró`,
  personLeft: (name: string): string => `${name} salió`,
  pastComfortLimit: (title: string): string =>
    `${quotedEs(title)} supera lo que este dispositivo maneja con soltura, por lo que escribir puede ir más lento.`,
  splitIntoParts: "Dividir en partes",
  layout: Object.freeze({
    group: "Diseño",
    alignment: "Alineación",
    indent: "Sangría",
    width: "Ancho",
    spaceBefore: "Espacio anterior",
    left: "Izquierda",
    centre: "Centro",
    right: "Derecha",
    inches: (n: string): string => `${n} pulg.`,
    lines: (n: number): string => pluralEs(n, "línea", "líneas"),
  }),
  send: Object.freeze({
    exportTitle: (files: number): string =>
      `Exportar ${pluralEs(files, "archivo", "archivos")}`,
    printTitle: (pages: number): string =>
      `Imprimir ${pluralEs(pages, "página", "páginas")}`,
    print: "Imprimir",
    exporting: (files: number): string =>
      `Exportando ${pluralEs(files, "archivo", "archivos")}…`,
    preparing: (pages: number): string =>
      `Preparando ${pluralEs(pages, "página", "páginas")}…`,
    wholeScript: "Guion completo",
    wholeBook: "Libro completo",
    viewSingle: "Simple",
    viewSpread: "Doble página",
    pagesView: "Vista de páginas",
    cleanPdf: "PDF limpio",
    morePages: (n: number): string => `… ${fmtCount(n)} más`,
    outsideFont: (count: number, characters: string): string =>
      count === 1
        ? `${characters} está fuera de la tipografía del guion y se imprime como un recuadro`
        : `${characters} están fuera de la tipografía del guion y se imprimen como recuadros`,
    exportFailed: (title: string): string =>
      `No se pudo exportar ${quotedEs(title)}. Inténtalo de nuevo.`,
    printFailed: (title: string): string =>
      `No se pudo preparar ${quotedEs(title)} para imprimir. Inténtalo de nuevo.`,
    exported: (title: string): string => `Se exportó ${quotedEs(title)}.`,
    progress: (page: number, pages: number): string =>
      `Página ${fmtCount(page)} de ${fmtCount(pages)}`,
  }),
  zoom: Object.freeze({
    fitWidth: "Ajustar al ancho",
    percent: (n: number): string => `${n}\u00A0%`,
    announce: (label: string): string => `Zoom: ${label}`,
  }),
});

export const ES_HEADER_FOOTER: UiWordTables["headerFooter"] = Object.freeze({
  headerPresets: Object.freeze({
    page_number: "Número de página",
    title_and_page_number: "Título y número de página",
    book_and_chapter: "Libro y capítulo",
    none: "Ninguno",
    custom: "Personalizado",
  }),
  footerPresets: Object.freeze({
    none: "Ninguno",
    title: "Título",
    draft_name_and_date: "Nombre del borrador y fecha",
    custom: "Personalizado",
  }),
  slots: Object.freeze({
    left: "Izquierda",
    center: "Centro",
    right: "Derecha",
  }),
  slotKinds: Object.freeze({
    none: "Ninguno",
    page_number: "Número de página",
    page_of_total: "Página de total",
    date: "Fecha",
    title: "Título",
    section: "Sección",
    duration: "Duración",
    revision_label: "Nombre del borrador",
    verso_title_recto_chapter: "Título del libro y capítulo",
    custom: "Texto",
  }),
  slotTextField: "Texto para esta posición",
  firstPage: "También en la primera página",
  chapterOpeningPages: "También en páginas iniciales de capítulo",
  rule: "Con línea divisoria",
  headerRuleLine: "Una línea fina bajo el encabezado.",
  footerRuleLine: "Una línea fina sobre el pie de página.",
});

export const ES_LAYOUT_SETTINGS: UiWordTables["layoutSettings"] = Object.freeze(
  {
    formatFigure: (lines: number): string =>
      `${fmtCount(lines)} (valor del formato)`,
    theFormatsFigure: "valor del formato",
    paperHoldsAtMost: (paper: string, max: number): string =>
      `${paper} admite como máximo ${fmtCount(max)} líneas, así que las páginas usan ${fmtCount(max)}.`,
    linesRangeError: (max: number): string =>
      `Líneas por página debe ser un número entero entre 10 y ${fmtCount(max)}.`,
    lockedSceneNumbersNote:
      "Los números de página están bloqueados, así que los números de escena siempre se muestran: Ninguno actúa como Izquierda y derecha.",
    multicamSceneNumbersNote:
      "Un guion multicámara rotula sus escenas a ambos lados.",
    engineLine: (version: number): string =>
      `Motor de maquetación ${fmtCount(version)}`,
    engineAvailable: (version: number, before: number, after: number): string =>
      `Motor de maquetación ${fmtCount(version)} disponible · ${fmtCount(before)} → ${fmtCount(after)} páginas`,
    engineCounting: (version: number): string =>
      `Motor de maquetación ${fmtCount(version)} disponible · contando páginas…`,
    updateEngine: "Actualizar motor de maquetación",
    updateRefused:
      "No se pudo actualizar el motor de maquetación. Inténtalo de nuevo.",
    sceneNumbersNow: (valueLabel: string): string =>
      `Los números de escena ahora muestran: ${valueLabel}.`,
    directionReflowNote:
      "El texto de derecha a izquierda se muestra en Vista continua para que las letras árabes se enlacen con claridad.",
    switchToReflowView: "Cambiar a Vista continua",
    undo: "Deshacer",
  },
);

export const ES_FOCUS_MODE: UiWordTables["focusMode"] = Object.freeze({
  label: "Modo enfoque",
});

export const ES_SELECTION: UiWordTables["selection"] = Object.freeze({
  toolbar: "Barra de selección",
  more: "Más",
  textColour: "Color de texto",
  highlight: "Resaltado",
  hereNow: "Aquí ahora",
  noOneElse: "No hay nadie más aquí ahora.",
  share: "Compartir",
});
