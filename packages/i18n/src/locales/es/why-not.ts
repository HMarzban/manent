// Traducciones al español de motivos de deshabilitación (`whyNot`), submenús y etiquetas de teclas.
import { createFormatters } from "../../format.ts";
import { resolveLocale } from "../../negotiate.ts";
import type { I18nFormatters, WhyNotDynamicOverlay } from "../../types.ts";

let esFmt: I18nFormatters | null = null;
const esCount = (n: number): string => {
  if (esFmt === null) esFmt = createFormatters(resolveLocale("es"));
  return esFmt.formatCount(n);
};

export const ES_WHY_NOT: Readonly<Record<string, string>> = Object.freeze({
  "can't change while page numbers are locked":
    "no se puede cambiar mientras los números de página estén bloqueados",
  "is already running": "ya está en marcha",
  "isn't available at 50\u00a0%": "no está disponible al 50\u00a0%",
  "isn't available at 300\u00a0%": "no está disponible al 300\u00a0%",
  "isn't available on the first row": "no está disponible en la primera fila",
  "isn't available on the last row": "no está disponible en la última fila",
  "isn't available while a sprint is on":
    "no está disponible durante una sesión cronometrada",
  "isn't part of the Ink format": "no forma parte del formato Ink",
  "isn't running": "no está en marcha",
  "needs a cell with a previous value":
    "requiere una celda con un valor anterior",
  "needs a connection": "requiere conexión",
  "needs a document open": "requiere un documento abierto",
  "needs a script row selected": "requiere seleccionar una fila con guion",
  "needs a selection": "requiere texto seleccionado",
  "needs an earlier version sent to the prompter":
    "requiere una versión anterior enviada al teleprónter",
  "needs an empty script whose outline has beats":
    "requiere un guion vacío cuyo esquema tenga golpes dramáticos",
  "needs edit access": "requiere permiso de edición",
  "needs edit access to this board":
    "requiere permiso de edición en el tablero",
  "needs edit access to this workspace":
    "requiere permiso de edición en este espacio de trabajo",
  "needs pages selected in the Pages tab":
    "requiere páginas seleccionadas en la pestaña Páginas",
  "needs rows copied from a rundown": "requiere filas copiadas de una escaleta",
  "needs someone driving": "requiere que alguien esté guiando",
  "needs someone presenting to the room":
    "requiere que alguien esté presentando a la sala",
  "needs the caret in a speech": "requiere el cursor en una intervención",
  "needs the driver's caret in a speech":
    "requiere el cursor de quien guía en una intervención",
  "needs the workspace to be ready":
    "requiere que el espacio de trabajo esté listo",
  "needs this rundown synced first":
    "requiere sincronizar primero esta escaleta",
  "needs this script synced first": "requiere sincronizar primero este guion",
  "needs you signed in": "requiere iniciar sesión",
  "this row has nothing on the prompter":
    "esta fila no tiene nada en el teleprónter",
  "works in the Library": "funciona en la Biblioteca",
  "works on a manuscript": "funciona en un manuscrito",
  "works on a script": "funciona en un guion",
  "works when someone else is driving": "funciona cuando guía otra persona",
});

export const ES_WHY_NOT_DYNAMIC: WhyNotDynamicOverlay = Object.freeze({
  waitingChanges: (count: number): string =>
    `requiere sincronizar primero ${count === 1 ? "1 cambio pendiente" : `${esCount(count)} cambios pendientes`} de este dispositivo`,
  driverCaretInSpeech: (name: string): string =>
    `requiere el cursor de ${name} en una intervención`,
});

export const ES_SUBMENUS: Readonly<Record<string, string>> = Object.freeze({
  "Interface size": "Tamaño de la interfaz",
  "Revision marks": "Marcas de revisión",
  "Start a … from this…": "Crear a partir de esto…",
  Outline: "Esquema",
  Theme: "Tema",
  Tools: "Herramientas",
  Writing: "Escritura",
  Zoom: "Zoom",
  size: "Tamaño de la interfaz",
  interfaceSize: "Tamaño de la interfaz",
  interface_size: "Tamaño de la interfaz",
  revisionMarks: "Marcas de revisión",
  revision_marks: "Marcas de revisión",
  startFrom: "Crear a partir de esto…",
  start_from: "Crear a partir de esto…",
  outline: "Esquema",
  theme: "Tema",
  tools: "Herramientas",
  writing: "Escritura",
  zoom: "Zoom",
});

export const ES_KEY_LABELS: Readonly<Record<string, string>> = Object.freeze({
  Mod: "Ctrl",
  Control: "Ctrl",
  Alt: "Alt",
  Shift: "Mayús",
  Enter: "Intro",
  Backspace: "Retroceso",
  Delete: "Supr",
  Escape: "Esc",
  Space: "Espacio",
  Tab: "Tab",
  Home: "Inicio",
  End: "Fin",
  PageUp: "RePág",
  PageDown: "AvPág",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
});
