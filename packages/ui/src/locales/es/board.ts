// Textos en español del Tablero de serie: tramas, tarjetas, filtros, densidad e impresión.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { fmtCount, fmtPosition, pluralEs } from "./helpers.ts";

export const ES_BOARD: UiWordTables["board"] = Object.freeze({
  board: "Tablero",
  title: (projectTitle: string): string => `${projectTitle} · Tablero`,
  seasonLabel: "Temporada",
  seasonOption: (season: number): string => `Temporada ${fmtCount(season)}`,
  seasonOptionWithTitle: (season: number, title: string): string =>
    `Temporada ${fmtCount(season)} · ${title}`,
  empty:
    "Añade una trama y luego una tarjeta en cada episodio por el que pase.",
  noEpisodesTitle: "No hay episodios en esta temporada",
  noEpisodesDescription:
    "Añade episodios a esta temporada en la Biblioteca para verlos en el Tablero.",
  noFilterMatches: "Ninguna tarjeta coincide con este filtro.",
  addStoryline: "Añadir trama",
  addCard: "Añadir tarjeta",
  addCardInCell: (storylineTitle: string, episodeNumber: number): string =>
    `Añadir tarjeta — ${storylineTitle} · ${episodeNumber}`,
  add: "Añadir",
  cancel: "Cancelar",
  enterToAdd: "Intro añade · ⌘/Ctrl+Intro añade otra",
  printBoard: "Imprimir tablero",
  printedOn: (date: string): string => `Impreso el ${date}`,
  printFilteredNote: "Vista filtrada",
  duplicateCard: "Duplicar tarjeta",
  duplicatedCard: (text: string): string => `Tarjeta duplicada: ${text}`,
  flagCard: "Señalar para la sala",
  clearFlag: "Quitar señal",
  flaggedBadge: "Señalada para la sala",
  flaggedOnly: "Señaladas",
  flaggedOnlyLabel: "Mostrar tarjetas señaladas para la sala",
  previewScene: "Leer escena",
  sceneOmitted: "Omitida",
  sceneNoExcerpt: "Aún no hay líneas escritas.",
  sceneCharactersLabel: "Personajes",
  noUnlinkedCards:
    "Todas las tarjetas de este tablero están vinculadas a una escena.",
  storylinePlaceholder: "Trama — por ejemplo La revisión de la licencia",
  cardPlaceholder: "Tarjeta — qué ocurre en este episodio",
  storylinesHeading: "Tramas",
  filterPlaceholder: "Filtrar tarjetas…",
  filterLabel: "Filtrar tarjetas del tablero",
  filterScenesPlaceholder: "Filtrar escenas…",
  clearFilters: "Quitar filtros",
  allStorylines: "Todas las tramas",
  storylinesSelected: (count: number): string =>
    pluralEs(count, "trama", "tramas"),
  showAllStorylines: "Mostrar todas las tramas",
  unlinkedOnly: "Sin vincular",
  unlinkedOnlyLabel: "Mostrar tarjetas no vinculadas a una escena",
  densityLabel: "Tamaño de tarjeta",
  densityComfortable: "Estándar",
  densityCompact: "Compacta",
  densityFit: "Ajustar",
  episodesJumpLabel: "Episodios",
  scrollLeft: "Desplazar episodios a la izquierda",
  scrollRight: "Desplazar episodios a la derecha",
  jumpToEpisode: (episodeNumber: number, title: string): string =>
    `Ir a ${episodeNumber} · ${title}`,
  openEpisodeScript: (episodeNumber: number, title: string): string =>
    `Abrir guion de ${episodeNumber} · ${title}`,
  openEpisodeOutline: (episodeNumber: number, title: string): string =>
    `Abrir esquema de ${episodeNumber} · ${title}`,
  openScript: "Abrir guion",
  openOutline: "Abrir esquema",
  openRoomLog: "Abrir registro de sala",
  openScene: "Abrir escena",
  episodeActions: (episodeNumber: number, title: string): string =>
    `Opciones para ${episodeNumber} · ${title}`,
  episodeLocked: "Páginas bloqueadas",
  pagesCount: (pages: number): string =>
    pages === 1 ? "1 p." : `${fmtCount(pages)} pp.`,
  cardCount: (count: number): string =>
    count === 0 ? "Sin tarjetas" : pluralEs(count, "tarjeta", "tarjetas"),
  unlinkedCount: (count: number): string => `${fmtCount(count)} sin vincular`,
  editCard: "Editar tarjeta",
  linkToScene: "Vincular a escena",
  changeScene: "Cambiar escena",
  removeLink: "Quitar vínculo",
  loadingScenes: "Abriendo escenas…",
  scenesUnavailable: "No se pudieron abrir las escenas de este episodio.",
  sceneMissing: "Escena eliminada · Vincular de nuevo",
  openLinkedScene: (episodeNumber: number): string => `${episodeNumber} · …`,
  moveToEpisode: "Mover a episodio",
  moveToStoryline: "Mover a trama",
  moveStorylineUp: "Subir trama",
  moveStorylineDown: "Bajar trama",
  laneColour: "Color de trama",
  laneColourAuto: "Predeterminado",
  laneColourOption: (index: number): string => `Color ${fmtCount(index)}`,
  collapseStoryline: (title: string): string => `Ocultar ${title}`,
  expandStoryline: (title: string): string => `Mostrar ${title}`,
  collapseAll: "Ocultar todas las tarjetas",
  expandAll: "Mostrar todas las tarjetas",
  remove: "Quitar",
  rename: "Cambiar nombre",
  linkedPlace: (episodeNumber: number, sceneNumber: string): string =>
    `${episodeNumber} · esc. ${sceneNumber}`,
  needsScript: (episodeNumber: number): string =>
    `requiere un guion para ${episodeNumber}`,
  moveCardUp: "Subir tarjeta",
  moveCardDown: "Bajar tarjeta",
  dragInstructions:
    "Para tomar una tarjeta, pulsa Espacio. Usa las teclas de flecha para moverla, Espacio para soltarla y Esc para devolverla a su sitio. Pulsa Intro para abrir su guion.",
  cardLabel: (
    text: string,
    episodeNumber: number,
    storylineTitle: string,
  ): string => `${text}, ${episodeNumber}, ${storylineTitle}`,
  cellLabel: (storylineTitle: string, episodeNumber: number): string =>
    `${storylineTitle} · ${episodeNumber}`,
  removedStoryline: (title: string, cardCount: number): string =>
    cardCount === 0
      ? `Se quitó la trama ${title}.`
      : cardCount === 1
        ? `Se quitó la trama ${title} y su tarjeta.`
        : `Se quitó la trama ${title} y sus ${fmtCount(cardCount)} tarjetas.`,
  removedCard: (text: string): string => `Tarjeta eliminada: ${text}`,
  movedCardClearedLink: (episodeNumber: number): string =>
    `Se movió la tarjeta a ${episodeNumber} y se quitó su vínculo de escena.`,
  movedStoryline: (title: string, position: number, count: number): string =>
    `Se movió la trama ${title} a la posición ${fmtPosition(position, count)}.`,
  movedToList: (
    label: string,
    position: number,
    count: number,
    listLabel: string,
  ): string =>
    `Se movió ${label} a la posición ${fmtPosition(position, count)} en ${listLabel}.`,
  filterCount: (shown: number, total: number): string =>
    `${fmtCount(shown)} de ${fmtCount(total)} tarjetas`,
  statusSummary: (
    storylines: number,
    episodes: number,
    cards: number,
    linked: number,
  ): string => {
    const s = pluralEs(storylines, "trama", "tramas");
    const e = pluralEs(episodes, "episodio", "episodios");
    const c = pluralEs(cards, "tarjeta", "tarjetas");
    return cards > 0
      ? `${s} · ${e} · ${c} · ${fmtCount(linked)} vinculadas`
      : `${s} · ${e} · ${c}`;
  },
});
