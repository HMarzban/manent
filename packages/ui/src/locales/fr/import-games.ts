// French UI words for Import, Kept/Unread details, Ink player and Game exports.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { frCount, frJoin, frPlural, frPluralForm, frQuote } from "./grammar.ts";

const DOCUMENT_PARTS: Readonly<Record<string, string>> = Object.freeze({
  HeaderAndFooter: "En-tête et pied de page",
  PageLayout: "Mise en page",
  ElementSettings: "Réglages des éléments",
  SmartType: "Listes SmartType",
  MoresAndContinueds: "Réglages (SUITE) et (CONTINUÉ)",
  SceneNumberOptions: "Réglages des numéros de scène",
  TagData: "Étiquettes de dépouillement",
  ListItems: "Fiches du tableau de structure",
  DisplayBoards: "Tableaux",
  AltCollection: "Variantes de répliques",
  Actors: "Voix de lecture à voix haute",
  Cast: "Voix de lecture à voix haute",
  CastList: "Distribution",
  Macros: "Macros",
  WindowState: "Disposition de la fenêtre",
  TextState: "Disposition de la fenêtre",
  SplitState: "Disposition de la fenêtre",
  ScriptNavigatorPreferences: "Disposition de la fenêtre",
  Navigator: "Disposition de la fenêtre",
  SpellCheckIgnoreLists: "Exceptions orthographiques",
  Watermarking: "Filigrane",
  Writers: "Auteurs",
  WriterMarkup: "Auteurs",
  Characters: "Fiches personnages",
  Images: "Images",
  Outlines: "Séquencier",
  CharacterHighlighting: "Mise en évidence des personnages",
  TargetScriptLength: "Longueur cible",
  UnanchoredScriptNotes: "Notes non rattachées au texte",
  ScriptNoteDefinitions: "Types de notes",
  Revisions: "Réglages d’affichage des révisions",
});

export const FR_KEPT_LABELS: UiWordTables["keptLabels"] = Object.freeze({
  title_page: "Page de titre",
  document_part: (name: string): string =>
    Object.hasOwn(DOCUMENT_PARTS, name)
      ? DOCUMENT_PARTS[name]!
      : `Données Final Draft\u00a0: ${name}`,
  paragraph_part: "Réglages de paragraphe",
  run_part: "Polices et styles de texte",
  element_type: (name: string): string =>
    `Éléments absents de Manent\u00a0: ${name}`,
  scene_number: "Numéros de scène du fichier",
  note_part: "Détails des notes",
  boneyard: "Coupes cachées (Boneyard)",
  fountain_markup: "Balisage Fountain",
});

export const FR_UNREAD_LABELS: UiWordTables["unreadLabels"] = Object.freeze({
  page_furniture:
    "Numéros de page, en-têtes, pieds de page, (SUITE) et (CONTINUÉ)",
  image: "Images",
  table: "Tableaux",
  footnote: "Notes de bas de page",
  comment: "Commentaires présents dans le fichier",
  style: (name: string): string =>
    `Texte au style Word ${frQuote(name)}, importé en Action`,
});

