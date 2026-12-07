// French UI words for Prompter send, remote Prompter control, desktop Prompter files and Prompter window.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { frPluralForm } from "./grammar.ts";

export const FR_PROMPTER: UiWordTables["prompter"] = Object.freeze({
  send: "Envoyer",
  sendRowLabel: (title: string): string => `Envoyer au prompteur, ${title}`,
  sendToPrompter: "Envoyer au prompteur",
  sendPrevious: "Envoyer la précédente",
  tryAgain: "Réessayer",
  waitingChanges: (count: number): string =>
    frPluralForm(
      count,
      (c) =>
        `Envoyer au prompteur nécessite d’abord la synchronisation de ${c} modification en attente sur cet appareil.`,
      (c) =>
        `Envoyer au prompteur nécessite d’abord la synchronisation des ${c} modifications en attente sur cet appareil.`,
    ),
  onPrompter: "Au prompteur",
  changed: "Modifié — pas au prompteur",
  offline: "Hors ligne — envoi suspendu",
  noScript: "—",
  sent: (title: string, time: string): string =>
    `${title} au prompteur à ${time}`,
  sentPrevious: (title: string, time: string, firstSentTime: string): string =>
    `${title} au prompteur à ${time}, tel qu’envoyé à ${firstSentTime}`,
  refusedForbidden: (title: string): string =>
    `Impossible d’envoyer ${title} au prompteur\u00a0: votre accès à ce conducteur n’inclut plus l’envoi au prompteur. Demandez à son propriétaire.`,
  refusedNotInRundown: (title: string): string =>
    `Impossible d’envoyer ${title} au prompteur\u00a0: sa ligne ne fait plus partie de ce conducteur.`,
  refusedNoScript: (title: string): string =>
    `Impossible d’envoyer ${title} au prompteur\u00a0: sa ligne n’a pas de script.`,
  refusedNoPrevious: (title: string): string =>
    `Impossible d’envoyer la version précédente de ${title}\u00a0: rien n’avait été envoyé avant.`,
  refusedDeleted: (title: string): string =>
    `Impossible d’envoyer ${title} au prompteur\u00a0: le conducteur a été supprimé.`,
  refusedOffline: (title: string): string =>
    `Impossible d’envoyer ${title} au prompteur\u00a0: cet appareil est hors ligne. Envoyez-le à nouveau une fois la connexion rétablie.`,
  refusedOther: (title: string): string =>
    `Impossible d’envoyer ${title} au prompteur.`,
});

export const FR_PROMPTER_CONTROL: UiWordTables["prompterControl"] =
  Object.freeze({
    takeControl: "Prendre le contrôle",
    takingControl: "Prise de contrôle…",
    stopControlling: "Relâcher le contrôle",
    takeOver: "Prendre la main",
    controlPrompter: "Piloter le prompteur",
    prompterReady: "Prompteur prêt",
    controlsPrompter: (name: string): string => `${name} pilote le prompteur`,
    alreadyControlsPrompter: (name: string): string =>
      `${name} pilote déjà le prompteur.`,
    play: "Démarrer",
    pause: "Pause",
    scrollRate: "Vitesse de défilement",
    slow: "Lent",
    normal: "Normal",
    fast: "Rapide",
    backLine: "Reculer d’une ligne",
    forwardLine: "Avancer d’une ligne",
    jumpHere: "Sauter ici au prompteur",
    jumpHereUnavailable:
      "Sauter ici au prompteur — cette ligne n’a rien sur le prompteur",
    follow: "Suivre",
    freeScroll: "Défilement libre",
    feedLostPaused: (time: string): string =>
      `Flux interrompu à ${time} — défilement en pause`,
    offlinePaused: "Hors ligne — défilement en pause",
    linesPerSecond: (n: number): string => `${n}\u00a0l/s`,
    playingAt: (n: number): string => `En lecture · ${n}\u00a0l/s`,
    paused: "En pause",
    decreaseSpeed: "Ralentir le défilement",
    increaseSpeed: "Accélérer le défilement",
    onAirPlaying: "En défilement",
  });

