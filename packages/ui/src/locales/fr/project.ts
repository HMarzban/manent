// French UI words for Project settings and Series view.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { frCount, frPlural, frPluralForm, frQuote } from "./grammar.ts";

const LOCKED_NOUNS = Object.freeze({
  film: ["script", "scripts"],
  series: ["épisode", "épisodes"],
  show: ["séquence", "séquences"],
  news: ["sujet", "sujets"],
  podcast: ["épisode", "épisodes"],
  book: ["manuscrit", "manuscrits"],
  game: ["script", "scripts"],
  stage_play: ["script", "scripts"],
} as const);

const RENAME = "Renommer";
const REMOVE = "Retirer";
const AS_FORMAT = "Selon le format";

export const FR_PROJECT: UiWordTables["project"] = Object.freeze({
  heading: "Paramètres du projet",
  groups: Object.freeze({
    format_style: "Format et style",
    names_facts: "Noms et faits",
    people: "Personnes",
    drafts: "Brouillons",
  }),
  scopeLine: Object.freeze({
    film: (title: string): string =>
      `Partagé par tous les scripts de ${frQuote(title)} dont les numéros de page ne sont pas verrouillés.`,
    series: (title: string): string =>
      `Partagé par tous les épisodes de ${frQuote(title)} dont les numéros de page ne sont pas verrouillés.`,
    show: (title: string): string =>
      `Partagé par toutes les séquences de ${frQuote(title)} dont les numéros de page ne sont pas verrouillés.`,
    news: (title: string): string =>
      `Partagé par tous les sujets de ${frQuote(title)} dont les numéros de page ne sont pas verrouillés.`,
    podcast: (title: string): string =>
      `Partagé par tous les épisodes de ${frQuote(title)} dont les numéros de page ne sont pas verrouillés.`,
    book: (title: string): string =>
      `Partagé par tous les manuscrits de ${frQuote(title)} dont les numéros de page ne sont pas verrouillés.`,
    game: (title: string): string =>
      `Partagé par tous les scripts de ${frQuote(title)} dont les numéros de page ne sont pas verrouillés.`,
    stage_play: (title: string): string =>
      `Partagé par tous les scripts de ${frQuote(title)} dont les numéros de page ne sont pas verrouillés.`,
  }),
  lockedLine: (
    kind: keyof typeof LOCKED_NOUNS,
    locked: number,
    total: number,
  ): string => {
    const [one, many] = LOCKED_NOUNS[kind];
    return frPluralForm(
      locked,
      (c) =>
        `${c} ${one} sur ${frCount(total)} a ses numéros de page verrouillés et conserve le style du verrouillage.`,
      (c) =>
        `${c} ${many} sur ${frCount(total)} ont leurs numéros de page verrouillés et conservent le style du verrouillage.`,
    );
  },
  ownerOnly: "Seul le propriétaire du projet peut modifier ces réglages.",
  editorsOnly: "Seuls les éditeurs peuvent modifier les noms et les faits.",
  acts: Object.freeze({
    add: "Ajouter un acte",
    rename: RENAME,
    remove: REMOVE,
    empty: "Aucun acte\u00a0: les scènes s’enchaînent sans coupure.",
  }),
  ladder: Object.freeze({
    add: "Ajouter un nom",
    rename: RENAME,
    remove: REMOVE,
    empty:
      "Aucune étape définie. Nommer ce brouillon… propose Premier brouillon, Deuxième brouillon, etc.",
  }),
  groupRoles: Object.freeze({
    edit: "Peut modifier",
    comment: "Peut commenter",
  }),
  groupRow: (name: string, role: string | null, members: number): string =>
    [
      name,
      ...(role === null ? [] : [role]),
      frPlural(members, "personne", "personnes"),
    ].join(" · "),
  watermark: "Filigrane",
  watermarkLine:
    "Le nom de chaque lecteur sur chaque page, à l’écran et dans son PDF.",
  fromProjectSettings: (title: string): string =>
    `Issu des paramètres du projet ${frQuote(title)}`,
  openProjectSettings: "Ouvrir les paramètres du projet",
  frozenWhenLocked: (date: string): string =>
    `Figé lors du verrouillage des numéros de page, ${date}.`,
  applyToEvery: (element: string): string => `Appliquer à chaque ${element}`,
  paletteScope: "ce projet",
  templateForEpisodes: "Les nouveaux épisodes partent de ce modèle.",
  templateForScripts: "Les nouveaux scripts partent de ce modèle.",
  templateDiffers: (name: string): string =>
    `Certaines lignes diffèrent de ${frQuote(name)}.`,
  styleFields: Object.freeze({
    capitals: "Majuscules",
    spaceBefore: "Espace avant",
    indent: "Retrait",
    width: "Largeur",
  }),
  styleCapitals: Object.freeze({
    on: "Activées",
    off: "Désactivées",
    asFormat: AS_FORMAT,
  }),
  styleLines: (count: number): string => frPlural(count, "ligne", "lignes"),
  styleInches: (inches: string): string => `${inches}\u00a0po`,
  styleAsFormat: AS_FORMAT,
  styleFormatDefault: "Par défaut du format",
  styleDefaultValue: (value: string): string => `Par défaut\u00a0: ${value}`,
  styleChangedCount: (n: number): string =>
    frPluralForm(
      n,
      (c) => `${c} modifié`,
      (c) => `${c} modifiés`,
    ),
  styleValueCapitals: (on: boolean): string =>
    on ? "Majuscules\u00a0: Activées" : "Majuscules\u00a0: Désactivées",
  styleValueSpaceBefore: (count: number): string =>
    `Espace avant\u00a0: ${frPlural(count, "ligne", "lignes")}`,
  styleValueIndent: (inches: string): string =>
    `Retrait\u00a0: ${inches}\u00a0po`,
  styleValueWidth: (inches: string): string =>
    `Largeur\u00a0: ${inches}\u00a0po`,
  styleReset: "Réinitialiser",
  styleResetAll: "Tout réinitialiser",
  targetNone: "Aucun objectif",
  targetPages: (count: number): string => frPlural(count, "page", "pages"),
  ladderFromTemplate: (name: string): string => `Issu du modèle ${name}.`,
  ownStyleChanged: (element: string, pages: string | null): string =>
    pages === null
      ? `Style de ${element} modifié.`
      : `Style de ${element} modifié · ${pages}.`,
  otherSettingChanged: (
    byName: string,
    noun: string,
    value: string,
    title: string,
  ): string =>
    `${byName} a réglé ${noun} sur ${value} dans les paramètres du projet ${frQuote(title)}.`,
  otherStyleChanged: (
    byName: string,
    element: string,
    title: string,
    pages: string | null,
  ): string =>
    pages === null
      ? `${byName} a modifié le style de ${element} dans les paramètres du projet ${frQuote(title)}.`
      : `${byName} a modifié le style de ${element} dans les paramètres du projet ${frQuote(title)} · ${pages}.`,
  settingRefusedOwnerOnly: (title: string): string =>
    `Votre modification des paramètres du projet ${frQuote(title)} n’a pas été appliquée\u00a0: seul son propriétaire peut l’effectuer.`,
  appliedToEvery: (element: string): string => `Appliqué à chaque ${element}.`,
});

