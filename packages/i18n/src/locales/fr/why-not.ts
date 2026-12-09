// French command whyNot reason clauses, submenu titles and localized keyboard key labels.
import { createFormatters } from "../../format.ts";
import { resolveLocale } from "../../negotiate.ts";
import { selectPlural } from "../../plural.ts";
import type { I18nFormatters, WhyNotDynamicOverlay } from "../../types.ts";

let frFmt: I18nFormatters | null = null;
const frCount = (n: number): string => {
  if (frFmt === null) frFmt = createFormatters(resolveLocale("fr", ["fr-FR"]));
  return frFmt.formatCount(n);
};

const FR_VOWEL_START =
  /^(?:[aeiouàâäæéèêëîïôöœùûü]|y(?![aeiouàâäæéèêëîïôöœùûü]))/i;
const deFr = (name: string): string => {
  const trimmed = name.trim();
  return FR_VOWEL_START.test(trimmed) ? `d’${trimmed}` : `de ${trimmed}`;
};

export const FR_WHY_NOT: Readonly<Record<string, string>> = Object.freeze({
  "needs a connection": "nécessite une connexion",
  "needs a document open": "nécessite un document ouvert",
  "needs a selection": "nécessite une sélection",
  "needs edit access": "nécessite l’accès en modification",
  "needs edit access to this workspace":
    "nécessite l’accès en modification dans cet espace",
  "needs edit access to this board":
    "nécessite l’accès en modification sur ce tableau",
  "needs the workspace to be ready": "attend que l’espace de travail soit prêt",
  "needs this script synced first":
    "nécessite d’abord la synchronisation de ce script",
  "needs this rundown synced first":
    "nécessite d’abord la synchronisation de ce conducteur",
  "needs you signed in": "nécessite une connexion à votre compte",
  "needs the caret in a speech": "nécessite le curseur dans une réplique",
  "needs the driver's caret in a speech":
    "nécessite le curseur de la personne qui pilote dans une réplique",
  "needs someone driving": "nécessite quelqu’un aux commandes",
  "needs someone presenting to the room":
    "nécessite quelqu’un qui présente à la salle",
  "works when someone else is driving":
    "disponible lorsqu’une autre personne pilote",
  "needs an empty script whose outline has beats":
    "nécessite un script vide dont le séquencier contient des temps forts",
  "needs pages selected in the Pages tab":
    "nécessite des pages sélectionnées dans l’onglet Pages",
  "needs a script row selected": "nécessite une ligne de script sélectionnée",
  "needs an earlier version sent to the prompter":
    "nécessite une version précédente envoyée au prompteur",
  "this row has nothing on the prompter":
    "cette ligne n’a rien sur le prompteur",
  "needs rows copied from a rundown":
    "nécessite des lignes copiées depuis un conducteur",
  "needs a cell with a previous value":
    "nécessite une cellule ayant une valeur précédente",
  "can't change while page numbers are locked":
    "impossible à modifier tant que les numéros de page sont verrouillés",
  "isn't part of the Ink format": "ne fait pas partie du format Ink",
  "works on a script": "fonctionne sur un script",
  "works on a manuscript": "fonctionne sur un manuscrit",
  "works in the Library": "fonctionne dans la bibliothèque",
  "is already running": "est déjà en cours",
  "isn't running": "n’est pas en cours",
  "isn't available while a sprint is on": "indisponible pendant un sprint",
  "isn't available on the first row": "indisponible sur la première ligne",
  "isn't available on the last row": "indisponible sur la dernière ligne",
  "isn't available at 50\u00a0%": "indisponible à 50\u00a0%",
  "isn't available at 300\u00a0%": "indisponible à 300\u00a0%",
});

export const FR_WHY_NOT_DYNAMIC: WhyNotDynamicOverlay = Object.freeze({
  waitingChanges: (count: number): string =>
    selectPlural(
      "fr",
      count,
      {
        one: (c) =>
          `nécessite d’abord la synchronisation de ${c} modification en attente sur cet appareil`,
        other: (c) =>
          `nécessite d’abord la synchronisation des ${c} modifications en attente sur cet appareil`,
      },
      frCount,
    ),
  driverCaretInSpeech: (name: string): string =>
    `nécessite le curseur ${deFr(name)} dans une réplique`,
});

export const FR_SUBMENUS: Readonly<Record<string, string>> = Object.freeze({
  "Interface size": "Taille de l’interface",
  Outline: "Séquencier",
  "Revision marks": "Marques de révision",
  "Start a … from this…": "Créer à partir de ceci…",
  Theme: "Thème",
  Tools: "Outils",
  Writing: "Écriture",
  Zoom: "Zoom",
  interface_size: "Taille de l’interface",
  outline: "Séquencier",
  revision_marks: "Marques de révision",
  start_from: "Créer à partir de ceci…",
  theme: "Thème",
  tools: "Outils",
  writing: "Écriture",
  zoom: "Zoom",
});

export const FR_KEY_LABELS: Readonly<Record<string, string>> = Object.freeze({
  Mod: "Ctrl",
  Control: "Ctrl",
  Alt: "Alt",
  Shift: "Maj",
  Enter: "Entrée",
  Backspace: "Retour arrière",
  Delete: "Suppr",
  Escape: "Échap",
  Space: "Espace",
  Tab: "Tab",
  Home: "Début",
  End: "Fin",
  PageUp: "Page préc.",
  PageDown: "Page suiv.",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
});
