// French UI words for Library, project kinds, folders, favourites, Trash, search and project archives.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import type { NEW_PROJECT_CARDS } from "../../words/library.ts";
import { frCount, frPlural, frPluralForm, frQuote } from "./grammar.ts";

type Kind = (typeof NEW_PROJECT_CARDS)[number]["kind"];

export const FR_NEW_PROJECT_CARDS: UiWordTables["newProjectCards"] =
  Object.freeze([
    {
      kind: "film",
      label: "Film",
      description: "Un scénario et son séquencier",
    },
    { kind: "series", label: "Série", description: "Saisons et épisodes" },
    {
      kind: "show",
      label: "Émission",
      description: "Un conducteur par jour d’émission",
    },
    {
      kind: "news",
      label: "Information",
      description: "Un conducteur par journal",
    },
    {
      kind: "podcast",
      label: "Podcast",
      description: "Épisodes avec durées",
    },
    {
      kind: "book",
      label: "Livre",
      description: "Un manuscrit avec chapitres",
    },
    { kind: "game", label: "Jeu", description: "Script de jeu et Ink" },
    {
      kind: "stage_play",
      label: "Pièce de théâtre",
      description: "Une pièce pour la scène et son séquencier",
    },
  ]);

const UNTITLED_PROJECT: Readonly<Record<Kind, string>> = Object.freeze({
  film: "Film sans titre",
  series: "Série sans titre",
  show: "Émission sans titre",
  news: "Projet d’information sans titre",
  podcast: "Podcast sans titre",
  book: "Livre sans titre",
  game: "Jeu sans titre",
  stage_play: "Pièce de théâtre sans titre",
});

const seeding = (done: number, total: number): string =>
  `en préparation, ${frCount(done)} sur ${frCount(total)} projets`;

export const FR_LIBRARY: UiWordTables["library"] = Object.freeze({
  title: "Bibliothèque",
  continueHeading: "Reprendre",
  favouritesHeading: "Favoris",
  privateHeading: "Privé",
  trashHeading: "Corbeille",
  favouritesEmpty:
    "Les scripts que vous marquez en favoris apparaissent ici, visibles de vous seul. Reprendre liste les derniers scripts ouverts.",
  privateEmpty:
    "Les scripts conservés dans votre dossier Privé apparaissent ici, visibles de vous seul. Les scripts de l’espace se trouvent dans Projets.",
  trashEmpty:
    "Les scripts déplacés vers la corbeille restent ici 30 jours et peuvent être restaurés durant ce délai.",
  search: "Rechercher dans cet espace",
  searchPlaceholder: "Rechercher dans cet espace…",
  clearSearch: "Effacer la recherche",
  searchHeading: (query: string): string => `Résultats pour ${frQuote(query)}`,
  searchNone: (query: string): string =>
    `Aucun projet de cet espace ne contient ${frQuote(query)} dans son nom. Vérifiez l’orthographe ou effacez la recherche pour afficher tous les projets.`,
  projectsHeading: "Projets",
  projectsRegion: "Projets",
  kindColumn: "Type",
  lastEditedColumn: "Dernière modification",
  statusColumn: "État",
  empty: "Aucun script pour l’instant",
  problem:
    "Impossible de charger la liste. Affichage de ce qui est sur cet appareil.",
  notOnDevice: "Absent de cet appareil",
  changedSinceOpened: "Modifié depuis votre ouverture",
  onDevice: (n: number, m: number): string =>
    `${frCount(n)} sur ${frCount(m)} projets sont sur cet appareil`,
  seeding,
  gettingReady: (workspace: string, done: number, total: number): string =>
    `${workspace} est ${seeding(done, total)}.`,
  workspaceLine: (count: number, lastTitle: string | null): string => {
    const projects = frPlural(count, "projet", "projets");
    return lastTitle === null ? projects : `${projects} · ${lastTitle}`;
  },
  yourDesk: "Votre bureau",
  newScript: "Nouveau script",
  newProject: "Nouveau projet",
  addPart: "Ajouter une partie",
  bookPart: (n: number): string => `Partie ${frCount(n)}`,
  untitledScript: "Script sans titre",
  untitledProject: (kind: Kind, n = 1): string =>
    n === 1
      ? UNTITLED_PROJECT[kind]
      : `${UNTITLED_PROJECT[kind]} ${frCount(n)}`,
  edited: (name: string, when: string): string => `${name}, ${when}`,
  synced: "Synchronisé",
  onServer: "Sur le serveur",
  waiting: (n: number): string => `${frCount(n)} en attente`,
  neverSynced: (desktop: boolean): string =>
    desktop ? "Sur cet appareil uniquement" : "Dans ce navigateur uniquement",
  signIn: "Se connecter pour synchroniser",
  navigation: "Menu de la bibliothèque",
  closeNavigation: "Fermer le menu de la bibliothèque",
  otherWorkspaces: "Autres espaces",
  localeStudioBanner: (studio: string): string =>
    `${studio} est prêt dans cette langue.`,
  openStudio: (studio: string): string => `Ouvrir ${studio}`,
  dismissNotice: "Fermer",
  preparingStudio: (studio: string): string => `Préparation de ${studio}…`,
});

