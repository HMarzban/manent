// French UI words for Comments, Suggestions, To review, Close safeguard and Sync centre.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  deFr,
  frCount,
  frJoin,
  frPlural,
  frPluralForm,
  frPosition,
  frQuote,
} from "./grammar.ts";

const inScene = (scene: string | null, text: string): string =>
  scene === null ? text : `${scene} · ${text}`;

export const FR_COMMENTS: UiWordTables["comments"] = Object.freeze({
  tab: "Commentaires",
  commentLabel: "Commentaire",
  commentOnSceneCommand: "Commenter cette scène",
  commentOnScriptCommand: "Commenter le script",
  addressed: "Pris en compte",
  declined: "Non retenu",
  writersOnly: "Auteurs uniquement",
  composerPlaceholder: "Commentaire — tapez @ pour mentionner quelqu’un",
  replyPlaceholder: "Réponse — tapez @ pour mentionner quelqu’un",
  reply: "Répondre",
  resolve: "Résoudre",
  reason: "Motif",
  reasonPlaceholder: "Motif — ce qui a changé, ou pourquoi non",
  needsSelection: "Un commentaire nécessite une sélection.",
  resolvedMessage: (
    authorFirst: string | null,
    outcome: "addressed" | "declined" | null,
  ): string => {
    const target =
      authorFirst === null
        ? "Votre commentaire"
        : `Le commentaire ${deFr(authorFirst)}`;
    if (outcome === "addressed")
      return `${target} a été marqué pris en compte.`;
    if (outcome === "declined") return `${target} a été marqué non retenu.`;
    return `${target} a été résolu.`;
  },
  reopenedMessage: (authorFirst: string | null): string =>
    authorFirst === null
      ? "Votre commentaire a été rouvert."
      : `Le commentaire ${deFr(authorFirst)} a été rouvert.`,
  undo: "Annuler",
  reopen: "Rouvrir",
  resolvedLine: (
    outcome: "addressed" | "declined" | null,
    fullName: string,
    dayTime: string,
  ): string => {
    const verb =
      outcome === "addressed"
        ? "Pris en compte"
        : outcome === "declined"
          ? "Non retenu"
          : "Résolu";
    return `${verb} par ${fullName} · ${dayTime}`;
  },
  pagePlace: (page: string): string => `p.\u00a0${page}`,
  scenePlace: (scene: string): string => `Sc.\u00a0${scene}`,
  wholeScript: "Tout le script",
  noMatches: "Aucun résultat",
  peopleOffline: "Les personnes à mentionner apparaissent une fois en ligne.",
  mention: (fullName: string): string => `@${fullName}`,
  flaggedForYou: (byFirst: string): string =>
    `Signalé pour vous par ${byFirst}`,
  flaggedForOther: (forFirst: string, byFirst: string): string =>
    `Signalé pour ${forFirst} par ${byFirst}`,
  noteLabel: "Note d’auteur",
  notePlaceholder: "Note d’auteur — visible uniquement par les auteurs",
  filterOpen: "Ouverts",
  filterMine: "Pour moi",
  filterAll: "Tous",
  filterResolved: "Résolus",
  filterWithCount: (label: string, count: number): string =>
    count > 0 ? `${label} (${frCount(count)})` : label,
  showOpen: "Afficher les ouverts",
  emptyMine: "Aucun commentaire ne vous est encore adressé.",
  emptyRoundOpen: "Tous les commentaires de cette passe sont résolus.",
  emptyRoundResolved: "Aucun commentaire résolu dans cette passe.",
  emptyRoundAll: "Aucun commentaire dans cette passe pour l’instant.",
  earlierReplies: (count: number): string =>
    frPluralForm(
      count,
      (c) => `Afficher ${c} réponse précédente`,
      (c) => `Afficher ${c} réponses précédentes`,
    ),
  roundProgress: (resolved: number, total: number): string =>
    frPluralForm(
      resolved,
      (c) => `${c} sur ${frCount(total)} résolu`,
      (c) => `${c} sur ${frCount(total)} résolus`,
    ),
  roundOpenCount: (open: number, total: number): string =>
    `${frCount(open)}/${frCount(total)}`,
  loadingComments: "Ouverture des commentaires…",
  loadingPeople: "Ouverture des personnes…",
  roundTitle: (name: string, dayDate: string): string => `${name} · ${dayDate}`,
  rename: "Renommer",
  roundNameField: "Nom de la passe",
  roundRenamedMessage: (name: string): string =>
    `Passe renommée en ${frQuote(name)}.`,
  emptyMac:
    "Sélectionnez du texte et appuyez sur ⌘⌥M. Tapez [[ pour une note d’auteur visible uniquement par les auteurs.",
  emptyOther:
    "Sélectionnez du texte et choisissez Commentaire. Tapez [[ pour une note d’auteur visible uniquement par les auteurs.",
  emptyVarietyMac:
    "Sélectionnez du texte et appuyez sur ⌘⌥M. Appuyez sur ⌘⌥N pour une note d’auteur visible uniquement par les auteurs.",
  emptyVarietyOther:
    "Sélectionnez du texte et choisissez Commentaire, ou Note d’auteur pour une note réservée aux auteurs.",
  sceneOpen: (n: number): string =>
    frPluralForm(
      n,
      (c) => `${c} ouvert`,
      (c) => `${c} ouverts`,
    ),
  sceneOpenLabel: "ouverts",
  textRemoved: "Texte supprimé",
  gutterLabel: (comments: number, notes = 0): string => {
    const commentPart =
      comments === 0 ? null : frPlural(comments, "commentaire", "commentaires");
    const notePart =
      notes === 0 ? null : frPlural(notes, "note d’auteur", "notes d’auteur");
    if (commentPart !== null && notePart !== null)
      return `${commentPart}, ${notePart}`;
    return commentPart ?? notePart ?? "0 commentaire";
  },
  positionOf: (current: number, total: number): string =>
    frPosition(current, total),
  blockAnnotations: "Commentaires et notes d’auteur sur cette ligne",
  blockItemLabel: (
    kind: "comment" | "note",
    indexInKind: number,
    countOfKind: number,
  ): string => {
    const noun = kind === "note" ? "Note d’auteur" : "Commentaire";
    return countOfKind > 1 ? `${noun} ${frCount(indexInKind + 1)}` : noun;
  },
  previous: "Précédent",
  next: "Suivant",
  metaLine: (dayTime: string, place: string | null): string =>
    place === null ? dayTime : `${dayTime} · ${place}`,
  authorMeta: (name: string, dayTime: string): string => `${name} · ${dayTime}`,
  loadProblem:
    "Impossible de charger les commentaires. Affichage de ce qui est sur cet appareil.",
});

