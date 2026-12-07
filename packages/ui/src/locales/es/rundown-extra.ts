// Textos en español del historial de escaleta, envío de escaleta, plantillas de programa y tiempos.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import type { MissingStoryRow } from "../../words/rundown-send.ts";
import { fmtCount, fmtJoin, pluralEs, quotedEs } from "./helpers.ts";

const FILE_TYPE_LABELS_ES = Object.freeze({
  rundown_pdf: "PDF de escaleta",
  rundown_scripts: "Todos los guiones en un PDF",
  variety_two_column: "PDF a dos columnas",
  prompter_text: "Texto de teleprónter",
  brackets_list: "Lista de indicaciones",
  rundown_json: "JSON de escaleta",
});

function missingOnDeviceEs(entries: readonly MissingStoryRow[]): string {
  const [only] = entries;
  if (only === undefined) return "";
  if (entries.length === 1) {
    const subject =
      only.kind === "numbered"
        ? `La fila ${fmtCount(only.number)}`
        : quotedEs(only.title);
    return `${subject} no está en este dispositivo y queda fuera de los archivos`;
  }
  const allNumbered = entries.every((entry) => entry.kind === "numbered");
  if (allNumbered) {
    const numbers = entries.map((entry) =>
      fmtCount(entry.kind === "numbered" ? entry.number : 0),
    );
    return `Las filas ${fmtJoin(numbers)} no están en este dispositivo y quedan fuera de los archivos`;
  }
  const labels = entries.map((entry) =>
    entry.kind === "numbered"
      ? `la fila ${fmtCount(entry.number)}`
      : quotedEs(entry.title),
  );
  return `${fmtJoin(labels)} no están en este dispositivo y quedan fuera de los archivos`;
}

export const ES_RUNDOWN_HISTORY: UiWordTables["rundownHistory"] = Object.freeze(
  {
    modes: ["En la cuadrícula", "Lado a lado", "Tal como estaba"] as const,
    added: "Añadida",
    removed: "Eliminada",
    movedUpFrom: (n: number): string => `↑ desde ${fmtCount(n)}`,
    movedDownFrom: (n: number): string => `↓ desde ${fmtCount(n)}`,
    wasValue: (value: string): string => `antes ${value}`,
    wasEmpty: "estaba vacía",
    emptyValue: "vacía",
    sideBySideTooNarrow: "Requiere una ventana más ancha",
    restoreTitle: (ref: string): string => `¿Restaurar ${ref}?`,
    restoreButton: (ref: string): string => `Restaurar ${ref}`,
    restoreBody:
      "La escaleta tal como está ahora se guarda como «Antes de restaurar».",
    restoreRowTitle: (n: number, ref: string): string =>
      `¿Restaurar la fila ${fmtCount(n)} desde ${ref}?`,
    restoreRowButton: (n: number): string => `Restaurar fila ${fmtCount(n)}`,
    restoreRowBody: (n: number): string =>
      `La fila ${fmtCount(n)} tal como está ahora se guarda en «Antes de restaurar». El resto de la escaleta no cambia.`,
    restoreHeaderTitle: (title: string, ref: string): string =>
      `¿Restaurar ${quotedEs(title)} desde ${ref}?`,
    restoreHeaderButton: (title: string): string =>
      `Restaurar ${quotedEs(title)}`,
    restoreHeaderBody: (title: string): string =>
      `${quotedEs(title)} tal como está ahora se guarda en «Antes de restaurar». El resto de la escaleta no cambia.`,
    inAirWindow:
      "En ventana de emisión — el texto del teleprónter solo cambia cuando lo envías.",
    changeAnnouncement: (
      i: number,
      n: number,
      rowNum: number,
      title: string,
      column: string,
      oldVal: string,
      newVal: string,
    ): string =>
      `Cambio ${fmtCount(i)} de ${fmtCount(n)}: Fila ${fmtCount(rowNum)}, ${title}, ${column} cambió de ${oldVal} a ${newVal}.`,
    rowAddedAnnouncement: (
      i: number,
      n: number,
      rowNum: number,
      title: string,
    ): string =>
      `Cambio ${fmtCount(i)} de ${fmtCount(n)}: Fila ${fmtCount(rowNum)}, ${title}, añadida.`,
    rowRemovedAnnouncement: (
      i: number,
      n: number,
      rowNum: number,
      title: string,
    ): string =>
      `Cambio ${fmtCount(i)} de ${fmtCount(n)}: Fila ${fmtCount(rowNum)}, ${title}, eliminada.`,
    rowMovedAnnouncement: (
      i: number,
      n: number,
      rowNum: number,
      title: string,
      fromNum: number,
    ): string =>
      `Cambio ${fmtCount(i)} de ${fmtCount(n)}: Fila ${fmtCount(rowNum)}, ${title}, movida desde ${fmtCount(fromNum)}.`,
  },
);

