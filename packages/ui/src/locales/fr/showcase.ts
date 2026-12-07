// French UI words for the unified 11-chapter live Demo Tour rail, chooser CTA, popovers and banners.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { frCount, frPluralForm, frPosition } from "./grammar.ts";

const SHOWCASE_CHAPTERS = Object.freeze({
  "showcase-true-pages": Object.freeze({
    title: "Pages telles qu’elles s’impriment",
    caption:
      "Regardez Sam écrire la scène 14 tandis que sauts de page et en-têtes se mettent à jour en direct.",
  }),
  "showcase-organise-studio": Object.freeze({
    title: "Organisez votre studio",
    caption:
      "Classez vos dossiers, recherchez dans vos projets et parcourez Favoris, Brouillons privés et Corbeille.",
  }),
  "showcase-writers-room": Object.freeze({
    title: "Salle d’écriture, en direct",
    caption:
      "Voyez curseurs en direct, variantes proposées et commentaires de salle évoluer sur une même page.",
  }),
  "showcase-series-board": Object.freeze({
    title: "Tableau de série et séquenciers",
    caption:
      "Filtrez une intrigue de saison, consultez les scènes liées et ajoutez un nouveau temps fort.",
  }),
  "showcase-locked-pages": Object.freeze({
    title: "Verrous de page et révisions",
    caption:
      "Regardez Priya réviser la page verrouillée 18 tandis que les nouvelles lignes passent en 18A.",
  }),
  "showcase-history-diffs": Object.freeze({
    title: "Historique et différences",
    caption:
      "Comparez deux brouillons côte à côte et retrouvez qui a écrit chaque ligne modifiée.",
  }),
  "showcase-book-studio": Object.freeze({
    title: "Studio d’édition de livres",
    caption:
      "Changez de format de livre, examinez les doubles pages et accédez aux notes de bas de page.",
  }),
  "showcase-broadcast-prompter": Object.freeze({
    title: "Diffusion et prompteur en direct",
    caption:
      "Ajustez un sujet du conducteur, envoyez un texte révisé et regardez le prompteur défiler.",
  }),
  "showcase-game-ink": Object.freeze({
    title: "Script de jeu et Ink en direct",
    caption:
      "Jouez des choix à embranchements à côté du script et voyez Ink recompiler en direct.",
  }),
  "showcase-offline-scale": Object.freeze({
    title: "Hors ligne et longs manuscrits",
    caption:
      "Passez hors ligne dans un long manuscrit, continuez à écrire et fusionnez à la reconnexion.",
  }),
  "showcase-commands-themes": Object.freeze({
    title: "Commandes et 24 thèmes",
    caption:
      "Essayez les thèmes du studio et les commandes sans déplacer un seul saut de ligne.",
  }),
});

