// French UI words for Choose who you are: studio craft pillars, persona desk summaries and miniature sheet previews.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import type { ChooseSpotlightCopy } from "../../words/choose.ts";

const FR_PERSONA_TITLES: Readonly<Record<string, string>> = Object.freeze({
  dana: "Showrunner, propriétaire de l’espace",
  sam: "Scénariste, éditeur",
  priya: "Coordinatrice de scénario, éditrice avec droits de production",
  leo: "Producteur exécutif, lecteur et commentateur",
  ana: "Productrice info, éditrice de conducteurs",
  you: "Nouvelle personne avec un espace vide",
});

export const FR_CHOOSE: UiWordTables["choose"] = Object.freeze({
  chooseTitle: "Choisissez qui vous êtes",
  chooseHintWeb:
    "Choisissez n’importe qui. Vous pouvez changer à tout moment, et chaque onglet du navigateur peut incarner une autre personne.",
  chooseHintDesktop:
    "Choisissez n’importe qui. Vous pouvez changer à tout moment, et votre travail reste enregistré sur cet appareil.",
  chooseUnreachable:
    "Impossible de joindre Manent. Démarrez le serveur, puis choisissez à nouveau.",
  chosen: "Choisi",
  youName: "Vous",
  personaTitle: (userId: string, fallback: string): string =>
    FR_PERSONA_TITLES[userId] ?? fallback,
  deskRegion: "Bureau",
  themeSwitchLabel: "Thème",
  languageSwitchLabel: "Langue",
  footerLabel: "Obtenir Manent",
  footerDesktopTitle: "Application de bureau",
  footerDesktopBody: "Mac, Windows et Linux",
  footerPwaInstalled: "Application installée",
  footerPwaFallback: "Fonctionne hors ligne dans ce navigateur",
  footerGithubTitle: "GitHub",
  footerGithubBody: "Code source public et versions",
  pillarsLabel: "Ce qui est inclus",
  pillars: [
    {
      title: "Des pages fidèles à l’impression",
      body: "Tous les formats partagent une même mise en page à l’écran, à l’impression et en PDF.",
    },
    {
      title: "Hors ligne d’abord, synchronisation en direct",
      body: "Chaque modification s’enregistre d’abord sur cet appareil puis se synchronise entre vos onglets.",
    },
    {
      title: "Conçu pour l’atelier d’écriture",
      body: "Verrouillage des pages, couleurs de révision, historique complet, conducteurs et prompteur.",
    },
  ],
  tourTip:
    "Une fois entré, ouvrez Visite guidée dans le panneau latéral pour explorer Manent — ou ouvrez un second onglet en tant qu’une autre personne pour voir les curseurs en direct.",
  rundownRows: [
    { code: "01", label: "Journal du soir", time: "01:30" },
    { code: "02", label: "Reportage au port", time: "02:15" },
    { code: "03", label: "Clôture plateau", time: "00:45" },
  ],
  rundownTotal: "04:30",
  rundownBadge: "Sur le prompteur",
  blankOpening: "INT. BUREAU DU STUDIO - JOUR",
  cleanWorkspaceTitle: "Démarrer dans un espace vierge",
  cleanWorkspaceName: "Espace vierge",
  cleanWorkspaceBodyWeb:
    "Masque la barre Démo et la Visite guidée — un espace vide conservé dans ce navigateur.",
  cleanWorkspaceBodyDesktop:
    "Masque la barre Démo et la Visite guidée — un espace vide conservé sur cet appareil.",
  cleanWorkspaceOpening: "Ouverture de votre espace…",
  fallback: {
    deskTitle: "Bureau du studio",
    revisionLabel: "Brouillon blanc",
    workspaceSummary: "Prêt à ouvrir",
    craftLine:
      "Choisissez cette personne pour ouvrir la bibliothèque et commencer à écrire.",
    tags: ["Hors ligne d’abord", "Synchronisation en direct"],
    sheetPage: "1.",
    sheetHeading: "INT. BUREAU DU STUDIO - JOUR",
    sheetLine: "Une feuille vierge attend sur le bureau.",
    sheetSpeaker: "AUTEUR",
    sheetDialogue: "Chaque mot reste d’abord sur cet appareil.",
    sheetNote: "",
  } satisfies ChooseSpotlightCopy,
  personas: {
    dana: {
      deskTitle: "Atelier d’écriture · The Long Night",
      revisionLabel: "Brouillon blanc",
      workspaceSummary: "Atelier d’écriture · 46 projets",
      craftLine:
        "Définissez les rôles de l’espace, les styles partagés, les tours de commentaires et tout le catalogue du studio.",
      tags: [
        "Propriétaire d’espace",
        "Tableau et séquencier",
        "Tours de commentaires",
      ],
      sheetPage: "14.",
      sheetHeading: "INT. ATELIER D’ÉCRITURE - JOUR",
      sheetLine:
        "Les fiches garnissent le tableau. Deux curseurs avancent sur la même page.",
      sheetSpeaker: "DANA",
      sheetDialogue:
        "Gardons le temps fort du port — réservons le retournement pour l’acte 2.",
      sheetNote: "",
    },
    sam: {
      deskTitle: "Bureau de Sam · Cinéma, livre et théâtre",
      revisionLabel: "En cours",
      workspaceSummary: "Bureau de Sam · Atelier d’écriture",
      craftLine:
        "Écrivez pour le cinéma, le livre, le podcast, le théâtre et Ink, avec alternatives et copies privées.",
      tags: ["Cinéma et livre", "Alternatives", "Copie privée"],
      sheetPage: "1.",
      sheetHeading: "EXT. PORT - AUBE",
      sheetLine:
        "La brume marine glisse sur la verrière. Une lanterne éclaire doucement.",
      sheetSpeaker: "SAM",
      sheetDialogue: "Partez avant que le jour n’atteigne le port.",
      sheetNote: "Enregistré sur cet appareil",
    },
    priya: {
      deskTitle: "The Long Night · Pages bleues",
      revisionLabel: "Révision bleue",
      workspaceSummary: "Atelier d’écriture · 46 projets",
      craftLine:
        "Verrouillez pages et scènes, diffusez des révisions et exportez des pages de tournage en PDF.",
      tags: [
        "Pages verrouillées",
        "Couleurs de révision",
        "Pages de tournage PDF",
      ],
      sheetPage: "42A.",
      sheetHeading: "34A  INT. SALLE DU PORT - NUIT  34A",
      sheetLine: "Une pluie froide bat la vitre extérieure.",
      sheetSpeaker: "PRIYA",
      sheetDialogue:
        "Maintenez le verrouillage — les pages bleues partent dans cinq minutes.",
      sheetNote: "*",
    },
    leo: {
      deskTitle: "Atelier d’écriture · Tour de commentaires",
      revisionLabel: "Peut commenter",
      workspaceSummary: "Atelier d’écriture · 6 projets",
      craftLine:
        "Lisez les brouillons, laissez des commentaires et suivez les conducteurs en lecture seule.",
      tags: [
        "Peut commenter",
        "Tours de commentaires",
        "Conducteur en lecture seule",
      ],
      sheetPage: "28.",
      sheetHeading: "INT. SALLE - SOIR",
      sheetLine: "La pluie ruisselle sur la vitre. Le silence tient le bureau.",
      sheetSpeaker: "LEO",
      sheetDialogue: "Personne n’a signé la page après le dernier brouillon.",
      sheetNote: "Virage net — gardez ce temps fort tôt dans la scène 6.",
    },
    ana: {
      deskTitle: "Information · Journal du soir",
      revisionLabel: "Conducteur en direct",
      workspaceSummary: "Atelier d’écriture · Information",
      craftLine:
        "Minutez les conducteurs d’émission et d’information, ajoutez des visuels et pilotez le prompteur.",
      tags: ["Conducteur minuté", "Visuels", "Prompteur"],
      sheetPage: "DIRECT",
      sheetHeading: "JOURNAL DU SOIR",
      sheetLine: "Minuté en direct et envoyé directement au prompteur.",
      sheetSpeaker: "ANA",
      sheetDialogue: "À l’heure pile — la pluie traverse le port.",
      sheetNote: "04:30",
    },
    you: {
      deskTitle: "Votre bureau · Page vierge",
      revisionLabel: "Espace vierge",
      workspaceSummary: "Votre bureau · Vide",
      craftLine:
        "Démarrez un script vierge ou importez FDX, Fountain, Word ou texte brut sur un bureau calme.",
      tags: ["Espace vierge", "Importer des fichiers", "Sur cet appareil"],
      sheetPage: "1.",
      sheetHeading: "INT. BUREAU DU STUDIO - JOUR",
      sheetLine:
        "Une page vierge sur votre propre bureau. Rien ne quitte cet appareil.",
      sheetSpeaker: "",
      sheetDialogue: "",
      sheetNote: "",
    },
  } as Readonly<Record<string, ChooseSpotlightCopy>>,
});
