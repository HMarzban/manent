// French UI words for the Demo bar and interactive Tour panel.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  deFr,
  frCount,
  frPlural,
  frPluralForm,
  frPosition,
} from "./grammar.ts";
import { FR_LIBRARY } from "./library.ts";

const frDecimal = (n: number): string => n.toFixed(1).replace(".", ",");

export const FR_DEMO: UiWordTables["demo"] = Object.freeze({
  demo: "Démo",
  person: (name: string): string => `Personne\u00a0: ${name}`,
  connection: "Connexion",
  online: "En ligne",
  offline: "Hors ligne",
  slow: "Lente",
  addWriters: "Ajouter des auteurs",
  writersChoice: "Auteurs écrivant dans d’autres scènes",
  writersHereChoice: "Auteurs écrivant dans cette scène",
  writersOtherScenes: "Autres scènes",
  writersThisScene: "Cette scène",
  writersWhereLabel: "Où écrivent les auteurs",
  stopWriters: "Arrêter les auteurs",
  writersTyping: (n: number): string =>
    frPluralForm(
      n,
      (c) => `${c} auteur en train d’écrire`,
      (c) => `${c} auteurs en train d’écrire`,
    ),
  writersShort: (count: number, asked: number): string =>
    `${frCount(count)} sur ${frCount(asked)} auteurs en train d’écrire — chacun a besoin de sa propre scène`,
  needsScript: "nécessite un script ouvert",
  needsConnection: "nécessite une connexion",
  needsServer: "nécessite le serveur actif",
  needsEdit: "nécessite l’accès en modification",
  needsSyncedScript: "nécessite un script synchronisé",
  stopServer: "Arrêter le serveur",
  startServer: "Démarrer le serveur",
  serverStopped: "Serveur arrêté. Démarrez-le avant de recharger cet onglet.",
  serverStarting: "Démarrage du serveur…",
  serverFailed: "Impossible de démarrer le serveur. Consultez le terminal.",
  demoUnreachable: "La démo n’est pas lancée. Exécutez à nouveau make demo.",
  stopServerHint:
    "Arrête immédiatement le serveur. Rien de synchronisé n’est perdu, et chaque fenêtre se reconnecte d’elle-même.",
  timings: "Mesures",
  timingsHint:
    "Temps de frappe, de pagination et de synchronisation de cette fenêtre, mesurés en direct.",
  timingRows: [
    "Frappe à l’image",
    "Temps de pagination",
    "Aller-retour synchro",
    "Taille du document",
  ],
  stats: (p50: number, p95: number, n: number): string =>
    `p50 ${frDecimal(p50)}\u00a0ms · p95 ${frDecimal(p95)}\u00a0ms · ${frPlural(n, "échantillon", "échantillons")}`,
  bytes: (kb: number): string =>
    `${kb < 10 ? frDecimal(kb) : frCount(Math.round(kb))}\u00a0ko`,
  nothingMeasured: "—",
  reset: "Réinitialiser",
  resetHint:
    "Chaque espace retrouve son état initial, pour toutes les personnes utilisant cette démo.",
  resetTitle: "Réinitialiser la démo\u202f?",
  resetAction: "Réinitialiser la démo",
  resetting: "Réinitialisation de la démo…",
  resettingBody:
    "Chaque espace retrouve son état initial. Cet onglet se rechargera dès que la démo sera prête.",
  resetBody:
    "Chaque espace retrouve son état initial pour toutes les personnes utilisant cette démo. Les modifications effectuées depuis le départ ne sont pas conservées. Chaque navigateur et l’application de bureau effacent leur copie à la prochaine connexion.",
  seedingFailed:
    "Impossible de préparer l’espace. Réinitialisez la démo pour réessayer.",
  chooseStageHint:
    "Choisissez une personne pour commencer — ouvrez un second onglet à tout moment pour voir les modifications fusionner en direct.",
  chooseStageHintDesktop:
    "Choisissez une personne pour commencer — fonctionne hors ligne sur cet appareil et se synchronise au retour en ligne.",
  proofLab: "Commandes de démo",
  proofLabSubtitle: "Chaque commande est classée selon sa portée.",
  scopeWindow: "01 · Cette fenêtre",
  scopeWindowHint: "Cet onglet uniquement",
  scopeScript: "02 · Ce script",
  scopeScriptHint: "Ce script uniquement",
  scopeAll: "03 · Toutes les fenêtres",
  scopeAllHint: "Partagé",
  switchDesk: "Changer de personne",
  allPeople: "Toutes les personnes de la démo…",
  openSecondWindowHint:
    "Observez les curseurs en direct et la fusion des modifications côte à côte.",
  popupBlocked:
    "Autorisez les fenêtres surgissantes pour ouvrir une seconde fenêtre, ou ouvrez un nouvel onglet.",
  live: "En direct",
  localLabel: "sur cet appareil",
  reconnect: "Passer en ligne",
  backToNormal: "Normal",
  connectionHeading: "Connexion de cette fenêtre",
  offlineBanner: "Hors ligne — modifications enregistrées sur cet appareil",
  slowBanner: "Connexion lente — la frappe reste fluide sur cet appareil",
  speedHeading: "Mesures en direct",
  speedBudget: "Budget par image\u00a0: 16,6\u00a0ms",
  speedNote:
    "La frappe et la pagination restent sur cet appareil — elles ne dépendent jamais du serveur ni du réseau.",
  pausedOffline: "En pause hors ligne",
  pausedServer: "En pause tant que le serveur est arrêté",
  openScriptPrompt: "Ouvrir un script",
  hideDemoBar: "Masquer la barre de démo",
  showDemoBar: "Afficher la barre de démo",
  writersRefused: "Impossible de modifier les auteurs de démo pour l’instant.",
  serverRefused: "Impossible de joindre la démo pour l’instant.",
  resetRefused: "Impossible de joindre la démo pour la réinitialiser.",
  resettingAction: "Réinitialisation…",
  allWindowsNote:
    "S’applique à toutes les fenêtres ouvertes et à l’application de bureau.",
  serverLive: "Serveur actif",
  serverPaused: "Serveur arrêté",
  stop: "Arrêter",
  msShort: (ms: number): string => `${frDecimal(ms)}\u00a0ms`,
  trackProgress: (done: number, total: number): string =>
    frPluralForm(
      done,
      (c) => `${c} sur ${frCount(total)} vérifié`,
      (c) => `${c} sur ${frCount(total)} vérifiés`,
    ),
  trackOverviewTitle: "L’essentiel",
  trackOverviewBody:
    "Pages telles qu’elles s’impriment, auteurs en direct, vues de salle, écriture hors ligne, pages verrouillées et conducteurs en direct.",
  trackScreenwriterTitle: "Écriture et exportation",
  trackScreenwriterBody:
    "Pages telles qu’elles s’impriment, séquenciers, renommage de personnage et exportation PDF.",
  trackShowrunnerTitle: "Showrunner et salle",
  trackShowrunnerBody:
    "Le tableau, les curseurs en direct, les commentaires et la fenêtre de salle.",
  trackCoordinatorTitle: "Production et verrous",
  trackCoordinatorBody:
    "Verrouillez les numéros de page, modifiez une page verrouillée, diffusez des pages bleues et exportez les pages de tournage.",
  trackBroadcastTitle: "Diffusion et journal",
  trackBroadcastBody:
    "Minutage d’émission en direct, affichage prompteur, envoi de sujets et pilotage du prompteur.",
  trackGameTitle: "Jeu et Ink",
  trackGameBody:
    "Éléments de script de jeu, répliques de jeu et histoire Ink en direct à côté de votre script.",
  trackResilienceTitle: "Hors ligne et longs scripts",
  trackResilienceBody:
    "Relecture hors ligne, arrêts serveur, vingt auteurs simultanés et long manuscrit.",
  openInNewTab: "Ouvrir dans un nouvel onglet",
  continueTrack: (title: string): string => `Suite dans ${title}`,
});

