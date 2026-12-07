// Textos en español de comentarios, notas de guionista, alternativas, descartes, nombres, datos y revisiones.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { fmtCount, pluralEs, quotedEs } from "./helpers.ts";

const EXCERPT_LIMIT = 40;

const elementsEs = (count: number): string =>
  pluralEs(count, "elemento", "elementos");

function excerptOf(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length <= EXCERPT_LIMIT) return trimmed;
  return `${trimmed.slice(0, EXCERPT_LIMIT).trimEnd()}…`;
}

const NAME_KINDS = Object.freeze({
  character: Object.freeze({
    heading: "Personajes",
    add: "Añadir personaje",
    placeholder: "Personaje — el nombre tal como aparece en sus intervenciones",
    choice: "Personaje",
    list: "personajes",
  }),
  set: Object.freeze({
    heading: "Escenarios",
    add: "Añadir escenario",
    placeholder: "Escenario — el lugar tal como aparece en los encabezados",
    choice: "Escenario",
    list: "escenarios",
  }),
  term: Object.freeze({
    heading: "Términos",
    add: "Añadir término",
    placeholder: "Término — una palabra que debe escribirse igual siempre",
    choice: "Término",
    list: "términos",
  }),
});

export const ES_COMMENTS: UiWordTables["comments"] = Object.freeze({
  tab: "Comentarios",
  commentLabel: "Comentario",
  commentOnSceneCommand: "Comentar esta escena",
  commentOnScriptCommand: "Comentar el guion",
  addressed: "Atendido",
  declined: "Rechazado",
  writersOnly: "Solo guionistas",
  composerPlaceholder: "Comentario — escribe @ para mencionar a alguien",
  replyPlaceholder: "Respuesta — escribe @ para mencionar a alguien",
  reply: "Responder",
  resolve: "Resolver",
  reason: "Motivo",
  reasonPlaceholder: "Motivo — qué cambió o por qué no",
  needsSelection: "Comentario requiere texto seleccionado.",
  resolvedMessage: (
    authorFirst: string | null,
    outcome: "addressed" | "declined" | null,
  ): string => {
    const target =
      authorFirst === null
        ? "tu comentario"
        : `el comentario de ${authorFirst}`;
    if (outcome === "addressed") return `Se resolvió ${target} como atendido.`;
    if (outcome === "declined") return `Se resolvió ${target} como rechazado.`;
    return `Se resolvió ${target}.`;
  },
  reopenedMessage: (authorFirst: string | null): string =>
    authorFirst === null
      ? "Se reabrió tu comentario."
      : `Se reabrió el comentario de ${authorFirst}.`,
  undo: "Deshacer",
  reopen: "Reabrir",
  resolvedLine: (
    outcome: "addressed" | "declined" | null,
    fullName: string,
    dayTime: string,
  ): string => {
    const verb =
      outcome === "addressed"
        ? "Atendido"
        : outcome === "declined"
          ? "Rechazado"
          : "Resuelto";
    return `${verb} por ${fullName} · ${dayTime}`;
  },
  pagePlace: (page: string): string => `p. ${page}`,
  scenePlace: (scene: string): string => `Esc. ${scene}`,
  wholeScript: "Guion completo",
  noMatches: "Sin coincidencias",
  peopleOffline:
    "Las personas para mencionar aparecen cuando vuelves a estar en línea.",
  mention: (fullName: string): string => `@${fullName}`,
  flaggedForYou: (byFirst: string): string => `Señalado para ti por ${byFirst}`,
  flaggedForOther: (forFirst: string, byFirst: string): string =>
    `Señalado para ${forFirst} por ${byFirst}`,
  noteLabel: "Nota de guionista",
  notePlaceholder: "Nota — solo quienes escriben el guion ven esto",
  filterOpen: "Abiertos",
  filterMine: "Míos",
  filterAll: "Todos",
  filterResolved: "Resueltos",
  filterWithCount: (label: string, count: number): string =>
    count > 0 ? `${label} (${fmtCount(count)})` : label,
  showOpen: "Mostrar abiertos",
  emptyMine: "Aún no tienes comentarios.",
  emptyRoundOpen: "Todos los comentarios de esta ronda están resueltos.",
  emptyRoundResolved: "Aún no hay comentarios resueltos en esta ronda.",
  emptyRoundAll: "Aún no hay comentarios en esta ronda.",
  earlierReplies: (count: number): string =>
    count === 1
      ? "Mostrar 1 respuesta anterior"
      : `Mostrar ${fmtCount(count)} respuestas anteriores`,
  roundProgress: (resolved: number, total: number): string =>
    `${fmtCount(resolved)} de ${fmtCount(total)} resueltos`,
  roundOpenCount: (open: number, total: number): string =>
    `${fmtCount(open)}/${fmtCount(total)}`,
  loadingComments: "Abriendo comentarios…",
  loadingPeople: "Abriendo personas…",
  roundTitle: (name: string, dayDate: string): string => `${name} · ${dayDate}`,
  rename: "Cambiar nombre",
  roundNameField: "Nombre de la ronda",
  roundRenamedMessage: (name: string): string =>
    `Se renombró la ronda a ${quotedEs(name)}.`,
  emptyMac:
    "Selecciona texto y pulsa ⌘⌥M. Escribe [[ para una nota que solo ven quienes escriben.",
  emptyOther:
    "Selecciona texto y elige Comentario. Escribe [[ para una nota que solo ven quienes escriben.",
  emptyVarietyMac:
    "Selecciona texto y pulsa ⌘⌥M. Pulsa ⌘⌥N para una nota que solo ven quienes escriben.",
  emptyVarietyOther:
    "Selecciona texto y elige Comentario, o Nota para una que solo ven quienes escriben.",
  sceneOpen: (n: number): string => `${fmtCount(n)} abiertos`,
  sceneOpenLabel: "abiertos",
  textRemoved: "Texto eliminado",
  gutterLabel: (comments: number, notes = 0): string => {
    const commentPart =
      comments === 0 ? null : pluralEs(comments, "comentario", "comentarios");
    const notePart = notes === 0 ? null : pluralEs(notes, "nota", "notas");
    if (commentPart !== null && notePart !== null)
      return `${commentPart}, ${notePart}`;
    return commentPart ?? notePart ?? "0 comentarios";
  },
  positionOf: (current: number, total: number): string =>
    `${fmtCount(current)} de ${fmtCount(total)}`,
  blockAnnotations: "Comentarios y notas en esta línea",
  blockItemLabel: (
    kind: "comment" | "note",
    indexInKind: number,
    countOfKind: number,
  ): string => {
    const noun = kind === "note" ? "Nota" : "Comentario";
    return countOfKind > 1 ? `${noun} ${fmtCount(indexInKind + 1)}` : noun;
  },
  previous: "Anterior",
  next: "Siguiente",
  metaLine: (dayTime: string, place: string | null): string =>
    place === null ? dayTime : `${dayTime} · ${place}`,
  authorMeta: (name: string, dayTime: string): string => `${name} · ${dayTime}`,
  loadProblem:
    "No se pudieron cargar los comentarios. Se muestra lo guardado en este dispositivo.",
});