export const FR_SUGGESTIONS: UiWordTables["suggestions"] = Object.freeze({
  useThis: "Adopter",
  keepAsItWas: "Conserver tel quel",
  beforeLabel: "Avant",
  suggestedLabel: "Proposé",
  undo: "Annuler",
  suggested: (scene: string | null, name: string | null): string =>
    inScene(
      scene,
      name === null ? "Vous avez proposé ceci" : `${name} a proposé ceci`,
    ),
  used: (name: string, scene: string | null): string =>
    scene === null
      ? `Proposition ${deFr(name)} adoptée.`
      : `Proposition ${deFr(name)} adoptée dans ${scene}.`,
  kept: (scene: string | null): string =>
    scene === null ? "Conservé tel quel." : `${scene} conservée telle quelle.`,
});

export const FR_REVIEW: UiWordTables["review"] = Object.freeze({
  heading: "À revoir",
  keepAsMerged: "Conserver la fusion",
  useMine: "Garder ma version",
  useNamed: (names: readonly string[]): string =>
    `Garder celle ${deFr(frJoin(names))}`,
  useOther: "Garder l’autre formulation",
  scene: (n: string): string => `Sc.\u00a0${n}`,
  bothChanged: (scene: string | null, name: string): string =>
    inScene(scene, `vous et ${name} avez modifié ce passage`),
  severalChanged: (scene: string | null, names: readonly string[]): string =>
    inScene(scene, `vous et ${frJoin(names)} avez modifié ce passage`),
  unknownChanged: (scene: string | null): string =>
    inScene(scene, "modifié ici et ailleurs"),
  recoveredRow: (scene: string | null): string =>
    inScene(scene, "Texte récupéré sur cet appareil"),
  marginBar: "À revoir",
  mineLabel: "Votre version",
  theirsLabel: (names: readonly string[]): string =>
    names.length > 0 && names.length < 3
      ? `Version ${deFr(frJoin(names))}`
      : "Autre formulation",
  recoveredLabel: "Récupéré",
});