export const FR_TOUR: UiWordTables["tour"] = Object.freeze({
  setItUp: "Préparer",
  setItUpAgain: "Préparer à nouveau",
  whatToCheck: "À vérifier",
  nowPerson: (name: string): string =>
    `Cet onglet incarne maintenant ${name}, la personne concernée par cette étape de la visite.`,
  setupFailed: "Impossible de préparer cette étape.",
  setupUnreachable:
    "Impossible de joindre Manent. Démarrez le serveur, puis préparez à nouveau.",
  setupUsed:
    "Cette étape a déjà été exécutée dans cette démo. Réinitialisez la démo pour la recommencer.",
  setupPopupBlocked:
    "Votre navigateur a bloqué la seconde fenêtre. Autorisez les fenêtres surgissantes pour cette adresse, puis préparez à nouveau.",
  setupSeeding: (workspace: string, done: number, total: number): string =>
    `${FR_LIBRARY.gettingReady(workspace, done, total)} Ceci s’ouvrira dès que ce sera prêt.`,
  setupSeedingFailed: (workspace: string): string =>
    `Impossible de préparer ${workspace}. Réinitialisez la démo pour réessayer.`,
  desktopOnly:
    "Cette étape nécessite l’application de bureau. Lancez make desktop, puis ouvrez-y la visite.",
  progressLabel: "Avancement de la visite",
  progress: (ticked: number, total: number): string =>
    total > 0 && ticked === total
      ? `Tous les ${frCount(total)} validés`
      : frPluralForm(
          ticked,
          (c) => `${c} sur ${frCount(total)} validé`,
          (c) => `${c} sur ${frCount(total)} validés`,
        ),
  filterLabel: "Afficher",
  filterAll: "Tout",
  filterHighlights: "L’essentiel",
  filterRemaining: "À essayer",
  inProgress: "En cours",
  continueAction: "Continuer",
  allParts: "Toutes les étapes",
  previous: "Précédent",
  next: "Suivant",
  markTicked: "Marquer validé",
  markTickedAndNext: "Valider et suivant",
  ticked: "Validé",
  windows: (count: number): string => frPlural(count, "fenêtre", "fenêtres"),
  desktopApp: "Application de bureau",
  ofSteps: (at: number, total: number): string => frPosition(at, total),
  tabBecomes: (name: string): string => `Cet onglet devient ${name}`,
  opensWindow: (name: string): string => `Ouvre ${name} dans une autre fenêtre`,
  tabAndWindow: (name: string, other: string): string =>
    `Cet onglet devient ${name}, et ${other} s’ouvre dans une autre fenêtre`,
  inWindow: (name: string): string => `Dans la fenêtre ${deFr(name)}`,
  openTour: "Ouvrir la visite",
  closeFloating: "Fermer",
  allTickedTitle: "Plus rien à essayer",
  allTickedBody: "Vous avez validé toutes les étapes de la visite.",
  showAll: "Tout afficher",
});
