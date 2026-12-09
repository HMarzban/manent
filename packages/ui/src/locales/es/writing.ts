// Textos en español de modo de escritura, entrega, herramientas, sugerencias, asignación y esquema.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { fmtCount, fmtJoin, pluralEs, quotedEs } from "./helpers.ts";

const scenesEs = (n: number): string => pluralEs(n, "escena", "escenas");

const wordCountEs = (n: number): string =>
  n === 0 ? "ninguna palabra" : pluralEs(n, "palabra", "palabras");

const goalCountEs = (
  done: number,
  target: number,
  kind: "pages" | "words",
): string => {
  const unit =
    kind === "pages"
      ? target === 1
        ? "página"
        : "páginas"
      : target === 1
        ? "palabra"
        : "palabras";
  return `${fmtCount(done)} de ${fmtCount(target)} ${unit}`;
};

export const ES_WRITING: UiWordTables["writing"] = Object.freeze({
  positions: Object.freeze({
    everyone: "Para todos",
    suggestions: "Como sugerencias",
    private: "En privado",
  }),
  positionLines: Object.freeze({
    everyone: "Todas las personas ven lo que escribes al instante.",
    suggestions:
      "Todas las personas lo ven como una sugerencia para aceptar o rechazar.",
    private: "Solo tú lo ves hasta que lo entregues.",
  }),
  switchLabel: (position: string): string => `Escritura: ${position}`,
  needsSynced: "requiere sincronizar primero este guion",
  needsConnection: "requiere conexión",
  lockedBack:
    "Se bloquearon los números de página, así que vuelves a escribir para todos. Las sugerencias abiertas siguen en Por revisar.",
  leftPrivately: (n: number): string =>
    `Ahora escribes para todos. Tus cambios privados en ${scenesEs(n)} se conservan; elige En privado para volver a ellos.`,
  handInHeading: "Cambios por entregar",
  handInLoading: "Comprobando cambios por entregar…",
  tryAgain: "Intentar de nuevo",
  handInLine: (n: number): string =>
    `${scenesEs(n)} cambiaron desde que empezaste a escribir en privado.`,
  handInRow: (scene: string, n: number): string =>
    `Esc. ${scene} · ${pluralEs(n, "cambio", "cambios")}`,
  handIn: "Entregar",
  keepWriting: "Seguir escribiendo",
  nothingToHandIn: "Aún no hay nada que entregar.",
  handInUnavailable:
    "No se pudo comparar tu copia privada ahora mismo. Sigue escribiendo o inténtalo en un momento.",
  needsChange: "requiere algún cambio",
  handInTitle: (n: number): string => `¿Entregar ${scenesEs(n)}?`,
  handInBody: (n: number, title: string): string =>
    `Tus cambios en ${scenesEs(n)} se integran en ${quotedEs(title)} para todas las personas. El guion tal como está ahora se guarda como «Antes de entregar», y cualquier pasaje que otra persona también haya cambiado aparece en Por revisar.`,
  handInAction: (n: number): string => `Entregar ${scenesEs(n)}`,
  handingIn: (n: number): string => `Entregando ${scenesEs(n)}…`,
  handInRefusals: Object.freeze({
    failed: "No se pudieron entregar tus cambios. Inténtalo de nuevo.",
    already_handed_in:
      "No se pudo entregar: estos cambios ya fueron entregados.",
    no_private_copy: "No se pudo entregar: no hay nada pendiente por entregar.",
  }),
  handedIn: (n: number, overlaps: number): string =>
    overlaps === 0
      ? `Se entregaron cambios en ${scenesEs(n)}. El guion anterior se guardó como «Antes de entregar».`
      : `Se entregaron cambios en ${scenesEs(n)}. ${overlaps === 1 ? "1 pasaje figura" : `${fmtCount(overlaps)} pasajes figuran`} en Por revisar, y el guion anterior se guardó como «Antes de entregar».`,
  restoreBeforeHandIn: "Restaurar «Antes de entregar»",
  beforeHandIn: "Antes de entregar",
  review: "Revisar",
  handedInBy: (name: string, n: number): string =>
    `${name} entregó cambios en ${scenesEs(n)}.`,
  seeWhatChanged: "Ver qué cambió",
  rowLine: (n: number): string =>
    n === 0
      ? "Escribiendo en privado"
      : `Escribiendo en privado · ${scenesEs(n)} modificadas`,
  notOnDeviceBody: "Este guion no está en este dispositivo.",
  choosePerson: "Elegir persona",
  backToLibrary: "Volver a la Biblioteca",
  reviewRounds: "Rondas de revisión",
});

