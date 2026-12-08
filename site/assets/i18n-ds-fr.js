// Manent design-system page French (fr) page pack.
// Pure CSP-clean IIFE: text-only locale registry for ManentI18n.
(function () {
  "use strict";

  window.ManentI18n?.registerPage("fr", "design-system", {
    meta: {
      title: "Système de design Manent — Marque, 24 thèmes et typographie",
      description:
        "Le monogramme « M » relié de Manent, 24 thèmes de studio calibrés, typographie en cinq écritures, contrôles de studio, règles RTL et confort visuel.",
    },
    text: {
      "ds.brand.bgAccent": "Accent",
      "ds.brand.bgDesk": "Bureau",
      "ds.brand.bgPaper": "Papier",
      "ds.brand.c1Body":
        "Des fûts appariés de 8,5 px séparés par une fente architecturale de 4 px entre le feuillet d’encre plié et la barre de focus vivante. Net de l’icône de favori 16 px aux Docks de bureau et aux tampons d’impression 1 bit.",
      "ds.brand.c1Pill": "Fût 8,5 px · fente 4 px",
      "ds.brand.c1Title": "Monogramme « M » relié",
      "ds.brand.c2Body":
        "Logotype typographique autonome : un M optique dédié de 6,8 px doté d’une fine fente intérieure de 2,6 px, accordé à Inter SemiBold afin que la barre d’accent s’ancre sans équivoque dans le glyphe.",
      "ds.brand.c2Pill": "M optique 6,8 px · fente 2,6 px",
      "ds.brand.c2Title": "Ligature du monogramme",
      "ds.brand.c3Body":
        "Associe le monogramme « M » relié au-dessus du nom Manent en encre d’archive et de la devise latine, évitant toute répétition de double barre sur les badges verticaux et les colophons de couverture.",
      "ds.brand.c3Pill": "Composition verticale · Colophon",
      "ds.brand.c3Title": "Bloc superposé",
      "ds.brand.h2.a": "Relié à l’encre.",
      "ds.brand.h2.b": "Ancré par un curseur vivant.",
      "ds.brand.intro":
        "Ancré dans scripta manent — des feuillets d’archive reliés, tenus par un curseur vertical vivant et un dos de révision. Dans l’application, le pilier s’adapte à votre palette de studio ; les supports externes conservent le bleu Studio canonique.",
      "ds.brand.kicker": "Identité de marque",
      "ds.brand.scaleBody":
        "Vérifié à chaque taille en pixels livrée — testez la lisibilité sur les fonds Bureau, Papier et Accent uni.",
      "ds.brand.scaleTitle": "Échelle optique du « M » relié",
      "ds.comp.btnBody":
        "Quatre niveaux visuels nets dotés d’anneaux de focus clavier très contrastés sur les 48 habillages et sous Couleurs forcées Windows.",
      "ds.comp.btnDanger": "Mettre à la corbeille",
      "ds.comp.btnHint": "Tester avec Tab",
      "ds.comp.btnPrimary": "Enregistrer le brouillon",
      "ds.comp.btnQuiet": "Annuler",
      "ds.comp.btnSecondary": "Exporter en PDF",
      "ds.comp.btnTitle": "Boutons et anneau de focus",
      "ds.comp.groupTitle": "Primitives de base",
      "ds.comp.pillOffline": "Hors ligne",
      "ds.comp.pillReview": "À revoir",
      "ds.comp.pillSynced": "Synchronisé",
      "ds.comp.searchEmpty": "Aucun élément correspondant",
      "ds.comp.searchHint": "Essayer en arabe ou latin",
      "ds.comp.searchLabel": "Filtrer les éléments d’exemple",
      "ds.comp.searchStatusInit": "4 éléments affichés sur 4",
      "ds.comp.searchTitle": "Recherche de studio normalisée",
      "ds.comp.segDraft": "Brouillon",
      "ds.comp.segHint": "Cliquer sur un état",
      "ds.comp.segHistory": "Historique",
      "ds.comp.segNotes": "Notes",
      "ds.comp.segReadoutInit": "Édition du brouillon actif · 54 lignes/page",
      "ds.comp.segTitle": "Contrôle segmenté et pastilles d’état",
      "ds.comp.statusReadoutInit": "Synchronisé · 2 auteurs connectés",
      "ds.credits.head": "game-icons.net · Emblèmes Trésors cachés",
      "ds.credits.thAuthor": "Auteur",
      "ds.credits.thIcons": "Icônes intégrées",
      "ds.credits.thLicence": "Licence",
      "ds.cta.backOverview": "← Retour à la présentation",
      "ds.cta.compareLink": "Comparer 11 outils →",
      "ds.cta.copy":
        "Chaque version de bureau embarque cinq langues (English, العربية, فارسی, Français et Español), les calendriers grégorien, solaire hégirien et lunaire hégirien, les 24 thèmes de studio, la pagination PDF invariante, le stockage hors ligne et fonctionne en local sans aucun compte. Personnalisez votre salle sans déplacer un seul retour à la ligne.",
      "ds.cta.deckFootL":
        "Les 48 habillages respectent les seuils de contraste WCAG 2.2 AA.",
      "ds.cta.deckFootR": "0 cookie",
      "ds.cta.eyebrow": "Apache 2.0 · Les 24 thèmes inclus",
      "ds.cta.h2.a": "Écrivez dans votre propre salle —",
      "ds.cta.h2.b": "calibrée pour chaque heure.",
      "ds.cta.ref1": "ADR 0078 · Marque et 24 thèmes de studio",
      "ds.cta.ref2": "Feuille de jetons canonique",
      "ds.cta.ref3": "Guide du système de design",
      "ds.cta.ref4Sub": "104 lignes sourcées · références éditeurs",
      "ds.cta.ref4Title": "Comparer Manent à 11 outils",
      "ds.cta.specsHead": "Spécifications sources",
      "ds.cta.starCopy":
        "Ajoutez une étoile à Manent sur GitHub pour garder le système sous la main et suivre les prochaines versions.",
      "ds.cta.starLead":
        "Chaque jeton et chaque palette présentés ici sont sous licence Apache 2.0.",
      "ds.custom.calBody":
        "Une seule date ISO canonique sur disque, affichée en calendrier grégorien, solaire hégirien ou lunaire hégirien tout en gardant les timecodes en chiffres occidentaux 0–9.",
      "ds.custom.calGreg": "Grégorien",
      "ds.custom.calHint": "3 calendriers",
      "ds.custom.calLunar": "Lunaire hégirien",
      "ds.custom.calSolar": "Solaire hégirien",
      "ds.custom.calTitle": "Spécimen multi-calendrier",
      "ds.custom.groupTitle": "Contrôles de studio propres à Manent",
      "ds.custom.prompterBody":
        "Liaison cursive arabe à interligne 1,55 et chevron de ligne de regard ambre signal qui suit le bord de lecture réfléchi sur glace sans tain.",
      "ds.custom.prompterHint": "Inverser ou miroir",
      "ds.custom.prompterLtr": "Latin LTR",
      "ds.custom.prompterMirror": "Glace miroir",
      "ds.custom.prompterRtl": "Arabe RTL",
      "ds.custom.prompterTitle": "Glace de prompteur d’antenne",
      "ds.custom.revBlue": "Bleue",
      "ds.custom.revBuff": "Chamois",
      "ds.custom.revCherry": "Cerise",
      "ds.custom.revGoldenrod": "Dorée",
      "ds.custom.revGreen": "Verte",
      "ds.custom.revPink": "Rose",
      "ds.custom.revReadoutInit":
        "Révision Bleue (2 sur 9) · L’astérisque marque les lignes modifiées en 12A",
      "ds.custom.revSalmon": "Saumon",
      "ds.custom.revWhite": "Blanche",
      "ds.custom.revYellow": "Jaune",
      "ds.eye.h2.a": "Reposant à minuit,",
      "ds.eye.h2.b": "calibré au contraste AAA.",
      "ds.eye.intro":
        "Chaque palette se décline en mode clair et en mode sombre et respecte la même exigence d’ergonomie visuelle — vérifiée en direct à partir des jetons de votre thème actif.",
      "ds.eye.kicker": "Confort visuel",
      "ds.eye.printBtn": "Aperçu papier blanc Impression / PDF",
      "ds.eye.proofHead": "47. EXT. QUAI 4, LYON PART-DIEU — JOUR",
      "ds.eye.proofNote":
        "Marges, retours à la ligne et nombre de pages restent invariants dans les 24 thèmes ; l’impression et le PDF s’affichent toujours sur papier blanc d’archive.",
      "ds.eye.proofSub":
        "Calculé en temps réel depuis les jetons CSS actifs de votre palette de studio.",
      "ds.eye.proofTitle":
        "Preuve en direct du contraste et du papier d’impression",
      "ds.eye.r1Body":
        "Les thèmes sombres n’associent jamais un fond #000000 pur à un texte #ffffff pur, afin d’éviter le halo lumineux fatigant sur les séances du soir.",
      "ds.eye.r1Title": "Zéro halo en mode sombre",
      "ds.eye.r2Body":
        "Les surfaces d’écriture sombres limitent l’émission bleue à courte longueur d’onde, tandis que les thèmes clairs privilégient des papiers d’archive chaleureux plutôt qu’un blanc bleuté agressif.",
      "ds.eye.r2Title": "Faible diffusion bleue le soir",
      "ds.eye.r3Body":
        "Les thèmes ne modifient que la couleur et des emblèmes discrets. Marges, retours à la ligne et pagination restent identiques partout, .mn-pages demeure isolé en LTR sous une interface de droite à gauche, et l’impression comme le PDF utilisent toujours un papier blanc d’archive.",
      "ds.eye.r3Title": "Invariance de la pagination et de l’impression",
      "ds.eye.r4Body":
        "Chaque palette s’efface sans condition devant prefers-contrast: more, Windows forced-colors: active et prefers-reduced-motion: reduce.",
      "ds.eye.r4Title": "L’accessibilité système prime",
      "ds.hero.ctaDownload": "Télécharger Manent",
      "ds.hero.ctaThemes": "Explorer les 24 thèmes",
      "ds.hero.h1.a": "Conçu pour huit heures d’écriture,",
      "ds.hero.h1.b": "doux pour les yeux.",
      "ds.hero.lede":
        "Chaque surface, proportion du logo, palette de studio et transition dans Manent obéit à une seule règle : protéger les yeux de l’auteur sur la durée sans jamais déplacer un seul retour à la ligne sur la page.",
      "ds.hero.matL": "APERÇU DU THÈME EN DIRECT",
      "ds.hero.matR":
        "CHANGEZ DE THÈME CI-DESSOUS — TOUTE CETTE PAGE S’ADAPTE EN DIRECT",
      "ds.hero.slug":
        "MARQUE · 24 THÈMES DE STUDIO · 5 LANGUES · CONFORT VISUEL",
      "ds.nav.brand": "Marque",
      "ds.nav.eyeHealth": "Confort visuel",
      "ds.nav.rtl": "Langues et RTL",
      "ds.nav.rules": "Règles et crédits",
      "ds.nav.sections": "Sections",
      "ds.nav.surfaces": "Composants",
      "ds.nav.themes": "24 thèmes",
      "ds.nav.typography": "Typographie",
      "ds.rtl.btnLtr": "LTR · English / FR / ES",
      "ds.rtl.btnRtl": "RTL · العربية / فارسی",
      "ds.rtl.crumbDraft": "Épisode 04",
      "ds.rtl.crumbRoom": "Salle d’écriture",
      "ds.rtl.h2.a": "L’interface s’inverse avec justesse.",
      "ds.rtl.h2.b": "La page imprimée reste fixe.",
      "ds.rtl.intro":
        "Passer en arabe ou en persan inverse la navigation, les panneaux latéraux, les marges logiques et les flèches directionnelles — tandis que les feuillets paginés, le monogramme, les raccourcis et les timecodes restent ancrés physiquement.",
      "ds.rtl.kicker": "Langues et RTL",
      "ds.rtl.lockedBody":
        "Les feuillets de scénario paginés, la ligature du « M » relié, les raccourcis clavier, les codes hexadécimaux et les timecodes d’antenne restent strictement isolés en LTR.",
      "ds.rtl.lockedTitle": "Reste ancré physiquement",
      "ds.rtl.mirroredBody":
        "Barres latérales, marges et bordures logiques, listes en ordre de lecture, flèches de sous-menu et icônes directionnelles basculent proprement avec la langue active.",
      "ds.rtl.mirroredTitle": "S’inverse avec la langue",
      "ds.rtl.p1Body":
        "Les dates, décomptes de scènes et textes éditoriaux en persan emploient les chiffres persans natifs ۰–۹.",
      "ds.rtl.p1Head": "Chiffres de prose persane",
      "ds.rtl.p2Body":
        "L’interface arabe, les timecodes, les numéros de page et les rapports de contraste gardent partout les chiffres occidentaux 0–9.",
      "ds.rtl.p2Head": "Arabe du Golfe et horloges d’antenne",
      "ds.rtl.p3Body":
        "IBM Plex Sans Arabic et Vazirmatn Variable sont embarquées hors ligne et ne se chargent que lorsque leur écriture est active.",
      "ds.rtl.p3Head": "Polices d’écriture à la demande",
      "ds.rtl.readoutLtr": "Sens : gauche à droite · Début logique à gauche",
      "ds.rtl.sbLibrary": "Bibliothèque",
      "ds.rtl.sbNotes": "Notes",
      "ds.rtl.sbScenes": "Scènes",
      "ds.rtl.submenuExport": "Sous-menu d’export",
      "ds.rules.c1Body":
        "Tous les littéraux de couleur vivent dans packages/ui/src/theme.css — jamais dispersés dans les composants ni figés dans les moteurs de mise en page.",
      "ds.rules.c1Head": "Une feuille de jetons unique",
      "ds.rules.c2Body":
        "Votre thème et votre polarité restent locaux à votre appareil et n’altèrent jamais l’écran d’un collaborateur ni les pages exportées.",
      "ds.rules.c2Head": "Isolation du thème personnel",
      "ds.rules.c3Body":
        "Chaque surface superposée — y compris la palette de commandes ⌘K, les menus, les notifications et les fenêtres de dialogue — s’adapte automatiquement aux 24 thèmes de studio ainsi qu’aux réglages système de contraste et de mouvement.",
      "ds.rules.c3Head": "Parité des panneaux et de ⌘K",
      "ds.rules.c4Body":
        "Le paquet de couche 0 @manent/i18n, <DirectionProvider> de Base UI, les enveloppes stock-rtl sans empreinte, un unique miroir .mn-dir-icon et les polices hors ligne de niveau 2 IBM Plex Sans Arabic et Vazirmatn Variable (0 ko sur les chargements latins) animent English, l’arabe du Golfe (RTL), le persan (RTL), le français et l’espagnol avec les calendriers grégorien, solaire hégirien et lunaire hégirien, sans toucher aux primitives stock/ verrouillées par empreinte.",
      "ds.rules.c4Head": "Cinq langues, RTL et typographie multi-calendrier",
      "ds.rules.c5Body":
        "Les 24 emblèmes de collection Trésors cachés proviennent de game-icons.net sous licence Creative Commons Attribution 3.0 (CC BY 3.0).",
      "ds.rules.c5Head": "Attribution ouverte des emblèmes",
      "ds.rules.contractTitle": "Contrat d’architecture",
      "ds.rules.h2.a": "Une seule source de vérité.",
      "ds.rules.h2.b": "Attribution ouverte.",
      "ds.rules.kicker": "Architecture et crédits",
      "ds.scene.overview": "DS · APERÇU",
      "ds.sheet.active": "Actif :",
      "ds.sheet.stamp": "SYSTÈME DE DESIGN",
      "ds.surfaces.c1Body":
        "Barre de fenêtre native assortie au thème sous macOS, Windows et Linux, avec des commandes sobres et encastrées.",
      "ds.surfaces.c1Hint": "Cliquer sur l’état",
      "ds.surfaces.c1Title": "Barre de titre bureau 36 px",
      "ds.surfaces.c2Body":
        "Apparaît au-dessus des sélections de manuscrit pour les styles, ouvertures de chapitre, notes de bas de page et formats de rognage, aux côtés de rails de commentaires droits à rayon 0 px.",
      "ds.surfaces.c2Hint": "Activer les puces",
      "ds.surfaces.c2Title":
        "Barre flottante de mise en forme livre et notes de salle",
      "ds.surfaces.c4Body":
        "Le suivi du cadrage et les badges de couleur de révision WGA restent lisibles dans chaque palette et en mode contraste élevé.",
      "ds.surfaces.c4Hint": "Choisir une couleur",
      "ds.surfaces.c4Title":
        "Bandeau de révision WGA 9 couleurs et Suivi fantôme",
      "ds.surfaces.chipFootnote": "Note de bas de page [1]",
      "ds.surfaces.ghostRail": "Retour à la sc. 14 · Observatoire",
      "ds.surfaces.h2.a": "Une vraie interface,",
      "ds.surfaces.h2.b": "sans décalage de mise en page.",
      "ds.surfaces.intro":
        "Changez de thème ci-dessus ou testez les contrôles ci-dessous. Les primitives de base et les instruments propres à Manent s’adaptent calmement sans déplacer un seul pixel.",
      "ds.surfaces.kicker": "Composants et contrôles",
      "ds.surfaces.notePrivateBody":
        "Ne quitte jamais la salle d’écriture et ne s’imprime jamais en PDF.",
      "ds.surfaces.notePrivateHead": "[[ Note réservée aux auteurs ]]",
      "ds.surfaces.notePublicBody":
        "Raccourcir le second temps avant la corne.",
      "ds.surfaces.notePublicHead": "@julien · Retour studio",
      "ds.surfaces.revChipInit": "Rév. Bleue · 12A",
      "ds.surfaces.statusInit": "Hors ligne · Enregistré sur cet appareil",
      "ds.tel.activeTheme": "Thème actif",
      "ds.tel.contrast": "Contraste papier",
      "ds.tel.count24": "24 thèmes",
      "ds.tel.invariant": "Retours à la ligne invariants",
      "ds.tel.iris": "Iris radial de 420 ms",
      "ds.tel.library": "Bibliothèque de palettes",
      "ds.tel.paperInk": "Encre papier / Papier",
      "ds.tel.polarity": "Polarité",
      "ds.tel.shift": "Décalage de mise en page",
      "ds.tel.skins48": "48 habillages calibrés",
      "ds.tel.source": "Jetons ouverts · Apache 2.0",
      "ds.tel.winTitle": "Habillage de studio actif",
      "ds.themes.dualPolarity": "Double polarité",
      "ds.themes.gemsInit": "Trésors cachés : activés",
      "ds.themes.h2.a": "Vingt-quatre salles.",
      "ds.themes.h2.b": "Quarante-huit habillages calibrés.",
      "ds.themes.intro":
        "Essayez le sélecteur d’apparence de Manent directement sur cette page. Passer de Sombre à Clair déploie un iris radial de 420 ms depuis l’aperçu cliqué ; essayer l’une des 24 palettes de studio déclenche un fondu tonal apaisé de 220 ms. Dans l’application, les 24 noms de palettes, slogans et devises de studio sont adaptés en English, العربية, فارسی, Français et Español.",
      "ds.themes.kicker": "24 thèmes de studio",
      "ds.themes.proofBody": "La pluie tambourine sur la coupole vitrée.",
      "ds.themes.proofHead": "14 INT. OBSERVATOIRE — NUIT",
      "ds.themes.surprise": "Surprenez-moi",
      "ds.typo.h2.a": "Cinq écritures,",
      "ds.typo.h2.b": "un même rythme apaisé.",
      "ds.typo.intro":
        "Basculez entre les cinq écritures embarquées dans Manent pour vérifier en direct les couples de polices, l’interlignage optique, la ponctuation et les chiffres. Les polices arabes et persanes ne se chargent qu’à la demande.",
      "ds.typo.kicker": "Typographie",
      "ds.typo.ladderTitle": "Échelle typographique et rôles de studio",
      "ds.typo.r1Role": "Titrage",
      "ds.typo.r1Sample": "Écrivez partout.",
      "ds.typo.r1Spec": "Inter 650 · serré",
      "ds.typo.r2Role": "Titre de section",
      "ds.typo.r2Sample": "Quand le texte part en tournage.",
      "ds.typo.r2Spec": "Inter 620",
      "ds.typo.r3Role": "Interface et notes",
      "ds.typo.r3Sample": "Raccourcir le second temps avant la corne.",
      "ds.typo.r3Spec": "Inter / IBM Plex Arabic / Vazirmatn",
      "ds.typo.r4Role": "Scénario à chasse fixe",
      "ds.typo.r4Sample": "18 EXT. VOIE DE TRIAGE EST - NUIT",
      "ds.typo.r4Spec": "Courier Prime · 12 pt · 54 lignes/page",
      "ds.typo.r5Role": "Sérif de livre",
      "ds.typo.r5Sample": "La toue cabanée a quitté la berge avant l’aube.",
      "ds.typo.r5Spec": "Source Serif 4 · optique",
    },
    attr: {
      "ds.brand.scaleBgAria": "Aperçu du fond d’échelle optique",
      "ds.brand.scaleStageAria": "Tailles optiques du M relié de 16 px à 64 px",
      "ds.comp.searchPlaceholder":
        "Rechercher un scénario, une scène ou العربية / فارسی…",
      "ds.comp.segAria": "Mode du panneau de studio",
      "ds.credits.tableAria": "Tableau d’attribution game-icons.net CC BY 3.0",
      "ds.custom.calAria": "Système de calendrier",
      "ds.custom.prompterDirAria": "Sens d’écriture du prompteur",
      "ds.custom.revAria": "Couleurs de révision WGA",
      "ds.masthead.toLight": "Passer en mode clair",
      "ds.rtl.dirAria": "Aperçu du sens d’interface",
      "ds.scene.brand": "DS. 01 · MARQUE",
      "ds.scene.cta": "DS · ESSAYER MANENT",
      "ds.scene.eyeHealth": "DS. 06 · CONFORT VISUEL",
      "ds.scene.overview": "DS · APERÇU",
      "ds.scene.rtl": "DS. 05 · LANGUES ET RTL",
      "ds.scene.rules": "DS. 07 · RÈGLES",
      "ds.scene.surfaces": "DS. 04 · COMPOSANTS",
      "ds.scene.themes": "DS. 02 · 24 THÈMES",
      "ds.scene.typography": "DS. 03 · TYPOGRAPHIE",
      "ds.surfaces.c2Aria":
        "Commandes de la barre flottante de mise en forme livre",
      "ds.themes.darkModeAria": "Mode sombre",
      "ds.themes.filterAria": "Filtrer les thèmes de studio",
      "ds.themes.gridAria": "Thème de l’application",
      "ds.themes.lightModeAria": "Mode clair",
      "ds.typo.scriptsAria": "Spécimen d’écriture",
    },
    ui: {
      "dsjs.bidi.readoutLtr":
        "Interface du studio en LTR · Passez en RTL pour voir ce qui s’inverse et ce qui reste fixe",
      "dsjs.bidi.readoutRtl":
        "Interface inversée en RTL · Feuillet imprimé, ligature, ⁦⌘K⁩, hex et timecode restent en LTR fixe",
      "dsjs.bookActive": "Actif : {labels}",
      "dsjs.bookNone": "Aucune surcharge de livre active",
      "dsjs.cal.ummNote":
        "Les dates tabulaires Umm al-Qura peuvent différer d’un jour de l’observation locale du croissant.",
      "dsjs.cal.weekMon": "Semaine à partir du lundi",
      "dsjs.cal.weekSat": "Semaine à partir du samedi",
      "dsjs.cal.weekSun": "Semaine à partir du dimanche",
      "dsjs.comp.matches": "{shown} sur {total} affichés",
      "dsjs.comp.noMatch": "Aucun contrôle de studio correspondant",
      "dsjs.contrast.accentPaper": "Accent / Papier",
      "dsjs.contrast.onAccent": "Sur accent / Accent",
      "dsjs.contrast.paperInk": "Encre papier / Papier",
      "dsjs.contrast.uiDesk": "Encre interface / Bureau",
      "dsjs.copiedSwatch": "{hex} copié ({label})",
      "dsjs.copySwatchAria": "Copier {label} {hex}",
      "dsjs.exploredTally": "{done} sur {total} explorés",
      "dsjs.gemsOff": "Trésors cachés : masqués",
      "dsjs.gemsOn": "Trésors cachés : activés",
      "dsjs.gradeCalibrated": "{grade} · Vérifié",
      "dsjs.gradeLarge": "AA Grand corps",
      "dsjs.palExploreAll": "Explorer les 24 thèmes",
      "dsjs.palGroup": "Outils de la page",
      "dsjs.palHiddenGems": "Trésors cachés",
      "dsjs.palLanguageRtl": "Atelier langues et miroir RTL",
      "dsjs.palSurprise": "Thème de studio surprise",
      "dsjs.palTypography": "Atelier typographique 5 écritures",
      "dsjs.prompter.mirror": "Glace miroir",
      "dsjs.prompter.mirrored": "En miroir",
      "dsjs.prompter.readoutLtr":
        "Texte d’antenne LTR · Repère de lecture sur le bord gauche",
      "dsjs.prompter.readoutMirrored":
        "Miroir de glace sans tain actif · Le repère suit le bord de lecture réfléchi",
      "dsjs.prompter.readoutRtl":
        "Texte cursif RTL (interligne 1,55) · Repère de lecture sur le bord droit",
      "dsjs.revBadge": "Rév. {color} · 12A",
      "dsjs.revBadgeWhite": "Version Blanche · 12",
      "dsjs.revReadout":
        "Révision {color} ({order} sur 9) · L’astérisque marque les lignes modifiées en 12A",
      "dsjs.revReadoutWhite":
        "Version de production Blanche · Pages maîtres verrouillées, sans marques de révision",
      "dsjs.seg.draft":
        "Vue Brouillon · Page de scénario complète et focus sur le curseur",
      "dsjs.seg.history":
        "Historique des versions · Chronologie en lecture seule et carte des scènes modifiées",
      "dsjs.seg.notes":
        "Rail de notes · Les fils restent en marge sans décaler la pagination",
      "dsjs.specOffline": "Hors ligne · Enregistré sur cet appareil",
      "dsjs.specSynced": "Synchronisé · 2 auteurs",
      "dsjs.status.offline":
        "Hors ligne · Continuez d’écrire ; vos retouches restent sur disque jusqu’au retour du réseau",
      "dsjs.status.review":
        "À revoir · Deux retouches qui se recoupent patientent côte à côte, rien n’est écarté",
      "dsjs.status.synced":
        "Synchronisé · Enregistré sur votre appareil et à jour avec la salle",
      "dsjs.swatch.accent": "Accent",
      "dsjs.swatch.desk": "Bureau",
      "dsjs.swatch.paper": "Papier",
      "dsjs.swatch.raised": "Relief",
      "dsjs.switchDark": "Passer en mode sombre",
      "dsjs.switchLight": "Passer en mode clair",
      "dsjs.theme.ambercourt.tagline":
        "Albâtre ensoleillé, héraldique ambre brûlé royal et grenat obsidienne.",
      "dsjs.theme.breakingdesk.tagline":
        "Bleu nuit de soirée électorale et bleu ciel d’antenne net.",
      "dsjs.theme.broadsheet.tagline":
        "Papier journal rosé doux, encre de presse profonde et charbon d’imprimerie.",
      "dsjs.theme.celluloid.tagline":
        "Ocre du désert, ambre tungstène et charbon 70 mm.",
      "dsjs.theme.chiaroscuro.tagline":
        "Encre obsidienne, or ancien bruni et parchemin d’albâtre.",
      "dsjs.theme.clothbound.tagline":
        "Crème chiffon de lin, bleu de Prusse relié et argent doré d’archive.",
      "dsjs.theme.copperplate.tagline":
        "Feuillet d’archive, encre ferro-gallique de brou de noix et vert-de-gris oxydé.",
      "dsjs.theme.globetimber.tagline":
        "Chêne anglais chauffé au soleil, papier chiffon et laiton à la bougie.",
      "dsjs.theme.hyperdrive.tagline":
        "Indigo galactique profond, laiton doré de générique et parchemin de crépuscule double.",
      "dsjs.theme.marquee.tagline":
        "Indigo vitrail royal et or tungstène de plateau.",
      "dsjs.theme.newsdesk.tagline":
        "Clarté d’agence de presse et orange signal d’antenne maîtrisé.",
      "dsjs.theme.nightfreq.tagline":
        "Ardoise lavande crépusculaire, indigo de tour nocturne et menthe phosphore.",
      "dsjs.theme.nightwire.tagline":
        "Obsidienne luisante de pluie, cyan calibré et ambre au sodium.",
      "dsjs.theme.nocturne.tagline":
        "Indigo au clair de lune, sarcelle marine spectrale et parchemin patiné.",
      "dsjs.theme.proscenium.tagline":
        "Programme pur chiffon, velours sang-de-bœuf et expresso chaud de coulisses.",
      "dsjs.theme.reeltoreel.tagline":
        "Aluminium brossé, charbon de bande magnétique et cuivre de VU-mètre.",
      "dsjs.theme.seaandink.tagline":
        "Parchemin sel marin, ardoise d’orage atlantique et or de sextant en laiton.",
      "dsjs.theme.soundbooth.tagline":
        "Noyer acoustique, cuivre de VU-mètre et lin calme de studio.",
      "dsjs.theme.starfleet.tagline":
        "Ivoire de passerelle, ambre de télémétrie chaleureux et liseré pervenche.",
      "dsjs.theme.studio.tagline":
        "Papier d’archive chaleureux et bleu cobalt net.",
      "dsjs.theme.sylvan.tagline":
        "Vélin enluminé, vert mousse émeraude et filigrane d’or patiné.",
      "dsjs.theme.telegraph.tagline":
        "Ivoire télétype, vert forêt de dépêche et émeraude phosphore.",
      "dsjs.theme.velvetbox.tagline":
        "Soie champagne, prune royale d’opéra et or bruni.",
      "dsjs.theme.viridian.tagline":
        "Ardoise menthe architecturale et précision minuit glacée.",
      "dsjs.typo.meta.ar":
        "Arabe · RTL · Quatre graisses calibrées · Chiffres ⁦0–9⁩ · ⁦SIL OFL 1.1⁩",
      "dsjs.typo.meta.en":
        "Anglais · LTR · Linéale variable 100–900 · SIL OFL 1.1",
      "dsjs.typo.meta.es":
        "Espagnol · LTR · Diacritiques complets (Ñ, ¿, ¡) · SIL OFL 1.1",
      "dsjs.typo.meta.fa":
        "Persan · RTL · Variable ⁦100–900⁩ · Demi-espace natif et ۰–۹ · ⁦SIL OFL 1.1⁩",
      "dsjs.typo.meta.fr":
        "Français · LTR · Diacritiques complets (Œ, Ÿ, «  ») · SIL OFL 1.1",
      "dsjs.typo.metrics.ar":
        "Interligne 1,65 · Liaison cursive continue · Signes vocaliques complets",
      "dsjs.typo.metrics.en":
        "Interligne 1,5 · Chiffres tabulaires · Inter + Source Serif 4",
      "dsjs.typo.metrics.es":
        "Interligne 1,5 · Chasse haute pour capitales accentuées · Ponctuation inversée",
      "dsjs.typo.metrics.fa":
        "Interligne 1,7 · Liaison cursive continue · Chiffres persans ۰–۹ près de ⁦18:00⁩ LTR",
      "dsjs.typo.metrics.fr":
        "Interligne 1,5 · Chasse haute pour capitales accentuées · Espace fine insécable",
      "dsjs.whisperQuote": "« {text} »",
    },
  });
})();
