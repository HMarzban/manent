// French UI words for Room collaboration and episode Room log.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import type { RoomLogTagWord } from "../../words/room-log.ts";
import { deFr, frJoin, frQuote } from "./grammar.ts";

export const FR_ROOM: UiWordTables["room"] = Object.freeze({
  stoppedFollowing: (name: string): string => `Vous ne suivez plus ${name}.`,
  followedLeft: (name: string): string =>
    `Vous ne suivez plus ${name}, qui n’est plus dans ce script.`,
  takeKeysAction: "Prendre les commandes",
  takeKeysLost: (name: string): string =>
    `Impossible de prendre les commandes. ${name} les a prises avant vous.`,
  driverTookKeys: (name: string): string =>
    `${name} a pris les commandes. La fenêtre de salle suit désormais ${name}.`,
  driverStoppedPresenting: (name: string): string =>
    `${name} a cessé de présenter.`,
  pitchAction: "Proposer",
  pitchFieldLabel: "Proposer une réplique",
  pitchFieldPlaceholder:
    "Saisissez une autre formulation. Entrée envoie la proposition.",
  pitchNeedsSpeech: (name: string): string =>
    `nécessite le curseur ${deFr(name)} dans une réplique`,
  noDriverHint:
    "Choisissez Prendre les commandes dans le script pour que cette fenêtre vous suive.",
});

export const FR_ROOM_LOG_TAG: UiWordTables["roomLogTag"] = Object.freeze({
  landed: "retenu",
  showrunner: "showrunner",
  joke: "blague",
  future: "plus tard",
});

export const FR_ROOM_LOG: UiWordTables["roomLog"] = Object.freeze({
  entry: "Journal de salle",
  title: (episodeTitle: string): string => `${episodeTitle} · Journal de salle`,
  empty:
    "Notez ce qui se dit en salle. Commencez une ligne par /landed, /showrunner, /joke ou /future pour l’étiqueter.",
  tagsGroup: "Étiquettes",
  tagButton: (tag: RoomLogTagWord): string =>
    `Étiquette\u00a0: ${FR_ROOM_LOG_TAG[tag]}`,
  tags: FR_ROOM_LOG_TAG,
  linkCommand: "Lier à un temps fort ou une scène",
  unlinkCommand: "Supprimer le lien",
  sceneMarker: (sceneNumber: string): string => `Sc.\u00a0${sceneNumber}`,
  linkedScene: (sceneNumber: string): string => `Lié à la scène ${sceneNumber}`,
  linkedBeat: (beatText: string): string =>
    `Lié au temps fort ${frQuote(beatText)}`,
  tagged: (tags: readonly string[]): string => `Étiqueté ${frJoin(tags)}`,
  needsLine: "nécessite le curseur sur une ligne",
});
