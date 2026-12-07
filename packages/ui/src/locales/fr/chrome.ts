// French UI words for shared chrome: Beside, Selection toolbar, Focus mode, Dialog, Key probe, Command palette, Sortable and Present.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { frCount, frPlural, frPosition, frQuote } from "./grammar.ts";

export const FR_BESIDE: UiWordTables["beside"] = Object.freeze({
  choose: "Choisir un document à ouvrir à côté",
  noAccess: "Vous ne pouvez pas ouvrir ce document",
  deleted: "Ce document a été supprimé.",
  opening: "Ouverture…",
  needsConnection: "Nécessite une connexion pour ouvrir ce document.",
  regionLabel: (title: string): string => `À côté\u00a0: ${title}`,
  resizeLabel: "Redimensionner le volet latéral",
  close: "Fermer le volet",
});

export const FR_SELECTION: UiWordTables["selection"] = Object.freeze({
  toolbar: "Barre de sélection",
  more: "Plus",
  textColour: "Couleur du texte",
  highlight: "Surlignage",
  hereNow: "Présents ici",
  noOneElse: "Personne d’autre n’est ici pour le moment.",
  share: "Partager",
});

export const FR_FOCUS_MODE: UiWordTables["focusMode"] = Object.freeze({
  label: "Mode concentration",
});

export const FR_DIALOG: UiWordTables["dialog"] = Object.freeze({
  cancel: "Annuler",
  tryAgain: "Réessayer",
  stillWorking: "Toujours en cours…",
  disabledLine: (label: string, reason: string): string =>
    `${label.replace(/…$/, "")} ${reason}.`,
});

export const FR_KEY_PROBE: UiWordTables["keyProbe"] = Object.freeze({
  title: "Test clavier",
  instruction:
    "Appuyez sur chaque touche à tour de rôle. Si rien ne s’affiche ici, choisissez Non reçue.",
  arrived: "Reçue",
  notArrived: "Non reçue",
});

export const FR_PALETTE: UiWordTables["palette"] = Object.freeze({
  placeholder: "Rechercher des commandes, préférences et scripts",
  placeholderPlaces: "Aller à une page, un numéro de page ou une scène",
  placeholderIn: (menu: string): string => `Rechercher dans ${menu}`,
  placeholderScope: (scope: string): string => `Rechercher dans ${scope}`,
  back: "‹ Menus",
  clearSearch: "Effacer la recherche",
  suggested: "Suggéré ici",
  jumpTo: "Aller à",
  quickSettings: "Paramètres ici",
  ask: Object.freeze({
    linesPerPage: (defaultLines: number, maxLines: number): string =>
      `Lignes par page (10–${maxLines}, vide pour ${defaultLines})`,
    readRate: "Débit de lecture (1–50 caractères par seconde)",
    targetPages: "Longueur cible en pages (1–999, vide pour aucune cible)",
    targetPagesRange: "La longueur cible est un nombre compris entre 1 et 999.",
  }),
  recent: "Utilisés récemment",
  menus: "Menus",
  scopes: Object.freeze({
    all: "Tout",
    commands: "Commandes",
    settings: "Paramètres",
    places: "Aller à",
    documents: "Scripts",
  }),
  scopeListLabel: "Filtrer par catégorie",
  sections: Object.freeze({
    command: "Commandes",
    setting: "Préférences et paramètres",
    place: "Dans ce script",
    document: "Scripts et projets",
    person: "Personnes",
  }),
  noMatch: (query: string): string => `Aucun résultat pour ${frQuote(query)}.`,
  noMatchIn: (menu: string, query: string): string =>
    `Aucun résultat dans ${menu} pour ${frQuote(query)}.`,
  noPlace: (query: string): string =>
    `Aucune page ni scène ne correspond à ${frQuote(query)}.`,
  whyNotSuffix: (reason: string): string => ` — ${reason}`,
  scopeSeparator: (scope: string): string => ` · ${scope}`,
  settingChanged: (label: string, value: string): string =>
    `${label}\u00a0: ${value}`,
  chosen: ", sélectionné",
  keys: Object.freeze({
    move: "Déplacer",
    choose: "Choisir",
    open: "Ouvrir",
    change: "Modifier",
    scope: "Filtrer",
    back: "Retour",
    close: "Fermer",
  }),
  scope: Object.freeze({
    personal: "personnel",
    device: (desktop: boolean): string =>
      desktop ? "cet appareil" : "ce navigateur",
    script: "ce script",
    project: "ce projet",
  }),
  context: Object.freeze({
    library: "Bibliothèque",
    board: "Tableau de série",
    history: "Historique des versions",
    preferences: "Préférences",
    projectSettings: "Paramètres du projet",
    workspaceSettings: "Paramètres de l’espace",
    send: "Envoi et exportation",
    rundown: "Conducteur",
    titlePage: "Page de titre",
    offline: "Hors ligne",
    readOnly: "Lecture seule",
    commenter: "Peut commenter",
    privateCopy: "Copie privée",
    suggestions: "Suggestions",
    inTrash: "Dans la corbeille",
    locked: (revision: string): string => `Verrouillé · ${revision}`,
    joined: (head: string, tail: string): string => `${head} · ${tail}`,
  }),
});