const SHOWCASE_CAPTIONS: Readonly<Record<string, string>> = Object.freeze({
  "showcase-true-pages:intro": SHOWCASE_CHAPTERS["showcase-true-pages"].caption,
  "truePages.typing": "Sam écrit…",
  "truePages.autocomplete": "Saisie semi-automatique\u00a0: LILY",
  "truePages.cards": "Scènes\u00a0: Fiches",

  "showcase-organise-studio:intro":
    SHOWCASE_CHAPTERS["showcase-organise-studio"].caption,
  "organise.folders": "Dossiers imbriqués\u00a0: Fiction › Longs métrages",
  "organise.moved": "The Lamp Room déplacé vers Longs métrages",
  "organise.favourites": "Favoris dans tous vos projets et scripts",
  "organise.private": "Brouillons privés gardés sur votre bureau",
  "organise.search": "Recherche dans l’espace\u00a0: Harbour",
  "organise.trash": "Corbeille · récupérable pendant 30 jours",

  "showcase-writers-room:intro":
    SHOWCASE_CHAPTERS["showcase-writers-room"].caption,
  "writersRoom.writers": "5 auteurs en train d’écrire",
  "writersRoom.alternates": "Essai de la proposition de Sam",
  "writersRoom.comment": "Commentaire résolu",
  "writersRoom.caret": "Collaborateur en direct dans la scène 6",

  "showcase-series-board:intro":
    SHOWCASE_CHAPTERS["showcase-series-board"].caption,
  "seriesBoard.filter": "Filtré\u00a0: C — Finn",
  "seriesBoard.peek": "Lecture de 204 · sc.\u00a011",
  "seriesBoard.card": "Fiche ajoutée\u00a0: C — Finn · 205",
  "seriesBoard.outline": "Ouverture du séquencier 206 · The Bar",

  "showcase-locked-pages:intro":
    SHOWCASE_CHAPTERS["showcase-locked-pages"].caption,
  "lockedPages.lock": "p.\u00a018 verrouillée",
  "lockedPages.revising": "Priya révise…",
  "lockedPages.overflow": "Débordement en 18A · Rose",
  "lockedPages.preflight": "Diffuser Rose · vérifications préalables",

  "showcase-history-diffs:intro":
    SHOWCASE_CHAPTERS["showcase-history-diffs"].caption,
  "historyDiffs.baseline": "Depuis\u00a0: Version de tournage",
  "historyDiffs.sideBySide": "Côte à côte",
  "historyDiffs.author": "Filtré\u00a0: Sam Okafor",

  "showcase-book-studio:intro":
    SHOWCASE_CHAPTERS["showcase-book-studio"].caption,
  "bookStudio.engine": "Mise en page livre · Moteur 3",
  "bookStudio.trim": "Format\u00a0: 6×9″",
  "bookStudio.footnotes": "Note de bas de page [2] · Capitaine Mara Kerr",
  "bookStudio.spread": "Affichage\u00a0: Double page",

  "showcase-broadcast-prompter:intro":
    SHOWCASE_CHAPTERS["showcase-broadcast-prompter"].caption,
  "broadcast.timing": "Durée +0:15",
  "broadcast.sent": "07 au prompteur",
  "broadcast.control": "Opérateur prompteur actif",
  "broadcast.prompter": "Prompteur · défilement en direct",

  "showcase-game-ink:intro": SHOWCASE_CHAPTERS["showcase-game-ink"].caption,
  "gameInk.gameChoice": "Drapeau\u00a0: finn_found",
  "gameInk.inkChoice": "Choix · trust = 1",
  "gameInk.recompile": "À jour",
  "gameInk.knots": "Séquencier des nœuds",

  "showcase-offline-scale:intro":
    SHOWCASE_CHAPTERS["showcase-offline-scale"].caption,
  "offlineScale.offline": "Hors ligne · sur cet appareil",
  "offlineScale.timings": "Enregistré · 1 en attente",
  "offlineScale.synced": "Reconnecté · synchronisé",

  "showcase-commands-themes:intro":
    SHOWCASE_CHAPTERS["showcase-commands-themes"].caption,
  "commandsThemes.palette": "Commandes · Thème de l’app",
  "commandsThemes.themes": "Thème\u00a0: Pleine toile",
  "commandsThemes.dark": "Sauts de page inchangés",
  "commandsThemes.gem": "Vitrine de collection",
  "commandsThemes.finale":
    "Visite terminée — continuez d’écrire ici, Recommencez ou ouvrez un espace vierge.",
});

