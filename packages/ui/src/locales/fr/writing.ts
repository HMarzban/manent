// French UI words for Writing mode/Hand in, Writing tools/Numbers/Reports, Material (Alternates/Cuts) and Copies.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import type { StartFromTarget } from "../../words/copies.ts";
import {
  deFr,
  frCount,
  frJoin,
  frPlural,
  frPluralForm,
  frQuote,
} from "./grammar.ts";

const scenes = (n: number): string => frPlural(n, "scène", "scènes");
const elements = (n: number): string => frPlural(n, "élément", "éléments");
const wordCount = (n: number): string =>
  n === 0 ? "aucun mot" : frPlural(n, "mot", "mots");

const goalCount = (
  done: number,
  target: number,
  kind: "pages" | "words",
): string => {
  const targetStr =
    kind === "pages"
      ? frPlural(target, "page", "pages")
      : frPlural(target, "mot", "mots");
  return `${frCount(done)} sur ${targetStr}`;
};

const EXCERPT_LIMIT = 40;
function excerptOf(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length <= EXCERPT_LIMIT) return trimmed;
  return `${trimmed.slice(0, EXCERPT_LIMIT).trimEnd()}…`;
}

const TARGET_NOUN: Readonly<Record<StartFromTarget, string>> = Object.freeze({
  film: "film",
  episode: "épisode",
  stage_play: "pièce de théâtre",
});

const TARGET_STARTED: Readonly<Record<StartFromTarget, string>> = Object.freeze(
  {
    film: "Film créé",
    episode: "Épisode créé",
    stage_play: "Pièce de théâtre créée",
  },
);

const TARGET_ARTICLE: Readonly<Record<StartFromTarget, string>> = Object.freeze(
  {
    film: "un film",
    episode: "un épisode",
    stage_play: "une pièce de théâtre",
  },
);

export const FR_WRITING: UiWordTables["writing"] = Object.freeze({
  positions: Object.freeze({
    everyone: "Pour tous",
    suggestions: "En suggestions",
    private: "En privé",
  }),
  positionLines: Object.freeze({
    everyone: "Tout le monde voit ce que vous écrivez en direct.",
    suggestions:
      "Tout le monde le voit comme une suggestion à accepter ou refuser.",
    private: "Vous seul le voyez jusqu’à votre remise.",
  }),
  switchLabel: (position: string): string => `Écriture\u00a0: ${position}`,
  needsSynced: "nécessite d’abord la synchronisation de ce script",
  needsConnection: "nécessite une connexion",
  lockedBack:
    "Les numéros de page ont été verrouillés\u202f; vous écrivez à nouveau pour tous. Les suggestions ouvertes restent dans À examiner.",
  leftPrivately: (n: number): string =>
    `Vous écrivez maintenant pour tous. Vos modifications privées sur ${scenes(n)} sont conservées\u202f; choisissez En privé pour y revenir.`,
  handInHeading: "Modifications à remettre",
  handInLoading: "Vérification des modifications à remettre…",
  tryAgain: "Réessayer",
  handInLine: (n: number): string =>
    frPluralForm(
      n,
      (c) => `${c} scène modifiée depuis le début de l’écriture privée.`,
      (c) => `${c} scènes modifiées depuis le début de l’écriture privée.`,
    ),
  handInRow: (scene: string, n: number): string =>
    `Sc. ${scene} · ${frPlural(n, "modification", "modifications")}`,
  handIn: "Remettre",
  keepWriting: "Continuer d’écrire",
  nothingToHandIn: "Rien à remettre pour l’instant.",
  handInUnavailable:
    "Impossible de comparer votre copie privée pour le moment. Continuez d’écrire ou réessayez bientôt.",
  needsChange: "nécessite une modification",
  handInTitle: (n: number): string => `Remettre ${scenes(n)}\u202f?`,
  handInBody: (n: number, title: string): string =>
    `Vos modifications sur ${scenes(n)} rejoignent ${frQuote(title)} pour tout le monde. Le script actuel est conservé comme «\u00a0Avant remise\u00a0», et tout passage modifié par quelqu’un d’autre apparaît dans À revoir.`,
  handInAction: (n: number): string => `Remettre ${scenes(n)}`,
  handingIn: (n: number): string => `Remise de ${scenes(n)}…`,
  handInRefusals: Object.freeze({
    failed: "Impossible de remettre vos modifications. Réessayez.",
    already_handed_in:
      "Impossible de remettre\u00a0: ces modifications ont déjà été remises.",
    no_private_copy:
      "Impossible de remettre\u00a0: rien n’est en attente de remise.",
  }),
  handedIn: (n: number, overlaps: number): string => {
    const done = frPluralForm(
      n,
      (c) => `${c} scène remise.`,
      (c) => `${c} scènes remises.`,
    );
    return overlaps === 0
      ? `${done} La version précédente est conservée comme «\u00a0Avant remise\u00a0».`
      : `${done} ${frPluralForm(
          overlaps,
          (c) => `${c} passage figure`,
          (c) => `${c} passages figurent`,
        )} dans À revoir, et la version précédente est conservée comme «\u00a0Avant remise\u00a0».`;
  },
  restoreBeforeHandIn: "Restaurer «\u00a0Avant remise\u00a0»",
  beforeHandIn: "Avant remise",
  review: "Revoir",
  handedInBy: (name: string, n: number): string =>
    `${name} a remis ${scenes(n)}.`,
  seeWhatChanged: "Voir les modifications",
  rowLine: (n: number): string =>
    n === 0
      ? "Écriture privée"
      : `Écriture privée · ${frPluralForm(
          n,
          (c) => `${c} scène modifiée`,
          (c) => `${c} scènes modifiées`,
        )}`,
  notOnDeviceBody: "Ce script n’est pas sur cet appareil.",
  choosePerson: "Choisir une personne",
  backToLibrary: "Retour à la bibliothèque",
  reviewRounds: "Tours de commentaires",
});

