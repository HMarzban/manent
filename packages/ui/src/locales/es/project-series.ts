// Textos en español de Ajustes del proyecto y Vista general de serie.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { fmtCount, pluralEs } from "./helpers.ts";

const LOCKED_NOUNS_ES = Object.freeze({
  film: { one: "guion tiene", other: "guiones tienen" },
  series: { one: "episodio tiene", other: "episodios tienen" },
  show: { one: "segmento tiene", other: "segmentos tienen" },
  news: { one: "noticia tiene", other: "noticias tienen" },
  podcast: { one: "episodio tiene", other: "episodios tienen" },
  book: { one: "manuscrito tiene", other: "manuscritos tienen" },
  game: { one: "guion tiene", other: "guiones tienen" },
  stage_play: { one: "guion tiene", other: "guiones tienen" },
});

const AS_FORMAT_ES = "Según el formato";

export const ES_PROJECT: UiWordTables["project"] = Object.freeze({
  heading: "Ajustes del proyecto",
  groups: Object.freeze({
    format_style: "Formato y estilo",
    names_facts: "Nombres y datos",
    people: "Personas",
    drafts: "Borradores",
  }),
  scopeLine: Object.freeze({
    film: (title: string): string =>
      `Compartidos por todos los guiones de ${title} cuyos números de página no estén bloqueados.`,
    series: (title: string): string =>
      `Compartidos por todos los episodios de ${title} cuyos números de página no estén bloqueados.`,
    show: (title: string): string =>
      `Compartidos por todos los segmentos de ${title} cuyos números de página no estén bloqueados.`,
    news: (title: string): string =>
      `Compartidos por todas las noticias de ${title} cuyos números de página no estén bloqueados.`,
    podcast: (title: string): string =>
      `Compartidos por todos los episodios de ${title} cuyos números de página no estén bloqueados.`,
    book: (title: string): string =>
      `Compartidos por todos los manuscritos de ${title} cuyos números de página no estén bloqueados.`,
    game: (title: string): string =>
      `Compartidos por todos los guiones de ${title} cuyos números de página no estén bloqueados.`,
    stage_play: (title: string): string =>
      `Compartidos por todos los guiones de ${title} cuyos números de página no estén bloqueados.`,
  }),
  lockedLine: (
    kind: keyof typeof LOCKED_NOUNS_ES,
    locked: number,
    total: number,
  ): string => {
    const noun = LOCKED_NOUNS_ES[kind];
    return locked === 1
      ? `1 de ${fmtCount(total)} ${noun.one} los números de página bloqueados y conserva el estilo con el que se bloqueó.`
      : `${fmtCount(locked)} de ${fmtCount(total)} ${noun.other} los números de página bloqueados y conservan el estilo con el que se bloquearon.`;
  },
  ownerOnly: "Solo la persona propietaria del proyecto puede cambiar esto.",
  editorsOnly: "Solo quienes pueden editar pueden cambiar nombres y datos.",
  acts: Object.freeze({
    add: "Añadir un acto",
    rename: "Cambiar nombre",
    remove: "Quitar",
    empty: "Sin actos: las escenas siguen de corrido.",
  }),
  ladder: Object.freeze({
    add: "Añadir un nombre",
    rename: "Cambiar nombre",
    remove: "Quitar",
    empty:
      "Sin escalera. Nombrar este borrador… propone Primer borrador, Segundo borrador y así sucesivamente.",
  }),
  groupRoles: Object.freeze({
    edit: "Puede editar",
    comment: "Puede comentar",
  }),
  groupRow: (name: string, role: string | null, members: number): string =>
    [
      name,
      ...(role === null ? [] : [role]),
      pluralEs(members, "persona", "personas"),
    ].join(" · "),
  watermark: "Marca de agua",
  watermarkLine:
    "El nombre de cada lector en todas las páginas, en pantalla y en su PDF.",
  fromProjectSettings: (title: string): string =>
    `Desde los ajustes del proyecto ${title}`,
  openProjectSettings: "Abrir ajustes del proyecto",
  frozenWhenLocked: (date: string): string =>
    `Fijado al bloquear los números de página, ${date}.`,
  applyToEvery: (element: string): string => `Aplicar a cada ${element}`,
  paletteScope: "este proyecto",
  templateForEpisodes: "Los nuevos episodios parten de aquí.",
  templateForScripts: "Los nuevos guiones parten de aquí.",
  templateDiffers: (name: string): string =>
    `Algunas filas difieren de ${name}.`,
  styleFields: Object.freeze({
    capitals: "Mayúsculas",
    spaceBefore: "Espacio anterior",
    indent: "Sangría",
    width: "Ancho",
  }),
  styleCapitals: Object.freeze({
    on: "Activadas",
    off: "Desactivadas",
    asFormat: AS_FORMAT_ES,
  }),
  styleLines: (count: number): string => pluralEs(count, "línea", "líneas"),
  styleInches: (inches: string): string => `${inches} pulg.`,
  styleAsFormat: AS_FORMAT_ES,
  styleFormatDefault: "Predeterminado del formato",
  styleDefaultValue: (value: string): string => `Predeterminado: ${value}`,
  styleChangedCount: (n: number): string =>
    n === 1 ? "1 cambiado" : `${fmtCount(n)} cambiados`,
  styleValueCapitals: (on: boolean): string =>
    on ? "Mayúsculas: Activadas" : "Mayúsculas: Desactivadas",
  styleValueSpaceBefore: (count: number): string =>
    `Espacio anterior: ${pluralEs(count, "línea", "líneas")}`,
  styleValueIndent: (inches: string): string => `Sangría: ${inches} pulg.`,
  styleValueWidth: (inches: string): string => `Ancho: ${inches} pulg.`,
  styleReset: "Restablecer",
  styleResetAll: "Restablecer todo",
  targetNone: "Sin objetivo",
  targetPages: (count: number): string => pluralEs(count, "página", "páginas"),
  ladderFromTemplate: (name: string): string => `Desde la plantilla ${name}.`,
  ownStyleChanged: (element: string, pages: string | null): string =>
    pages === null
      ? `Se cambió el estilo de ${element}.`
      : `Se cambió el estilo de ${element} · ${pages}.`,
  otherSettingChanged: (
    byName: string,
    noun: string,
    value: string,
    title: string,
  ): string =>
    `${byName} cambió ${noun} a ${value} en los ajustes del proyecto ${title}.`,
  otherStyleChanged: (
    byName: string,
    element: string,
    title: string,
    pages: string | null,
  ): string =>
    pages === null
      ? `${byName} cambió el estilo de ${element} en los ajustes del proyecto ${title}.`
      : `${byName} cambió el estilo de ${element} en los ajustes del proyecto ${title} · ${pages}.`,
  settingRefusedOwnerOnly: (title: string): string =>
    `Tu cambio en los ajustes del proyecto ${title} no se aplicó: solo puede hacerlo su persona propietaria.`,
  appliedToEvery: (element: string): string => `Se aplicó a cada ${element}.`,
});

