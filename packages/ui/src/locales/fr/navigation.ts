// French UI words for Find bar, Scenes list/cards, Places, Scene move, Assignment and Outline.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import type { NEW_PROJECT_CARDS } from "../../words/library.ts";
import {
  deFr,
  frCount,
  frPlural,
  frPluralForm,
  frPosition,
} from "./grammar.ts";

type Kind = (typeof NEW_PROJECT_CARDS)[number]["kind"];

interface UnitNouns {
  readonly one: string;
  readonly many: string;
  readonly newLabel: string;
  readonly noneMatches: string;
}

function unitNouns(format: string, kind: Kind | null): UnitNouns {
  if (format === "manuscript")
    return {
      one: "chapitre",
      many: "chapitres",
      newLabel: "Nouveau chapitre",
      noneMatches: "Aucun chapitre ne correspond.",
    };
  if (format === "ink")
    return {
      one: "nœud",
      many: "nœuds",
      newLabel: "Nouveau nœud",
      noneMatches: "Aucun nœud ne correspond.",
    };
  if (format === "variety" && kind === "podcast")
    return {
      one: "séquence",
      many: "séquences",
      newLabel: "Nouvelle séquence",
      noneMatches: "Aucune séquence ne correspond.",
    };
  if (format === "variety")
    return {
      one: "rubrique",
      many: "rubriques",
      newLabel: "Nouvelle rubrique",
      noneMatches: "Aucune rubrique ne correspond.",
    };
  return {
    one: "scène",
    many: "scènes",
    newLabel: "Nouvelle scène",
    noneMatches: "Aucune scène ne correspond.",
  };
}

function describeFor(format: string, kind: Kind | null): string {
  if (format === "manuscript")
    return "Donnez un titre à un nouveau chapitre pour l’ajouter à votre livre.";
  if (format === "variety" && kind === "podcast")
    return "Décrivez une séquence. Elle devient une séquence dès que vous l’écrivez.";
  if (format === "variety")
    return "Décrivez une rubrique. Elle devient une rubrique dès que vous l’écrivez.";
  return "Décrivez une scène. Elle devient un en-tête de scène dès que vous l’écrivez.";
}

const sceneLength = (eighths: number): string => {
  const pages = Math.floor(eighths / 8);
  const rest = eighths % 8;
  if (rest === 0) return frCount(pages);
  return pages === 0 ? `${rest}/8` : `${frCount(pages)} ${rest}/8`;
};

export const FR_FIND: UiWordTables["find"] = Object.freeze({
  find: "Rechercher",
  replace: "Remplacer",
  replaceWith: "Remplacer par",
  replaceAll: "Tout remplacer",
  previous: "Occurrence précédente",
  next: "Occurrence suivante",
  close: "Fermer la barre de recherche",
  clearFind: "Effacer la recherche",
  count: (current: number | null, count: number): string =>
    count === 0 ? "Aucun résultat" : frPosition(current ?? 0, count),
});

export const FR_SCENES: UiWordTables["scenes"] = Object.freeze({
  synopsis: "Synopsis",
  synopsisPlaceholder: "Résumé de la scène…",
  omitted: "Omise",
  length: sceneLength,
  lengthPages: (eighths: number): string =>
    eighths === 8 ? "1 page" : `${sceneLength(eighths)} pages`,
  chapterPages: (eighths: number): string => {
    const pages = Math.max(1, Math.round(eighths / 8));
    return frPlural(pages, "p.", "pp.");
  },
});

export const FR_PLACE: UiWordTables["place"] = Object.freeze({
  scene: (number: string, heading: string): string =>
    `Sc. ${number} · ${heading}`,
  nextLine: (name: string): string => `Prochaine réplique ${deFr(name)}`,
  whereAmI: (parts: readonly string[]): string => parts.join(" · "),
});

export const FR_SCENE_MOVE: UiWordTables["sceneMove"] = Object.freeze({
  move: "Déplacer",
  moveUp: "Monter",
  moveDown: "Descendre",
  moveToStart: "Déplacer au début",
  moveToEnd: "Déplacer à la fin",
  noScene: "nécessite une scène sélectionnée dans l’onglet Scènes",
  moved: (scene: string): string => `${scene} déplacée.`,
  movedGainingPage: (scene: string, page: string): string =>
    `${scene} déplacée. La page ${page} crée une page A.`,
  movedGainingPages: (scene: string, first: string, last: string): string =>
    `${scene} déplacée. Les pages ${first} à ${last} créent des pages A.`,
  scene: (number: string): string => `Scène ${number}`,
  named: (place: string, length: string): string => `${place}, ${length} pages`,
  namedOnePage: (place: string): string => `${place}, 1 page`,
  showAs: "Afficher les scènes en",
  list: "Liste",
  cards: "Fiches",
  noPages: "Aucune page pour l’instant",
  clearFilter: "Effacer le filtre",
  addCard: "Ajouter",
  addSynopsis: "Ajouter un synopsis…",
  editSynopsis: "Modifier le synopsis",
  describeFor,
  newCardTitle: (format: string, kind: Kind | null): string =>
    unitNouns(format, kind).newLabel,
  countLabel: (
    shown: number,
    total: number,
    format: string,
    kind: Kind | null,
  ): string => {
    if (shown !== total) return `${frCount(shown)} sur ${frCount(total)}`;
    const nouns = unitNouns(format, kind);
    return frPlural(total, nouns.one, nouns.many);
  },
  noMatches: (format: string, kind: Kind | null): string =>
    unitNouns(format, kind).noneMatches,
  shortScene: (number: string): string => `Sc. ${number}`,
  viewing: (place: string): string => `Affichage\u00a0: ${place}`,
  backTo: (place: string): string => `Revenir à ${place}`,
});

export const FR_ASSIGNMENT: UiWordTables["assignment"] = Object.freeze({
  writer: "Auteur",
  noWriter: "Aucun auteur",
  progress: "Avancement",
  progressNames: Object.freeze({
    not_started: "Non commencée",
    drafting: "En rédaction",
    handed_in: "Remise",
  }),
  sceneMark: (name: string, progress: string): string =>
    `${name} · ${progress}`,
});

export const FR_OUTLINE: UiWordTables["outline"] = Object.freeze({
  outline: "Séquencier",
  besideTitle: (title: string): string => `${title} · Séquencier`,
  empty:
    "Rédigez l’épisode en prose. Chaque temps fort est un en-tête de scène avec son synopsis.",
  startScript: "Démarrer le script depuis le séquencier",
  stateBar: (beats: number): string =>
    `Le séquencier de ce script compte ${frPlural(beats, "temps fort", "temps forts")}`,
  started: (count: number): string =>
    `Script démarré depuis le séquencier\u00a0: ${frPluralForm(
      count,
      (c) => `${c} en-tête de scène.`,
      (c) => `${c} en-têtes de scène.`,
    )}`,
  undo: "Annuler",
  startReason:
    "nécessite un script vide dont le séquencier contient des temps forts",
});
