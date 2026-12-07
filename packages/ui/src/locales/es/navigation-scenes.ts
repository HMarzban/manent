// Textos en español de búsqueda en guion, escenas, movimiento de escenas, panel lateral, ordenación y diálogos.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import type { NEW_PROJECT_CARDS } from "../../words/library.ts";
import { fmtCount, fmtPosition, pluralEs } from "./helpers.ts";

type Kind = (typeof NEW_PROJECT_CARDS)[number]["kind"];

const sceneLengthEs = (eighths: number): string => {
  const pages = Math.floor(eighths / 8);
  const rest = eighths % 8;
  if (rest === 0) return fmtCount(pages);
  return pages === 0 ? `${rest}/8` : `${fmtCount(pages)} ${rest}/8`;
};

interface UnitNounsEs {
  readonly one: string;
  readonly many: string;
  readonly newLabel: string;
  readonly noMatch: string;
}

function unitNounsEs(format: string, kind: Kind | null): UnitNounsEs {
  if (format === "manuscript")
    return {
      one: "capítulo",
      many: "capítulos",
      newLabel: "Capítulo nuevo",
      noMatch: "Ningún capítulo coincide.",
    };
  if (format === "ink")
    return {
      one: "nodo",
      many: "nodos",
      newLabel: "Nodo nuevo",
      noMatch: "Ningún nodo coincide.",
    };
  if (format === "variety" && kind === "podcast")
    return {
      one: "segmento",
      many: "segmentos",
      newLabel: "Segmento nuevo",
      noMatch: "Ningún segmento coincide.",
    };
  if (format === "variety")
    return {
      one: "bloque",
      many: "bloques",
      newLabel: "Bloque nuevo",
      noMatch: "Ningún bloque coincide.",
    };
  return {
    one: "escena",
    many: "escenas",
    newLabel: "Escena nueva",
    noMatch: "Ninguna escena coincide.",
  };
}

export const ES_FIND: UiWordTables["find"] = Object.freeze({
  find: "Buscar",
  replace: "Reemplazar",
  replaceWith: "Reemplazar por",
  replaceAll: "Reemplazar todo",
  previous: "Coincidencia anterior",
  next: "Siguiente coincidencia",
  close: "Cerrar barra de búsqueda",
  clearFind: "Limpiar búsqueda",
  count: (current: number | null, count: number): string =>
    count === 0 ? "Sin coincidencias" : fmtPosition(current ?? 0, count),
});

export const ES_SCENES: UiWordTables["scenes"] = Object.freeze({
  synopsis: "Sinopsis",
  synopsisPlaceholder: "Resumen de la escena…",
  omitted: "Omitida",
  length: sceneLengthEs,
  lengthPages: (eighths: number): string =>
    eighths === 8 ? "1 página" : `${sceneLengthEs(eighths)} páginas`,
  chapterPages: (eighths: number): string => {
    const pages = Math.max(1, Math.round(eighths / 8));
    return pages === 1 ? "1 p." : `${fmtCount(pages)} pp.`;
  },
});

export const ES_PLACE: UiWordTables["place"] = Object.freeze({
  scene: (number: string, heading: string): string =>
    `Esc. ${number} · ${heading}`,
  nextLine: (name: string): string => `Siguiente línea de ${name}`,
  whereAmI: (parts: readonly string[]): string => parts.join(" · "),
});

