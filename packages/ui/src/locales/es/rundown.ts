// Textos en español de la cuadrícula de escaleta, columnas, estados, presencia y validaciones.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import type { RestoredRowPlace } from "../../words/rundown.ts";
import { fmtCount, fmtJoin, pluralEs, quotedEs } from "./helpers.ts";

const SHOW_COLUMN_LABELS_ES = Object.freeze({
  number: "#",
  segment: "Segmento",
  writer: "Guionista",
  dur: "Dur.",
  cume: "Acum.",
  start: "Inicio",
  back: "Regreso",
  prompter: "Prónter",
});

const NEWS_COLUMN_LABELS_ES = Object.freeze({
  number: "#",
  story: "Noticia",
  presenter: "Presentador",
  type: "Tipo",
  dur: "Dur.",
  cume: "Acum.",
  start: "Inicio",
  back: "Regreso",
  prompter: "Prónter",
});

const COLUMN_LABELS_ES = Object.freeze({
  ...SHOW_COLUMN_LABELS_ES,
  ...NEWS_COLUMN_LABELS_ES,
});

function pastedRowsEs(rows: number, scripts: number): string {
  const base =
    rows === 1 ? "Se pegó 1 fila" : `Se pegaron ${fmtCount(rows)} filas`;
  if (scripts === 0) return `${base}.`;
  if (scripts === 1) return `${base}, con una copia nueva de su guion.`;
  return `${base}, con copias nuevas de ${fmtCount(scripts)} guiones.`;
}

function splitIntoRowsEs(title: string, rows: number, headers: number): string {
  const rowPart = pluralEs(rows, "fila", "filas");
  if (headers === 0) return `Se dividió ${quotedEs(title)} en ${rowPart}.`;
  const headerPart = pluralEs(
    headers,
    "fila de encabezado",
    "filas de encabezado",
  );
  return `Se dividió ${quotedEs(title)} en ${rowPart} y ${headerPart}.`;
}

