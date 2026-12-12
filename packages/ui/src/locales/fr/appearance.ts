// French UI words for brand tagline (Manent / Scripta manent invariant), palette categories and Appearance studio.
import type { UiWordTables } from "../../i18n-react/catalog.ts";

export const FR_BRAND: UiWordTables["brand"] = Object.freeze({
  name: "Manent",
  ligatureTail: "anent",
  motto: "Scripta manent",
  tagline: "Écrivez hors ligne. Partagez un PDF.",
});

export const FR_STUDIO_CATEGORY_LABELS: UiWordTables["studioCategoryLabels"] =
  Object.freeze({
    all: "Tous",
    film: "Cinéma",
    tv: "TV et émissions",
    news: "Information",
    books: "Livres",
    stage: "Théâtre",
    podcast: "Podcast",
    games: "Jeux",
  });

export const FR_FORMAT_PALETTE_LABELS: UiWordTables["formatPaletteLabels"] =
  Object.freeze({
    screenplay: "Scénario",
    multicam: "Multicaméra",
    stage: "Pièce de théâtre",
    manuscript: "Manuscrit",
    animation: "Animation",
    variety: "Variétés et podcast",
    game: "Script de jeu",
    ink: "Ink",
    show: "Conducteur d’émission",
    news: "Conducteur d’information",
  });

export const FR_APPEARANCE_STUDIO: UiWordTables["appearanceStudio"] =
  Object.freeze({
    schemeHeading: "Thème",
    schemeLead: "Choisissez l’allure de Manent sur votre bureau.",
    darkMode: "Sombre",
    lightMode: "Clair",
    followSystem: "Suivre le système",
    manualScheme: (label: string): string => `Manuel (${label})`,
    whitePageLabel: "Page blanche en thème sombre",
    whitePageLead: "Feuille claire sur un bureau sombre.",
    whitePageLightHint: "S’applique lorsque Sombre est actif.",
    gemsLabel: "Emblèmes cachés des thèmes",
    gemsLead: "Emblèmes de collection discrets et murmures de genre.",
    paletteHeading: "Thème de l’application",
    paletteLead:
      "Calibré pour de longues séances\u00a0: surfaces anti-reflet, contraste régulier et sombres doux.",
    filterLabel: "Filtrer les thèmes par catégorie",
    proofHeading: "Scène 14",
    proofSelected: "Sélectionné",
    proofComment: "Commentaire",
    proofAdded: "Ajouté",
    proofRemoved: "Supprimé",
    autoFormatLabel: "Adapter au format de chaque projet",
    autoFormatLead:
      "Change de thème automatiquement selon le type de script ouvert.",
    formatMapHeading: "Thème par format",
    projectOverridesHeading: "Thèmes personnels de projet",
    projectOverridesNote:
      "Uniquement pour vous — vos collaborateurs gardent leur propre thème.",
    projectOverridesEmpty:
      "Chaque projet suit actuellement le thème de son format.",
    matchFormatAction: "Suivre le format",
    iconCreditsHeading: "Crédits des icônes",
    iconCreditsLead:
      "Emblèmes cachés issus de game-icons.net sous licence CC BY 3.0.",
    iconCreditsToggle: "Afficher les crédits des icônes",
    paginationGuarantee:
      "Les thèmes modifient uniquement les couleurs et les emblèmes — les sauts de ligne, les marges et le nombre de pages restent identiques d’un thème à l’autre, et l’impression utilise toujours du papier blanc d’archive.",
    newProjectThemeHint: (themeName: string): string =>
      `Thème\u00a0: ${themeName}`,
    gemTrigger: (themeName: string): string => `Emblème caché ${themeName}`,
    gemReplay: "Rejouer",
    gemOpenAppearance: "Changer de thème",
    gemApplyTheme: "Appliquer le thème",
    gemPrevious: "Thème précédent",
    gemNext: "Thème suivant",
    gemSoundOn: "Son activé",
    gemSoundOff: "Son coupé",
    gemKeptCount: (kept: number, total: number): string =>
      kept >= total
        ? `Les ${total} découverts`
        : `${kept} sur ${total} découverts`,
    gemClose: "Fermer",
    gemEdition: (index: number, total: number): string =>
      `${String(index).padStart(2, "0")} / ${String(total).padStart(2, "0")}`,
    gemCredit: (author: string): string => `${author} · CC BY 3.0`,
  });