export const FR_WRITING_TOOLS: UiWordTables["writingTools"] = Object.freeze({
  renameCharacter: "Renommer un personnage",
  renameWhich: "Quel personnage renommer\u202f?",
  renameNewName: (name: string): string => `Nouveau nom pour ${name}`,
  renamed: (from: string, to: string, count: number): string =>
    `${from} renommé en ${to} dans ${frPlural(count, "réplique", "répliques")}.`,
  needsCharacter: "nécessite un personnage dans le script",
  undo: "Annuler",
  readAloud: "Lire à voix haute",
  readAloudNoVoice: "nécessite une voix sur cet appareil",
  goal: "Objectif",
  goalScope: "Personnel, sur ce script",
  goalEmpty:
    "Aucun objectif pour l’instant. Fixez un nombre de pages ou de mots par jour, et la barre d’état tient le compte.",
  goalEachDay: "Chaque jour",
  goalPages: "Pages",
  goalWords: "Mots",
  goalRemove: "Supprimer l’objectif",
  goalReached: "Objectif atteint",
  goalReadout: goalCount,
  goalTooltip: (
    done: number,
    target: number,
    kind: "pages" | "words",
  ): string => `Objectif du jour\u00a0: ${goalCount(done, target, kind)}`,
  sprintStart: "Démarrer un sprint",
  sprintRemaining: (time: string): string => `Sprint · ${time}`,
  sprintEnd: "Terminer",
  sprintPrompt: "Durée du sprint en minutes\u202f?",
  sprintChoice: (minutes: number): string =>
    frPlural(minutes, "minute", "minutes"),
  sprintOver: (words: number, duration: string): string =>
    `Sprint terminé\u00a0: ${wordCount(words)} en ${duration}.`,
  sprintEnded: (words: number, elapsed: string): string =>
    `Sprint arrêté\u00a0: ${wordCount(words)} en ${elapsed}.`,
  sprintAlreadyOn: "indisponible pendant un sprint",
  sprintStartDisabled: "Démarrer un sprint est indisponible pendant un sprint.",
  numbers: "Chiffres",
  reports: "Rapports…",
  numbersPages: "Pages",
  numbersScenes: "Scènes",
  numbersChapters: "Chapitres",
  numbersWords: "Mots",
  numbersEstimatedRuntime: "Durée estimée",
  numbersRuntimeNote: "Estimation\u00a0: une minute par page.",
  numbersReadingTimeNote: (duration: string): string =>
    `Temps de lecture estimé\u00a0: ${duration} (à 250 mots par minute).`,
  numbersEighths: "Huitièmes",
  numbersChapterTargets: "Objectifs par chapitre",
  numbersChaptersOnTarget: (done: number, total: number): string =>
    `${frCount(done)} sur ${frCount(total)} dans l’objectif`,
  numbersChapterProgress: (words: number, target: number): string =>
    `${frCount(words)} / ${frCount(target)}`,
  numbersScene: (number: string): string => `Sc. ${number}`,
  numbersDialogueByCharacter: "Dialogues par personnage",
  numbersCharacterSummary: (speeches: number, words: number): string =>
    `${frPlural(speeches, "réplique", "répliques")} · ${frPlural(words, "mot", "mots")}`,
  numbersNoDialogue: "Aucun dialogue pour l’instant",
  numbersShowAll: (count: number): string =>
    `Tout afficher (${frCount(count)})`,
  numbersShowFewer: "Afficher moins",
  characterReportCsv: "Rapport personnages (CSV)",
  characterReportPdf: "Rapport personnages (PDF)",
  sceneReportCsv: "Rapport scènes (CSV)",
  sceneReportPdf: "Rapport scènes (PDF)",
  locationReportCsv: "Rapport décors (CSV)",
  locationReportPdf: "Rapport décors (PDF)",
  reportColName: "Nom",
  reportColSpeeches: "Répliques",
  reportColDialogueWords: "Mots de dialogue",
  reportColScenes: "Scènes",
  reportColFirstPage: "Première page",
  reportColNumber: "Numéro",
  reportColHeading: "En-tête",
  reportColPage: "Page",
  reportColLength: "Longueur",
  reportColCharacters: "Personnages",
  reportColLocation: "Décor",
  reportColInteriorOrExterior: "Intérieur ou extérieur",
  reportColPages: "Pages",
  reportHeadingCharacters: (title: string): string =>
    `Personnages dans ${frQuote(title)}`,
  reportHeadingScenes: (title: string): string =>
    `Scènes dans ${frQuote(title)}`,
  reportHeadingLocations: (title: string): string =>
    `Décors dans ${frQuote(title)}`,
  nearDuplicateLocations: (spellings: readonly string[]): string =>
    `${frJoin(spellings)} semblent désigner un même décor`,
  merge: "Fusionner",
  mergedLocations: (
    froms: readonly string[],
    to: string,
    count: number,
  ): string =>
    `${frJoin(froms)} fusionnés en ${to} dans ${frPlural(count, "en-tête de scène", "en-têtes de scène")}.`,
  pickupLinesCsv: "Répliques à reprendre (CSV)",
  pickupLinesNeedsRecord:
    "Répliques à reprendre (CSV) — nécessite un brouillon nommé Enregistrement",
  pickupColCharacter: "Personnage",
  pickupColLine: "Réplique",
  pickupColPage: "Page",
  pickupLinesNoneChanged: (draftName: string): string =>
    `Aucun dialogue n’a changé depuis ${frQuote(draftName)}`,
});