export const ES_RUNDOWN: UiWordTables["rundown"] = Object.freeze({
  showColumns: SHOW_COLUMN_LABELS_ES,
  newsColumns: NEWS_COLUMN_LABELS_ES,
  columns: COLUMN_LABELS_ES,
  rowNumber: "Número de fila",
  columnsHeading: "Tuyas, en esta escaleta",
  columnsButton: "Columnas",
  resetColumns: "Restablecer columnas",
  openBesideRow: (title: string): string => `Abrir ${quotedEs(title)} al lado`,
  totalRuntime: (duration: string): string => `Total ${duration}`,
  prompterSentSummary: (sent: number, total: number): string =>
    `${fmtCount(sent)} de ${fmtCount(total)} en el teleprónter`,
  prompterChangedCount: (count: number): string =>
    count === 1 ? "1 modificada" : `${fmtCount(count)} modificadas`,
  sectionTotal: (duration: string): string => `Total de sección ${duration}`,
  expandRundown: (date: string): string => `Mostrar filas del ${date}`,
  collapseRundown: (date: string): string => `Ocultar filas del ${date}`,
  timingSummary: "Tiempos",
  totalLabel: "Total",
  overUnderText: (over: string): string =>
    over.startsWith("-") ? `Faltante ${over.slice(1)}` : `Exceso ${over}`,
  airWindowRange: (start: string, end: string): string => `${start}–${end}`,
  inAirWindow: "En ventana de emisión",
  dateHasRundown: "Ya tiene una escaleta",
  datePickerToday: "Hoy",
  datePickerPreviousMonth: "Mes anterior",
  datePickerNextMonth: "Mes siguiente",
  datePickerPreviousYear: "Año anterior",
  datePickerNextYear: "Año siguiente",
  datePickerJumpToday: "Ir a hoy",
  datePickerCalendarHint: (calendar: string): string =>
    `Calendario: ${calendar}`,
  gridLabel: (date: string): string => `Escaleta del ${date}`,
  resizeColumn: (column: string): string => `Redimensionar columna ${column}`,
  resizeValue: (px: number): string => `${fmtCount(px)} px`,
  rowHandle: (title: string): string => `${title} — menú de fila`,
  rowFallback: (n: number): string => `Fila ${fmtCount(n)}`,
  pickedUp: (label: string): string =>
    `Se tomó ${label}. Usa las teclas de flecha para moverla, Espacio para soltarla y Esc para cancelar.`,
  movedAfter: (label: string, after: string): string =>
    `Se movió ${label} después de ${after}.`,
  movedToTop: (label: string): string => `Se movió ${label} al principio.`,
  moveCancelled: (label: string): string => `${label} permanece en su sitio.`,
  headerPlaceholder: "Fila de encabezado — por ejemplo BLOQUE DOS",
  empty: "Añade una fila o arrastra un guion aquí",
  addRow: "Añadir fila",
  opening: "Abriendo…",
  dash: "—",
  viewOnly: "Solo lectura",
  needsEditRundowns:
    "Puedes editar los guiones de esta escaleta. Cambiar la escaleta en sí requiere editar escaletas, en También puede.",
  liveDuration: (duration: string): string =>
    `${duration}, cronometrado en directo en este dispositivo`,
  typedOverScript: (scriptDuration: string): string =>
    `Sobrescribe los ${scriptDuration} del guion. Bórralo para usar el tiempo del guion.`,
  invalidDuration: (raw: string): string =>
    `${raw} no es una duración — escribe minutos y segundos de dos dígitos, como 2:07.`,
  rowReadout: (n: number, total: number, title: string | null): string =>
    title !== null && title !== ""
      ? `Fila ${fmtCount(n)} de ${fmtCount(total)} · ${title}`
      : `Fila ${fmtCount(n)} de ${fmtCount(total)}`,
  rowsSelected: (count: number): string =>
    `${fmtCount(count)} filas seleccionadas`,
  titleBar: (project: string, date: string): string => `${project} · ${date}`,
  timingLine: (air: string, target: string, over: string): string => {
    const delta = over.startsWith("-")
      ? `Faltante ${over.slice(1)}`
      : `Exceso ${over}`;
    return `Aire ${air} · Objetivo ${target} · ${delta}`;
  },
  airWindow:
    "En ventana de emisión — el texto del teleprónter solo cambia cuando lo envías.",
  editingCell: (names: readonly string[]): string =>
    names.length === 1
      ? `${names[0]} está editando esta celda`
      : `${fmtJoin(names)} están editando esta celda`,
  scriptOpen: (names: readonly string[]): string =>
    names.length === 1
      ? `${names[0]} tiene abierto este guion`
      : `${fmtJoin(names)} tienen abierto este guion`,
  changedAt: (name: string, time: string): string =>
    `${name} cambió esto a las ${time}`,
  previousValue: (who: string, when: string): string =>
    `Valor anterior — ${who} ${when}`,
  you: "tú",
  restore: "Restaurar",
  wasValue: (value: string | null): string =>
    value === null || value === "" ? "Estaba vacío" : `Antes: ${value}`,
  deletedRows: (count: number): string =>
    count === 1
      ? "Se eliminó 1 fila."
      : `Se eliminaron ${fmtCount(count)} filas.`,
  pastedRows: pastedRowsEs,
  droppedScript: (title: string): string =>
    `Se añadió ${quotedEs(title)} como fila.`,
  droppedImport: (fileName: string): string =>
    `Se importó ${quotedEs(fileName)} en una fila nueva.`,
  cannotAddFile: (fileName: string): string =>
    `No se pudo añadir ${quotedEs(fileName)} a la escaleta: solo un guion de Manent o un archivo importable puede convertirse en fila.`,
  cannotAddOtherProject: (title: string, project: string): string =>
    `No se pudo añadir ${quotedEs(title)} a la escaleta: el guion de una fila debe estar en ${project}.`,
  splitIntoRows: splitIntoRowsEs,
  startedScript: (title: string): string =>
    `Se creó un guion para ${quotedEs(title)}.`,
  restoredCell: (
    column: string,
    place: RestoredRowPlace,
    value: string,
  ): string =>
    place.kind === "header"
      ? `Se restauró ${column} en ${quotedEs(place.title)} a ${value}.`
      : `Se restauró ${column} en la fila ${fmtCount(place.number)} a ${value}.`,
  rowUnnumbered: (title: string): string =>
    `${quotedEs(title)} ya no tiene número.`,
  rowNumbered: (title: string, n: number): string =>
    `${quotedEs(title)} ahora es la fila ${fmtCount(n)}.`,
  undidAddRow: "Deshecho: Añadir fila.",
  undidAddHeaderRow: "Deshecho: Añadir fila de encabezado.",
  undidDelete: "Deshecho: Eliminar.",
  undidMoveRows: "Deshecho: Mover filas.",
  undidPaste: "Deshecho: Pegar.",
  undidSplitBySlug: "Deshecho: Dividir en filas por bloque.",
  undidImportRows: "Deshecho: Importar filas desde guion.",
  undidRestore: "Deshecho: Restaurar.",
  undidCellChange: (column: string, rowNumber: number): string =>
    `Deshecho: cambio en ${column} de la fila ${fmtCount(rowNumber)}.`,
  newRundownFor: (date: string): string => `Nueva escaleta para el ${date}.`,
  rundownScope: "Escaleta",
  dateLabel: "Fecha",
  airLabel: "Aire",
  airHint: (date: string): string =>
    `Hora en formato de 24 horas el ${date}, como 23:35`,
  targetLabel: "Objetivo",
  targetHint: "Minutos y segundos, como 42:00, o con horas, como 1:02:07",
  airWindowStartsLabel: "La ventana de emisión empieza",
  airWindowUnit: "min antes de Aire",
  airWindowStartsValue: (minutes: number): string =>
    `${fmtCount(minutes)} min antes de Aire`,
  invalidAirTime: (raw: string): string =>
    `${raw} no es una hora — escríbela en formato de 24 horas, como 23:35.`,
  invalidTarget: (raw: string): string =>
    `${raw} no es una duración — escribe minutos y segundos de dos dígitos, como 42:00, o con horas, como 1:02:07.`,
  invalidAirWindow: (raw: string): string =>
    `${raw} no es un número de minutos — escribe un número entero entre 0 y 240.`,
  airTimeRequired: "Una escaleta necesita una hora de emisión.",
  targetRequired: "Una escaleta necesita un objetivo.",
  dateAlreadyHasRundown: (date: string): string =>
    `El ${date} ya tiene una escaleta.`,
  continueMeta: (date: string, air: string): string => `${date} · Aire ${air}`,
  libraryDate: "Fecha",
  libraryAir: "Aire",
  libraryRows: "Filas",
  libraryLastEdited: "Última edición",
  rowCount: (count: number): string => pluralEs(count, "fila", "filas"),
  storyRowLabel: (n: number): string => `Fila ${fmtCount(n)}`,
  noRundownsYet: "Aún no hay escaletas",
  newRundown: "Nueva escaleta",
  cannotOpenWithRole:
    "Aún no puedes abrir esta escaleta con Puede ver o Puede comentar. Presentar en el teleprónter muestra lo que se envió.",
  presentOnPrompter: "Presentar en el teleprónter",
});
