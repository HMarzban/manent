// French UI words for Checks, project Names and pinned Facts.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { frCount, frPlural, frPluralForm, frQuote } from "./grammar.ts";

const KINDS = Object.freeze({
  character: Object.freeze({
    heading: "Personnages",
    add: "Ajouter un personnage",
    placeholder: "Personnage — tel qu’il apparaît en en-tête de réplique",
    choice: "Personnage",
    list: "personnages",
  }),
  set: Object.freeze({
    heading: "Décors",
    add: "Ajouter un décor",
    placeholder: "Décor — tel qu’il apparaît dans les en-têtes de scène",
    choice: "Décor",
    list: "décors",
  }),
  term: Object.freeze({
    heading: "Termes",
    add: "Ajouter un terme",
    placeholder: "Terme — mot à orthographier toujours pareil",
    choice: "Terme",
    list: "termes",
  }),
});

export const FR_CHECKS: UiWordTables["checks"] = Object.freeze({
  heading: (n: number): string =>
    n > 0 ? `Vérifications (${frCount(n)})` : "Vérifications",
  summary: (n: number): string =>
    frPluralForm(
      n,
      (c) => `${c} vérification à examiner`,
      (c) => `${c} vérifications à examiner`,
    ),
  showAll: "Tout afficher",
  hide: "Masquer",
  refresh: "Vérifier à nouveau",
  jumpToLine: "Aller à la ligne",
  nothing: "Rien à vérifier avant l’envoi.",
  newName: (name: string): string =>
    `${frQuote(name)} est nouveau et absent des noms du projet`,
  nearMatch: (found: string, listed: string): string =>
    `${frQuote(found)} ressemble fort à ${frQuote(listed)} dans les noms du projet`,
  overusedWord: (word: string, count: number): string =>
    `${frQuote(word)} revient ${frCount(count)} fois`,
  pagesOverTarget: (pages: number, over: number, target: number): string =>
    `${frPlural(pages, "page", "pages")}, soit ${frCount(over)} au-dessus de l’objectif de ${frCount(target)}`,
  newProperNounSince: (word: string, draftName: string): string =>
    `${frQuote(word)} est nouveau depuis ${frQuote(draftName)}`,
  emptyFootnote: (ordinal: number): string =>
    `La note de bas de page ${frCount(ordinal)} est vide`,
  figureMissingAlt: (label: string): string =>
    `${frQuote(label)} n’a pas de description`,
  chapterUnderTarget: (title: string, words: number, target: number): string =>
    `${frQuote(title)} compte ${frCount(words)} mots sur ${frCount(target)}`,
  unbalancedQuotes: (snippet: string): string =>
    `Guillemet ouvrant sans guillemet fermant dans ${frQuote(snippet)}`,
  flag: "Signaler",
  flagHeading: "Signaler à quelqu’un",
  flagEmpty: "Personne d’autre ne peut commenter ce script.",
  flaggedFor: (firstName: string): string => `Signalé pour ${firstName}`,
  flaggedMessage: (subject: string, firstName: string): string =>
    `${frQuote(subject)} signalé pour ${firstName}.`,
});

export const FR_NAMES: UiWordTables["names"] = Object.freeze({
  kinds: KINDS,
  rename: "Renommer",
  remove: "Retirer",
  save: "Enregistrer",
  cancel: "Annuler",
  filterPlaceholder: "Filtrer les noms…",
  clearFilter: "Effacer le filtre",
  noMatches: "Aucun nom ne correspond à ce filtre.",
  alreadyListed: (name: string): string => `${frQuote(name)} figure déjà.`,
  empty:
    "Les noms listés ici sont proposés pendant la frappe, et les graphies proches sont soulignées.",
  nearlyMatches: (name: string): string =>
    `Ressemble à ${frQuote(name)} dans les noms du projet`,
  reasons: Object.freeze({
    useListed: "nécessite le curseur sur un nom souligné",
    addToProject: "nécessite le curseur sur un mot",
  }),
  added: (name: string, kind: keyof typeof KINDS): string =>
    `${frQuote(name)} ajouté aux ${KINDS[kind].list} du projet.`,
});

export const FR_FACTS: UiWordTables["facts"] = Object.freeze({
  heading: "Faits",
  listLabel: "Faits épinglés",
  pin: "Épingler aux faits du projet",
  pinned: "Épinglé aux faits du projet.",
  projectSettings: "Paramètres du projet",
  empty:
    "Sélectionnez une ligne et choisissez Épingler aux faits du projet pour la conserver ici.",
  remove: "Retirer",
  textRemoved: "Texte supprimé",
  place: (
    episodeNumber: number | null,
    sceneLabel: string | null,
  ): string | null => {
    if (episodeNumber !== null && sceneLabel !== null)
      return `${episodeNumber} · sc.\u00a0${sceneLabel}`;
    if (episodeNumber !== null) return `${episodeNumber}`;
    if (sceneLabel !== null) return `Sc.\u00a0${sceneLabel}`;
    return null;
  },
});
