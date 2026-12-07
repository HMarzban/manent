// French UI words for Header/Footer, Layout settings, inline Graphics/Chyrons and Variety/Podcast Timing.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { frCount, frPlural, frQuote } from "./grammar.ts";

const formatRate = (rate: number): string => String(Number(rate.toFixed(4)));

export const FR_HEADER_FOOTER: UiWordTables["headerFooter"] = Object.freeze({
  headerPresets: Object.freeze({
    page_number: "Numéro de page",
    title_and_page_number: "Titre et numéro de page",
    book_and_chapter: "Livre et chapitre",
    none: "Aucun",
    custom: "Personnalisé",
  }),
  footerPresets: Object.freeze({
    none: "Aucun",
    title: "Titre",
    draft_name_and_date: "Nom du brouillon et date",
    custom: "Personnalisé",
  }),
  slots: Object.freeze({
    left: "Gauche",
    center: "Centre",
    right: "Droite",
  }),
  slotKinds: Object.freeze({
    none: "Aucun",
    page_number: "Numéro de page",
    page_of_total: "Page sur total",
    date: "Date",
    title: "Titre",
    section: "Section",
    duration: "Durée",
    revision_label: "Nom du brouillon",
    verso_title_recto_chapter: "Titre du livre et chapitre",
    custom: "Texte",
  }),
  slotTextField: "Texte de cet emplacement",
  firstPage: "Sur la première page aussi",
  chapterOpeningPages: "Sur les pages d’ouverture de chapitre aussi",
  rule: "Avec un filet",
  headerRuleLine: "Un filet fin sous l’en-tête.",
  footerRuleLine: "Un filet fin au-dessus du pied de page.",
});

export const FR_LAYOUT_SETTINGS: UiWordTables["layoutSettings"] = Object.freeze(
  {
    formatFigure: (lines: number): string =>
      `${frCount(lines)} (valeur du format)`,
    theFormatsFigure: "valeur du format",
    paperHoldsAtMost: (paper: string, max: number): string =>
      `${paper} contient au maximum ${frPlural(max, "ligne", "lignes")}\u202f; les pages en utilisent donc ${frCount(max)}.`,
    linesRangeError: (max: number): string =>
      `Lignes par page est un nombre entier de 10 à ${frCount(max)}.`,
    lockedSceneNumbersNote:
      "Les numéros de page sont verrouillés, les numéros de scène restent donc affichés\u00a0: Aucun s’affiche comme À gauche et à droite.",
    multicamSceneNumbersNote:
      "Un script multicaméra lettre ses scènes des deux côtés.",
    engineLine: (version: number): string =>
      `Moteur de mise en page ${frCount(version)}`,
    engineAvailable: (version: number, before: number, after: number): string =>
      `Moteur de mise en page ${frCount(version)} disponible · ${frCount(before)} → ${frPlural(after, "page", "pages")}`,
    engineCounting: (version: number): string =>
      `Moteur de mise en page ${frCount(version)} disponible · comptage des pages…`,
    updateEngine: "Mettre à jour le moteur de mise en page",
    updateRefused:
      "Impossible de mettre à jour le moteur de mise en page. Réessayez.",
    sceneNumbersNow: (valueLabel: string): string =>
      `Numéros de scène\u00a0: ${valueLabel}.`,
    directionReflowNote:
      "Le texte de droite à gauche s’affiche en Affichage continu pour que les lettres arabes se lient nettement.",
    switchToReflowView: "Passer en Affichage continu",
    undo: "Annuler",
  },
);

export const FR_GRAPHICS: UiWordTables["graphics"] = Object.freeze({
  graphic: "Visuel",
  kinds: Object.freeze({
    image: "Image",
    lower_third: "Bandeau",
    ots: "Incrustation épaule",
    full_screen: "Plein écran",
  }),
  commands: Object.freeze({
    insertImage: "Insérer une image",
    insertLowerThird: "Insérer un bandeau",
    insertOts: "Insérer une incrustation épaule",
    insertFullScreen: "Insérer un plein écran",
  }),
  chooseImage: "Choisir une image…",
  replaceImage: "Remplacer l’image…",
  removeImage: "Retirer l’image",
  height: "Hauteur",
  kindLabel: "Type",
  decreaseHeight: "Réduire la hauteur",
  increaseHeight: "Augmenter la hauteur",
  lines: (n: number): string => frPlural(n, "ligne", "lignes"),
  cueTag: "Repère",
  figureLabel: "Légende de figure",
  description: "Description de l’image",
  cueTagPlaceholder: "Facultatif, ex. Repère 1",
  figureLabelPlaceholder: "Facultatif, ex. Figure 1",
  descriptionPlaceholder:
    "Décrivez l’image pour les lecteurs et lecteurs d’écran",
  notOnDevice: "Pas encore sur cet appareil",
  tryAgain: "Réessayer",
  refusals: Object.freeze({
    tooLarge:
      "Impossible d’insérer l’image\u00a0: elle dépasse 5\u00a0Mo. Choisissez un fichier PNG, JPEG ou WebP plus léger.",
    unsupportedType:
      "Impossible d’insérer l’image\u00a0: utilisez un fichier PNG, JPEG ou WebP.",
    dimensionsExceeded:
      "Impossible d’insérer l’image\u00a0: elle dépasse 4\u202f096\u00a0px en largeur ou hauteur. Redimensionnez-la puis réessayez.",
    quotaExceeded:
      "Impossible d’insérer l’image\u00a0: ce projet a atteint sa limite de 200\u00a0Mo d’images.",
  }),
});

export const FR_TIMING: UiWordTables["timing"] = Object.freeze({
  readoutTooltip: (rate: number): string =>
    `Minuté à ${formatRate(rate)} caractères par seconde`,
  readoutName: (duration: string): string => `Durée ${duration}`,
  selectionTime: "Durée",
  unreadTime: (
    form: string,
    code: "malformed" | "repeated",
    podcast: boolean,
  ): string =>
    code === "malformed"
      ? `${frQuote(form)} ne fixe aucune durée — indiquez minutes et deux chiffres pour les secondes, comme T=2:07.`
      : podcast
        ? `${frQuote(form)} est une seconde durée dans ce top\u202f; seule la première compte.`
        : `${frQuote(form)} est une seconde durée dans cette indication\u202f; seule la première compte.`,
  readRateUnit: "caractères par seconde",
  readRateValue: (rate: number): string =>
    `${formatRate(rate)} caractères par seconde`,
  readRateRefused: (entered: string): string =>
    `${entered} n’est pas un débit de lecture — indiquez entre 1 et 50 caractères par seconde, comme 11.25.`,
  unreadTimeCheck: (
    slug: string | null,
    form: string,
    code: "malformed" | "repeated",
    podcast: boolean,
  ): string => {
    const body =
      code === "malformed"
        ? `${frQuote(form)} ne fixe aucune durée — indiquez minutes et deux chiffres pour les secondes, comme T=2:07`
        : podcast
          ? `${frQuote(form)} est une seconde durée dans ce top\u202f; seule la première compte`
          : `${frQuote(form)} est une seconde durée dans cette indication\u202f; seule la première compte`;
    return slug === null || slug === "" ? body : `${slug} · ${body}`;
  },
  seeBracket: (podcast: boolean): string =>
    podcast ? "Voir le top" : "Voir l’indication",
});