export const FR_PROMPTER_FILES: UiWordTables["prompterFiles"] = Object.freeze({
  command: "Fichiers prompteur…",
  title: (title: string): string =>
    `Écrire les fichiers prompteur pour ${title}\u202f?`,
  body: "Manent écrit une liste des lignes de ce conducteur et un fichier texte pour chaque sujet envoyé au prompteur, puis met à jour chaque fichier à chaque nouvel envoi. Les autres fichiers présents ne sont pas touchés. L’écriture s’arrête lorsque vous choisissez Arrêter ou quittez Manent.",
  encodingLabel: "Encodage",
  utf8: "UTF-8",
  windows1252: "Windows-1252",
  windows1252Help:
    "Pour les logiciels de prompteur qui ne lisent pas l’UTF-8. Tout caractère absent de Windows-1252 est remplacé par «\u00a0?\u00a0».",
  utf8Bom: "UTF-8 avec BOM",
  utf8BomHelp:
    "Pour les logiciels de prompteur Windows qui exigent un BOM pour lire l’arabe et d’autres écritures de droite à gauche en UTF-8.",
  windows1256: "Windows-1256",
  windows1256Help:
    "Pour les anciens logiciels de prompteur arabes qui ne lisent pas l’UTF-8. Tout caractère absent de Windows-1256 est remplacé par «\u00a0?\u00a0».",
  placeLabel: "Écrire dans",
  choose: "Choisir…",
  chooseLabel: "Choisir où écrire les fichiers prompteur",
  action: "Écrire les fichiers prompteur",
  writingAction: "Écriture des fichiers prompteur…",
  emptyPlaceReason: "nécessite un dossier de destination",
  refusedBusy:
    "Impossible d’écrire les fichiers prompteur\u00a0: cette application en écrit déjà pour un autre conducteur. Arrêtez d’abord celui-ci depuis sa barre d’état.",
  refusedUnreachable:
    "Impossible d’écrire les fichiers prompteur\u00a0: cette application n’est pas synchronisée avec le serveur. Connectez-vous puis réessayez.",
  refusedOther: "Impossible d’écrire les fichiers prompteur. Réessayez.",
  stoppedMessage: (path: string): string =>
    `Écriture des fichiers prompteur arrêtée. Les fichiers restent dans ${path}.`,
  replacedMessage: (count: number, encodingLabel: string): string =>
    frPluralForm(
      count,
      (c) =>
        `${c} caractère écrit comme «\u00a0?\u00a0» car ${encodingLabel} ne peut pas le coder.`,
      (c) =>
        `${c} caractères écrits comme «\u00a0?\u00a0» car ${encodingLabel} ne peut pas les coder.`,
    ),
  unwritableMessage: (path: string): string =>
    `Écriture des fichiers prompteur arrêtée\u00a0: Manent n’a pas pu écrire dans ${path}.`,
});

export const FR_PROMPTER_WINDOW: UiWordTables["prompterWindow"] = Object.freeze(
  {
    live: "En direct",
    feedLost: (time: string): string =>
      `Flux interrompu à ${time} — affichage du dernier reçu`,
    feedLostNothing: "Flux interrompu — rien reçu pour l’instant",
    nothingSent: "Rien n’a encore été envoyé",
    nothingSentDetail:
      "Envoyez un sujet depuis le conducteur pour l’afficher ici.",
    backToRundown: "Retour au conducteur",
    prompterLive: "Présenter au prompteur · En direct",
    prompterControlling: "Présenter au prompteur · Aux commandes",
    prompterChanged: (n: number): string =>
      `Présenter au prompteur · ${frPluralForm(
        n,
        (c) => `${c} modifié`,
        (c) => `${c} modifiés`,
      )}`,
    prompterWithStatus: (status: string): string =>
      `Présenter au prompteur · ${status}`,
    linkRefused: "Lien refusé",
    linkRefusedDetail:
      "Ce lien de prompteur nécessite l’accès au conducteur. Demandez à son propriétaire de le partager avec vous.",
    opening: "Ouverture…",
    textSize: "Taille du texte",
    textSizeValue: (px: number): string => `${px}\u00a0px`,
    smallerText: "Texte plus petit",
    largerText: "Texte plus grand",
    dark: "Sombre",
    mirror: "Miroir",
    smallerUnavailable: "Texte plus petit — indisponible à 32\u00a0px",
    largerUnavailable: "Texte plus grand — indisponible à 80\u00a0px",
    barLabel: "Fenêtre du prompteur",
    readingAreaLabel: "Texte du prompteur",
    windowTitle: (show: string, date: string): string =>
      `Prompteur · ${show} · ${date}`,
    windowTitleSingle: (title: string): string => `Prompteur · ${title}`,
    popupBlocked:
      "Impossible d’ouvrir la fenêtre du prompteur\u00a0: le navigateur l’a bloquée. Autorisez les fenêtres surgissantes pour Manent, puis réessayez.",
  },
);