export const FR_IMPORT: UiWordTables["import"] = Object.freeze({
  summary: (
    title: string,
    pages: number,
    scenes: number,
    notes: number,
  ): string =>
    `${frQuote(title)} importé\u00a0: ${frPlural(pages, "page", "pages")}, ${frPlural(scenes, "scène", "scènes")}, ${frPlural(notes, "note", "notes")}.`,
  finalDraftClause: "Le nombre de pages peut différer de Final Draft.",
  pdfClause: "Le nombre de pages peut différer du PDF.",
  shortcutsClause: "Les raccourcis suivent Final Draft.",
  seeShortcuts: "Voir les raccourcis",
  lockWaiting:
    "Ses numéros de page se verrouilleront une fois la synchronisation terminée.",
  pastedAs: (n: number): string =>
    `Collé en ${frPlural(n, "élément", "éléments")}. Annulez pour coller en texte brut.`,
  reopened: (title: string, day: string): string =>
    `${frQuote(title)} ouvert, importé le ${day}.`,
  importAgain: "Importer à nouveau comme nouveau script",
  retryFromLibrary: "Aucun fichier importé. Réessayez depuis la Bibliothèque.",
  notImportable: (name: string, extensions: readonly string[]): string =>
    `Impossible d’ouvrir ${frQuote(name)}\u00a0: Manent ouvre les fichiers ${frJoin(extensions)}.`,
  tooLarge: (name: string): string =>
    `Impossible d’ouvrir ${frQuote(name)}\u00a0: sa taille dépasse 32\u00a0Mo.`,
  pdfNoText: (name: string): string =>
    `Impossible d’ouvrir ${frQuote(name)}\u00a0: il ne contient que des images de pages sans texte lisible par Manent.`,
  docxTooLarge: (name: string): string =>
    `Impossible d’ouvrir ${frQuote(name)}\u00a0: une fois décompressé, il dépasse 64\u00a0Mo.`,
  unreadable: (name: string, format: string): string =>
    `Impossible d’ouvrir ${frQuote(name)}\u00a0: Manent n’a pas pu le lire comme fichier ${format}.`,
  notSaved: (name: string): string =>
    `Impossible d’ajouter ${frQuote(name)} à la bibliothèque. Rien n’a été importé\u202f; réessayez.`,
  fdrNotReadable: (name: string): string =>
    `Impossible d’ouvrir ${frQuote(name)}\u00a0: ce fichier a été enregistré par Final Draft 7 ou antérieur. Ouvrez-le dans Final Draft 8 ou ultérieur, enregistrez-le au format .fdx, puis importez ce fichier.`,
  formatNames: Object.freeze({
    fdx: "Final Draft",
    fountain: "Fountain",
    fdr: "Final Draft",
    text: "texte",
    pdf: "PDF",
    docx: "Word",
    ink: "Ink",
    markdown: "Markdown",
  }),
  groupTitle: "Importation",
  importedFrom: (fileName: string, day: string): string =>
    `Importé depuis ${frQuote(fileName)} le ${day}.`,
  lockedPages:
    "Les numéros de page ont été importés verrouillés\u00a0: les pages commencent là où Final Draft les plaçait, et non selon la pagination de Manent.",
  overflowing: (labels: readonly string[]): string =>
    labels.length === 1
      ? `La page ${frJoin(labels)} déborde et se poursuit sur une page A.`
      : `Les pages ${frJoin(labels)} débordent et se poursuivent sur des pages A.`,
  unplaced: (labels: readonly string[]): string =>
    labels.length === 1
      ? `Le verrou de la page ${frJoin(labels)} n’a pas pu être placé et a été omis.`
      : `Les verrous des pages ${frJoin(labels)} n’ont pas pu être placés et ont été omis.`,
  marks: (names: readonly string[]): string =>
    `Les marques de révision ont été importées sous ${frJoin(names)}, affichées comme marquées à la main.`,
  colours: (n: number): string =>
    frPluralForm(
      n,
      (c) =>
        `${c} couleur de texte remplacée par la couleur Manent la plus proche.`,
      (c) =>
        `${c} couleurs de texte remplacées par la couleur Manent la plus proche.`,
    ),
  notShownTitle: "Importé, non affiché",
  notShownLine: (format: string): string =>
    `Conservé avec le script et réécrit lors de l’exportation en ${format}.`,
  notBroughtInTitle: "Non importé",
  kept: FR_KEPT_LABELS,
  unread: FR_UNREAD_LABELS,
  asFdx: "FDX",
  asFountain: "Fountain",
  asDocx: "Word (.docx)",
  asEpub: "EPUB (.epub)",
  asMarkdown: "Markdown (.md)",
  leftOut: (names: string, format: string): string =>
    `! ${names} ne peuvent pas s’écrire en ${format} et sont omis du fichier`,
  leftOutOne: (name: string, format: string): string =>
    `! ${name} ne peut pas s’écrire en ${format} et est omis du fichier`,
});