export const ES_MATERIAL: UiWordTables["material"] = Object.freeze({
  alternates: "Alternativas",
  closeAlternates: "Cerrar alternativas",
  addAlternate: "Añadir",
  useThis: "Usar esta",
  pitched: "Propuesta",
  anotherWay: "Escribe otra forma de decir esta línea. Intro la sustituye.",
  anotherWayName: "Otra forma de decir esta línea",
  marker: (count: number): string => `1/${count + 1}`,
  markerName: (count: number): string => `Alternativas, 1 de ${count + 1}`,
  swapped: (name: string | null): string =>
    name === null
      ? "Se aplicó tu alternativa."
      : `Se aplicó la alternativa de ${name}.`,
  printWithAlternates: "Imprimir con alternativas",
  printedMark: "(alternativa)",
  moveToCuts: "Mover a descartes",
  cuts: "Descartes",
  filter: "Filtrar…",
  clearFilter: "Quitar filtro",
  cutsEmpty:
    "Los pasajes descartados aparecen aquí para que puedas restaurarlos más tarde.",
  cutsNoMatches: "Ningún descarte coincide con este filtro.",
  cutsMatchCount: (shown: number, total: number): string =>
    `${fmtCount(shown)} de ${fmtCount(total)}`,
  beforeFirstScene: "Antes de la primera escena",
  movedToCuts: (count: number): string =>
    `Se movió a descartes: ${elementsEs(count)}.`,
  movedSceneToCuts: (scene: string): string =>
    `Se movió la escena ${scene} a descartes.`,
  movedChapterToCuts: "Se movió el capítulo a descartes.",
  cannotCutOnly: "No se puede mover todo el guion a descartes.",
  restoredFromCuts: (count: number, originGone: boolean): string =>
    originGone
      ? `Se restauraron ${elementsEs(count)} desde descartes al final del guion porque su lugar original ya no existe.`
      : `Se restauraron ${elementsEs(count)} desde descartes.`,
  elementCount: elementsEs,
  cutMeta: (sceneHeading: string, count: number): string =>
    `${sceneHeading} · ${elementsEs(count)}`,
  cutMetaBeforeFirst: (count: number): string =>
    `Antes de la primera escena · ${elementsEs(count)}`,
  restore: "Restaurar",
  restoreName: (firstLine: string): string => {
    const excerpt = excerptOf(firstLine);
    return excerpt === "" ? "Restaurar" : `Restaurar ${quotedEs(excerpt)}`;
  },
});

