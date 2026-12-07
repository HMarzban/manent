// Textos en español del historial de versiones, comparación, restauración y autoría.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  dayNumber,
  fmtCount,
  fmtDate,
  fmtDay,
  fmtPosition,
  pluralEs,
  quotedEs,
} from "./helpers.ts";

const KEPT_ES = "El guion anterior se guardó como «Antes de restaurar».";

const SERIES_LADDER_ES = [
  "Primero de guionista",
  "Estudio",
  "Cadena",
  "Lectura de mesa",
  "Blanco",
] as const;

export const ES_HISTORY: UiWordTables["history"] = Object.freeze({
  empty: (keys: string): string =>
    `Las versiones se guardan mientras escribes. Pulsa ${keys} para nombrar esta.`,
  problem:
    "No se pudieron cargar versiones anteriores. Se muestra lo guardado en este dispositivo.",
  working: (name: string, when: string): string =>
    `En curso — ${name}, ${when}`,
  workingLabel: "En curso",
  dayGroup: (at: number, now: number): string => {
    const daysAgo = dayNumber(now) - dayNumber(at);
    if (daysAgo === 0) return "Hoy";
    if (daysAgo === 1) return "Ayer";
    if (new Date(at).getFullYear() === new Date(now).getFullYear())
      return `${fmtDay(at)} ${fmtDate(at)}`;
    return `${fmtDate(at)} ${new Date(at).getFullYear()}`;
  },
  summary: (changes: number, scenes: number): string =>
    scenes === 0
      ? pluralEs(changes, "cambio", "cambios")
      : `${pluralEs(changes, "cambio", "cambios")}, ${pluralEs(scenes, "escena", "escenas")}`,
  namedBy: (name: string, time: string): string =>
    `nombrado por ${name} · ${time}`,
  onDevice: "En este dispositivo",
  savedByYou: "Guardado por ti",
  beforeRestore: "Antes de restaurar",
  beforeReconnect: "Antes de reconectar — este dispositivo",
  recovered: "Recuperado — este dispositivo",
  changesSince: "Cambios desde",
  chooseBaseline: "Elige una versión",
  show: "Mostrar",
  modes: [
    "En la página",
    "Lado a lado",
    "Solo asteriscos",
    "Tal como estaba",
  ] as const,
  compareNewer:
    "Los cambios se muestran solo por texto y elemento: una de estas versiones se escribió con una versión más reciente de Manent.",
  compareEngines:
    "Los cambios se muestran solo por texto y elemento: se maquetaron con motores distintos, por lo que los saltos de página pueden variar.",
  filter: "Filtrar",
  allScenes: "Todas las escenas",
  allPeople: "Todas las personas",
  previousChange: "Cambio anterior",
  nextChange: "Siguiente cambio",
  noChangesSince: (name: string): string => `Sin cambios desde ${name}.`,
  stepName: (i: number, n: number): string => `Cambio ${fmtPosition(i, n)}`,
  draftsOnly: "Solo borradores",
  allVersions: "Todas",
  currentVersion: "Ahora",
  versionFilter: "Filtrar versiones",
  backToScript: "‹ Volver al guion",
  backToRundown: "‹ Volver a la escaleta",
  readOnlyReview: "Solo lectura",
  workingPreview: "En curso — solo lectura",
  minimapLabel: "Esquema del historial",
  minimapHeading: "Esquema",
  allItems: "Todo",
  changedOnly: "Con cambios",
  changedScenesCount: (changed: number, total: number): string =>
    `${fmtCount(changed)} de ${fmtCount(total)} con cambios`,
  sceneChangesLabel: (changes: number): string =>
    pluralEs(changes, "cambio", "cambios"),
  noChangedScenes: "No hay escenas con cambios.",
  noChangedRows: "No hay filas con cambios.",
  viewingVersion: (ref: string): string => `Viendo ${ref}`,
  showingChangesSince: (ref: string): string =>
    `Mostrando cambios desde ${ref}`,
  restoreTitle: (ref: string): string => `¿Restaurar ${ref}?`,
  restoreBody:
    "El guion tal como está ahora se guarda como «Antes de restaurar».",
  restore: "Restaurar",
  restoreButton: (ref: string): string => `Restaurar ${ref}`,
  restoreSceneTitle: (scene: string, ref: string): string =>
    `¿Restaurar la escena ${scene} desde ${ref}?`,
  restoreSceneBody: (scene: string): string =>
    `La escena ${scene} tal como está ahora se guarda en «Antes de restaurar». El resto del guion no cambia.`,
  restoreSceneButton: (scene: string): string => `Restaurar escena ${scene}`,
  restoredYou: (ref: string): string => `Se restauró ${ref}. ${KEPT_ES}`,
  restoredSceneYou: (scene: string, ref: string): string =>
    `Se restauró la escena ${scene} desde ${ref}. ${KEPT_ES}`,
  restoredBy: (name: string, ref: string, time: string): string =>
    `${name} restauró ${ref} a las ${time}. Tus cambios posteriores se conservan.`,
  restoredSceneBy: (
    name: string,
    scene: string,
    ref: string,
    time: string,
  ): string =>
    `${name} restauró la escena ${scene} desde ${ref} a las ${time}. Tus cambios posteriores se conservan.`,
  refused: (ref: string): string =>
    `No se pudo restaurar ${ref}: esa versión ya no se puede restaurar. Ábrela en Tal como estaba y copia lo que necesites.`,
  savedYou: "Guardado por ti.",
  namedByOther: (name: string, draft: string): string =>
    `${name} nombró un borrador: ${quotedEs(draft)}.`,
  nameFailed: "No se pudo nombrar este borrador.",
  tryAgain: "Intentar de nuevo",
  writtenBy: (name: string, when: string, previous: string | null): string =>
    previous === null
      ? `Escrito por ${name}, ${when}`
      : `Escrito por ${name}, ${when} · antes ${previous}`,
  writtenBefore: (name: string, when: string): string =>
    `Escrito por ${name}, antes del ${when}`,
  noAuthor:
    "Sin autoría registrada: este texto llegó desde una importación o antes de conservar su historial.",
  nameField: "Nombrar este borrador",
  ordinals: [
    "Primer borrador",
    "Segundo borrador",
    "Tercer borrador",
    "Cuarto borrador",
    "Quinto borrador",
    "Sexto borrador",
    "Séptimo borrador",
    "Octavo borrador",
    "Noveno borrador",
    "Décimo borrador",
  ] as const,
  draftNumber: (n: number): string => `Borrador ${fmtCount(n)}`,
  seriesLadder: SERIES_LADDER_ES,
  animationLadder: [
    ...SERIES_LADDER_ES,
    "Grabación",
    "Animática",
    "Conformado",
  ] as const,
});
