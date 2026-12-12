// French UI words for Document frame, Book format bar, Menus, Readouts and Send screen.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import type { NEW_PROJECT_CARDS } from "../../words/library.ts";
import { frCount, frPlural } from "./grammar.ts";

type Kind = (typeof NEW_PROJECT_CARDS)[number]["kind"];

function scenesEmpty(
  format: string,
  kind: Kind | null,
  pickerKey: string,
): string {
  if (format === "stage_play")
    return `Les scènes apparaissent ici à mesure que vous écrivez. Appuyez sur ${pickerKey} puis 1 pour une scène.`;
  if (format === "variety" && kind === "podcast")
    return `Les séquences apparaissent ici à mesure que vous écrivez. Appuyez sur ${pickerKey} puis 1 pour une séquence.`;
  if (format === "variety")
    return `Les rubriques apparaissent ici à mesure que vous écrivez. Appuyez sur ${pickerKey} puis 1 pour une rubrique.`;
  if (format === "manuscript")
    return `Les chapitres apparaissent ici à mesure que vous écrivez. Appuyez sur ${pickerKey} puis 1 pour un chapitre.`;
  if (format === "ink")
    return "Les nœuds apparaissent ici à mesure que vous écrivez. Saisissez === suivi d’un nom sur une nouvelle ligne.";
  return "Les scènes apparaissent ici à mesure que vous écrivez. Saisissez INT. ou EXT. sur une nouvelle ligne.";
}

function leftTab(format: string): string {
  if (format === "manuscript") return "Chapitres";
  if (format === "ink") return "Nœuds";
  return "Scènes";
}

