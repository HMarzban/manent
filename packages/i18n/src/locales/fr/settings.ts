// French labels, descriptions, nouns, choices and search keywords for all 47 Manent settings.
import type { SettingOverlay } from "../../types.ts";

const COLOUR_ORDER_CHOICES = Object.freeze({
  standard:
    "Blanc → Bleu → Rose → Jaune → Vert → Doré → Chamois → Saumon → Cerise",
  extended:
    "Blanc → Bleu → Rose → Jaune → Vert → Doré → Chamois → Saumon → Cerise → Havane",
});

const DATE_FORMAT_CHOICES = Object.freeze({
  day_month_year: "17 nov. 2026",
  month_day_year: "nov. 17, 2026",
  iso: "2026-11-17",
});

const NUMBERING_CHOICES = Object.freeze({
  suffix: "12A",
  prefix: "A12",
});

export const FR_SETTINGS: Readonly<Record<string, SettingOverlay>> =
  Object.freeze({
    "writing.enterAfterDialogue": Object.freeze({
      label: "Après un dialogue, Entrée démarre",
      choices: Object.freeze({ action: "Action", character: "Personnage" }),
      keywords: ["dialogue", "entrée", "action", "personnage"],
    }),
    "writing.typewriterScrolling": Object.freeze({
      label: "Défilement machine à écrire",
      description:
        "Maintient la ligne que vous écrivez à la même hauteur dans la fenêtre.",
      keywords: ["machine à écrire", "défilement", "centrer"],
    }),
    "writing.checkSpelling": Object.freeze({
      label: "Vérifier l’orthographe en cours de frappe",
      description:
        "Souligne les fautes d’orthographe et les noms proches de ceux de votre projet. Les vérifications listent toujours tout avant l’envoi.",
      keywords: ["orthographe", "correcteur", "fautes"],
    }),
    "writing.showCursors": Object.freeze({
      label: "Afficher les curseurs des autres personnes",
      description:
        "Masque leurs curseurs et étiquettes de nom une fois désactivé. Les avatars dans la marge restent visibles et les autres continuent de voir le vôtre.",
      keywords: ["curseurs", "collaborateurs", "présence"],
    }),
    "writing.announce": Object.freeze({
      label: "Annoncer pendant l’écriture",
      description:
        "Pour les lecteurs d’écran. «\u00a0Où suis-je\u202f?\u00a0» lit tout sur demande, quel que soit votre choix ici.",
      choices: Object.freeze({
        elements: "Changements d’élément",
        elements_pages: "Changements d’élément et débuts de page",
        elements_pages_people:
          "Changements d’élément, débuts de page et arrivées ou départs",
      }),
      keywords: ["accessibilité", "lecteur d’écran", "annonces"],
    }),
    "appearance.theme": Object.freeze({
      label: "Thème",
      choices: Object.freeze({
        system: "Système",
        light: "Clair",
        dark: "Sombre",
      }),
      keywords: ["thème", "mode sombre", "mode nuit", "clair"],
    }),
    "appearance.palette": Object.freeze({
      label: "Thème de l’application",
      description:
        "Calibré pour de longues séances\u00a0: surfaces anti-reflet et contraste régulier.",
      noun: "thème de l’application",
      keywords: ["palette", "thème", "couleurs", "studio"],
    }),
    "appearance.whitePage": Object.freeze({
      label: "Page blanche en thème sombre",
      keywords: ["page blanche", "papier", "sombre"],
    }),
    "appearance.gems": Object.freeze({
      label: "Emblèmes cachés des thèmes",
      description: "Emblèmes de collection discrets et murmures de genre.",
      keywords: ["emblèmes", "icônes", "vitrine", "murmures"],
    }),
    "appearance.autoByFormat": Object.freeze({
      label: "Adapter au format de chaque projet",
      description:
        "Change de thème automatiquement selon le type de script ouvert.",
      keywords: ["format", "automatique", "projet", "thème"],
    }),
    "appearance.formatPalettes": Object.freeze({
      label: "Thème par format",
      keywords: ["format", "palette", "thème"],
    }),
    "appearance.projectPalettes": Object.freeze({
      label: "Thèmes personnels de projet",
      keywords: ["projet", "personnel", "palette"],
    }),
    "appearance.language": Object.freeze({
      label: "Langue de l’interface",
      description:
        "La langue des menus, des commandes et des dates. Ne modifie pas ce que vous écrivez.",
      noun: "langue de l’interface",
      choices: Object.freeze({
        system: "Système",
        en: "English",
        ar: "العربية",
        fr: "Français",
        es: "Español",
        fa: "فارسی",
      }),
      keywords: [
        "langue",
        "français",
        "anglais",
        "arabe",
        "espagnol",
        "persan",
        "farsi",
        "persian",
        "locale",
        "language",
      ],
    }),
    "appearance.calendar": Object.freeze({
      label: "Calendrier",
      description:
        "Le calendrier utilisé pour les dates dans Manent. Ne modifie pas ce que vous écrivez.",
      noun: "calendrier",
      choices: Object.freeze({
        auto: "Automatique",
        gregory: "Grégorien",
        persian: "Hégirien solaire",
        "islamic-umalqura": "Hégirien lunaire",
      }),
      keywords: [
        "calendrier",
        "date",
        "grégorien",
        "hégirien",
        "solaire",
        "lunaire",
        "persan",
        "jalali",
        "hijri",
        "calendar",
      ],
    }),
    "device.interfaceSize": Object.freeze({
      label: "Taille de l’interface",
      description:
        "Le texte et les commandes autour de la page. La page dispose de son propre zoom dans le menu Affichage.",
      choices: Object.freeze({
        "100": "100\u00a0%",
        "125": "125\u00a0%",
        "150": "150\u00a0%",
        "200": "200\u00a0%",
      }),
      keywords: ["taille", "zoom", "interface", "accessibilité"],
    }),
    "script.format": Object.freeze({
      label: "Format",
      noun: "format",
      choices: Object.freeze({
        screenplay: "Scénario",
        multicam: "Multicaméra",
        animation: "Animation",
        variety: "Variétés",
        game: "Script de jeu",
        ink: "Ink",
        manuscript: "Manuscrit",
        stage_play: "Pièce de théâtre",
      }),
      keywords: ["format", "scénario", "manuscrit", "théâtre"],
    }),
    "script.paper": Object.freeze({
      label: "Papier",
      noun: "format de papier",
      choices: Object.freeze({
        letter: "US Letter",
        a4: "A4",
        trade_5x8: "Format livre 5×8\u00a0po",
        trade_5_5x8_5: "Format moyen 5,5×8,5\u00a0po",
        trade_6x9: "Format livre 6×9\u00a0po",
      }),
      keywords: ["papier", "a4", "letter", "format"],
    }),
    "script.direction": Object.freeze({
      label: "Sens du texte",
      description:
        "Le côté où commencent les paragraphes dans ce script. Automatique suit le texte.",
      noun: "sens du texte",
      choices: Object.freeze({
        ltr: "De gauche à droite",
        rtl: "De droite à gauche",
        auto: "Automatique",
      }),
      keywords: ["sens", "direction", "rtl", "ltr", "arabe", "droite à gauche"],
    }),
    "script.moresAtBreaks": Object.freeze({
      label: "(MORE) et (CONT’D) aux sauts de page",
      noun: "(MORE) et (CONT’D) aux sauts de page",
      keywords: ["more", "cont'd", "saut de page"],
    }),
    "script.sameSpeakerContd": Object.freeze({
      label: "(CONT’D) même personnage",
      noun: "(CONT’D) même personnage",
      keywords: ["cont'd", "personnage"],
    }),
    "script.sceneContinued": Object.freeze({
      label: "CONTINUED de scène",
      noun: "CONTINUED de scène",
      keywords: ["continued", "scène"],
    }),
    "script.numbering": Object.freeze({
      label: "Schéma de numérotation",
      noun: "schéma de numérotation",
      choices: NUMBERING_CHOICES,
      keywords: ["numérotation", "scènes"],
    }),
    "script.colourOrder": Object.freeze({
      label: "Ordre des couleurs",
      noun: "ordre des couleurs",
      choices: COLOUR_ORDER_CHOICES,
      keywords: ["couleurs", "révisions", "ordre"],
    }),
    "script.lineSpacing": Object.freeze({
      label: "Interligne",
      noun: "interligne",
      choices: Object.freeze({ double: "Double", single: "Simple" }),
      keywords: ["interligne", "simple", "double"],
    }),
    "script.mirrorMargins": Object.freeze({
      label: "Marges gauche et droite",
      noun: "marges gauche et droite",
      keywords: ["recto", "verso", "reliure", "marges", "livre"],
    }),
    "script.rectoChapters": Object.freeze({
      label: "Commencer les chapitres en page de droite",
      description:
        "Ajoute une page de gauche vierge avant un chapitre qui débute à gauche",
      noun: "début des chapitres",
      keywords: ["recto", "impaire", "page de droite", "chapitre", "livre"],
    }),
    "script.includeToc": Object.freeze({
      label: "Table des matières",
      description:
        "Ajoute une table des matières avant le premier chapitre à l’exportation",
      noun: "table des matières",
      keywords: ["sommaire", "table des matières", "chapitres", "livre"],
    }),
    "script.tocSubheadings": Object.freeze({
      label: "Inclure les sous-titres dans le sommaire",
      noun: "sous-titres dans le sommaire",
      keywords: ["sommaire", "sous-titres", "livre"],
    }),
    "script.linesPerPage": Object.freeze({
      label: "Lignes par page",
      noun: "lignes par page",
      keywords: ["lignes", "page", "hauteur"],
    }),
    "script.sceneNumbers": Object.freeze({
      label: "Afficher",
      noun: "numéros de scène",
      choices: Object.freeze({
        none: "Aucun",
        left: "À gauche",
        right: "À droite",
        both: "À gauche et à droite",
      }),
      keywords: ["numéros de scène", "scènes"],
    }),
    "script.engineVersion": Object.freeze({
      label: "Moteur de mise en page",
      noun: "moteur de mise en page",
      keywords: ["moteur", "mise en page", "pagination"],
    }),
    "script.header": Object.freeze({
      label: "En-tête",
      noun: "en-tête",
      keywords: ["en-tête"],
    }),
    "script.footer": Object.freeze({
      label: "Pied de page",
      noun: "pied de page",
      keywords: ["pied de page"],
    }),
    "script.dateFormat": Object.freeze({
      label: "Format de date",
      noun: "format de date",
      choices: DATE_FORMAT_CHOICES,
      keywords: ["date", "format"],
    }),
    "script.style": Object.freeze({
      label: "Style des éléments",
      noun: "style des éléments",
      keywords: ["style", "éléments"],
    }),
    "project.template": Object.freeze({
      label: "Modèle",
      noun: "modèle",
      choices: Object.freeze({
        screenplay: "Scénario",
        drama: "Drame",
        single_camera: "Caméra unique",
        multi_camera: "Multicaméra",
        animation: "Animation",
        variety: "Variétés",
        news: "Information",
        podcast: "Podcast",
        manuscript: "Manuscrit",
        game: "Script de jeu",
        stage_play: "Pièce de théâtre",
        custom: "Personnalisé",
      }),
      keywords: ["modèle", "format"],
    }),
    "project.style": Object.freeze({
      label: "Style des éléments",
      noun: "style des éléments",
      keywords: ["style", "éléments"],
    }),
    "project.titlePage": Object.freeze({
      label: "Page de titre",
      noun: "page de titre",
      keywords: ["page de titre", "couverture"],
    }),
    "project.header": Object.freeze({
      label: "En-tête",
      noun: "en-tête",
      keywords: ["en-tête"],
    }),
    "project.footer": Object.freeze({
      label: "Pied de page",
      noun: "pied de page",
      keywords: ["pied de page"],
    }),
    "project.acts": Object.freeze({
      label: "Structure en actes",
      noun: "structure en actes",
      keywords: ["actes", "structure"],
    }),
    "project.numbering": Object.freeze({
      label: "Schéma de numérotation",
      noun: "schéma de numérotation",
      choices: NUMBERING_CHOICES,
      keywords: ["numérotation"],
    }),
    "project.colourOrder": Object.freeze({
      label: "Ordre des couleurs",
      noun: "ordre des couleurs",
      choices: COLOUR_ORDER_CHOICES,
      keywords: ["couleurs", "révisions"],
    }),
    "project.targetPages": Object.freeze({
      label: "Longueur cible",
      noun: "longueur cible",
      keywords: ["longueur", "cible", "pages"],
    }),
    "project.dateFormat": Object.freeze({
      label: "Format de date",
      noun: "format de date",
      choices: DATE_FORMAT_CHOICES,
      keywords: ["date", "format"],
    }),
    "project.ladder": Object.freeze({
      label: "Étapes",
      noun: "étapes",
      keywords: ["étapes", "brouillons"],
    }),
    "project.readRate": Object.freeze({
      label: "Débit de lecture",
      description:
        "Caractères par seconde, pour minuter les scripts de variétés.",
      noun: "débit de lecture",
      keywords: ["débit", "vitesse", "minutage", "lecture"],
    }),
  });