export const ES_SERIES: UiWordTables["series"] = Object.freeze({
  columns: Object.freeze({
    ep: "Ep.",
    title: "Título",
    writer: "Guionista",
    stage: "Etapa",
    due: "Entrega",
    pages: "Páginas",
    lastEdited: "Última edición",
  }),
  stages: Object.freeze({
    outline: "Esquema",
    board: "Tablero",
    writersFirst: "Primero de guionista",
    studio: "Estudio",
    network: "Cadena",
    table: "Lectura de mesa",
    white: "Blanco",
    record: "Grabación",
    animatic: "Animática",
    conformed: "Conformado",
  }),
  seasonHeading: (title: string | null, season: number): string =>
    title === null
      ? `Temporada ${fmtCount(season)}`
      : `${title} · Temporada ${fmtCount(season)}`,
  empty: "Aún no hay episodios",
  emptySeasonTag: "Vacía",
  newEpisode: "Nuevo episodio",
  newSeason: "Nueva temporada",
  projectSettings: "Ajustes del proyecto",
  untitledEpisode: "Episodio sin título",
  seasonName: (season: number): string => `Temporada ${fmtCount(season)}`,
  seasonShort: (season: number): string => `T${fmtCount(season)}`,
  renameSeason: "Renombrar temporada",
  seasonTitlePlaceholder: "Título de temporada (opcional)",
  collapseSeason: (heading: string): string => `Contraer ${heading}`,
  expandSeason: (heading: string): string => `Expandir ${heading}`,
  jumpToSeason: (heading: string): string => `Ir a ${heading}`,
  episodeCount: (count: number): string =>
    pluralEs(count, "episodio", "episodios"),
  lockedCount: (count: number): string =>
    count === 1 ? "1 bloqueado" : `${fmtCount(count)} bloqueados`,
  openNotesCount: (count: number): string =>
    pluralEs(count, "nota abierta", "notas abiertas"),
  targetPagesLabel: (pages: number): string =>
    `Objetivo: ${fmtCount(pages)} pp.`,
  boardCardsCount: (count: number): string =>
    pluralEs(count, "tarjeta en tablero", "tarjetas en tablero"),
  pagesOfTarget: (pages: number, target: number): string =>
    `${fmtCount(pages)} de ${fmtCount(target)} páginas`,
  pagesLocked: "Páginas bloqueadas",
  openEpisode: (episode: string): string => `Abrir ${episode}`,
  openScript: "Abrir guion",
  openOutline: "Abrir esquema",
  openRoomLog: "Abrir registro de sala",
  openOnBoard: "Abrir en el Tablero",
  renameEpisode: "Renombrar episodio",
  changeNumber: "Cambiar número de episodio",
  clearStage: "Sin etapa",
  clearDue: "Quitar fecha de entrega",
  dueOverdue: "Vencida",
  dueSoon: "Próxima",
  filterPlaceholder: "Filtrar episodios…",
  filterLabel: "Filtrar episodios",
  allWriters: "Todos los guionistas",
  allStages: "Todas las etapas",
  needsAttention: "Requiere atención",
  needsAttentionLabel:
    "Mostrar episodios con notas abiertas, fechas vencidas o páginas por encima del objetivo",
  clearFilters: "Quitar filtros",
  noFilterMatches: "Ningún episodio coincide con este filtro.",
  filterCount: (shown: number, total: number): string =>
    `${fmtCount(shown)} de ${fmtCount(total)} episodios`,
  cellLabel: (column: string, episode: string): string =>
    `${column} de ${episode}`,
  draftOpen: (name: string, open: number): string =>
    `${name} · ${fmtCount(open)} abiertos`,
  blank: "—",
  changedCount: (count: number): string => `▲${fmtCount(count)}`,
  changedSinceOpened: "Cambiado desde que lo abriste",
});