export const FR_MATERIAL: UiWordTables["material"] = Object.freeze({
  alternates: "Alternatives",
  closeAlternates: "Fermer les alternatives",
  addAlternate: "Ajouter",
  useThis: "Utiliser celle-ci",
  pitched: "Proposée",
  anotherWay:
    "Saisissez une autre façon de dire cette réplique. Entrée la met en place.",
  anotherWayName: "Autre façon de dire cette réplique",
  marker: (count: number): string => `1/${count + 1}`,
  markerName: (count: number): string => `Alternatives, 1 sur ${count + 1}`,
  swapped: (name: string | null): string =>
    name === null
      ? "Votre alternative a été mise en place."
      : `L’alternative ${deFr(name)} a été mise en place.`,
  printWithAlternates: "Imprimer avec les alternatives",
  printedMark: "(alternative)",
  moveToCuts: "Déplacer vers les coupes",
  cuts: "Coupes",
  filter: "Filtrer…",
  clearFilter: "Effacer le filtre",
  cutsEmpty:
    "Les passages coupés apparaissent ici afin que vous puissiez les restaurer plus tard.",
  cutsNoMatches: "Aucune coupe ne correspond à ce filtre.",
  cutsMatchCount: (shown: number, total: number): string =>
    `${frCount(shown)} sur ${frCount(total)}`,
  beforeFirstScene: "Avant la première scène",
  movedToCuts: (count: number): string =>
    frPluralForm(
      count,
      (c) => `${c} élément déplacé vers les coupes.`,
      (c) => `${c} éléments déplacés vers les coupes.`,
    ),
  movedSceneToCuts: (scene: string): string =>
    `Scène ${scene} déplacée vers les coupes.`,
  movedChapterToCuts: "Chapitre déplacé vers les coupes.",
  cannotCutOnly: "Impossible de déplacer tout le script vers les coupes.",
  restoredFromCuts: (count: number, originGone: boolean): string =>
    originGone
      ? frPluralForm(
          count,
          (c) =>
            `${c} élément restauré depuis les coupes à la fin du script, car son emplacement d’origine n’existe plus.`,
          (c) =>
            `${c} éléments restaurés depuis les coupes à la fin du script, car leur emplacement d’origine n’existe plus.`,
        )
      : frPluralForm(
          count,
          (c) => `${c} élément restauré depuis les coupes.`,
          (c) => `${c} éléments restaurés depuis les coupes.`,
        ),
  elementCount: elements,
  cutMeta: (sceneHeading: string, count: number): string =>
    `${sceneHeading} · ${elements(count)}`,
  cutMetaBeforeFirst: (count: number): string =>
    `Avant la première scène · ${elements(count)}`,
  restore: "Restaurer",
  restoreName: (firstLine: string): string => {
    const excerpt = excerptOf(firstLine);
    return excerpt === "" ? "Restaurer" : `Restaurer ${frQuote(excerpt)}`;
  },
});