export const ES_WRITING_TOOLS: UiWordTables["writingTools"] = Object.freeze({
  renameCharacter: "Renombrar personaje",
  renameWhich: "¿Qué personaje quieres renombrar?",
  renameNewName: (name: string): string => `Nuevo nombre para ${name}`,
  renamed: (from: string, to: string, count: number): string =>
    `Se renombró ${from} a ${to} en ${pluralEs(count, "intervención", "intervenciones")}.`,
  needsCharacter: "requiere al menos un personaje en el guion",
  undo: "Deshacer",
  readAloud: "Leer en voz alta",
  readAloudNoVoice: "requiere una voz en este dispositivo",
  goal: "Meta",
  goalScope: "Tuya, en este guion",
  goalEmpty:
    "Aún no hay meta. Fija cuántas páginas o palabras escribir cada día y la barra de estado llevará la cuenta.",
  goalEachDay: "Cada día",
  goalPages: "Páginas",
  goalWords: "Palabras",
  goalRemove: "Quitar meta",
  goalReached: "Meta alcanzada",
  goalReadout: goalCountEs,
  goalTooltip: (
    done: number,
    target: number,
    kind: "pages" | "words",
  ): string => `Meta de hoy: ${goalCountEs(done, target, kind)}`,
  sprintStart: "Iniciar sesión cronometrada",
  sprintRemaining: (time: string): string => `Sesión · ${time}`,
  sprintEnd: "Terminar",
  sprintPrompt: "¿Cuántos minutos durará la sesión?",
  sprintChoice: (minutes: number): string =>
    pluralEs(minutes, "minuto", "minutos"),
  sprintOver: (words: number, duration: string): string =>
    `Sesión terminada: ${wordCountEs(words)} en ${duration}.`,
  sprintEnded: (words: number, elapsed: string): string =>
    `Se terminó la sesión: ${wordCountEs(words)} en ${elapsed}.`,
  sprintAlreadyOn: "no está disponible durante una sesión cronometrada",
  sprintStartDisabled:
    "Iniciar sesión cronometrada no está disponible mientras haya una en curso.",
  numbers: "Cifras",
  reports: "Informes…",
  numbersPages: "Páginas",
  numbersScenes: "Escenas",
  numbersChapters: "Capítulos",
  numbersWords: "Palabras",
  numbersEstimatedRuntime: "Duración estimada",
  numbersRuntimeNote: "Estimación: un minuto por página.",
  numbersReadingTimeNote: (duration: string): string =>
    `Tiempo estimado de lectura: ${duration} (a 250 palabras por minuto).`,
  numbersEighths: "Octavos",
  numbersChapterTargets: "Objetivos por capítulo",
  numbersChaptersOnTarget: (done: number, total: number): string =>
    `${fmtCount(done)} de ${fmtCount(total)} en objetivo`,
  numbersChapterProgress: (words: number, target: number): string =>
    `${fmtCount(words)} / ${fmtCount(target)}`,
  numbersScene: (number: string): string => `Esc. ${number}`,
  numbersDialogueByCharacter: "Diálogo por personaje",
  numbersCharacterSummary: (speeches: number, words: number): string =>
    `${pluralEs(speeches, "intervención", "intervenciones")} · ${pluralEs(words, "palabra", "palabras")}`,
  numbersNoDialogue: "Aún no hay diálogo",
  numbersShowAll: (count: number): string =>
    `Mostrar todos (${fmtCount(count)})`,
  numbersShowFewer: "Mostrar menos",
  characterReportCsv: "Informe de personajes (CSV)",
  characterReportPdf: "Informe de personajes (PDF)",
  sceneReportCsv: "Informe de escenas (CSV)",
  sceneReportPdf: "Informe de escenas (PDF)",
  locationReportCsv: "Informe de locaciones (CSV)",
  locationReportPdf: "Informe de locaciones (PDF)",
  reportColName: "Nombre",
  reportColSpeeches: "Intervenciones",
  reportColDialogueWords: "Palabras de diálogo",
  reportColScenes: "Escenas",
  reportColFirstPage: "Primera página",
  reportColNumber: "Número",
  reportColHeading: "Encabezado",
  reportColPage: "Página",
  reportColLength: "Extensión",
  reportColCharacters: "Personajes",
  reportColLocation: "Locación",
  reportColInteriorOrExterior: "Interior o exterior",
  reportColPages: "Páginas",
  reportHeadingCharacters: (title: string): string =>
    `Personajes en ${quotedEs(title)}`,
  reportHeadingScenes: (title: string): string =>
    `Escenas en ${quotedEs(title)}`,
  reportHeadingLocations: (title: string): string =>
    `Locaciones en ${quotedEs(title)}`,
  nearDuplicateLocations: (spellings: readonly string[]): string =>
    `${fmtJoin(spellings)} parecen ser la misma locación`,
  merge: "Unificar",
  mergedLocations: (
    froms: readonly string[],
    to: string,
    count: number,
  ): string =>
    `Se unificó ${fmtJoin(froms)} en ${to} en ${pluralEs(count, "encabezado de escena", "encabezados de escena")}.`,
  pickupLinesCsv: "Líneas de regrabación (CSV)",
  pickupLinesNeedsRecord:
    "Líneas de regrabación (CSV) — requiere un borrador llamado Grabación",
  pickupColCharacter: "Personaje",
  pickupColLine: "Línea",
  pickupColPage: "Página",
  pickupLinesNoneChanged: (draftName: string): string =>
    `No ha cambiado ningún diálogo desde ${quotedEs(draftName)}`,
});

