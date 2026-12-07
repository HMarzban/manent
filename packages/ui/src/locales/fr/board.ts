// French UI words for the Series Board.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  frCount,
  frPlural,
  frPluralForm,
  frPosition,
  frQuote,
} from "./grammar.ts";

export const FR_BOARD: UiWordTables["board"] = Object.freeze({
  board: "Tableau",
  title: (projectTitle: string): string => `${projectTitle} · Tableau`,
  seasonLabel: "Saison",
  seasonOption: (season: number): string => `Saison ${frCount(season)}`,
  seasonOptionWithTitle: (season: number, title: string): string =>
    `Saison ${frCount(season)} · ${title}`,
  empty:
    "Ajoutez une intrigue, puis une fiche dans chaque épisode qu’elle traverse.",
  noEpisodesTitle: "Aucun épisode dans cette saison",
  noEpisodesDescription:
    "Ajoutez des épisodes à cette saison dans la bibliothèque pour les voir sur le tableau.",
  noFilterMatches: "Aucune fiche ne correspond à ce filtre.",
  addStoryline: "Ajouter une intrigue",
  addCard: "Ajouter une fiche",
  addCardInCell: (storylineTitle: string, episodeNumber: number): string =>
    `Ajouter une fiche — ${storylineTitle} · ${episodeNumber}`,
  add: "Ajouter",
  cancel: "Annuler",
  enterToAdd: "Entrée ajoute · ⌘/Ctrl+Entrée en ajoute une autre",
  printBoard: "Imprimer le tableau",
  printedOn: (date: string): string => `Imprimé le ${date}`,
  printFilteredNote: "Vue filtrée",
  duplicateCard: "Dupliquer la fiche",
  duplicatedCard: (text: string): string => `Fiche dupliquée\u00a0: ${text}`,
  flagCard: "Signaler à la salle",
  clearFlag: "Retirer le signalement",
  flaggedBadge: "Signalée à la salle",
  flaggedOnly: "Signalées",
  flaggedOnlyLabel: "Afficher les fiches signalées à la salle",
  previewScene: "Lire la scène",
  sceneOmitted: "Omise",
  sceneNoExcerpt: "Aucune ligne écrite pour l’instant.",
  sceneCharactersLabel: "Personnages",
  noUnlinkedCards: "Toutes les fiches de ce tableau sont liées à une scène.",
  storylinePlaceholder: "Intrigue — par exemple La révision de licence",
  cardPlaceholder: "Fiche — ce qui se passe dans cet épisode",
  storylinesHeading: "Intrigues",
  filterPlaceholder: "Filtrer les fiches…",
  filterLabel: "Filtrer les fiches du tableau",
  filterScenesPlaceholder: "Filtrer les scènes…",
  clearFilters: "Effacer les filtres",
  allStorylines: "Toutes les intrigues",
  storylinesSelected: (count: number): string =>
    frPlural(count, "intrigue", "intrigues"),
  showAllStorylines: "Afficher toutes les intrigues",
  unlinkedOnly: "Non liées",
  unlinkedOnlyLabel: "Afficher les fiches non liées à une scène",
  densityLabel: "Taille des fiches",
  densityComfortable: "Standard",
  densityCompact: "Compacte",
  densityFit: "Ajuster",
  episodesJumpLabel: "Épisodes",
  scrollLeft: "Faire défiler les épisodes à gauche",
  scrollRight: "Faire défiler les épisodes à droite",
  jumpToEpisode: (episodeNumber: number, title: string): string =>
    `Aller à ${episodeNumber} · ${title}`,
  openEpisodeScript: (episodeNumber: number, title: string): string =>
    `Ouvrir le script de ${episodeNumber} · ${title}`,
  openEpisodeOutline: (episodeNumber: number, title: string): string =>
    `Ouvrir le séquencier de ${episodeNumber} · ${title}`,
  openScript: "Ouvrir le script",
  openOutline: "Ouvrir le séquencier",
  openRoomLog: "Ouvrir le journal de salle",
  openScene: "Ouvrir la scène",
  episodeActions: (episodeNumber: number, title: string): string =>
    `Options pour ${episodeNumber} · ${title}`,
  episodeLocked: "Pages verrouillées",
  pagesCount: (pages: number): string =>
    pages <= 1 ? `${frCount(pages)}\u00a0p.` : `${frCount(pages)}\u00a0pp.`,
  cardCount: (count: number): string =>
    count === 0 ? "Aucune fiche" : frPlural(count, "fiche", "fiches"),
  unlinkedCount: (count: number): string =>
    frPluralForm(
      count,
      (c) => `${c} non liée`,
      (c) => `${c} non liées`,
    ),
  editCard: "Modifier la fiche",
  linkToScene: "Lier à une scène",
  changeScene: "Changer de scène",
  removeLink: "Supprimer le lien",
  loadingScenes: "Ouverture des scènes…",
  scenesUnavailable: "Impossible d’ouvrir les scènes de cet épisode.",
  sceneMissing: "Scène supprimée · Lier à nouveau",
  openLinkedScene: (episodeNumber: number): string => `${episodeNumber} · …`,
  moveToEpisode: "Déplacer vers l’épisode",
  moveToStoryline: "Déplacer vers l’intrigue",
  moveStorylineUp: "Monter l’intrigue",
  moveStorylineDown: "Descendre l’intrigue",
  laneColour: "Couleur d’intrigue",
  laneColourAuto: "Par défaut",
  laneColourOption: (index: number): string => `Couleur ${frCount(index)}`,
  collapseStoryline: (title: string): string => `Masquer ${title}`,
  expandStoryline: (title: string): string => `Afficher ${title}`,
  collapseAll: "Masquer toutes les fiches",
  expandAll: "Afficher toutes les fiches",
  remove: "Retirer",
  rename: "Renommer",
  linkedPlace: (episodeNumber: number, sceneNumber: string): string =>
    `${episodeNumber} · sc.\u00a0${sceneNumber}`,
  needsScript: (episodeNumber: number): string =>
    `nécessite un script pour ${episodeNumber}`,
  moveCardUp: "Monter la fiche",
  moveCardDown: "Descendre la fiche",
  dragInstructions:
    "Pour saisir une fiche, appuyez sur Espace. Utilisez les flèches pour la déplacer, Espace pour la déposer et Échap pour la remettre en place. Appuyez sur Entrée pour ouvrir son script.",
  cardLabel: (
    text: string,
    episodeNumber: number,
    storylineTitle: string,
  ): string => `${text}, ${episodeNumber}, ${storylineTitle}`,
  cellLabel: (storylineTitle: string, episodeNumber: number): string =>
    `${storylineTitle} · ${episodeNumber}`,
  removedStoryline: (title: string, cardCount: number): string =>
    cardCount === 0
      ? `Intrigue ${frQuote(title)} retirée.`
      : frPluralForm(
          cardCount,
          (c) => `Intrigue ${frQuote(title)} et sa ${c} fiche retirées.`,
          (c) => `Intrigue ${frQuote(title)} et ses ${c} fiches retirées.`,
        ),
  removedCard: (text: string): string => `Fiche retirée\u00a0: ${text}`,
  movedCardClearedLink: (episodeNumber: number): string =>
    `Fiche déplacée vers ${episodeNumber} et lien de scène effacé.`,
  movedStoryline: (title: string, position: number, count: number): string =>
    `Intrigue ${frQuote(title)} déplacée en position ${frPosition(position, count)}.`,
  movedToList: (
    label: string,
    position: number,
    count: number,
    listLabel: string,
  ): string =>
    `${label} déplacée en position ${frPosition(position, count)} dans ${listLabel}.`,
  filterCount: (shown: number, total: number): string =>
    `${frCount(shown)} sur ${frPlural(total, "fiche", "fiches")}`,
  statusSummary: (
    storylines: number,
    episodes: number,
    cards: number,
    linked: number,
  ): string => {
    const s = frPlural(storylines, "intrigue", "intrigues");
    const e = frPlural(episodes, "épisode", "épisodes");
    const c = frPlural(cards, "fiche", "fiches");
    const l = frPluralForm(
      linked,
      (n) => `${n} liée`,
      (n) => `${n} liées`,
    );
    return cards > 0 ? `${s} · ${e} · ${c} · ${l}` : `${s} · ${e} · ${c}`;
  },
});