export const ES_RUNDOWN_SEND: UiWordTables["rundownSend"] = Object.freeze({
  types: FILE_TYPE_LABELS_ES,
  exportTitle: (files: number): string =>
    files === 0
      ? "Exportar"
      : `Exportar ${pluralEs(files, "archivo", "archivos")}`,
  exporting: (files: number): string =>
    `Exportando ${pluralEs(files, "archivo", "archivos")}…`,
  needsFileType: "requiere marcar un tipo de archivo en Como",
  print: "Imprimir",
  printTitle: (pages: number): string =>
    `Imprimir ${pluralEs(pages, "página", "páginas")}`,
  preparing: (pages: number): string =>
    `Preparando ${pluralEs(pages, "página", "páginas")}…`,
  printFailed: (title: string): string =>
    `No se pudo preparar ${quotedEs(title)} para imprimir. Inténtalo de nuevo.`,
  rows: "Filas",
  columns: "Columnas",
  allRows: "Todas las filas",
  rowsRange: (from: string, to: string): string => `Filas ${from} a ${to}`,
  firstRow: "Primera fila",
  lastRow: "Última fila",
  rowOutOfRange: (raw: string, total: number): string =>
    `${raw} no es una fila de esta escaleta — tiene filas de la 1 a la ${fmtCount(total)}.`,
  firstBeforeLast: "La primera fila debe ir antes que la última.",
  columnsApply: "Las columnas se aplican al PDF de escaleta.",
  missingOnDevice: missingOnDeviceEs,
  exportFailed: (title: string): string =>
    `No se pudo exportar ${quotedEs(title)}. Inténtalo de nuevo.`,
  exported: (title: string): string => `Se exportó ${quotedEs(title)}.`,
});

export const ES_SHOW_TEMPLATE: UiWordTables["showTemplate"] = Object.freeze({
  heading: "Plantillas",
  saveCommand: "Guardar plantilla…",
  saveAction: "Guardar plantilla",
  nameLabel: "Nombre",
  whereLabel: "Dónde usarla",
  projectDefault: "Predeterminada de este proyecto",
  sharedInWorkspace: (workspace: string): string =>
    `Compartida en ${workspace}`,
  projectDefaultHelp: (project: string): string =>
    `Cada nueva escaleta de ${project} parte de esta plantilla.`,
  sharedInWorkspaceHelp: (workspace: string): string =>
    `Disponible en todos los proyectos de Programa y Noticias en ${workspace}.`,
  rundownStripNote:
    "Conserva filas, encabezados y columnas. Borra fechas, tiempos y valores anteriores.",
  scriptStripNote:
    "Conserva la estructura y los encabezados. Borra comentarios y marcas de revisión.",
  defaultRundown: "Escaleta predeterminada",
  defaultScript: "Guion predeterminado",
  noneStartsBlank: "Ninguna — empieza en blanco",
  clear: "Quitar",
  useAsProjectDefault: "Usar como predeterminada de este proyecto",
  blankRundown: "Escaleta en blanco",
  moreNewRundownChoices: "Más opciones de nueva escaleta",
  savedProjectDefault: (name: string): string =>
    `Se guardó ${quotedEs(name)} como predeterminada de este proyecto.`,
  savedInWorkspace: (name: string, workspace: string): string =>
    `Se guardó ${quotedEs(name)} en ${workspace}.`,
  clearedDefaultRundown: "Se quitó la escaleta predeterminada.",
  clearedDefaultScript: "Se quitó el guion predeterminado.",
  removeConfirm: (name: string): string => `¿Quitar ${quotedEs(name)}?`,
});

const formatRateEs = (rate: number): string => String(Number(rate.toFixed(4)));

export const ES_TIMING: UiWordTables["timing"] = Object.freeze({
  readoutTooltip: (rate: number): string =>
    `Calculado a ${formatRateEs(rate)} caracteres por segundo`,
  readoutName: (duration: string): string => `Duración ${duration}`,
  selectionTime: "Tiempo",
  unreadTime: (
    form: string,
    code: "malformed" | "repeated",
    podcast: boolean,
  ): string =>
    code === "malformed"
      ? `${quotedEs(form)} no fija duración — escribe minutos y segundos de dos dígitos, como T=2:07.`
      : podcast
        ? `${quotedEs(form)} es una segunda duración en este Pie; solo cuenta la primera.`
        : `${quotedEs(form)} es una segunda duración en esta Indicación; solo cuenta la primera.`,
  readRateUnit: "caracteres por segundo",
  readRateValue: (rate: number): string =>
    `${formatRateEs(rate)} caracteres por segundo`,
  readRateRefused: (entered: string): string =>
    `${entered} no es una velocidad de lectura — escribe caracteres por segundo entre 1 y 50, como 11.25.`,
  unreadTimeCheck: (
    slug: string | null,
    form: string,
    code: "malformed" | "repeated",
    podcast: boolean,
  ): string => {
    const body =
      code === "malformed"
        ? `${quotedEs(form)} no fija duración — escribe minutos y segundos de dos dígitos, como T=2:07`
        : podcast
          ? `${quotedEs(form)} es una segunda duración en este Pie; solo cuenta la primera`
          : `${quotedEs(form)} es una segunda duración en esta Indicación; solo cuenta la primera`;
    return slug === null || slug === "" ? body : `${slug} · ${body}`;
  },
  seeBracket: (podcast: boolean): string =>
    podcast ? "Ver Pie" : "Ver Indicación",
});
