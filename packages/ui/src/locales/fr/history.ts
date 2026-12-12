// French UI words for version History and Rundown version history.
import type { I18nFormatters } from "@manent/i18n";
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  frCount,
  frFmt,
  frPlural,
  frPluralForm,
  frPosition,
  frQuote,
} from "./grammar.ts";

const BEFORE_RESTORE = "Avant restauration";
const KEPT = `Le script dans son état actuel est conservé sous ${frQuote(BEFORE_RESTORE)}.`;

const SERIES_LADDER = [
  "Premier jet",
  "Studio",
  "Chaîne",
  "Lecture",
  "Blanche",
] as const;

export const FR_HISTORY: UiWordTables["history"] = Object.freeze({
  empty: (keys: string): string =>
    `Les versions sont conservées au fil de votre écriture. Appuyez sur ${keys} pour nommer celle-ci.`,
  problem:
    "Impossible de charger les versions plus anciennes. Affichage de ce qui est sur cet appareil.",
  working: (name: string, when: string): string =>
    `Version de travail — ${name}, ${when}`,
  workingLabel: "Version de travail",
  dayGroup: (at: number, now: number, fmt?: I18nFormatters): string =>
    (fmt ?? frFmt()).formatDayGroup(at, now),
  summary: (changes: number, scenes: number): string =>
    scenes === 0
      ? frPlural(changes, "modification", "modifications")
      : `${frPlural(changes, "modification", "modifications")}, ${frPlural(scenes, "scène", "scènes")}`,
  namedBy: (name: string, time: string): string =>
    `nommée par ${name} à ${time}`,
  onDevice: "Sur cet appareil",
  savedByYou: "Enregistrée par vous",
  beforeRestore: BEFORE_RESTORE,
  beforeReconnect: "Avant reconnexion — cet appareil",
  recovered: "Récupérée — cet appareil",
  changesSince: "Modifications depuis",
  chooseBaseline: "Choisir une version",
  show: "Afficher",
  modes: ["Sur la page", "Côte à côte", "Astérisques seuls", "Tel quel"],
  compareNewer:
    "Les modifications s’affichent uniquement par texte et élément\u00a0: l’une des versions provient d’un Manent plus récent.",
  compareEngines:
    "Les modifications s’affichent uniquement par texte et élément\u00a0: les moteurs de mise en page diffèrent, les sauts de page peuvent varier.",
  filter: "Filtrer",
  allScenes: "Toutes les scènes",
  allPeople: "Toutes les personnes",
  previousChange: "Modification précédente",
  nextChange: "Modification suivante",
  noChangesSince: (name: string): string =>
    `Aucune modification depuis ${name}.`,
  stepName: (i: number, n: number): string =>
    `Modification ${frPosition(i, n)}`,
  draftsOnly: "Brouillons seuls",
  allVersions: "Toutes",
  currentVersion: "Maintenant",
  versionFilter: "Filtrer les versions",
  backToScript: "‹ Retour au script",
  backToRundown: "‹ Retour au conducteur",
  readOnlyReview: "Lecture seule",
  workingPreview: "Version de travail — lecture seule",
  minimapLabel: "Séquencier de l’historique",
  minimapHeading: "Séquencier",
  allItems: "Tout",
  changedOnly: "Modifié",
  changedScenesCount: (changed: number, total: number): string =>
    frPluralForm(
      changed,
      (c) => `${c} sur ${frCount(total)} modifiée`,
      (c) => `${c} sur ${frCount(total)} modifiées`,
    ),
  sceneChangesLabel: (changes: number): string =>
    frPlural(changes, "modification", "modifications"),
  noChangedScenes: "Aucune scène modifiée.",
  noChangedRows: "Aucune ligne modifiée.",
  viewingVersion: (ref: string): string => `Consultation de ${ref}`,
  showingChangesSince: (ref: string): string => `Modifications depuis ${ref}`,
  restoreTitle: (ref: string): string => `Restaurer ${ref}\u202f?`,
  restoreBody: KEPT,
  restore: "Restaurer",
  restoreButton: (ref: string): string => `Restaurer ${ref}`,
  restoreSceneTitle: (scene: string, ref: string): string =>
    `Restaurer la scène ${scene} depuis ${ref}\u202f?`,
  restoreSceneBody: (scene: string): string =>
    `La scène ${scene} actuelle est conservée dans ${frQuote(BEFORE_RESTORE)}. Le reste du script ne change pas.`,
  restoreSceneButton: (scene: string): string => `Restaurer la scène ${scene}`,
  restoredYou: (ref: string): string => `${ref} restaurée. ${KEPT}`,
  restoredSceneYou: (scene: string, ref: string): string =>
    `Scène ${scene} restaurée depuis ${ref}. ${KEPT}`,
  restoredBy: (name: string, ref: string, time: string): string =>
    `${name} a restauré ${ref} à ${time}. Vos modifications ultérieures sont conservées.`,
  restoredSceneBy: (
    name: string,
    scene: string,
    ref: string,
    time: string,
  ): string =>
    `${name} a restauré la scène ${scene} depuis ${ref} à ${time}. Vos modifications ultérieures sont conservées.`,
  refused: (ref: string): string =>
    `Impossible de restaurer ${ref}\u00a0: cette version ne peut plus être restaurée. Ouvrez-la en mode Tel quel et copiez ce dont vous avez besoin.`,
  savedYou: "Enregistrée par vous.",
  namedByOther: (name: string, draft: string): string =>
    `${name} a nommé un brouillon\u00a0: ${frQuote(draft)}.`,
  saveUnconfirmed:
    "Impossible de confirmer cette version. Consultez l’historique des versions avant de réessayer.",
  restoreUnavailable:
    "La restauration a été interrompue car la copie de la version actuelle n’a pas pu être confirmée. Vérifiez vos modifications et réessayez.",
  restoreUnconfirmed:
    "Consultez l’historique des versions avant de réessayer. La restauration a peut-être déjà eu lieu.",
  rundownOffline:
    "Connectez-vous pour enregistrer, nommer ou restaurer une version du conducteur.",
  nameFailed: "Impossible de nommer ce brouillon.",
  tryAgain: "Réessayer",
  writtenBy: (name: string, when: string, previous: string | null): string =>
    previous === null
      ? `Écrit par ${name}, ${when}`
      : `Écrit par ${name}, ${when} · auparavant ${previous}`,
  writtenBefore: (name: string, when: string): string =>
    `Écrit par ${name}, avant ${when}`,
  noAuthor:
    "Aucun auteur enregistré\u00a0: ce texte provient d’une importation ou précède le suivi d’historique.",
  nameField: "Nommer ce brouillon",
  ordinals: [
    "Premier brouillon",
    "Deuxième brouillon",
    "Troisième brouillon",
    "Quatrième brouillon",
    "Cinquième brouillon",
    "Sixième brouillon",
    "Septième brouillon",
    "Huitième brouillon",
    "Neuvième brouillon",
    "Dixième brouillon",
  ],
  draftNumber: (n: number): string => `Brouillon ${frCount(n)}`,
  versionFrom: (timestamp: string): string => `la version du ${timestamp}`,
  quoteRef: (label: string): string => frQuote(label),
  seeWhatChanged: "Voir les modifications",
  seriesLadder: SERIES_LADDER,
  animationLadder: [
    ...SERIES_LADDER,
    "Enregistrement",
    "Animatique",
    "Conforme",
  ],
});