export const FR_COPIES: UiWordTables["copies"] = Object.freeze({
  copyTitle: (title: string): string => `${title} — copie`,
  notSaved: (title: string): string =>
    `Impossible d’ajouter ${frQuote(title)} à la bibliothèque. Réessayez.`,
  tryOnCopy: "Essayer d’abord sur une copie",
  copying: "Copie en cours…",
  copyLocked: (title: string): string =>
    `Copie ${frQuote(title)} créée et numéros de page verrouillés. L’original reste intact.`,
  openBeside: "Ouvrir à côté",
  copyLockRefused: (title: string): string =>
    `Impossible de verrouiller les numéros de page de la copie. Elle est conservée sous le nom ${frQuote(title)}.`,
  startFromTitle: (title: string, target: StartFromTarget): string =>
    `${title} — ${TARGET_NOUN[target]}`,
  startedFromBook: (
    target: StartFromTarget,
    sourceTitle: string,
    chapters: number,
  ): string =>
    `${TARGET_STARTED[target]} à partir de ${frQuote(sourceTitle)}\u00a0: ${frPlural(chapters, "en-tête de scène", "en-têtes de scène")}, un par chapitre. Le livre reste intact.`,
  startedFromScript: (target: StartFromTarget, sourceTitle: string): string =>
    `${TARGET_STARTED[target]} à partir de ${frQuote(sourceTitle)}. L’original reste intact.`,
  startFromRefused: (target: StartFromTarget, sourceTitle: string): string =>
    `Impossible de créer ${TARGET_ARTICLE[target]} à partir de ${frQuote(sourceTitle)}. Réessayez.`,
  sourceReadOnly: "En lecture seule ici — ouvrez-le pour le modifier",
});