export const FR_INK: UiWordTables["ink"] = Object.freeze({
  checkProblem: (line: number, message: string): string =>
    `Ligne ${frCount(line)}\u00a0: ${message}`,
  seeLine: "Voir la ligne",
  problemOnLine: (line: number): string =>
    `Problème à la ligne ${frCount(line)}`,
  visited: "Visité",
  pressPlay: "Appuyez sur Jouer pour démarrer l’histoire.",
  upToDate: "À jour",
  compiling: "Compilation…",
  problemsCount: (n: number): string => frPlural(n, "problème", "problèmes"),
  storyChanged: "L’histoire a changé ici — choisissez à nouveau",
  playingLastGood: "Lecture de la dernière version compilée",
  variablesEdited: "Variables modifiées",
  theEnd: "Fin",
  back: "Retour",
  backUnavailable: "Aucun choix auquel revenir.",
  restart: "Recommencer",
  restartUnavailable: "Rien à recommencer pour l’instant.",
  variablesToggle: (n: number): string => `Variables (${frCount(n)})`,
  play: "Jouer",
  closePlayer: "Fermer le lecteur",
  playerReadyTitle: "Prêt à jouer",
  playWithProblems: (n: number): string =>
    `Jouer · ${frPlural(n, "problème", "problèmes")}`,
  playerStoppedTitle: "Le lecteur d’histoire s’est arrêté",
  playerStoppedDetail:
    "Redémarrez le lecteur pour réessayer. Votre script n’a pas été modifié.",
  restartPlayer: "Redémarrer le lecteur",
  playFromHere: "Jouer à partir d’ici",
  place: (knot: string, stitch: string | null): string =>
    stitch === null ? knot : `${knot} · ${stitch}`,
  takenChoice: (text: string): string => `› ${text}`,
  besideTitle: (title: string): string => `${title} ▸ Lecteur`,
  stoppedAtPrefix: "L’histoire s’est arrêtée à la",
  lineLink: (line: number): string => `ligne ${frCount(line)}`,
  stoppedWithoutLine: "L’histoire s’est arrêtée.",
  nothingCompiled:
    "Rien n’a encore été compilé\u202f; il n’y a pas d’histoire à jouer.",
  needsCaretInKnot: "nécessite le curseur dans un nœud",
  transcriptLabel: "L’histoire jusqu’ici",
  choicesLabel: "Choix",
  choiceLabel: (n: number, text: string): string =>
    `Choix ${frCount(n)}\u00a0: ${text}`,
  lineDescription: (line: number): string => `Ligne ${frCount(line)}`,
  flagsToggle: (n: number): string => `Drapeaux (${frCount(n)})`,
  flagsEdited: "Drapeaux modifiés",
  cuesToggle: "Indications",
  cuesShowLabel: "Afficher les indications d’émotion, de caméra et de moteur",
  cuesHideLabel: "Masquer les indications d’émotion, de caméra et de moteur",
  sceneSelectLabel: "Scène de départ",
  sceneOption: (n: number, heading: string): string =>
    heading === "" ? "Ouverture" : `${frCount(n)}. ${heading}`,
  needsCaretInScene: "nécessite le curseur dans une scène",
  emptyGameScriptTitle: "Rien à jouer pour l’instant",
  emptyGameScriptDetail:
    "Écrivez une scène, des dialogues ou des choix sur la page pour les jouer ici.",
  cueEmote: "Émotion",
  cueCamera: "Caméra",
  cueEngine: "Moteur",
  cueCondition: "Quand",
  cueSet: "Définir",
  cueTag: "Étiquette",
  jumpToBlock: "Voir dans le script",
});

export const FR_GAME_EXPORTS: UiWordTables["gameExports"] = Object.freeze({
  lineDataJson: "Données de répliques (JSON)",
  lineDataXml: "Données de répliques (XML)",
  inkNoPrint: "ne fait pas partie du format Ink",
  inkSource: "Ink",
  inkProject: "Tout le projet en Ink",
  inkJson: "Ink compilé (JSON)",
  joinedProblem: (line: number, message: string): string =>
    `! Ligne ${frCount(line)} du fichier assemblé\u00a0: ${message}`,
  joinedProblemsNotice: (n: number): string =>
    frPluralForm(
      n,
      (c) =>
        `Le fichier assemblé comporte ${c} problème, listé dans Vérifications. Il est écrit tel quel.`,
      (c) =>
        `Le fichier assemblé comporte ${c} problèmes, listés dans Vérifications. Il est écrit tel quel.`,
    ),
  missingFromDevice: (titles: readonly string[]): string =>
    titles.length === 1
      ? `${frQuote(titles[0]!)} n’est pas sur cet appareil et est omis du fichier.`
      : `${frJoin(titles.map((title) => frQuote(title)))} ne sont pas sur cet appareil et sont omis du fichier.`,
  inkNotUtf8: (name: string): string =>
    `Impossible d’ouvrir ${frQuote(name)}\u00a0: il n’est pas enregistré en texte UTF-8.`,
  importedInk: (title: string, lines: number, knots: number): string => {
    const lineCount = frPlural(lines, "ligne", "lignes");
    if (knots === 0) return `${frQuote(title)} importé\u00a0: ${lineCount}.`;
    return `${frQuote(title)} importé\u00a0: ${lineCount}, ${frPlural(knots, "nœud", "nœuds")}.`;
  },
});