export const FR_SORTABLE: UiWordTables["sortable"] = Object.freeze({
  instructions:
    "Pour saisir un élément, appuyez sur Espace ou Entrée. Utilisez les flèches pour le déplacer, Espace ou Entrée pour le déposer, et Échap pour le remettre en place.",
  pickedUp: (label: string, position: number, count: number): string =>
    `${label} saisi, en position ${frPosition(position, count)}.`,
  moved: (label: string, position: number, count: number): string =>
    `${label} déplacé en position ${frPosition(position, count)}.`,
  movedToList: (
    label: string,
    position: number,
    count: number,
    listLabel: string,
  ): string =>
    `${label} déplacé en position ${frPosition(position, count)} dans ${listLabel}.`,
  dropped: (label: string, position: number, count: number): string =>
    `${label} déposé en position ${frPosition(position, count)}.`,
  droppedInList: (
    label: string,
    position: number,
    count: number,
    listLabel: string,
  ): string =>
    `${label} déposé en position ${frPosition(position, count)} dans ${listLabel}.`,
  cancelled: (label: string, position: number, count: number): string =>
    `${label} remis en position ${frPosition(position, count)}.`,
});

export const FR_PRESENT: UiWordTables["present"] = Object.freeze({
  roomWindowTitle: (title: string): string => `Fenêtre de salle — ${title}`,
  backToScript: "Retour au script",
  backToBook: "Retour au livre",
  outline: "Séquencier",
  minimapLabel: "Plan des scènes",
  toggleOutline: "Afficher les scènes",
  pinOutline: "Garder le panneau ouvert",
  filterScenes: "Filtrer les scènes",
  filterPlaceholder: "Aller à une scène…",
  noMatchingScenes: "Aucune scène ne correspond",
  sceneCount: (n: number): string => frPlural(n, "scène", "scènes"),
  following: (name: string): string => `Suivi de ${name}`,
  roomView: "Fenêtre de salle",
  jumpTo: (label: string): string => `Aller à ${label}`,
  progressPercent: (pct: number): string => `${frCount(pct)}\u00a0%`,
  sceneProgress: (current: number, total: number): string =>
    `Scène ${frCount(current)} sur ${frCount(total)}`,
  chapterProgress: (current: number, total: number): string =>
    `Chapitre ${frCount(current)} sur ${frCount(total)}`,
  previousScene: "Scène précédente",
  nextScene: "Scène suivante",
  previousChapter: "Chapitre précédent",
  nextChapter: "Chapitre suivant",
});