export const FR_RUNDOWN_HISTORY: UiWordTables["rundownHistory"] = Object.freeze(
  {
    modes: ["Dans la grille", "Côte à côte", "Tel quel"] as const,
    added: "Ajoutée",
    removed: "Supprimée",
    movedUpFrom: (n: number): string => `↑ depuis ${frCount(n)}`,
    movedDownFrom: (n: number): string => `↓ depuis ${frCount(n)}`,
    wasValue: (value: string): string => `était ${value}`,
    wasEmpty: "était vide",
    emptyValue: "vide",
    sideBySideTooNarrow: "Nécessite une fenêtre plus large",
    restoreTitle: (ref: string): string => `Restaurer ${ref}\u202f?`,
    restoreButton: (ref: string): string => `Restaurer ${ref}`,
    restoreBody: `Le conducteur actuel est conservé sous ${frQuote(BEFORE_RESTORE)}.`,
    restoreRowTitle: (n: number, ref: string): string =>
      `Restaurer la ligne ${frCount(n)} depuis ${ref}\u202f?`,
    restoreRowButton: (n: number): string => `Restaurer la ligne ${frCount(n)}`,
    restoreRowBody: (n: number): string =>
      `La ligne ${frCount(n)} actuelle est conservée dans ${frQuote(BEFORE_RESTORE)}. Le reste du conducteur ne change pas.`,
    restoreHeaderTitle: (title: string, ref: string): string =>
      `Restaurer ${frQuote(title)} depuis ${ref}\u202f?`,
    restoreHeaderButton: (title: string): string =>
      `Restaurer ${frQuote(title)}`,
    restoreHeaderBody: (title: string): string =>
      `${frQuote(title)} dans son état actuel est conservé dans ${frQuote(BEFORE_RESTORE)}. Le reste du conducteur ne change pas.`,
    inAirWindow:
      "Fenêtre d’antenne — le texte du prompteur reste inchangé jusqu’à votre envoi.",
    changeAnnouncement: (
      i: number,
      n: number,
      rowNum: number,
      title: string,
      column: string,
      oldVal: string,
      newVal: string,
    ): string =>
      `Modification ${frPosition(i, n)}\u00a0: Ligne ${frCount(rowNum)}, ${title}, ${column} passée de ${oldVal} à ${newVal}.`,
    rowAddedAnnouncement: (
      i: number,
      n: number,
      rowNum: number,
      title: string,
    ): string =>
      `Modification ${frPosition(i, n)}\u00a0: Ligne ${frCount(rowNum)}, ${title}, ajoutée.`,
    rowRemovedAnnouncement: (
      i: number,
      n: number,
      rowNum: number,
      title: string,
    ): string =>
      `Modification ${frPosition(i, n)}\u00a0: Ligne ${frCount(rowNum)}, ${title}, supprimée.`,
    rowMovedAnnouncement: (
      i: number,
      n: number,
      rowNum: number,
      title: string,
      fromNum: number,
    ): string =>
      `Modification ${frPosition(i, n)}\u00a0: Ligne ${frCount(rowNum)}, ${title}, déplacée depuis ${frCount(fromNum)}.`,
  },
);