export const FR_LIBRARY_FILES: UiWordTables["libraryFiles"] = Object.freeze({
  continueHeading: "Reprendre",
  continueHint: "Les scripts ouverts en dernier",
  continueNote: "Ouvert en dernier",
  favouritesHeading: "Favoris",
  favouritesHint:
    "Projets et scripts marqués en favoris — visibles de vous seul",
  favouritesNote:
    "Projets et scripts marqués en favoris — visibles de vous seul.",
  privateHeading: "Privé",
  privateHint:
    "Scripts et projets privés — visibles de vous seul tant que vous ne les partagez pas",
  projectsHeading: "Projets",
  trashHeading: "Corbeille",
  trashHint: "Scripts placés dans la corbeille — conservés 30 jours",
  trashNote:
    "Les scripts placés dans la corbeille y restent 30 jours et peuvent être restaurés d’ici là.",
  folderSummary: (folders: number, projects: number): string => {
    if (folders === 0 && projects === 0) return "Vide";
    if (folders === 0) return frPlural(projects, "projet", "projets");
    if (projects === 0) return frPlural(folders, "dossier", "dossiers");
    return `${frPlural(folders, "dossier", "dossiers")} · ${frPlural(projects, "projet", "projets")}`;
  },
  folderPath: (names: readonly string[]): string => names.join(" › "),
  newFolder: "Nouveau dossier",
  untitledFolder: "Dossier sans titre",
  renameFolder: "Renommer",
  moveToFolder: "Déplacer vers un dossier",
  noFolder: "Aucun dossier",
  movedToFolder: (title: string, folder: string): string =>
    `${frQuote(title)} déplacé vers ${folder}.`,
  movedOutOfFolder: (title: string, folder: string): string =>
    `${frQuote(title)} retiré de ${folder}.`,
  undo: "Annuler",
  renameEmpty: (name: string): string =>
    `Impossible de renommer ${frQuote(name)}\u00a0: un dossier doit avoir un nom.`,
  renameTooLong: (name: string): string =>
    `Impossible de renommer ${frQuote(name)}\u00a0: un nom de dossier compte au maximum 200 caractères.`,
  makeFolderRefused: "Impossible de créer le dossier. Réessayez.",
  moveRefused: (title: string): string =>
    `Impossible de déplacer ${frQuote(title)}. Réessayez.`,
  folderEmptyTitle: "Ce dossier est vide",
  folderEmpty:
    "Glissez un projet ici ou choisissez Déplacer vers un dossier dans son menu de ligne.",
  dropToRemoveFromFolder: "Déposez ici pour retirer du dossier",
  moveOutOfFolderLabel: "Projets",
  favourite: "Favori",
  removeFromFavourites: "Retirer des favoris",
  favouritesProjects: "Projets",
  favouritesScripts: "Scripts",
  favouritesEmpty:
    "Ouvrez le menu de ligne d’un projet ou d’un script et choisissez Favori pour le garder ici.",
  privateNote:
    "Vous seul voyez ce que vous démarrez ici, tant que vous ne le partagez pas.",
  privateEmpty:
    "Rien ici pour l’instant. Choisissez Nouveau script ou Nouveau projet pour démarrer quelque chose visible de vous seul.",
  moveToTrash: "Déplacer vers la corbeille",
  moveToTrashOfflineReason: "nécessite une connexion",
  moveToTrashNeverSyncedReason:
    "nécessite d’abord la synchronisation de ce script",
  moveToTrashTitle: (title: string): string =>
    `Déplacer ${frQuote(title)} vers la corbeille\u202f?`,
  moveToTrashBody: (people: string): string =>
    `${people} ne pourra plus l’ouvrir tant qu’il sera dans la corbeille. Il y reste conservé 30 jours et peut être restauré d’ici là.`,
  moveToTrashConfirm: (title: string): string =>
    `Déplacer ${frQuote(title)} vers la corbeille`,
  movedToTrash: (title: string): string =>
    `${frQuote(title)} déplacé vers la corbeille.`,
  restore: "Restaurer",
  restoredFromTrash: (title: string): string =>
    `${frQuote(title)} restauré depuis la corbeille.`,
  movedBy: (name: string, when: string): string =>
    `Déplacé par ${name}, ${when}`,
  daysLeft: (days: number, underOneDay: boolean): string =>
    underOneDay
      ? "Moins d’un jour restant"
      : frPluralForm(
          days,
          (c) => `${c} jour restant`,
          (c) => `${c} jours restants`,
        ),
  trashEmpty:
    "Rien dans la corbeille. Un script déplacé ici est conservé 30 jours.",
  trashOffline: "La corbeille nécessite une connexion.",
  trashProblem: "Impossible de charger la corbeille.",
  tryAgain: "Réessayer",
  restoreRefused: (title: string): string =>
    `Impossible de restaurer ${frQuote(title)}. Réessayez.`,
  moveToTrashRefused: (title: string): string =>
    `Impossible de déplacer ${frQuote(title)} vers la corbeille. Réessayez.`,
  trashedByOther: (name: string, title: string): string =>
    `${name} a déplacé ${frQuote(title)} vers la corbeille. Vos modifications sont conservées et il peut être restauré pendant 30 jours.`,
  untrashedByOther: (name: string, title: string): string =>
    `${name} a restauré ${frQuote(title)} depuis la corbeille.`,
  moveToTrashNoPermission: (title: string, workspace: string): string =>
    `Impossible de déplacer ${frQuote(title)} vers la corbeille\u00a0: vous ne pouvez plus supprimer dans ${workspace}.`,
});