export const FR_SHOWCASE: UiWordTables["showcase"] = Object.freeze({
  startLiveTour: "Lancer la visite en direct",
  startLiveTourLabel: (total: number): string =>
    `Lancer la visite en direct en ${frCount(total)} chapitres`,
  startLiveTourSubtitle:
    "Découvrez écriture en direct, dossiers de studio, salle collaborative, mises en page, diffusion, Ink et 24 thèmes.",
  idlePill: (total: number): string => `Visite · 0/${frCount(total)}`,
  startTour: "Lancer la visite",
  startTourLabel: "Lancer la visite en direct au chapitre 1",
  chooseChapter: "Choisir un chapitre",
  chooseChapterOf: (n: number, total: number): string =>
    `Choisir un chapitre (${frPosition(n, total)})`,
  chapterPill: (index: number, total: number, title: string): string =>
    `${String(index + 1).padStart(2, "0")}/${String(total).padStart(2, "0")} · ${title}`,
  prev: "Préc.",
  prevLabel: "Chapitre précédent",
  next: "Suivant",
  nextLabel: "Chapitre suivant",
  restart: "Recommencer",
  restartLabel: "Recommencer la visite au chapitre 1",
  pause: "Pause",
  pauseLabel: "Mettre la visite en direct en pause",
  resume: "Reprendre",
  resumeLabel: "Reprendre la visite en direct",
  replay: "Rejouer",
  replayLabel: "Rejouer ce chapitre",
  hide: "Masquer",
  tourLandmark: "Visite de démo",
  liveTourHeading: "Visite en direct",
  replayChapter: "Rejouer ce chapitre",
  allChecks: (total: number): string => `Les ${frCount(total)} vérifications…`,
  allChecksLabel: (total: number): string =>
    `Ouvrir les ${frCount(total)} vérifications de la visite`,
  acts: Object.freeze({
    craft: "Écriture et salle",
    formats: "Formats et diffusion",
    scale: "Échelle et studio",
  }),
  roles: Object.freeze({
    sam: Object.freeze({
      name: "Sam",
      role: "Auteur",
      chip: "Sam · Auteur",
    }),
    dana: Object.freeze({
      name: "Dana",
      role: "Showrunner",
      chip: "Dana · Showrunner",
    }),
    priya: Object.freeze({
      name: "Priya",
      role: "Coordinatrice",
      chip: "Priya · Coordinatrice",
    }),
    ana: Object.freeze({
      name: "Ana",
      role: "Productrice",
      chip: "Ana · Productrice",
    }),
    leo: Object.freeze({
      name: "Leo",
      role: "Dirigeant",
      chip: "Leo · Dirigeant",
    }),
    you: Object.freeze({
      name: "Vous",
      role: "Cet appareil",
      chip: "Vous · Cet appareil",
    }),
  }),
  personChipLabel: (fullName: string): string =>
    `Connecté en tant que ${fullName} — changer de personne`,
  idleHint: "Exploration libre — lancez la visite en direct à tout moment.",
  popupBlocked:
    "Autorisez les fenêtres surgissantes pour ouvrir une seconde fenêtre, ou ouvrez dans un nouvel onglet.",
  serverStopped:
    "Serveur arrêté — vos modifications restent enregistrées sur cet appareil.",
  startServer: "Démarrer le serveur",
  offlineLocal: "Hors ligne — enregistré sur cet appareil.",
  pausedYourTurn: "En pause — à vous",
  settled: "En direct — explorez ici ou cliquez sur Suivant.",
  heavyPreparing:
    "Livre (291\u00a0pages) prêt — version longue de 2\u202f000\u00a0pages en préparation en arrière-plan.",
  heavyReady: "Livre long (2\u202f000\u00a0pages) prêt.",
  openHeavyBook: "Ouvrir le livre long (2\u202f000\u00a0pages)",
  curtainCall:
    "Visite terminée — continuez d’écrire ici, Recommencez ou ouvrez un espace vierge.",
  cleanWorkspace: "Espace vierge",
  startCleanWorkspace: "Commencer dans un espace vierge",
  startCleanWorkspaceLabel: "Fermer Démo et Visite et ouvrir Votre bureau",
  chapters: SHOWCASE_CHAPTERS,
  captions: SHOWCASE_CAPTIONS,
  controls: Object.freeze({
    trigger: "Commandes",
    triggerLabel: "Commandes en direct",
    themeHeading: "Thème et polarité",
    themeLight: "Clair",
    themeDark: "Sombre",
    paletteStudio: "Studio",
    paletteClothbound: "Pleine toile",
    paletteNightfreq: "Fréquence de nuit",
    allPalettes: "Les 24…",
    themeHint: "Personnel — vos collaborateurs gardent leur propre thème.",
    playback: "Lecture",
    speedSlow: "0,75×",
    speedNormal: "1×",
    speedFast: "1,5×",
    autoAdvance: "Enchaîner automatiquement les chapitres",
    playbackHint: "Règle le rythme de la visite en direct.",
    openSecondWindow: (name: string): string =>
      `Ouvrir une seconde fenêtre en tant que ${name}`,
    copyLink: "Copier le lien",
    copiedLink: "Copié",
    copySecondWindowLinkLabel: (name: string): string =>
      `Copier le lien pour ouvrir en tant que ${name} dans une fenêtre privée ou un autre navigateur`,
    secondWindowSessionHint:
      "S’ouvre dans un onglet séparé, ou copiez le lien pour une fenêtre privée ou un autre navigateur.",
    writersQuickIdle: "Auteurs",
    writersQuickActive: (count: number): string =>
      `${frCount(count)} en écriture`,
    writersNonScript: "Les auteurs en direct s’appliquent aux scripts ouverts.",
    jumpToWritersRoom: "Aller au ch.\u00a03 Salle d’écriture",
    cleanWorkspaceHint: "Masque Démo et Visite et ouvre Votre bureau.",
  }),
  feedback: Object.freeze({
    offline: (hasWriters: boolean): string =>
      hasWriters
        ? "Hors ligne — modifications enregistrées sur cet appareil\u202f; auteurs distants en pause."
        : "Hors ligne — modifications enregistrées sur cet appareil.",
    slow: "Connexion lente — la frappe reste fluide sur cet appareil pendant que la synchronisation suit.",
    online:
      "De retour en ligne — modifications en attente fusionnées proprement.",
    writersJoined: (count: number): string =>
      frPluralForm(
        count,
        (c) =>
          `${c} auteur a rejoint ce script — observez son curseur bouger pendant que la frappe reste fluide.`,
        (c) =>
          `${c} auteurs ont rejoint ce script — observez les curseurs bouger pendant que la frappe reste fluide.`,
      ),
    writersStopped: "Auteurs de démo arrêtés.",
    serverStopped:
      "Serveur arrêté — rien de synchronisé n’est perdu\u202f; continuez d’écrire sur cet appareil.",
    serverRunning:
      "Serveur actif — reconnexion de cette fenêtre et synchronisation des modifications en attente.",
    secondWindow: (name: string): string =>
      `Seconde fenêtre ouverte en tant que ${name} — voyez les modifications fusionner côte à côte.`,
    theme: (palette: string, polarity: string): string =>
      `Passé à ${palette} (${polarity}) — propre à vous\u202f; les sauts de page ne bougent pas.`,
    speed: (label: string): string => `Rythme de la visite réglé sur ${label}.`,
    autoAdvance: (on: boolean): string =>
      on
        ? "Enchaînement automatique activé — les chapitres avancent tout seuls."
        : "Enchaînement automatique désactivé.",
    resetting:
      "Réinitialisation de la démo… Chaque espace retrouve son état initial.",
  }),
  sr: Object.freeze({
    popupBlocked:
      "Fenêtre surgissante bloquée. Utilisez Ouvrir dans un nouvel onglet.",
    serverStopped:
      "Serveur arrêté. Vos modifications restent enregistrées sur cet appareil.",
    offline:
      "Hors ligne. Les modifications restent enregistrées sur cet appareil.",
    yourTurn: "Visite en pause. Le bureau est à vous.",
    settled: "Chapitre terminé. Explorez ici ou choisissez Suivant.",
    heavyPreparing:
      "Livre (291\u00a0pages) ouvert pendant que le livre long (2\u202f000\u00a0pages) se prépare en arrière-plan.",
    heavyReady: "Le livre long (2\u202f000\u00a0pages) est prêt à être ouvert.",
    curtainCall:
      "Visite terminée. Continuez d’écrire, recommencez ou ouvrez un espace vierge.",
  }),
  connectionToggle: Object.freeze({
    onlineLabel: "En ligne — cliquez pour passer hors ligne",
    offlineLabel: "Hors ligne — cliquez pour repasser en ligne",
    slowLabel: "Lente — cliquez pour repasser en ligne",
    onlineHint: "Actuellement en ligne — cliquez pour passer hors ligne.",
    offlineHint: "Actuellement hors ligne — cliquez pour repasser en ligne.",
    slowHint: "Connexion lente — cliquez pour repasser en ligne.",
  }),
  spotlight: Object.freeze({
    putCaret: "Placez le curseur ici",
    typeHere: "Tapez ici",
    toggleHere: "Basculez ici",
    lookHere: "Regardez ici",
    clickHere: "Cliquez ici",
    typing: (sample: string): string => `Saisie de ${sample}…`,
    clicking: (label: string): string => `Clic sur ${label}`,
    selecting: (sample: string): string => `Sélection de ${sample}`,
    toggling: (on: boolean): string => (on ? "Activation" : "Désactivation"),
    movingTo: (dest: string): string => `Déplacement vers ${dest}`,
    editingHere: "Modification ici",
  }),
});