export const FR_DOCUMENT: UiWordTables["document"] = Object.freeze({
  back: "‹ Bibliothèque",
  opening: "Ouverture…",
  leftPanel: "Panneau de gauche",
  sidePanel: "Panneau latéral",
  closeLeftPanel: "Fermer le panneau de gauche",
  closeSidePanel: "Fermer le panneau latéral",
  closeBeside: (title: string): string => `Fermer ${title}`,
  resizeLeftPanel: "Redimensionner le panneau de gauche",
  resizeSidePanel: "Redimensionner le panneau latéral",
  dismiss: "Fermer",
  rowMenuName: (title: string): string => `${title} — menu de ligne`,
  leftTab,
  detailsTab: "Détails",
  tourTab: "Visite guidée",
  scenesEmpty,
  panelProblem:
    "Impossible de construire cette liste. Votre script reste intact.",
  reloadPanel: "Recharger le panneau",
  noAccess: "Vous n’avez plus accès",
  viewMenu: "Affichage",
  titleMenu: (title: string): string => title,
  commandsButton: "Commandes",
  scriptScope: "Script",
  bookScope: "Livre",
  selectionScope: "Sélection",
  sceneScope: "Scène",
  chapterScope: "Chapitre",
  chapterTarget: "Objectif de mots",
  chapterTargetPlaceholder: "Aucun objectif",
  chapterWordsOf: (words: number, target: number): string =>
    `${frCount(words)} sur ${frPlural(target, "mot", "mots")}`,
  chapterTargetReached: "Objectif atteint",
  footnotesHeading: "Notes de bas de page",
  footnotesEmpty: "Aucune note de bas de page dans ce livre pour l’instant.",
  footnotesShowAll: (n: number): string => `Tout afficher (${frCount(n)})`,
  footnoteEdit: "Modifier",
  footnoteSave: "Enregistrer",
  footnoteCancel: "Annuler",
  footnoteRemove: "Supprimer",
  footnoteJump: (n: number): string => `Aller à la note de bas de page ${n}`,
  rundownScope: "Conducteur",
  scriptSettingsHeading: "Paramètres du script",
  bookSettingsHeading: "Paramètres du livre",
  bookToolbar: Object.freeze({
    label: "Format du livre",
    element: "Élément",
    bold: "Gras",
    italic: "Italique",
    underline: "Souligné",
    strike: "Barré",
    caps: "Tout en majuscules",
    superscript: "Exposant",
    subscript: "Indice",
    colourAndHighlight: "Couleur et surlignage",
    colour: "Couleur du texte",
    highlight: "Surlignage",
    none: "Aucune",
    colourChoice: (name: string): string => `Couleur du texte\u00a0: ${name}`,
    highlightChoice: (name: string): string => `Surlignage\u00a0: ${name}`,
    textColours: Object.freeze({
      red: "Rouge",
      orange: "Orange",
      green: "Vert",
      blue: "Bleu",
      violet: "Violet",
    }),
    highlightColours: Object.freeze({
      yellow: "Jaune",
      green: "Vert",
      pink: "Rose",
      orange: "Orange",
      violet: "Violet",
    }),
    clearStyle: "Effacer le style",
    moreStyles: "Plus de styles de texte",
    textStyle: "Style de texte",
    link: "Lien",
    linkAddress: "Adresse du lien",
    linkPlaceholder: "https://exemple.fr",
    applyLink: "Appliquer le lien",
    removeLink: "Supprimer le lien",
    linkInvalid: "Utilisez une adresse https://, http:// ou e-mail.",
    footnote: "Note de bas de page",
    footnoteText: "Texte de la note de bas de page",
    footnotePlaceholder: "Ajouter une note pour les lecteurs…",
    saveFootnote: "Enregistrer la note de bas de page",
    removeFootnote: "Supprimer la note de bas de page",
    dropCap: "Lettrine",
    dropCapHint: "Lettrine — fonctionne sur le corps de texte",
    raisedCap: "Grande initiale",
    opening: "Ouverture",
    indented: "Retrait",
    flushLeft: "Aligné à gauche",
    alignment: "Alignement",
    spaceAndIndent: "Espacement et retrait",
    spaceBefore: "Espace avant",
    decreaseSpaceBefore: "Moins d’espace avant",
    increaseSpaceBefore: "Plus d’espace avant",
    indent: "Retrait",
    decreaseIndent: "Moins de retrait",
    increaseIndent: "Plus de retrait",
    width: "Largeur",
    decreaseWidth: "Moins de largeur",
    increaseWidth: "Plus de largeur",
    resetLayout: "Réinitialiser la disposition",
    ruler: "Règle",
    insertFigure: "Figure",
    insert: "Insérer",
    subheading: "Sous-titre",
    epigraph: "Épigraphe",
    quote: "Citation",
    sceneBreak: "Séparateur",
    pageBreak: "Saut de page",
    newChapter: "Nouveau chapitre",
    pageLayout: "Mise en page",
    paperSize: "Papier",
    paperLetter: "US Letter",
    paperA4: "A4",
    paperTrade5x8: "5×8\u00a0po",
    paperTrade55x85: "5,5×8,5\u00a0po",
    paperTrade6x9: "6×9\u00a0po",
    bookPublishing: "Mise en page livre",
    bookPublishingNote:
      "Source Serif 4, formats livre, marges gauche et droite",
    mirrorMargins: "Marges gauche et droite",
    lineSpacing: "Interligne",
    singleSpacing: "Simple",
    doubleSpacing: "Double",
    linesPerPage: "Lignes par page",
    decreaseLines: "Moins de lignes par page",
    increaseLines: "Plus de lignes par page",
    defaultLines: (n: number): string => `Par défaut (${n})`,
    runningHeader: "En-tête courant",
    headerChapterAndPage: "Chapitre et numéro de page",
    headerBookAndChapter: "Livre et chapitre",
    rectoChapters: "Commencer les chapitres en page de droite",
    includeToc: "Table des matières",
    whitePage: "Page blanche en thème sombre",
    headerAndFooter: "En-tête et pied de page…",
    titlePage: "Page de titre…",
    bookStyle: "Style du livre…",
    moreControls: "Plus de formatage",
    layoutSummary: (paper: string, lines: number): string =>
      `${paper} · ${frPlural(lines, "ligne", "lignes")}`,
    layoutTooltip: (paper: string, lines: number): string =>
      `Mise en page · ${paper} · ${frPlural(lines, "ligne", "lignes")}`,
  }),
  scriptScopeLine: (title: string): string =>
    `Partagés. Tout le monde sur ${title} voit ces réglages. Les modifier peut déplacer les sauts de page.`,
  pageSetup: "Mise en page",
  mores: "Mores et Continueds",
  sceneNumbersGroup: "Numéros de scène",
  revisionsGroup: "Révisions",
  headerFooterGroup: "En-tête et pied de page",
  layoutEngineGroup: "Moteur de mise en page",
  paperFromRegion: "D’après la région lors de la création de ce script.",
  historyTab: "Historique",
  versionHistory: "Historique des versions",
  closeVersionHistory: "Fermer l’historique des versions",
  omitted: "OMISE",
  revisedName: (name: string): string => `${name}, révisé`,
  setBy: (name: string, date: string, was: string): string =>
    `Défini par ${name} le ${date} · avant\u00a0: ${was}`,
  readOnlySettings:
    "Seuls les éditeurs peuvent modifier les paramètres du script.",
  ownPreferences: "Vos propres préférences",
  moreAvatars: (n: number): string => `+${frCount(n)}`,
  moreAvatarsName: (n: number): string =>
    `${frPlural(n, "personne de plus", "personnes de plus")}`,
  moreViewers: (n: number): string => `+${frPlural(n, "lecteur", "lecteurs")}`,
  moreViewersName: (n: number): string => frPlural(n, "lecteur", "lecteurs"),
  switchOn: "activé",
  switchOff: "désactivé",
});

