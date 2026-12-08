// Manent compare page French (fr) page pack.
// Pure CSP-clean IIFE: text-only locale registry for ManentI18n.
(function () {
  "use strict";

  window.ManentI18n?.registerPage("fr", "compare", {
    meta: {
      title: "Comparer Manent à 11 logiciels de scénario et d’écriture (2026)",
      description:
        "Manent face à huit logiciels de scénario, un éditeur de documents et deux systèmes de rédaction télévisée, critère par critère avec sources éditeurs. Vérifié le 28 novembre 2026.",
    },
    text: {
      "cmp.cat.browserIntro":
        "Services d’abord conçus pour le navigateur avec offre gratuite et abonnements, où les scénarios résident dans le nuage de l’éditeur. WriterDuet, Arc Studio et Celtx sont des services hébergés sans numéro de version ; chacun a été examiné tel qu’il se présentait ce jour-là.",
      "cmp.cat.browserSlug": "APPLICATIONS NAVIGATEUR · 3 OUTILS COMPARÉS",
      "cmp.cat.count12": "12 critères",
      "cmp.cat.count23": "23 critères",
      "cmp.cat.desktopIntro":
        "Applications payantes installées sur ordinateur, travaillant sur des fichiers locaux, souvent accompagnées d’un compagnon cloud ou mobile. Versions vérifiées : Final Draft 13.5.1, avec Final Draft Cloud et Final Draft Go ; Fade In 5.0.15, avec Fade In Access ; Highland Pro 3.4.1.",
      "cmp.cat.desktopSlug": "APPLICATIONS BUREAU · 3 OUTILS COMPARÉS",
      "cmp.cat.docsIntro":
        "Traitements de texte sur lesquels nombre de salles d’écriture se rabattent, sans formats de scénario natifs. Google Docs est un service hébergé sans numéro de version.",
      "cmp.cat.docsSlug": "ÉDITEURS DE DOCUMENTS · 1 OUTIL COMPARÉ",
      "cmp.cat.newsroomIntro":
        "Systèmes professionnels de conducteurs et de sujets pour l’information télévisée, comparés uniquement sur les lignes où leurs périmètres se recoupent. Versions vérifiées : Avid MediaCentral 2026.4 ; Octopus 13.",
      "cmp.cat.newsroomSlug": "SYSTÈMES DE RÉDACTION · 2 OUTILS COMPARÉS",
      "cmp.cat.newsroomTitle": "Systèmes de rédaction",
      "cmp.cat.ossIntro":
        "Applications de bureau au code source publié (l’une entièrement libre, l’autre à cœur libre). Versions vérifiées : Trelby 2.4.16.2 (octobre 2025) ; Story Architect 0.8.4 (octobre 2026).",
      "cmp.cat.ossSlug": "OPEN SOURCE · 2 OUTILS COMPARÉS",
      "cmp.cta.backOverview": "← Retour à la présentation",
      "cmp.cta.copy":
        "Studio de bureau et serveur auto-hébergé gratuits sous licence Apache 2.0, sans compte requis en local et sans IA rédactionnelle ; des espaces hébergés optionnels et un accompagnement sur site sont prévus. Chaque fichier demeure durablement sur votre disque, avec des sauts de page identiques sur tous les appareils et en PDF.",
      "cmp.cta.deckFoot": "Une page éditeur a changé ?",
      "cmp.cta.deckHead": "En bref · Pourquoi les salles changent d’outil",
      "cmp.cta.eyebrow": "Apache 2.0 · Studio local gratuit · Nuage prévu",
      "cmp.cta.h2.a": "Essayez-le sur votre propre scénario —",
      "cmp.cta.h2.b": "gratuit, hors ligne et open source.",
      "cmp.cta.offlinePill": "100 % hors ligne d’abord",
      "cmp.cta.p1Body":
        "Chaque frappe s’enregistre d’abord sur le disque ; 0 modification perdue sur 200 arrêts brutaux du serveur.",
      "cmp.cta.p1Title": "SQLite local d’abord",
      "cmp.cta.p2Body":
        "Apache 2.0, serveur auto-hébergeable et aucun entraînement sur vos scénarios.",
      "cmp.cta.p2Title": "Zéro IA et zéro enfermement",
      "cmp.cta.p3Body":
        "Cinéma, séries, théâtre, livres, jeux, Ink et conducteurs MOS en direct.",
      "cmp.cta.p3Title": "8 formats + conducteurs",
      "cmp.cta.p4Body":
        "PDF, FDX, Fountain, Word, EPUB 3 et Markdown — le tout hors ligne.",
      "cmp.cta.p4Title": "Import et export propres",
      "cmp.cta.reportLink": "Signaler sur GitHub →",
      "cmp.cta.starCopy":
        "Une étoile sur GitHub aide à garder visible une alternative indépendante et open source.",
      "cmp.cta.starLead": "Ce comparatif vous a été utile ?",
      "cmp.empty.cat":
        "Aucun critère de cette catégorie ne correspond à votre filtre actif.",
      "cmp.empty.global":
        "Aucune ligne ne correspond à votre filtre actuel dans les cinq catégories d’outils.",
      "cmp.empty.reset": "Réinitialiser les filtres",
      "cmp.hero.checked":
        "Vérifié le 28 novembre 2026 à partir des pages officielles de chaque éditeur partout où elles étaient lisibles ; les produits évoluent.",
      "cmp.hero.h1.a": "Onze outils,",
      "cmp.hero.h1.b": "vérifiés un par un.",
      "cmp.hero.issueLink":
        "Repéré une inexactitude ? Ouvrir un ticket sur GitHub →",
      "cmp.hero.lede":
        "Huit logiciels de scénario, un éditeur de documents et deux systèmes de rédaction, chacun face à Manent. Ouvrez n’importe quelle cellule pour lire sa note et sa source éditeur.",
      "cmp.hero.matL": "EN BREF · 5 GARANTIES CLÉS · 4 FAMILLES D’OUTILS",
      "cmp.hero.matR":
        "CHAQUE CELLULE DÉTAILLÉE CI-DESSOUS CITE SA SOURCE ÉDITEUR",
      "cmp.hero.slug": "COMPARATIF SOURCÉ · 11 OUTILS",
      "cmp.hero.summaryLink": "Synthèse en page d’accueil →",
      "cmp.leftOut.count": "5 produits",
      "cmp.leftOut.intro":
        "Seuls les produits actuellement commercialisés ou maintenus figurent dans ce comparatif.",
      "cmp.leftOut.l1":
        "KIT Scenarist : support arrêté en 2023 ; son successeur, Story Architect, est comparé à sa place.",
      "cmp.leftOut.l2":
        "Highland 2 : retiré de la vente ; Highland Pro est comparé à sa place.",
      "cmp.leftOut.l3":
        "Application de bureau Celtx et Celtx Script pour Mac : abandonnée en 2013 et retirée le 4 janvier 2023 ; l’offre cloud actuelle de Celtx est comparée à la place.",
      "cmp.leftOut.l4":
        "AP ENPS : les pages officielles d’AP n’étant pas consultables, la plupart des cellules ne pouvaient être vérifiées auprès de l’éditeur ; le produit reste écarté tant qu’elles ne le seront pas.",
      "cmp.leftOut.l5":
        "Ross Inception : aucune page produit actuelle n’a pu être trouvée.",
      "cmp.leftOut.shortLink": "Lire la version courte en page d’accueil →",
      "cmp.leftOut.slug": "PÉRIMÈTRE · ÉCARTÉS OU ABANDONNÉS",
      "cmp.leftOut.title": "Écartés, et pourquoi",
      "cmp.leftOut.trademarks":
        "Les noms de produits sont des marques déposées de leurs propriétaires respectifs et ne sont cités ici que pour identifier les outils comparés. Manent n’est affilié à aucun d’entre eux.",
      "cmp.legend.disputed":
        "Les sources divergent ; la note présente les deux versions.",
      "cmp.legend.no": "Non proposé.",
      "cmp.legend.paid":
        "Uniquement via un service ou un abonnement payant séparé.",
      "cmp.legend.partly":
        "En partie seulement, ou dans une portion du produit.",
      "cmp.legend.unstated": "Aucune source actuelle ne le précise.",
      "cmp.legend.yes": "Le produit le propose.",
      "cmp.n.001":
        "Application de bureau pour Mac, Windows et Linux, plus une application web hors ligne installable dans tout navigateur récent lorsqu’elle est servie depuis localhost ou un serveur HTTPS auto-hébergé. Sur téléphone, les scénarios sont destinés à la lecture.",
      "cmp.n.002":
        "Final Draft 13 bureau : macOS 12+ et Windows 10+ (la page produit indique Windows 11). Final Draft Cloud : navigateurs web (Chrome, Edge, Safari, Firefox), ce qui selon l’éditeur couvre aussi Linux et Android. Final Draft Go : iPhone et iPad (iOS 16+). Aucune application native Linux ou Android.",
      "cmp.n.003":
        "Application bureau : Windows 7+, macOS 10.10+ (Intel/Apple Silicon), Linux 64 bits (.deb/.rpm/.tar.gz). Web, iPhone/iPad et Android : uniquement via Fade In Access dans un navigateur (installable sur l’écran d’accueil), pas d’application mobile native.",
      "cmp.n.004":
        "Mac (macOS 13+), iPad, iPhone (iOS/iPadOS 26+) et Apple Vision ; ni Windows, ni Linux, ni Android, ni éditeur web. Fling partage une page web de lecture et de commentaires avec des lecteurs.",
      "cmp.n.005":
        "Application de bureau et serveur auto-hébergé gratuits sous Apache 2.0 ; aucun compte requis en local. Des espaces hébergés optionnels et un accompagnement sur site sont prévus.",
      "cmp.n.006":
        "Licence perpétuelle FD13 affichée à 249,99 $ US (199,99 $ US en promotion), deux ordinateurs. Final Draft Suite (FD13 + Cloud) : 99,99 $ US/an (offre Black Friday à 69,99 $ US la première année) ou 16,99 $ US/mois, essai de 5 jours. Mise à niveau à 99,99 $ US (extrait de recherche de la page dédiée). Final Draft Go : abonnement intégré à 3,99 $ US/mois ou 19,99 $ US/an.",
      "cmp.n.007":
        "Licence bureau à 79,95 $ US (réduite de 99,95 $ US), « les mises à jour de Fade In sont gratuites », utilisable sur les ordinateurs Windows/Mac/Linux de l’acheteur ; Mac App Store à 89,99 $ US (Mac uniquement). Fade In Access : 9,95 $ US/mois ou 99,95 $ US/an selon le panneau tarifaire de l’application web Access. La démo gratuite ajoute un filigrane aux exports et exclut la collaboration en temps réel.",
      "cmp.n.008":
        "9,99 $ US/mois ou 59,99 $ US/an après 30 jours d’essai gratuit ; un seul abonnement couvre toutes les plateformes. Si l’abonnement expire, l’application ouvre, imprime et exporte toujours les fichiers. Le développeur indique qu’elle est gratuite pour les étudiants.",
      "cmp.n.009": "Licence Apache 2.0.",
      "cmp.n.010": "Logiciel commercial propriétaire ; code source non publié.",
      "cmp.n.011":
        "Licence propriétaire pour usage individuel ; code source non publié. Le format de fichier natif est l’Open Screenplay Format, un format XML ouvert.",
      "cmp.n.012":
        "Application propriétaire (© 2026 Quote-Unquote LLC). Le format texte brut Fountain créé par la même équipe est une spécification ouverte, mais le code source de l’application n’est pas publié.",
      "cmp.n.013":
        "Chaque modification est d’abord enregistrée sur votre appareil, dans l’application bureau comme dans l’application web installable (servie depuis localhost ou un serveur HTTPS auto-hébergé) ; les changements en attente se synchronisent au retour du réseau. Le navigateur pouvant purger son stockage, l’application de bureau constitue le client durable sur disque.",
      "cmp.n.014":
        "L’application bureau complète fonctionne hors ligne après une connexion initiale unique au premier lancement. Final Draft Cloud (Writer/Vault) requiert Internet ; l’utilitaire Vault Sync synchronise un dossier local vers le nuage (envoi seul par défaut). FD Go stocke ses fichiers en local via l’app Fichiers d’iOS.",
      "cmp.n.015":
        "L’application bureau n’exige aucun compte et enregistre les documents sur l’ordinateur ; Fade In Access (nuage) est optionnel. Le comportement hors ligne d’Access n’est pas documenté.",
      "cmp.n.016":
        "Application native complète travaillant sur fichiers locaux ; la synchronisation iCloud est optionnelle. Les notes de version corrigent le maintien de l’abonnement sans connexion Internet. /Lookup et Fling nécessitent une connexion.",
      "cmp.n.017":
        "Curseurs nominatifs, Suivre, Suivi fantôme passif des scènes (rail fantôme en pointillés et bandeau Retour à… en vues Liste et Cartes), grilles de conducteur en direct en lecture seule Peut lire et Peut commenter, commentaires et suggestions, en direct ou fusionnés après travail hors ligne, inclus dans le serveur auto-hébergé Apache 2.0.",
      "cmp.n.018":
        "Collaboration FD13 : l’hôte partage un identifiant de session ; autant d’utilisateurs FD13 que souhaité modifient le scénario ou le Beat Board en temps réel, avec liste des participants, marqueurs de couleur individuels et discussion. Tous doivent utiliser exactement la même version et révision de FD. Final Draft Cloud qualifie son propre partage de « collaboration asynchrone ». FD Go n’annonce aucune collaboration.",
      "cmp.n.019":
        "Fade In Access permet de travailler sur des documents partagés « séparément ou en même temps » ; les indicateurs de présence ne sont pas documentés. L’ancienne collaboration en temps réel par session (via un serveur de l’éditeur, sans copie conservée) est obsolète mais réactivable dans les Préférences.",
      "cmp.n.020":
        "Aucune co-édition simultanée n’est décrite sur la page produit de l’éditeur ; la synchronisation iCloud sert aux appareils d’un même auteur.",
      "cmp.n.021":
        "Un seul calcul de pagination pour chaque appareil et pour le PDF, figé sur chaque scénario.",
      "cmp.n.022":
        "L’éditeur indique que FD13 « pagine et met en forme automatiquement votre scénario selon les normes de l’industrie » ; aucun engagement trouvé quant à une pagination identique entre FD13, Cloud Writer, FD Go et le PDF. Cloud Writer ne peut pas ouvrir de fichiers contenant des pages verrouillées ou des révisions.",
      "cmp.n.023":
        "L’éditeur précise que « Fade In Access ne pagine pas encore exactement comme la version bureau » et recommande l’application bureau pour une mise en page exacte ; la numérotation et le verrouillage bureau sont conservés (sans affichage) dans Access et réapparaissent à l’impression ou en PDF.",
      "cmp.n.024":
        "L’éditeur ne revendique pas des sauts de page ni un nombre de pages identiques entre appareils et PDF. L’éditeur travaille en texte brut (Fountain/Markdown) et l’Aperçu produit le PDF ; l’export .docx est annoncé comme conservant des couleurs de révision « conformes au PDF ».",
      "cmp.n.025":
        "Pages et scènes verrouillées, pages A, couleurs, astérisques, Publier et Rappeler, PDF de feuilles de service et essai de verrouillage sur une copie.",
      "cmp.n.026":
        "FD13 bureau propose les pages verrouillées (le débordement passe en pages A, p. ex. 3A), les jeux de révisions aux couleurs standard WGA, les pages PDF colorées et les marques de révision (astérisque par défaut). Absent de Final Draft Cloud Writer ; FD Go permet d’afficher et de basculer les jeux de révisions.",
      "cmp.n.027":
        "Verrouillage de pages et de scènes, scènes omises, couleurs de pages de révision (jeu standard, noms modifiables), marques de révision en marge (astérisque par défaut) ; la boîte d’impression accepte des numéros de pages A tels que 100A et A101B.",
      "cmp.n.028":
        "Le mode Révision suit les changements « avec couleur et étoiles en marge » (couleurs et astérisques). Aucun verrouillage de pages ni pages A documentés ; le guide de migration de l’éditeur recommande Final Draft ou Fade In pour les pages verrouillées et les révisions colorées.",
      "cmp.n.029":
        "Chaque session et chaque version nommée, Changements depuis, restauration d’une scène ou du scénario entier, plus l’Historique complet du conducteur (Dans la grille, Côte à côte, Tel qu’il était, badges de différence indépendants de la couleur, et restauration du conducteur entier ou d’une ligne avec sauvegardes « Avant restauration » et garde-fou de fenêtre d’antenne).",
      "cmp.n.030":
        "FD13 : enregistrement automatique et sauvegardes automatiques horodatées en .fdx (1 000 conservées par défaut). Final Draft Cloud : Versions horaires automatiques avec restauration, plus Instantanés nommés (Cloud uniquement, absents de FD13 et FD Go).",
      "cmp.n.031":
        "Bureau : enregistrement automatique, sauvegarde optionnelle d’anciennes versions, Document > Comparer au précédent. L’historique complet des versions fait partie du service payant Fade In Access.",
      "cmp.n.032":
        "Propose une fonction de sauvegardes (ajoutée sur iOS en 3.3 ; le développeur évoque de « nouvelles fonctions de sauvegarde robustes »). Aucun instantané nommé, aucune gestion de brouillons ni navigateur de restauration documentés.",
      "cmp.n.033":
        "Un livre de 2 000 pages dans un seul document ; l’historique reste séparé afin que le texte demeure vif.",
      "cmp.n.034":
        "Éditeur : « il n’existe pas de limite formelle de pages », mais FD est conçu pour les longueurs cinéma/TV ; si un script bien plus long pose souci, l’éditeur recommande de le scinder en plusieurs fichiers. Le stockage Cloud Vault est plafonné à 1 Go sans extension achetable.",
      "cmp.n.035":
        "Aucune limite de pages ni note de performance sur les documents très longs n’a été trouvée.",
      "cmp.n.036":
        "Aucun plafond de pages ni note de performance sur les documents très longs n’a été trouvé.",
      "cmp.n.037":
        "Index de saison et tableau d’épisodes avec auteur, étape, échéance multi-calendrier (grégorien, solaire hégirien, lunaire hégirien) et pagination, un tableau et des retours par tournées.",
      "cmp.n.038":
        "Aucun gestionnaire d’épisodes ou de série dans FD13. Les « Projets » de Final Draft Cloud Vault regroupent plusieurs versions et fichiers dans un dossier ; les modèles FD incluent une Bible de série et les en-têtes peuvent porter un numéro d’épisode.",
      "cmp.n.039":
        "Aucun regroupement par série, épisode ou projet multi-scénarios trouvé dans les fonctions, la base de connaissances ou les notes de version de l’éditeur.",
      "cmp.n.040":
        "Aucun regroupement multi-scénarios par série ou épisode trouvé. {{SERIES}} est un compteur numérique automatique, pas une gestion de série. Le constructeur de page de titre comporte un champ Épisode.",
      "cmp.n.041":
        "Scénario, multi-caméra, théâtre, manuscrit, animation, variétés, script de jeu et Ink, plus le mode continu arabe/persan script.direction, la typographie française et espagnole (U+202F, «  »), les conducteurs Émission et Journal avec modèles réutilisables (Enregistrer comme modèle… par défaut pour le projet ou partagé sur l’espace, Réglages du projet → Modèles) et les images en ligne et habillages d’antenne (Image, Bandeau inférieur, Incrustation épaule, Plein écran) à hauteur de ligne réglable, légendes éditables sur page et sélection sans boîte de dialogue.",
      "cmp.n.042":
        "Les modèles couvrent le scénario (US, BBC, langues étrangères), le téléfilm mono-caméra, la sitcom multi-caméra, la sitcom BBC enregistrée, le théâtre (dont comédie musicale Broadway), la bande dessinée, le manuscrit de roman, le podcast et ImmersivePlay ; aucun modèle audiovisuel deux colonnes ni journal télévisé listé (liste tirée de l’article modèles FD12 de l’éditeur).",
      "cmp.n.043":
        "Modèles intégrés pour cinéma, télévision et théâtre ; pièces radiophoniques et scripts multimédias téléchargeables ; modèles personnalisés. Multi-caméra, animation, jeu/interactif, prose, audiovisuel deux colonnes et journal non mentionnés.",
      "cmp.n.044":
        "14 modèles : Scénario, Multi-caméra, Théâtre, Bande dessinée, Roman, Manuscrit et formats Markdown (p. ex. MLA, Journal). Aucun modèle audiovisuel deux colonnes, jeu/interactif ou rédaction trouvé.",
      "cmp.n.045":
        "Import et export avec notes, dialogues doubles, numéros de scène, marques de révision et images/habillages en ligne. Importe aussi Fountain (avec règles de découpage arabes, persanes, françaises et espagnoles), PDF texte, Word (.docx avec aller-retour bidirectionnel RTL), Markdown (.md) et texte brut, et exporte en EPUB 3 (.epub avec progression RTL native), Word (.docx avec w:bidi/w:rtl natifs) et Markdown (.md) pour livres simples ou en plusieurs parties ; les anciens fichiers .fdr sont reconnus avec marche à suivre pour les enregistrer en .fdx.",
      "cmp.n.046":
        "Format natif : ouvre et enregistre les .fdx (aller-retour). Cloud Writer n’ouvre les .fdx enregistrés par FD13 que s’ils ne contiennent pas de fonctions avancées (révisions, pages verrouillées, suivi des modifications, variantes, étiquettes, images). FD Go édite les .fdx de FD13.",
      "cmp.n.047":
        "Les deux : ouvre, édite et enregistre en .fdx (et ouvre les anciens .fdr) ; l’aller-retour FDX a été amélioré dans les versions 5.0.12 à 5.0.14.",
      "cmp.n.048":
        "Import et export de fichiers Final Draft .fdx. Importe également les fichiers Movie Magic Screenwriter (3.4.0) et convertit les PDF de scénario (« PDF Melting »).",
      "cmp.n.049":
        "Import et export (y compris projections d’images et d’habillages en ligne) ; le Fountain collé se transforme en éléments de scénario.",
      "cmp.n.050":
        "Éditeur : « Final Draft ne peut ni ouvrir ni importer les fichiers .fountain ou .spmd » ; un texte Fountain ne s’importe qu’en l’enregistrant d’abord en .txt brut. Aucun export Fountain trouvé.",
      "cmp.n.051":
        "Fountain figure parmi les formats pris en charge sur la page des fonctionnalités et un éditeur Fountain intégré est cité dans les notes de version ; la liste d’applications du projet Fountain indique que Fade In « importe et exporte les documents Fountain ».",
      "cmp.n.052":
        "Import et export ; Fountain est le format texte natif à l’intérieur des fichiers .highland, et les fichiers .fountain bruts s’éditent directement.",
      "cmp.n.053":
        "Tracé à partir des mêmes sauts de page que l’écran, ligne pour ligne, y compris les espaces fines insécables françaises U+202F et le Ÿ dans les PDF de scénario et de rapports ; images et habillages d’antenne en ligne, exemplaires filigranés et feuilles de service. (Le PDF/impression RTL paginé attend le moteur de mise en page v4 optionnel.)",
      "cmp.n.054":
        "Enregistrer en PDF dans FD13 (couleurs personnalisées, pages de révision colorées), Cloud (Save PDF to Vault) et FD Go. FD13/12 peuvent aussi importer des PDF.",
      "cmp.n.055":
        "« Export direct en PDF », incluant les couleurs de révision et les lots filigranés ; la démo ajoute un filigrane.",
      "cmp.n.056":
        "Export PDF depuis l’Aperçu, plus impression, .docx (3.3.6) et export de scènes individuelles (3.4.0).",
      "cmp.n.057":
        "Commentaires partagés avec @mentions et tournées structurées, [[ Notes réservées aux auteurs privées et séparées, Suggestions, Alternatives et liens de lecture filigranés.",
      "cmp.n.058":
        "ScriptNotes dans FD13, FD Go et Cloud Writer ; sur Cloud, les notes sont attribuées et acceptent les réponses ; des non-abonnés peuvent recevoir un accès Réviseur pour lire et ajouter des ScriptNotes.",
      "cmp.n.059":
        "Notes adhésives, notes et signets dans le Navigateur, étiquettes de production personnalisables.",
      "cmp.n.060":
        "Notes et synopsis en ligne, et cartes de commentaire dans la tablette latérale.",
      "cmp.n.061":
        "Aucune fonction qui écrit à votre place ; vos mots ne servent jamais à entraîner d’IA.",
      "cmp.n.062":
        "Aucune fonction d’écriture IA trouvée sur les pages produit ou l’aide. Politique d’entraînement (centre d’aide, mise à jour du 18 novembre 2026) : « N’ayant pas accès aux données de vos scénarios, nous ne les utilisons pour aucune activité liée à l’intelligence artificielle, telle que l’entraînement de systèmes d’IA à quelque titre que ce soit. » Page Cloud : stockage « protégé contre le moissonnage IA ».",
      "cmp.n.063":
        "Aucune fonction IA trouvée ; l’intégration Grammarly a été retirée en 5.0.11 (27 mars 2026). Politique d’entraînement non trouvée. Conditions Fade In Access (31 mars 2025) : « Nous ne revendiquons aucun droit de propriété intellectuelle sur vos contenus… Vos contenus demeurent les vôtres » et seuls l’utilisateur (et les personnes munies d’identifiants) y accèdent.",
      "cmp.n.064":
        "Aucune fonction présentée comme IA. /Lookup fournit « définitions, rimes et faits généraux » ; selon la page confidentialité, ses requêtes « peuvent transiter par un service externe », et l’éditeur indique « Nous ne conservons ni le texte des requêtes ni les réponses ». Son infrastructure n’est pas précisée. Politique d’entraînement non trouvée ; la page confidentialité affirme « Votre travail ne touche jamais nos serveurs ».",
      "cmp.n.065":
        "Sur votre appareil et sur un serveur que vous hébergez, avec stockage hors ligne d’abord des ressources projet pour les images en ligne ; tout s’exporte hors ligne, dans tout format ou en Archive de projet, à tout moment.",
      "cmp.n.066":
        "Les fichiers bureau sont des .fdx locaux ; les fichiers Cloud résident dans le Vault de l’éditeur (téléchargeables par fichier ou par Projet ; supprimés 30 jours après expiration de l’abonnement). Conditions (mises à jour le 23 février 2026) : « Vous conservez la propriété de tout contenu que vous soumettez ». Les sessions de collaboration transitent par AWS sans stockage serveur, selon l’éditeur.",
      "cmp.n.067":
        "La version bureau enregistre en local au format XML ouvert (OSF) et exporte en FDX, Fountain, DOCX, RTF, PDF et autres. Access héberge les données chiffrées au Canada et/ou aux États-Unis ; la suppression du compte efface les contenus. Conditions : « Vos contenus demeurent les vôtres. »",
      "cmp.n.068":
        "Fichiers .highland locaux (archive TextBundle contenant du texte brut) dans le stockage de l’utilisateur ou iCloud. Exporte en Fountain, FDX, PDF et docx, y compris après expiration. Page confidentialité : « Votre travail vous appartient » et « Nous ne conservons aucune copie ».",
      "cmp.n.069":
        "Interface en cinq langues (anglais, arabe du Golfe RTL, persan RTL, français, espagnol) avec calendriers grégorien, solaire hégirien et lunaire hégirien, lien WCAG 2.4.1 Aller au contenu, navigation clavier d’abord incluant une palette de commandes bilingue ⌘K (réglages sur place, accès direct aux panneaux et Préférences, filtres de portée), raccourcis compatibles AZERTY/arabe et prise en charge des lecteurs d’écran vérifiée par audits axe automatisés dans les cinq langues et à 200 % de zoom (pas encore testée avec des utilisateurs de lecteurs d’écran).",
      "cmp.n.070":
        "Rapport de conformité d’accessibilité publié (VPAT 2.4) pour Final Draft 12, daté du 29 septembre 2022, testé avec NVDA, JAWS et VoiceOver : « globalement partiellement pris en charge ». Les notes de version FD 13.5.0 citent une prise en charge JAWS améliorée sous Windows. Aucun rapport trouvé pour FD13.",
      "cmp.n.071":
        "Aucune déclaration d’accessibilité ni VPAT trouvé sur fadeinpro.com ; la fiche Mac App Store indique que le développeur n’a pas encore précisé les fonctions d’accessibilité prises en charge. Une fonction de lecture vocale Table Read existe.",
      "cmp.n.072":
        "Aucune déclaration d’accessibilité ni VPAT, et l’App Store indique que « le développeur n’a pas encore indiqué les fonctions d’accessibilité prises en charge par cette application ». Les notes de version mentionnent des améliorations VoiceOver (3.3.4, 3.4.0).",
      "cmp.n.073":
        "Un seul programme serveur, lancé sur une machine accessible à votre salle, avec des rôles d’édition, de commentaire ou de lecture (dont des conducteurs en direct en lecture seule Peut lire) et un pont optionnel Broadcast MOS 2.8.5 / Autoscript WinPlus-IP.",
      "cmp.n.074":
        "Application bureau, sans serveur ; Final Draft Cloud est hébergé exclusivement par l’éditeur.",
      "cmp.n.075":
        "Application bureau, sans serveur ; Fade In Access et l’ancien serveur de collaboration sont exploités par l’éditeur.",
      "cmp.n.076": "Application bureau, sans serveur.",
      "cmp.n.077":
        "Points d’accès en lecture seule /api/v1/{folder,lines,fdx,ink} avec clés API d’espace mk_ révocables (n’exposant jamais Privé ni Corbeille), plus notifications fiables de commentaires par Webhook, Slack et courriel Resend.",
      "cmp.n.078":
        "Application bureau sans API REST d’espace documentée ni notifications sortantes Webhook ou Slack sur les commentaires.",
      "cmp.n.079":
        "Application bureau locale ; aucune API REST d’espace ni notification sortante Webhook ou Slack documentée.",
      "cmp.n.080":
        "Recherche plein texte sur l’espace (type:, folder:, after:, before:, expressions exactes) avec normalisation orthographique arabe et persane, palette de commandes bilingue ⌘K (actions contextuelles, accès rapides, filtres de portée et recherche dans le corps), recherche locale hors ligne sur bureau, dossiers imbriqués, Favoris personnels, dossier Privé et Corbeille récupérable pendant 30 jours.",
      "cmp.n.081":
        "Repose sur les dossiers, la recherche de fichiers et la Corbeille du système d’exploitation pour les fichiers locaux, plutôt que sur une bibliothèque d’espace partagée avec Corbeille 30 jours.",
      "cmp.n.082":
        "Repose sur les dossiers, la recherche de fichiers et la Corbeille du système d’exploitation pour les fichiers locaux.",
      "cmp.n.083":
        "Repose sur les dossiers du Finder macOS, la recherche Spotlight et la Corbeille pour les fichiers locaux.",
      "cmp.n.084":
        "Renommage de personnage en une seule annulation, Mode concentration, Lire à voix haute, objectifs quotidiens et sprints, Détails → Chiffres, rapports CSV et PDF par personnage, scène et décor, et export CSV des répliques de reprise d’animation.",
      "cmp.n.085":
        "Rapports intégrés par scène, personnage, distribution, décor et statistiques, renommage de personnage et dictée / lecture vocale sur bureau.",
      "cmp.n.086":
        "Rapports intégrés par scène, distribution, décor, dialogue et statistiques, ainsi que des outils de renommage de personnage.",
      "cmp.n.087":
        "Inclut l’Analyse de genre, des sprints/objectifs et des outils de concentration ; les rapports de production CSV/PDF par scène, décor ou reprises d’animation ne sont pas mentionnés.",
      "cmp.n.088":
        "Compilateur Ink intégré en Web Worker avec diagnostics en ligne, mode interactif Jouer à côté en direct pour Script de jeu et Ink (relecture, repères de marge visités, édition en direct des variables), export .ink et JSON Ink compilé, ainsi qu’exports JSON et XML des répliques de Script de jeu à identifiants stables.",
      "cmp.n.089":
        "Aucun compilateur ou lecteur Ink intégré ni export JSON/XML de répliques à identifiants stables documenté.",
      "cmp.n.090":
        "Navigateur web ; application bureau pour Mac (Universel), Windows et Linux 32/64 bits (offres payantes) ; application iOS/iPadOS (App Store, iOS 13+ requis) ; application Android (fiche Google Play existante ; version et date illisibles).",
      "cmp.n.091":
        "Navigateur web (Online Studio, navigateurs bureau et mobile). Application web Celtx Screenplay pour Windows et Android, installable sur iPhone via Safari. Aucune application native Mac, iOS ou Linux ; l’application Mac a été arrêtée en 2023.",
      "cmp.n.092":
        "Gratuit (3 projets) ; Plus à 9,99 $ US/mois ou 89,88 $ US/an ; Pro à 11,99 $ US/mois ou 107,88 $ US/an ; Premium à 13,99 $ US/mois ou 125,88 $ US/an (facturation annuelle affichée à 7,49 / 8,99 / 10,49 $ US par mois). La relecture IA via ScreenplayProof se paie par scénario (20 $ US, ou 30 $ US avec remise en forme).",
      "cmp.n.093":
        "Gratuit 0 $ US (2 scénarios, filigrane PDF, navigateur seul) ; Essentials à 69 $ US/an (applications bureau et iOS, scénarios illimités) ; Pro à 99 $ US/an (invitations de collaborateurs, historique, révisions, plan, formats personnalisés) ; essai Pro de 7 jours ; modules IA achetés en crédits. L’App Store indique un achat intégré Pro à 99,99 $ US et précise qu’iOS exige un abonnement Pro annuel, tandis que la page tarifs inclut l’app iPhone et iPad dans Essentials.",
      "cmp.n.094":
        "Gratuit (1 projet). Par mois en facturation annuelle : Writer à 11,24 $ US, Writer Pro à 18,74 $ US, Team à partir de 44,99 $ US (3 à 15 membres). Offres Éducation et Étudiants : sur devis. Les tarifs mensuels se chargent dynamiquement et n’ont pas été relevés.",
      "cmp.n.095":
        "Logiciel propriétaire ; aucun code source publié ni licence open source trouvé.",
      "cmp.n.096":
        "Propriétaire ; les Conditions indiquent que le service et ses fonctions « sont et demeureront la propriété exclusive d’Arc Studio ».",
      "cmp.n.097":
        "Le produit actuel est un SaaS propriétaire. L’ancien logiciel de bureau (2.9.7 et antérieurs) a été abandonné en 2013 et n’est plus proposé.",
      "cmp.n.098":
        "Les modifications hors ligne se synchronisent ensuite : l’application bureau conserve les changements en mémoire locale et le navigateur dans son cache jusqu’à reconnexion ; la déconnexion efface les données locales non synchronisées. Les tarifs listent « Écriture hors ligne avec synchronisation automatique » à partir de Plus. WriterSolo est décrit par l’éditeur comme « totalement hors ligne, basé sur fichiers » (FAQ 2018) et « hors ligne uniquement » (politique de confidentialité actuelle).",
      "cmp.n.099":
        "Les modifications hors ligne se synchronisent ensuite : l’édition hors ligne « n’est prévue que pour l’application, pas pour la version navigateur » (le navigateur ne tolère que les coupures brèves) ; les changements sont sauvegardés localement et synchronisés à la reconnexion ; « les fonctions avancées ne seront pas disponibles ». L’application bureau requiert Essentials ou Pro.",
      "cmp.n.100":
        "Le mode hors ligne d’Online Studio a été arrêté le 19 septembre 2023. L’application Celtx Screenplay (scénarios Cinéma et TV uniquement) promet de « travailler hors ligne et synchroniser plus tard ». Le Studio conserve un cache local dans le navigateur lorsqu’un enregistrement dans le nuage n’aboutit pas.",
      "cmp.n.101":
        "Co-écriture en temps réel avec un nombre illimité de collaborateurs ; présence indiquée par avatars sur le document et surlignage coloré de la ligne du curseur de chaque participant, plus aller-à-l’utilisateur et défilement miroir ; discussion texte et vidéo. Inviter des éditeurs exige Plus ou supérieur ; l’offre Gratuite permet d’inviter en lecture seule et de rejoindre des projets.",
      "cmp.n.102":
        "Co-écriture en temps réel avec texte coloré par auteur et avatars des collaborateurs dans la barre supérieure ; discussion dans le scénario, appels Zoom, copies de branches privées avec fusion. Inviter des collaborateurs exige Pro ; collaborer fonctionne en Gratuit ; des invités peuvent rejoindre un scénario autonome sans compte.",
      "cmp.n.103":
        "« Écriture simultanée en temps réel avec indicateurs de présence », curseurs et avatars des collaborateurs dans l’Online Studio sur navigateur bureau. L’offre gratuite inclut la « collaboration temps réel avec présence ».",
      "cmp.n.104":
        "L’éditeur affirme que WriterDuet « donne un nombre de pages identique sur tous les appareils et en PDF » (billet de blog éditeur de 2018, mis à jour en 2019) ; non vérifié de manière indépendante.",
      "cmp.n.105":
        "L’éditeur indique que les scénarios respectent les normes de l’industrie ; aucune garantie trouvée quant à des sauts de page et une pagination identiques entre appareils et PDF.",
      "cmp.n.106":
        "L’éditeur indique que les scénarios suivent les directives Academy Nicholl, mais ne revendique pas une pagination identique entre appareils. Les scénarios passés par la « Boîte d’impression simplifiée » (p. ex. écritures non latines) utilisent l’impression du navigateur et peuvent nécessiter des ajustements de pagination.",
      "cmp.n.107":
        "Offre Pro : Verrouillage des pages avec pages A (le débordement passe en page 2A ; un nouveau verrouillage donne 1AA, 2AA), numéros de lignes verrouillables, Omettre une scène, couleurs de texte et de papier de révision prédéfinies (Bleu, Rose, Or), astérisques dans la marge droite, export PDF des seules pages révisées.",
      "cmp.n.108":
        "Verrouillage de pages (Réglages > Production > Verrouiller les pages), révisions colorées sur instantanés, marques de changement (« étoiles ») en marge droite, suivi rétroactif par rapport à n’importe quelle version ; la numérotation en pages A n’est pas décrite sur les pages éditeur. La gestion des révisions est réservée à Pro.",
      "cmp.n.109":
        "Le mode Révision (Cinéma et TV uniquement, certaines offres payantes) offre des couleurs de révision standard, des astérisques sur les lignes modifiées à l’impression, plusieurs jeux de révisions et des numéros de scènes verrouillés avec scènes A (1A, 1B). Les pages verrouillées et pages A ne sont pas documentées.",
      "cmp.n.110":
        "Offre Premium : Time Machine avec instantanés automatiques et manuels en lecture seule, ouverture en panneau scindé, copie vers un document éditable ; l’historique par ligne et l’« Historique infini des lignes et documents » sont réservés à Premium.",
      "cmp.n.111":
        "Offre Pro : instantanés automatiques après dix minutes d’inactivité, instantanés nommés et révisions colorées, historique complet, comparaison entre versions et récupération de texte coupé, versions alternatives/branches avec fusion.",
      "cmp.n.112":
        "Historique automatique avec versions nommées et favorites ; la restauration est réservée aux abonnés (lecture seule en Gratuit). Les versions nommées de scénario relèvent des offres payantes.",
      "cmp.n.113":
        "L’éditeur indique que l’offre gratuite n’a « ni filigrane ni limite de pages » ; aucune limite de longueur ni recommandation de performance pour les scénarios très longs n’a été trouvée.",
      "cmp.n.114":
        "L’offre gratuite est limitée à 2 scénarios ; aucune limite de longueur ni recommandation de performance pour les scénarios très longs n’a été trouvée.",
      "cmp.n.115":
        "L’offre gratuite annonce des « pages illimitées (Cinéma et TV et Théâtre) ». Aucune note de performance sur les scénarios très longs n’a été trouvée.",
      "cmp.n.116":
        "Flux épisodique : un projet réunit un document par épisode, rangé en dossiers avec pages de titre et ressources ; export multi-documents en un seul PDF. Réunir plusieurs documents dans un projet requiert une offre payante.",
      "cmp.n.117":
        "Projets et dossiers ; projets « Série TV avec séquencier » associant plan de saison et bible aux scénarios et plans de chaque épisode. Les tarifs placent les plans de saison en Pro « avec 2 collaborateurs » ; une édition Showrunner ajoute la gestion de salle (sur démonstration).",
      "cmp.n.118":
        "Projets épisodiques pour Cinéma et TV, Théâtre et Audiovisuel multi-colonnes, avec catalogue maître, distribution et équipe, budget et planning communs aux épisodes (Writer Pro et au-delà).",
      "cmp.n.119":
        "Modèles : scénario, théâtre (US, UK, compact), sitcom multi-caméra et mono-caméra, audiovisuel deux colonnes (et inversé), réalité virtuelle, livre, bande dessinée, radio/podcast, scénario de droite à gauche et arabe, notes ; modèles personnalisés sur Pro. Aucun modèle dédié jeu à embranchements ou rédaction listé.",
      "cmp.n.120":
        "Modèles d’éléments pour scénario de cinéma et de télévision (avec coupures d’actes) ; éléments et modèles personnalisés sur Pro. Aucun modèle officiel de théâtre, multi-caméra, audiovisuel, prose, interactif ou rédaction trouvé sur les pages éditeur.",
      "cmp.n.121":
        "Éditeurs actuels : scénario Cinéma et TV, Théâtre (américain/international), Audiovisuel multi-colonnes. Les jeux relèvent du produit distinct Gem. Les anciens formats Bande dessinée, Pièce audio, Sketch, Roman et AV deux colonnes sont passés en téléchargement seul en mai 2022. Aucun modèle multi-caméra, animation ou rédaction trouvé.",
      "cmp.n.122":
        "Import et export de fichiers Final Draft .fdx (export avec ou sans notes) ; disponible dès l’offre gratuite.",
      "cmp.n.123":
        "Import et export de fichiers Final Draft .fdx (les images contenues dans les FDX ne sont pas importées) ; export inclus dans l’offre gratuite.",
      "cmp.n.124":
        "Import uniquement (.fdx). Les exports de scénario documentés sont PDF, .txt et .fountain.",
      "cmp.n.125":
        "Import et export de fichiers .fountain ; le collage de texte Fountain est également converti.",
      "cmp.n.126":
        "Import de fichiers texte/Fountain et export en Fountain/Texte ; export inclus dans l’offre gratuite.",
      "cmp.n.127":
        "Import .fountain ; « Exporter vers le scénario » écrit en .txt ou .fountain.",
      "cmp.n.128":
        "Export PDF avec options pour les notes et commentaires, les seules pages révisées, des pages ou scènes précises ; import PDF également pris en charge ; sécurité PDF et filigranes sur Pro.",
      "cmp.n.129":
        "Export PDF sur toutes les offres, avec filigrane sur l’offre gratuite ; import PDF également pris en charge ; les entrées d’historique et comparaisons s’exportent en PDF.",
      "cmp.n.130":
        "Impression et téléchargement PDF sur toutes les offres ; filigranes, révisions colorées et listes de scènes/personnages sur les offres payantes.",
      "cmp.n.131":
        "Commentaires en ligne avec réponses, @mentions, pièces jointes, couleurs, résolution, filtres et export dans le PDF ; disponibles sur toutes les offres.",
      "cmp.n.132":
        "Commentaires avec réponses, @mentions, étiquettes personnalisées, résolution et tri ; inclus en Gratuit ; liens de retour sur Pro.",
      "cmp.n.133":
        "Commentaires ancrés dans le texte avec réponses, couleurs, @mentions, résolution/réouverture et courriels récapitulatifs quotidiens. L’offre gratuite est plafonnée à 5 commentaires ; les commentaires ne s’impriment pas.",
      "cmp.n.134":
        "Services payants propulsés par grands modèles de langage : ScreenplayProof (relecture IA, 20/30 $ US par scénario), ScreenplayIQ, ScreenplayChat, PitchTrailer. Politique de confidentialité : « Nous n’effectuons aucun entraînement d’IA nous-mêmes et… les politiques de nos fournisseurs de LLM restreignent l’utilisation des données transmises pour entraîner leurs modèles. Nous n’envoyons vos données à des ressources LLM que si vous utilisez nos services LLM. »",
      "cmp.n.135":
        "IA optionnelle payée en crédits sur Essentials et Pro : lecture de table, images de personnages et d’histoire, assistant de recherche, attribution automatique des voix, dépouillements et synopsis de scènes. Politique de confidentialité : « Nous n’autorisons pas nos prestataires d’IA à utiliser le Contenu Client pour entraîner leurs modèles d’IA généralistes ou fondationnels. » La FAQ IA ajoute que les requêtes d’images peuvent servir à entraîner des modèles.",
      "cmp.n.136":
        "Nuage de l’éditeur (Firebase, AWS) par défaut, avec sauvegardes externes automatiques sur disque dur, Dropbox, Google Drive ou par courriel dans jusqu’à 12 formats ; export complet de projet .wdz sur toutes les offres. Conditions : « Vous conservez tous vos droits de propriété préalables sur vos scénarios soumis », avec licence non exclusive accordée à WriterDuet pour fournir ses services.",
      "cmp.n.137":
        "Nuage de l’éditeur d’abord, avec sauvegardes locales (application bureau uniquement) et sauvegardes Google Drive optionnelles ; Conditions : « Vous pouvez exporter vos données à tout moment » et « Vous conservez l’intégralité de vos droits sur tout contenu soumis », en accordant à Arc Studio « le droit d’afficher ce contenu ».",
      "cmp.n.138":
        "Nuage de l’éditeur (infrastructure Amazon). L’export s’effectue par scénario (PDF, .txt/.fountain) ; aucun outil d’export global du compte trouvé. Conditions : « Nous n’acquérons aucun droit, titre ni intérêt… sur vos Données » ; les données restent exportables pendant 30 jours après résiliation.",
      "cmp.n.139":
        "Aucune déclaration d’accessibilité, VPAT ni documentation lecteur d’écran trouvé ; la fiche App Store indique que le développeur « n’a pas encore indiqué les fonctions d’accessibilité prises en charge par cette application ».",
      "cmp.n.140":
        "VPAT 2.4 publié (WCAG 2.0/2.1 A et AA) pour Celtx Studio, daté de septembre 2026, issu d’une évaluation interne. Il mentionne une prise en charge partielle sur certains critères, p. ex. 2.1.1 Clavier : « les éditeurs de scénario ne prennent pas entièrement en charge le pilotage au clavier ».",
      "cmp.n.141":
        "Service cloud hébergé ; aucune option serveur auto-hébergé proposée sur les pages tarifs ou aide. WriterSolo est une application locale sur fichiers, sans serveur.",
      "cmp.n.142":
        "La page Showrunner Edition indique « Prêt pour l’entreprise : exécutez Arc Studio sur votre propre infrastructure en gardant le plein contrôle de votre propriété intellectuelle » (sur devis/démonstration uniquement ; aucune documentation publique d’auto-hébergement).",
      "cmp.n.143":
        "SaaS uniquement ; aucune option d’auto-hébergement trouvée sur les pages tarifs ou légales.",
      "cmp.n.144":
        "Aucun guide public d’API REST d’espace ni de notifications sortantes Webhook/Slack sur les commentaires trouvé sur les pages actuelles de l’éditeur.",
      "cmp.n.145":
        "Aucun guide public d’API REST d’espace ni de notifications sortantes Webhook/Slack sur les commentaires trouvé sur les pages tarifs ou produit actuelles.",
      "cmp.n.146":
        "Des dossiers de portfolio et une Corbeille cloud sont fournis en ligne ; la recherche plein texte hors ligne sur nœud local à travers l’espace n’est pas mentionnée.",
      "cmp.n.147":
        "Espaces et dossiers de projets cloud en ligne ; la recherche plein texte hors ligne sur l’espace n’est pas mentionnée.",
      "cmp.n.148":
        "Dossiers de studio et projets archivés dans le nuage ; aucune recherche plein texte hors ligne sur l’espace n’est proposée.",
      "cmp.n.149":
        "Inclut des rapports de scénario, des objectifs/statistiques et des outils de lecture vocale dans les offres payantes.",
      "cmp.n.150":
        "Mode concentration et rapports de scénario sur les offres payantes ; l’export CSV des répliques de reprise d’animation n’est pas mentionné.",
      "cmp.n.151":
        "Dépouillement et rapports de production sur les offres payantes ; les outils d’écriture hors ligne et l’export CSV des répliques de reprise d’animation ne sont pas mentionnés.",
      "cmp.n.152":
        "Propose un outil distinct d’écriture interactive Jeu et VR sur les offres payantes ; aucun compilateur ni lecteur Ink intégré documenté.",
      "cmp.n.153":
        "Windows, Linux (Fedora, Debian/Ubuntu, Flatpak, tar.gz) et macOS via le paquet PyPI de la v2.4 ; ni web, ni iOS, ni Android.",
      "cmp.n.154":
        "Bureau Windows, macOS, Linux ; mobile iOS/iPadOS et Android (v0.2.0) ; aucune application web.",
      "cmp.n.155": "Gratuit (« C’est gratuit ! ») ; aucune offre payante.",
      "cmp.n.156":
        "Gratuit 0 $ US ; Pro à 4,17 $ US/mois facturé annuellement ou 150 $ US à vie ; Creator à 8,34 $ US/mois facturé annuellement ; remise éducation de 50 % ; packs de crédits IA de 10 à 100 $ US.",
      "cmp.n.157":
        "GPL-2.0 (métadonnées de licence GitHub) ; code source sur GitHub.",
      "cmp.n.158":
        "Le dépôt public est sous GPL-3.0, mais le README précise qu’il référence des sous-modules privés pour le nuage et les fonctions commerciales ; les fonctions Pro/Creator sont payantes.",
      "cmp.n.159":
        "Application bureau travaillant sur fichiers locaux ; application complète hors ligne (aucune fonction en ligne documentée).",
      "cmp.n.160":
        "Application bureau avec fichiers projet locaux (« Enregistrer en fichier local ») ; le comportement hors ligne des projets cloud n’est pas documenté.",
      "cmp.n.161":
        "Aucune fonction collaborative listée ; application bureau mono-utilisateur.",
      "cmp.n.162":
        "L’offre Creator liste la « Collaboration en temps réel » et le stockage cloud ; rôles de co-auteur Éditeur, Commentateur, Lecteur ; présence et curseurs non documentés.",
      "cmp.n.163":
        "L’éditeur indique qu’il « garantit le bon format et la bonne pagination de scénario » et « se comporte à l’identique sur toutes les plateformes en produisant exactement la même sortie » ; moteur PDF intégré.",
      "cmp.n.164":
        "Aucun engagement éditeur trouvé quant à une pagination identique entre appareils et PDF.",
      "cmp.n.165":
        "Aucune marque de révision, couleur, page verrouillée ou page A documentée ; le manuel propose Outils/Comparer les scénarios (PDF des passages modifiés) et des numéros de scènes optionnels en PDF.",
      "cmp.n.166":
        "Le code source comporte un « Mode révision » à niveaux de couleurs, des astérisques en marge PDF et des numéros de scènes verrouillables ; ni pages verrouillées ni pages A trouvées ; non décrit dans la documentation d’aide.",
      "cmp.n.167":
        "Ni brouillons ni instantanés ; Comparer les scénarios permet de comparer deux fichiers de scénario.",
      "cmp.n.168":
        "Plusieurs brouillons au sein d’un projet (README) ; un « Mode historique des modifications de document » est annoncé pour la série 0.9.X.",
      "cmp.n.169":
        "Aucune limite indiquée ; le manuel suggère d’allonger l’intervalle de pagination automatique sur les machines lentes.",
      "cmp.n.170": "Aucune limite indiquée trouvée.",
      "cmp.n.171":
        "Plusieurs scénarios peuvent être ouverts en onglets ; aucun regroupement par épisode ou série documenté.",
      "cmp.n.172":
        "Projets de série TV réunissant « Tous les épisodes dans un seul projet » ; article d’aide consacré aux projets multi-épisodes.",
      "cmp.n.173": "Scénario uniquement.",
      "cmp.n.174":
        "Scénario, série TV, théâtre, roman, plus bande dessinée, pièce audio, présentation et texte libre ; ni multi-caméra, ni jeu/interactif, ni audiovisuel deux colonnes, ni rédaction trouvés.",
      "cmp.n.175": "Import et export XML Final Draft.",
      "cmp.n.176": "Import depuis Final Draft et export FDX.",
      "cmp.n.177": "Import et export Fountain.",
      "cmp.n.178": "Import .fountain et export Fountain.",
      "cmp.n.179":
        "Moteur PDF intégré configurable avec incorporation des polices et PDF filigranés.",
      "cmp.n.180":
        "Export PDF avec filigrane, marques de révision et numéros de scènes optionnels ; exporte aussi en DOCX.",
      "cmp.n.181":
        "Élément « Note » en ligne dans le scénario, omis ou encadré en PDF au choix ; pas de fils de commentaires.",
      "cmp.n.182":
        "Mode révision : commentaires avec réponse et résolution, surlignages de texte et de fond ; les commentaires de co-auteurs exigent un abonnement Creator.",
      "cmp.n.183":
        "Aucune fonction IA trouvée ; politique d’entraînement sans objet.",
      "cmp.n.184":
        "Assistant IA (reformuler, développer, raccourcir, résumer, traduire, rédiger un synopsis ou un roman) via crédits payants ; la page d’accueil cite la « technologie ChatGPT ». Politique d’entraînement introuvable : les conditions d’utilisation et la politique de confidentialité ne mentionnent pas l’IA.",
      "cmp.n.185":
        "Fichiers .trelby locaux sur la machine de l’utilisateur ; aucun nuage éditeur ; export en PDF, FDX, Fountain, RTF, HTML et texte.",
      "cmp.n.186":
        "Fichiers .starc locaux ou nuage éditeur (Creator) ; export DOCX/PDF/FDX/Fountain ; conditions : « Vous êtes propriétaire de tout ce que vous créez avec STARC. »",
      "cmp.n.187":
        "Aucune déclaration d’accessibilité ni documentation lecteur d’écran trouvée.",
      "cmp.n.188":
        "Aucune déclaration d’accessibilité ni documentation lecteur d’écran trouvée ; l’aide comprend un article sur la mise à l’échelle de l’interface.",
      "cmp.n.189":
        "Le nuage est un service éditeur ; le README précise que les sous-modules cloud sont privés.",
      "cmp.n.190":
        "Application bureau locale autonome, sans API REST d’espace ni notifications sortantes.",
      "cmp.n.191":
        "Aucune API REST publique d’espace ni notification sortante Webhook/Slack sur les commentaires documentée dans le dépôt.",
      "cmp.n.192":
        "Repose sur les dossiers, la recherche de fichiers et la Corbeille du système d’exploitation pour les fichiers locaux.",
      "cmp.n.193":
        "Arborescence de projet locale avec navigation interne ; les filtres de recherche plein texte sur espace partagé et la Corbeille 30 jours ne sont pas mentionnés.",
      "cmp.n.194":
        "Inclut des rapports PDF par scène, décor, personnage et dialogue ; Lire à voix haute, les sprints et le CSV des répliques de reprise d’animation ne sont pas inclus.",
      "cmp.n.195":
        "Inclut des statistiques de scénario et des sprints d’écriture ; l’export CSV des répliques de reprise d’animation n’est pas mentionné.",
      "cmp.n.196":
        "Application bureau dédiée au seul scénario ; aucun compilateur/lecteur Ink ni export de données de répliques de jeu.",
      "cmp.n.197":
        "Web (tout système de bureau via navigateur) plus applications Android et iOS/iPadOS ; aucune application native Mac, Windows ou Linux.",
      "cmp.n.198":
        "Gratuit avec un compte Google ; Workspace Starter à 5,90 £, Standard à 11,80 £, Plus à 18,40 £ par utilisateur et par mois en facturation mensuelle (affichés en GBP pour la région consultée) ; Enterprise sur devis.",
      "cmp.n.199": "Service hébergé propriétaire.",
      "cmp.n.200":
        "Les modifications hors ligne se synchronisent ensuite : création, lecture et édition hors ligne dans Chrome ou Edge avec l’extension Google Docs hors connexion, ou sur mobile pour les fichiers marqués « Disponible hors connexion ».",
      "cmp.n.201":
        "« Plusieurs personnes peuvent travailler en même temps sur le même document » ; les curseurs nominatifs colorés sont décrits dans des guides tiers, pas sur la page Google consultée.",
      "cmp.n.202":
        "Aucun engagement éditeur trouvé sur une pagination identique entre appareils et PDF.",
      "cmp.n.203":
        "Aucune page verrouillée, page A, couleur de révision ou marque de révision.",
      "cmp.n.204":
        "Historique des versions avec restauration ; jusqu’à 40 versions nommées par document.",
      "cmp.n.205":
        "Limite indiquée : « Jusqu’à 1,02 million de caractères » ; fichiers texte convertis jusqu’à 50 Mo.",
      "cmp.n.206":
        "Aucune fonction série ou épisode ; uniquement le stockage généraliste Drive.",
      "cmp.n.207":
        "Traitement de texte généraliste ; aucun format natif de scénario (des modules complémentaires tiers existent sur Marketplace, non comptés ici).",
      "cmp.n.208":
        "Aucun import ni export FDX natif (uniquement via modules tiers, non comptés).",
      "cmp.n.209":
        "Aucun Fountain natif ; les exports incluent Markdown, pas Fountain (modules tiers non comptés).",
      "cmp.n.210":
        "Exporte en PDF, DOCX, ODT, RTF, TXT, HTML, EPUB et Markdown.",
      "cmp.n.211":
        "Commentaires avec émojis et attribution de tâches ; mode Suggestion pour accepter ou refuser les modifications.",
      "cmp.n.212":
        "Gemini dans Docs (rédiger et réviser, produire des documents, images et audio) dans les offres Workspace et Google AI ; Google précise : « Workspace n’utilise pas les données clients pour entraîner des modèles sans autorisation ou instruction préalable du client » ; pour les offres Google AI, Gemini « n’utilise pas votre contenu pour entraîner ou améliorer Gemini ni d’autres modèles d’IA créative ».",
      "cmp.n.213":
        "Stocké dans le nuage de Google ; téléchargement dans de nombreux formats et export via Google Takeout ; conditions : « Votre contenu reste le vôtre ».",
      "cmp.n.214":
        "Prise en charge documentée des lecteurs d’écran (ChromeVox, NVDA, JAWS, VoiceOver avec Chrome) et mode braille.",
      "cmp.n.215":
        "Hébergé par Google uniquement ; aucune édition auto-hébergée proposée.",
      "cmp.n.216":
        "API REST Google Docs et notifications push Drive, plus notifications par courriel pour les commentaires.",
      "cmp.n.217":
        "Google Drive fournit la recherche plein texte, les dossiers imbriqués, les favoris suivis et une Corbeille 30 jours en ligne.",
      "cmp.n.218":
        "Compteur de mots généraliste uniquement ; aucun rapport de scénario par personnage, scène, décor ou reprises d’animation.",
      "cmp.n.219":
        "Éditeur de documents généraliste ; aucun compilateur/lecteur Ink ni export JSON/XML de répliques à identifiants stables.",
      "cmp.n.220":
        "Minutage au rythme de lecture, horaires aller et retour et avance ou retard à la seconde près ; modèles réutilisables Émission et Journal (Enregistrer comme modèle… par défaut pour le projet ou partagé sur l’espace, purge propre des dates, minutages, valeurs précédentes, commentaires et marques de révision, attribution d’identifiants neufs lors d’un Nouveau conducteur ou Nouveau scénario, Réglages du projet → Modèles), grilles de conducteur en direct en lecture seule Peut lire et Peut commenter, et Historique complet du conducteur (Dans la grille, Côte à côte, Tel qu’il était, badges de différence indépendants de la couleur, restauration globale ou par ligne avec sauvegardes « Avant restauration » et garde-fou de fenêtre d’antenne).",
      "cmp.n.221":
        "Éditeur : « Construisez des conducteurs, ajustez les minutages, passez à l’antenne et modifiez en temps réel ». Le guide Avid MediaCentral UX décrit une horloge avance/retard iNEWS (extrait de recherche) ; les champs back-time/cume-time figurent dans un extrait de manuel iNEWS (extrait de recherche). La gestion du rythme de lecture n’a pas été vérifiée sur les pages éditeur actuelles.",
      "cmp.n.222":
        "Les pages officielles mettent en avant une « gestion de conducteurs puissante » et des conducteurs synchronisés « de la préparation à la diffusion », sans description trouvée des durées, du retour arrière, de l’avance/retard ni du rythme de lecture.",
      "cmp.n.223":
        "Pont direct MOS 2.8.5 et Autoscript WinPlus-IP (Réglages de l’espace → Diffusion et relais MOS réseau local bureau ; vérifié sur un prompteur MOS simulé déterministe, pas encore testé sur matériel de plateau physique), plus fenêtre Prompteur pilotable à distance avec typographie cursive arabe/RTL, repère de lecture adapté au miroir RTL, relais de défilement arbitrés par serveur (Prendre les commandes, Reprendre les commandes, Rendre les commandes), bandeau de transport de conducteur ancré, Suivre / Défilement libre, pause sur perte de flux, Taille du texte, Sombre, Miroir, battement 1 s, Flux perdu à 3 s, envoi manuel en fenêtre d’antenne, Envoyer le précédent et dossier bureau de fichiers Prompteur (run-order.txt et NN-<slug>.txt en UTF-8, UTF-8 avec BOM, Windows-1252 ou Windows-1256).",
      "cmp.n.224":
        "Éditeur : intégration du conducteur « aux automates de studio, prompteurs, habillages graphiques et serveurs de diffusion vidéo » ; les spécifications listent une passerelle MOS Gateway (deux appareils au maximum par passerelle). Des prompteurs tiers annoncent l’intégration iNEWS. Aucun prompteur de marque Avid trouvé sur les pages actuelles.",
      "cmp.n.225":
        "Fonctionne avec des systèmes de prompteur tiers de cinq fabricants nommés ; les modifications de texte atteignent le prompteur sans resynchronisation manuelle. Connectivité MOS et API annoncée. Aucun prompteur de marque Octopus trouvé.",
      "cmp.n.226":
        "Verrouillage au niveau du sujet : verrou d’édition sur le corps du sujet et verrou segmenté distinct sur les champs du formulaire de sujet, permettant à deux personnes de travailler respectivement sur la fiche et le texte ; les autres consultent le sujet verrouillé. Des verrous souples et par clé existent aussi. Aucune co-édition simultanée d’un même corps de texte ni indicateurs de présence décrits.",
      "cmp.n.227":
        "Affirmation éditeur : le client web offre une « édition de script multi-utilisateurs en temps réel » et se relie au client bureau « pour une collaboration complète » ; « synchronisation instantanée sur tous les appareils et équipes ». Indicateurs de présence et verrouillage non décrits.",
      "cmp.n.228":
        "Client bureau sous Windows 11 (64 bits) ; web via MediaCentral | Cloud UX (Chrome sous Windows et macOS, licence séparée) ; apps Cloud UX iOS/iPadOS ; application mobile Wolftech Go citée sur la page produit. Aucun client bureau natif macOS ou Linux listé ; le serveur tourne sous Ubuntu 24.04 LTS à partir de la 2026.4.",
      "cmp.n.229":
        "Client web « entièrement adaptatif et optimisé pour téléphones et tablettes », « sans installation d’application » ; le client bureau repose sur Java et fonctionne en réseau local (TV News Check, 2024). Les systèmes d’exploitation bureau ne sont pas nommés par l’éditeur.",
      "cmp.n.230":
        "Aucun tarif publié ; vente entreprise sur devis. La page produit évoque des contrats clients par « abonnement » et « SaaS » ; les spécifications exigent une licence logicielle par serveur plus des licences serveur/client Cloud UX pour le client web.",
      "cmp.n.231":
        "Éditeur : « Abonnement ou licence perpétuelle » avec échéancier adapté à chaque rédaction. Aucun tarif publié ; devis auprès du service commercial.",
      "cmp.n.232":
        "Redondance côté serveur uniquement : les spécifications décrivent un réseau miroir et des architectures multi-serveurs (y compris triple serveur ABC). Aucun mode hors ligne ou cache local côté client trouvé.",
      "cmp.n.233":
        "Aucun mode hors ligne, cache local, sauvegarde ou reprise sur sinistre trouvé sur les pages officielles.",
      "cmp.n.234":
        "Logiciel commercial propriétaire ; aucun code source publié trouvé.",
      "cmp.n.235":
        "Serveurs sur site (matériel certifié Ubuntu, RAID, réseau miroir) spécifiés ; MediaCentral tourne sur matériel dédié ou VMware. Un abonnement SaaS/cloud est également cité pour les clients.",
      "cmp.n.236":
        "Éditeur : « Déploiement Cloud, sur site ou hybride – toujours selon votre choix » ; écosystème IA « dans le nuage comme sur site ».",
      "cmp.n.237":
        "Page rédaction : « Automatisez les tâches répétitives grâce à l’IA » (2026.4) ; la page MediaCentral liste la transcription automatique, l’identification d’intervenants, la détection d’objets/scènes, les résumés IA et la traduction sur site. Politique d’entraînement non trouvée.",
      "cmp.n.238":
        "Fonctions nommées : Agentic Workflows (Octopus MCP), AI Assistant, Contextual AI, Story Context via SOM, Virtual News Presenter. L’éditeur indique que l’IA peut tourner sur votre propre infrastructure « sans transfert de données caché ni exposition à des tiers » ; The Desk (2026) rapporte que les administrateurs choisissent les modèles IA autorisés aux journalistes. Politique d’entraînement introuvable (confidentialité muette sur l’IA).",
      "cmp.n.239":
        "Sujets d’information télévisée avec formulaire de sujet (métadonnées), corps de texte et liste de topages, organisés en files de conducteurs ; les textes Wolftech Story s’importent dans les scripts. La mise en page audiovisuelle deux colonnes n’est pas mentionnée.",
      "cmp.n.240":
        "Flux centrés sur le sujet ou le conducteur pour télévision, radio, web et réseaux sociaux ; sujets, scripts, conducteurs, affectations, dépêches. La mise en page audiovisuelle deux colonnes n’est pas mentionnée.",
      "cmp.n.241":
        "MediaCentral offre des API de plateforme entreprise pour intégrateurs agréés ; des clés API d’espace en libre-service et des webhooks de commentaires Slack/courriel ne sont pas mentionnés sur les pages publiques.",
      "cmp.n.242":
        "Les pages produit publiques décrivent les intégrations de diffusion et les flux MOS ; une API REST en libre-service et des notifications de commentaires Webhook/Slack ne sont pas mentionnées.",
      "cmp.n.243":
        "Recherche serveur MediaCentral et files de répertoires de rédaction ; la recherche plein texte bureau hors ligne n’est pas mentionnée.",
      "cmp.n.244":
        "Dossiers de rédaction et recherche serveur pour sujets et conducteurs ; la recherche plein texte bureau hors ligne n’est pas mentionnée.",
      "cmp.n.245":
        "Les pages de l’éditeur indiquent En partie : navigateur web, macOS (Intel et Apple Silicon), Windows, iPhone et iPad. Pas d’application Linux (navigateur seul) ni d’application Android (« Pas à ce stade » ; Chrome sur Android fonctionne, sans mode hors ligne durable).",
      "cmp.n.246":
        "Une autre source diverge : Capterra mentionne Android parmi les plateformes prises en charge (extrait de recherche).",
      "cmp.n.247":
        "Les pages de l’éditeur indiquent Non : aucune fonction IA n’apparaît sur les pages produit, tarifs ou aide. La page légale (conditions, confidentialité, sous-traitants) ne mentionne ni IA ni entraînement sur les contenus utilisateurs : politique d’entraînement non trouvée.",
      "cmp.n.248":
        "Une autre source diverge : un article comparatif tiers attribue à Celtx une rédaction assistée par IA (extrait de recherche seul, non confirmé par l’éditeur).",
      "cmp.nav.browser": "Navigateur",
      "cmp.nav.desktop": "Bureau",
      "cmp.nav.leftOut": "Écartés",
      "cmp.nav.newsroom": "Rédaction",
      "cmp.nav.oss": "Open source",
      "cmp.ov.caption":
        "Ce que chaque famille d’outils propose habituellement. Chaque logiciel varie.",
      "cmp.ov.footR": "104 lignes sourcées · 335 citations éditeurs",
      "cmp.ov.winCrumb": "· 11 outils comparés ci-dessous",
      "cmp.ov.winTitle": "Matrice de synthèse",
      "cmp.rail.byKind": "Par famille d’outils",
      "cmp.rail.diffOnly": "Différences uniquement",
      "cmp.rail.expandAll": "Déplier toutes les notes",
      "cmp.rail.searchLabel": "Filtrer les critères",
      "cmp.row.accessibility": "Déclaration d’accessibilité",
      "cmp.row.ai": "Fonctions IA et entraînement sur vos mots",
      "cmp.row.api": "API REST publique et notifications",
      "cmp.row.comments": "Commentaires et notes",
      "cmp.row.fdx": "Import et export FDX",
      "cmp.row.formats": "Formats",
      "cmp.row.fountain": "Import et export Fountain",
      "cmp.row.history": "Historique des versions et restauration",
      "cmp.row.ink": "Lecteur Ink en direct et données de répliques",
      "cmp.row.longDocs": "Documents très longs",
      "cmp.row.openSource": "Open source et licence",
      "cmp.row.ownership": "Propriété des données et export",
      "cmp.row.pdf": "Export PDF",
      "cmp.row.platforms": "Plateformes",
      "cmp.row.priceModel": "Modèle tarifaire",
      "cmp.row.prompter": "Prompteur",
      "cmp.row.realtime": "Collaboration en temps réel",
      "cmp.row.rundownTiming": "Minutage de conducteur",
      "cmp.row.search": "Recherche d’espace, dossiers et Corbeille",
      "cmp.row.selfHost": "Auto-hébergement",
      "cmp.row.series": "Séries et épisodes",
      "cmp.row.writingTools": "Outils d’écriture et rapports",
      "cmp.scene.overview": "CMP · SYNTHÈSE",
      "cmp.sheet.stamp": "COMPARATIF · 11 OUTILS",
      "cmp.table.feature": "Critère",
      "cmp.val.disputed": "Contesté",
      "cmp.val.eight": "Huit",
      "cmp.val.free": "Gratuit",
      "cmp.val.freeApache": "Gratuit (Apache 2.0)",
      "cmp.val.freePaidTiers": "Gratuit + offres payantes",
      "cmp.val.none": "Aucun",
      "cmp.val.oneTimeSub": "Achat unique + abonnement",
      "cmp.val.paidAddon": "Option payante",
      "cmp.val.sub": "Abonnement",
    },
    attr: {
      "cmp.cat.browserTableAria":
        "Tableau comparatif des applications de scénario sur navigateur",
      "cmp.cat.desktopTableAria":
        "Tableau comparatif des applications de scénario de bureau",
      "cmp.cat.docsTableAria": "Tableau comparatif des éditeurs de documents",
      "cmp.cat.newsroomTableAria":
        "Tableau comparatif des systèmes de rédaction",
      "cmp.cat.ossTableAria":
        "Tableau comparatif des applications de scénario open source",
      "cmp.ov.tableAria": "Matrice de synthèse par famille d’outils d’écriture",
      "cmp.rail.searchPlaceholder":
        "Filtrer les critères ou notes (p. ex. hors ligne, EPUB, MOS, révisions, IA)…",
      "cmp.scene.browser": "CMP. 02 · NAVIGATEUR",
      "cmp.scene.cta": "CMP · ESSAYER MANENT",
      "cmp.scene.desktop": "CMP. 01 · BUREAU",
      "cmp.scene.editors": "CMP. 04 · ÉDITEURS",
      "cmp.scene.leftOut": "CMP. 06 · ÉCARTÉS",
      "cmp.scene.newsroom": "CMP. 05 · RÉDACTION",
      "cmp.scene.oss": "CMP. 03 · OPEN SOURCE",
      "cmp.scene.overview": "CMP · SYNTHÈSE",
    },
    ui: {
      "cmpjs.catFeatures": "{total} critères",
      "cmpjs.catMatching": "{visible} / {total} correspondants",
      "cmpjs.collapseAllNotes": "Replier toutes les notes",
      "cmpjs.collapseNotes": "Replier les notes",
      "cmpjs.collapseTableNotes": "Replier les notes de ce tableau",
      "cmpjs.expandAllNotes": "Déplier toutes les notes",
      "cmpjs.expandTableNotes": "Déplier toutes les notes de ce tableau",
      "cmpjs.palDiffOnly": "Différences uniquement",
      "cmpjs.palFilter": "Filtrer les critères",
      "cmpjs.palGroup": "Outils de la page",
      "cmpjs.palNotesHint": "{count} notes",
      "cmpjs.rowsAll": "{total} lignes réparties en 5 catégories",
      "cmpjs.rowsShowing": "{shown} lignes affichées sur {total}",
    },
  });
})();