export const ES_NAMES: UiWordTables["names"] = Object.freeze({
  kinds: NAME_KINDS,
  rename: "Cambiar nombre",
  remove: "Quitar",
  save: "Guardar",
  cancel: "Cancelar",
  filterPlaceholder: "Filtrar nombres…",
  clearFilter: "Quitar filtro",
  noMatches: "Ningún nombre coincide con este filtro.",
  alreadyListed: (name: string): string =>
    `${quotedEs(name)} ya está en la lista.`,
  empty:
    "Los nombres listados aquí se sugieren mientras escribes y cualquier parecido cercano se subraya.",
  nearlyMatches: (name: string): string =>
    `Casi coincide con ${quotedEs(name)} en los nombres del proyecto`,
  reasons: Object.freeze({
    useListed: "requiere el cursor sobre un nombre subrayado",
    addToProject: "requiere el cursor sobre una palabra",
  }),
  added: (name: string, kind: keyof typeof NAME_KINDS): string =>
    `Se añadió ${quotedEs(name)} a los ${NAME_KINDS[kind].list} del proyecto.`,
});

export const ES_FACTS: UiWordTables["facts"] = Object.freeze({
  heading: "Datos",
  listLabel: "Datos fijados",
  pin: "Fijar en datos del proyecto",
  pinned: "Fijado en datos del proyecto.",
  projectSettings: "Ajustes del proyecto",
  empty:
    "Selecciona una línea y elige Fijar en datos del proyecto para conservarla aquí.",
  remove: "Quitar",
  textRemoved: "Texto eliminado",
  place: (
    episodeNumber: number | null,
    sceneLabel: string | null,
  ): string | null => {
    if (episodeNumber !== null && sceneLabel !== null)
      return `${episodeNumber} · esc. ${sceneLabel}`;
    if (episodeNumber !== null) return `${episodeNumber}`;
    if (sceneLabel !== null) return `Esc. ${sceneLabel}`;
    return null;
  },
});

export const ES_CHECKS: UiWordTables["checks"] = Object.freeze({
  heading: (n: number): string =>
    n > 0 ? `Revisiones (${fmtCount(n)})` : "Revisiones",
  summary: (n: number): string =>
    n === 1 ? "1 revisión pendiente" : `${fmtCount(n)} revisiones pendientes`,
  showAll: "Mostrar todo",
  hide: "Ocultar",
  refresh: "Comprobar de nuevo",
  jumpToLine: "Ir a la línea",
  nothing: "Nada necesita revisión antes de enviar.",
  newName: (name: string): string =>
    `${quotedEs(name)} es nuevo y no está en los nombres del proyecto`,
  nearMatch: (found: string, listed: string): string =>
    `${quotedEs(found)} casi coincide con ${quotedEs(listed)} en los nombres del proyecto`,
  overusedWord: (word: string, count: number): string =>
    `${quotedEs(word)} se usa ${pluralEs(count, "vez", "veces")}`,
  pagesOverTarget: (pages: number, over: number, target: number): string =>
    `${fmtCount(pages)} páginas, ${fmtCount(over)} por encima del objetivo de ${fmtCount(target)}`,
  newProperNounSince: (word: string, draftName: string): string =>
    `${quotedEs(word)} es nuevo desde ${quotedEs(draftName)}`,
  emptyFootnote: (ordinal: number): string =>
    `La nota al pie ${fmtCount(ordinal)} no tiene texto`,
  figureMissingAlt: (label: string): string =>
    `${quotedEs(label)} no tiene descripción`,
  chapterUnderTarget: (title: string, words: number, target: number): string =>
    `${quotedEs(title)} lleva ${fmtCount(words)} de ${fmtCount(target)} palabras`,
  unbalancedQuotes: (snippet: string): string =>
    `Comilla abierta sin cierre en ${quotedEs(snippet)}`,
  flag: "Señalar",
  flagHeading: "Señalar para alguien",
  flagEmpty: "Nadie más puede comentar en este guion.",
  flaggedFor: (firstName: string): string => `Señalado para ${firstName}`,
  flaggedMessage: (subject: string, firstName: string): string =>
    `Se señaló ${quotedEs(subject)} para ${firstName}.`,
});