export const ES_SCENE_MOVE: UiWordTables["sceneMove"] = Object.freeze({
  move: "Mover",
  moveUp: "Subir",
  moveDown: "Bajar",
  moveToStart: "Mover al principio",
  moveToEnd: "Mover al final",
  noScene: "requiere una escena seleccionada en la pestaña Escenas",
  moved: (scene: string): string => `Se movió ${scene}.`,
  movedGainingPage: (scene: string, page: string): string =>
    `Se movió ${scene}. La página ${page} añade una página A.`,
  movedGainingPages: (scene: string, first: string, last: string): string =>
    `Se movió ${scene}. Las páginas ${first} a ${last} añaden páginas A.`,
  scene: (number: string): string => `Escena ${number}`,
  named: (place: string, length: string): string =>
    `${place}, ${length} páginas`,
  namedOnePage: (place: string): string => `${place}, 1 página`,
  showAs: "Mostrar escenas como",
  list: "Lista",
  cards: "Tarjetas",
  noPages: "Aún sin páginas",
  clearFilter: "Quitar filtro",
  addCard: "Añadir",
  addSynopsis: "Añadir una sinopsis…",
  editSynopsis: "Editar sinopsis",
  describeFor: (format: string, kind: Kind | null): string => {
    if (format === "manuscript")
      return "Pon título a un capítulo nuevo para añadirlo a tu libro.";
    if (format === "variety" && kind === "podcast")
      return "Describe un segmento. Se convierte en segmento cuando lo escribes.";
    if (format === "variety")
      return "Describe un bloque. Se convierte en bloque cuando lo escribes.";
    return "Describe una escena. Se convierte en encabezado de escena cuando la escribes.";
  },
  newCardTitle: (format: string, kind: Kind | null): string =>
    unitNounsEs(format, kind).newLabel,
  countLabel: (
    shown: number,
    total: number,
    format: string,
    kind: Kind | null,
  ): string => {
    if (shown !== total) return `${fmtCount(shown)} de ${fmtCount(total)}`;
    const nouns = unitNounsEs(format, kind);
    return pluralEs(total, nouns.one, nouns.many);
  },
  noMatches: (format: string, kind: Kind | null): string =>
    unitNounsEs(format, kind).noMatch,
  shortScene: (number: string): string => `Esc. ${number}`,
  viewing: (place: string): string => `Viendo ${place}`,
  backTo: (place: string): string => `Volver a ${place}`,
});

export const ES_BESIDE: UiWordTables["beside"] = Object.freeze({
  choose: "Elige un documento para abrir al lado",
  noAccess: "No puedes abrir este documento",
  deleted: "Este documento fue eliminado.",
  opening: "Abriendo…",
  needsConnection: "Requiere conexión para abrir este documento.",
  regionLabel: (title: string): string => `Al lado: ${title}`,
  resizeLabel: "Redimensionar panel contiguo",
  close: "Cerrar panel contiguo",
});

export const ES_SORTABLE: UiWordTables["sortable"] = Object.freeze({
  instructions:
    "Para tomar un elemento, pulsa Espacio o Intro. Usa las teclas de flecha para moverlo, Espacio o Intro para soltarlo y Esc para devolverlo a su sitio.",
  pickedUp: (label: string, position: number, count: number): string =>
    `Se tomó ${label}, en la posición ${fmtPosition(position, count)}.`,
  moved: (label: string, position: number, count: number): string =>
    `Se movió ${label} a la posición ${fmtPosition(position, count)}.`,
  movedToList: (
    label: string,
    position: number,
    count: number,
    listLabel: string,
  ): string =>
    `Se movió ${label} a la posición ${fmtPosition(position, count)} en ${listLabel}.`,
  dropped: (label: string, position: number, count: number): string =>
    `Se soltó ${label} en la posición ${fmtPosition(position, count)}.`,
  droppedInList: (
    label: string,
    position: number,
    count: number,
    listLabel: string,
  ): string =>
    `Se soltó ${label} en la posición ${fmtPosition(position, count)} en ${listLabel}.`,
  cancelled: (label: string, position: number, count: number): string =>
    `Se devolvió ${label} a la posición ${fmtPosition(position, count)}.`,
});

export const ES_KEY_PROBE: UiWordTables["keyProbe"] = Object.freeze({
  title: "Prueba de teclas",
  instruction:
    "Pulsa cada tecla por orden. Si aquí no ocurre nada, elige No llegó.",
  arrived: "Llegó",
  notArrived: "No llegó",
});

export const ES_DIALOG: UiWordTables["dialog"] = Object.freeze({
  cancel: "Cancelar",
  tryAgain: "Intentar de nuevo",
  stillWorking: "Todavía en curso…",
  disabledLine: (label: string, reason: string): string =>
    `${label.replace(/…$/, "")}: ${reason}.`,
});