export const ES_SUGGESTIONS: UiWordTables["suggestions"] = Object.freeze({
  useThis: "Usar esta",
  keepAsItWas: "Dejar como estaba",
  beforeLabel: "Antes",
  suggestedLabel: "Sugerencia",
  undo: "Deshacer",
  suggested: (scene: string | null, name: string | null): string => {
    const body = name === null ? "Sugeriste esto" : `${name} sugirió esto`;
    return scene === null ? body : `${scene} · ${body}`;
  },
  used: (name: string, scene: string | null): string =>
    scene === null
      ? `Se usó la sugerencia de ${name}.`
      : `Se usó la sugerencia de ${name} en ${scene}.`,
  kept: (scene: string | null): string =>
    scene === null
      ? "Se mantuvo sin cambios."
      : `${scene} se mantuvo sin cambios.`,
});

export const ES_ASSIGNMENT: UiWordTables["assignment"] = Object.freeze({
  writer: "Guionista",
  noWriter: "Sin guionista",
  progress: "Avance",
  progressNames: Object.freeze({
    not_started: "Sin empezar",
    drafting: "En borrador",
    handed_in: "Entregada",
  }),
  sceneMark: (name: string, progress: string): string =>
    `${name} · ${progress}`,
});

export const ES_OUTLINE: UiWordTables["outline"] = Object.freeze({
  outline: "Esquema",
  besideTitle: (title: string): string => `${title} · Esquema`,
  empty:
    "Escribe el episodio en prosa. Cada golpe dramático es un encabezado de escena con su sinopsis.",
  startScript: "Iniciar guion desde el esquema",
  stateBar: (beats: number): string =>
    `El esquema de este guion tiene ${pluralEs(beats, "golpe dramático", "golpes dramáticos")}`,
  started: (count: number): string =>
    `Se inició el guion desde su esquema: ${pluralEs(count, "encabezado de escena", "encabezados de escena")}.`,
  undo: "Deshacer",
  startReason: "requiere un guion vacío cuyo esquema tenga golpes dramáticos",
});