export const FR_SERIES: UiWordTables["series"] = Object.freeze({
  columns: Object.freeze({
    ep: "Ép.",
    title: "Titre",
    writer: "Auteur",
    stage: "Étape",
    due: "Échéance",
    pages: "Pages",
    lastEdited: "Dernière modif.",
  }),
  stages: Object.freeze({
    outline: "Séquencier",
    board: "Tableau",
    writersFirst: "Premier jet",
    studio: "Studio",
    network: "Chaîne",
    table: "Lecture",
    white: "Blanche",
    record: "Enregistrement",
    animatic: "Animatique",
    conformed: "Conforme",
  }),
  seasonHeading: (title: string | null, season: number): string =>
    title === null
      ? `Saison ${frCount(season)}`
      : `${title} · Saison ${frCount(season)}`,
  empty: "Aucun épisode pour l’instant",
  emptySeasonTag: "Vide",
  newEpisode: "Nouvel épisode",
  newSeason: "Nouvelle saison",
  projectSettings: "Paramètres du projet",
  untitledEpisode: "Épisode sans titre",
  seasonName: (season: number): string => `Saison ${frCount(season)}`,
  seasonShort: (season: number): string => `S${frCount(season)}`,
  renameSeason: "Renommer la saison",
  seasonTitlePlaceholder: "Titre de la saison (facultatif)",
  collapseSeason: (heading: string): string => `Replier ${heading}`,
  expandSeason: (heading: string): string => `Déplier ${heading}`,
  jumpToSeason: (heading: string): string => `Aller à ${heading}`,
  episodeCount: (count: number): string =>
    frPlural(count, "épisode", "épisodes"),
  lockedCount: (count: number): string =>
    frPluralForm(
      count,
      (c) => `${c} verrouillé`,
      (c) => `${c} verrouillés`,
    ),
  openNotesCount: (count: number): string =>
    frPluralForm(
      count,
      (c) => `${c} note ouverte`,
      (c) => `${c} notes ouvertes`,
    ),
  targetPagesLabel: (pages: number): string =>
    `Objectif ${frCount(pages)}\u00a0p.`,
  boardCardsCount: (count: number): string =>
    frPlural(count, "fiche au tableau", "fiches au tableau"),
  pagesOfTarget: (pages: number, target: number): string =>
    `${frCount(pages)} sur ${frPlural(target, "page", "pages")}`,
  pagesLocked: "Pages verrouillées",
  openEpisode: (episode: string): string => `Ouvrir ${episode}`,
  openScript: "Ouvrir le script",
  openOutline: "Ouvrir le séquencier",
  openRoomLog: "Ouvrir le journal de salle",
  openOnBoard: "Ouvrir sur le tableau",
  renameEpisode: "Renommer l’épisode",
  changeNumber: "Changer le numéro d’épisode",
  clearStage: "Aucune étape",
  clearDue: "Effacer l’échéance",
  dueOverdue: "En retard",
  dueSoon: "Bientôt dû",
  filterPlaceholder: "Filtrer les épisodes…",
  filterLabel: "Filtrer les épisodes",
  allWriters: "Tous les auteurs",
  allStages: "Toutes les étapes",
  needsAttention: "À surveiller",
  needsAttentionLabel:
    "Afficher les épisodes avec notes ouvertes, échéance dépassée ou pagination au-dessus de l’objectif",
  clearFilters: "Effacer les filtres",
  noFilterMatches: "Aucun épisode ne correspond à ce filtre.",
  filterCount: (shown: number, total: number): string =>
    `${frCount(shown)} sur ${frPlural(total, "épisode", "épisodes")}`,
  cellLabel: (column: string, episode: string): string =>
    `${column} pour ${episode}`,
  draftOpen: (name: string, open: number): string =>
    `${name} · ${frPluralForm(
      open,
      (c) => `${c} ouvert`,
      (c) => `${c} ouverts`,
    )}`,
  blank: "—",
  changedCount: (count: number): string => `▲${frCount(count)}`,
  changedSinceOpened: "Modifié depuis votre ouverture",
});