export const FR_SEARCH: UiWordTables["search"] = Object.freeze({
  placeholder: "Rechercher dans cet espace…",
  fieldLabel: "Rechercher dans cet espace",
  commandLabel: "Rechercher dans cet espace…",
  clearSearch: "Effacer la recherche",
  count: (n: number): string => frPlural(n, "document", "documents"),
  limitNotice: (limit: number): string =>
    `Les ${frCount(limit)} meilleurs résultats sont affichés. Ajoutez un mot ou un filtre pour affiner.`,
  empty: (workspace: string, query: string): string =>
    `Rien dans ${workspace} ne correspond à ${frQuote(query)}.`,
  emptyFiltered: (workspace: string, query: string): string =>
    `Rien dans ${workspace} ne correspond à ${frQuote(query)}. Retirez un filtre pour élargir la recherche.`,
  noMatchesTitle: "Aucun résultat",
  requestRefused:
    "Impossible de rechercher dans les scripts. Affichage des titres présents sur cet appareil qui correspondent.",
  offlineNotice:
    "Hors ligne, la recherche trouve uniquement les titres, sans le filtre Modifié.",
  tooLong:
    "Impossible de rechercher\u00a0: une recherche compte au maximum 500 caractères.",
  filterButton: "Filtrer",
  filterGroups: Object.freeze({
    kind: "Type",
    changed: "Modifié",
    folder: "Dossier",
  }),
  anyKind: "Tous les types",
  documentsSubheading: "Documents",
  projectsSubheading: "Projets",
  docKinds: Object.freeze({
    script: "Script",
    outline: "Séquencier",
    ink: "Ink",
    room_log: "Journal de salle",
    rundown: "Conducteur",
  }),
  projectKinds: Object.freeze({
    film: "Film",
    series: "Série",
    show: "Émission",
    news: "Information",
    podcast: "Podcast",
    book: "Livre",
    game: "Jeu",
    stage_play: "Pièce de théâtre",
  }),
  changed: Object.freeze({
    any: "À tout moment",
    today: "Aujourd’hui",
    last7: "Au cours des 7 derniers jours",
    last30: "Au cours des 30 derniers jours",
    thisYear: "Cette année",
  }),
  anyFolder: "Tous les dossiers",
  folderPath: (names: readonly string[]): string => names.join(" › "),
  resultMeta: (project: string | null, kind: string, when: string): string =>
    project === null ? `${kind} · ${when}` : `${project} · ${kind} · ${when}`,
  paletteOtherWorkspace: (project: string, workspace: string): string =>
    `${project} · ${workspace}`,
  paletteBodyHome: (
    project: string | null,
    workspace: string | null,
  ): string => {
    const parts = [
      ...(project === null ? [] : [project]),
      ...(workspace === null ? [] : [workspace]),
      "dans le texte",
    ];
    return parts.join(" · ");
  },
});

export const FR_ARCHIVE: UiWordTables["archive"] = Object.freeze({
  projectArchive: "Archive du projet",
});