export const FR_CLOSE: UiWordTables["close"] = Object.freeze({
  title: "Exporter une copie avant de fermer\u202f?",
  body: (time: string): string =>
    `Manent ne peut pas enregistrer sur cet appareil\u202f; les modifications depuis ${time} n’existent que dans cette fenêtre.`,
  closeWithout: "Fermer sans exporter",
  exportCopy: "Exporter une copie",
});

export const FR_SYNC_CENTRE: UiWordTables["syncCentre"] = Object.freeze({
  title: "Centre de synchronisation",
  empty: "Tout est enregistré sur le serveur.",
  neverSynced: (desktop: boolean): string =>
    desktop
      ? "Ce script n’existe que sur cet appareil\u202f: il n’est pas sauvegardé ailleurs et ne peut être ouvert nulle part ailleurs. Connectez-vous pour le synchroniser."
      : "Ce script n’existe que dans ce navigateur\u202f: il n’est pas sauvegardé ailleurs et ne peut être ouvert nulle part ailleurs. Connectez-vous pour le synchroniser.",
  signIn: "Se connecter pour synchroniser",
  signInExpired:
    "Reconnectez-vous pour synchroniser vos modifications sur cet appareil.",
  serverOld:
    "Le serveur exécute une version plus ancienne de Manent que cette application. Vos modifications sont enregistrées ici et seront synchronisées dès sa mise à jour.",
  unreachable:
    "Vos modifications sont enregistrées ici et seront synchronisées dès que Manent sera joignable.",
  appOld:
    "Cette application est plus ancienne que celle acceptée par le serveur. Vos modifications sont enregistrées ici et seront synchronisées après mise à jour de Manent.",
  toReview: (n: number): string => `${frCount(n)} à revoir`,
  review: "Revoir",
  waitingInScene: (scene: string, n: number): string =>
    `Sc.\u00a0${scene} · ${frCount(n)} en attente`,
  exportCopy: "Exporter une copie",
});

export const FR_STATUS: UiWordTables["status"] = Object.freeze({
  viewOnly: "Lecture seule",
  readOnlyTooOld: "Lecture seule — mettez Manent à jour pour modifier",
  cantSaveOffline:
    "Impossible d’enregistrer sur cet appareil — exportez une copie",
  notSavedOnDevice: "Non enregistré sur cet appareil",
  saving: "Enregistrement…",
  saved: "Enregistré",
  onThisDeviceOnly: "Sur cet appareil uniquement",
  onlyInThisBrowser: "Dans ce navigateur uniquement — sans sauvegarde externe",
  accessRemoved: "Accès retiré",
  accessRemovedNotSent: (n: number): string =>
    frPluralForm(
      n,
      (c) => `Accès retiré, ${c} non envoyé`,
      (c) => `Accès retiré, ${c} non envoyés`,
    ),
  deleted: "Supprimé",
  deletedNotSent: (n: number): string =>
    frPluralForm(
      n,
      (c) => `Supprimé, ${c} non envoyé`,
      (c) => `Supprimé, ${c} non envoyés`,
    ),
  offline: "Hors ligne",
  offlineSinceDate: (date: string): string => `Hors ligne depuis le ${date}`,
  offlineSinceDayTime: (day: string, time: string): string =>
    `Hors ligne depuis ${day} ${time}`,
  signInToSync: "Se connecter pour synchroniser",
  cantReachManent: "Manent injoignable",
  serverOutOfDate: "Serveur obsolète",
  updateToSync: "Mettre Manent à jour pour synchroniser",
  syncing: "Synchronisation…",
  synced: "Synchronisé",
  withWaiting: (head: string, n: number): string =>
    `${head}, ${frCount(n)} en attente`,
  syncedToReview: (n: number): string => `Synchronisé, ${frCount(n)} à revoir`,
});