export const FR_MENU: UiWordTables["menu"] = Object.freeze({
  app: "Manent",
  file: "Fichier",
  edit: "Édition",
  view: "Affichage",
  format: "Format",
  script: "Script",
  production: "Production",
  window: "Fenêtre",
  help: "Aide",
  homeScriptSettings: "Détails → Script",
  homeMenu: (menu: string, submenu: string | null): string =>
    submenu === null ? menu : `${menu} → ${submenu}`,
  homePreferences: (pane: string): string => `Préférences → ${pane}`,
  homeBeforeLock:
    "les révisions commencent une fois les numéros de page verrouillés",
});

export const FR_READOUT: UiWordTables["readout"] = Object.freeze({
  page: (label: string, count: number): string =>
    `Page ${label} sur ${frCount(count)}`,
  pageWithRevision: (
    label: string,
    revision: string,
    n: number,
    count: number,
  ): string =>
    `Page ${label} · ${revision} (${frCount(n)} sur ${frCount(count)})`,
  scene: (n: string): string => `Scène ${n}`,
  words: (n: number): string => frPlural(n, "mot", "mots"),
  commandsHint: "Commandes",
  unavailable: (label: string, reason: string): string =>
    `${label.replace(/…$/, "")} — ${reason}`,
  valueOn: "Activé",
  valueOff: "Désactivé",
});

export const FR_SEND: UiWordTables["send"] = Object.freeze({
  checks: "Vérifications",
  name: "Nom",
  what: "Contenu",
  as: "Format",
  to: "Destinataires",
  colour: "Couleur",
  memo: "Note",
  credits: "Page de titre",
  includeCredits: "Inclure",
  omitCredits: "Omettre",
  originalCredits: "Original",
  keepOriginal:
    "Le fichier conserve la page de titre d’origine, y compris les détails qui ne figurent pas ici.",
  omitPdf:
    "Sans page de titre, en-tête ni pied de page. Vérifiez les noms dans le scénario.",
  omitSource:
    "Sans page de titre, notes ni autres détails du fichier. Vérifiez les noms dans le scénario.",
  includePage: "Le fichier inclut la page de titre affichée ici.",
  withoutCredits: "Scénario",
  pagesRegion: "Les pages telles qu’elles partiront",
  back: (place: string): string => `‹ ${place}`,
  unavailableTitle: "Indisponible ici",
  issueNeedsLock:
    "Verrouillez les numéros de page avant de diffuser des révisions.",
  issueNoPermission:
    "Seule une personne autorisée à diffuser des révisions peut ouvrir ceci.",
  recallClosed:
    "Aucune révision diffusée ne peut être rappelée pour le moment.",
  recallNoPermission:
    "Seule une personne autorisée à diffuser des révisions peut en rappeler une.",
  formUnavailable: "Indisponible pour ce script.",
  backToScript: "Retour au script",
});
