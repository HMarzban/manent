// French UI words for Rundown export/print, Broadcast MOS settings and Show/News templates.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import type { MissingStoryRow } from "../../words/rundown-send.ts";
import { frCount, frJoin, frPlural, frQuote } from "./grammar.ts";

const FILE_TYPE_LABELS = Object.freeze({
  rundown_pdf: "PDF du conducteur",
  rundown_scripts: "Tous les scripts en un seul PDF",
  variety_two_column: "PDF deux colonnes",
  prompter_text: "Texte du prompteur",
  brackets_list: "Liste des indications",
  rundown_json: "JSON du conducteur",
});

function missingOnDevice(entries: readonly MissingStoryRow[]): string {
  const [only] = entries;
  if (only === undefined) return "";
  if (entries.length === 1) {
    const subject =
      only.kind === "numbered"
        ? `La ligne ${frCount(only.number)}`
        : frQuote(only.title);
    return `${subject} n’est pas sur cet appareil et est omise des fichiers`;
  }
  const allNumbered = entries.every((entry) => entry.kind === "numbered");
  if (allNumbered) {
    const numbers = entries.map((entry) =>
      frCount(entry.kind === "numbered" ? entry.number : 0),
    );
    return `Les lignes ${frJoin(numbers)} ne sont pas sur cet appareil et sont omises des fichiers`;
  }
  const labels = entries.map((entry) =>
    entry.kind === "numbered"
      ? `la ligne ${frCount(entry.number)}`
      : frQuote(entry.title),
  );
  return `${frJoin(labels)} ne sont pas sur cet appareil et sont omises des fichiers`;
}

export const FR_RUNDOWN_SEND: UiWordTables["rundownSend"] = Object.freeze({
  types: FILE_TYPE_LABELS,
  exportTitle: (files: number): string =>
    files === 0
      ? "Exporter"
      : `Exporter ${frPlural(files, "fichier", "fichiers")}`,
  exporting: (files: number): string =>
    `Exportation de ${frPlural(files, "fichier", "fichiers")}…`,
  needsFileType: "nécessite au moins un type de fichier coché sous Format",
  print: "Imprimer",
  printTitle: (pages: number): string =>
    `Imprimer ${frPlural(pages, "page", "pages")}`,
  preparing: (pages: number): string =>
    `Préparation de ${frPlural(pages, "page", "pages")}…`,
  printFailed: (title: string): string =>
    `Impossible de préparer l’impression de ${frQuote(title)}. Réessayez.`,
  rows: "Lignes",
  columns: "Colonnes",
  allRows: "Toutes les lignes",
  rowsRange: (from: string, to: string): string => `Lignes ${from} à ${to}`,
  firstRow: "Première ligne",
  lastRow: "Dernière ligne",
  rowOutOfRange: (raw: string, total: number): string =>
    `${raw} n’est pas une ligne de ce conducteur — il compte les lignes 1 à ${frCount(total)}.`,
  firstBeforeLast: "La première ligne doit précéder la dernière.",
  columnsApply: "Les colonnes s’appliquent au PDF du conducteur.",
  missingOnDevice,
  exportFailed: (title: string): string =>
    `Impossible d’exporter ${frQuote(title)}. Réessayez.`,
  exported: (title: string): string => `${frQuote(title)} exporté.`,
});

export const FR_BROADCAST_MOS: UiWordTables["broadcastMos"] = Object.freeze({
  group: "Diffusion",
  title: "Prompteur externe (MOS)",
  description:
    "Envoie les conducteurs d’émission et de journal vers un prompteur externe via MOS.",
  systemLabel: "Système de prompteur",
  autoscript: "Autoscript WinPlus-IP",
  mosStandard: "MOS 2.8.5",
  addressLabel: "Adresse du prompteur",
  addressHint:
    "Adresse IP ou nom d’hôte sur votre réseau de studio. Les ports 10540 et 10541 sont utilisés automatiquement.",
  save: "Enregistrer",
  saving: "Enregistrement…",
  check: "Vérifier le prompteur",
  checking: "Vérification…",
  remove: "Retirer",
  removeConfirmTitle: "Retirer la configuration du prompteur\u202f?",
  cancel: "Annuler",
  advancedToggle: "Paramètres avancés du studio",
  lowerPortLabel: "Port bas",
  upperPortLabel: "Port haut",
  ncsIdLabel: "NCS ID",
  mosIdLabel: "MOS ID",
  allowedNetworksLabel: "Réseaux de studio autorisés",
  allowedNetworksHint:
    "Les réseaux privés du studio sont autorisés par défaut.",
  statusLive: "En direct",
  statusWaiting: "En attente du prompteur",
  statusLost: "Flux interrompu",
  statusOff: "Désactivé",
  statusOn: "Activé",
  rundownHeading: "Prompteur de diffusion",
  rundownToggle: "Envoyer ce conducteur via MOS",
  airWindowNote:
    "Suit la fenêtre d’antenne\u00a0: le texte du prompteur n’est envoyé qu’au moment où vous l’envoyez.",
  notSetUp: "Aucun prompteur externe configuré",
  unreachable:
    "Impossible de joindre le prompteur. Vérifiez l’adresse et qu’il se trouve bien sur ce réseau de studio.",
  outsideStudioNetwork: (host: string): string =>
    `${host} est hors du réseau du studio. Utilisez une adresse privée du studio ou ajoutez son réseau dans Paramètres avancés du studio.`,
  couldNotLoad: "Impossible de charger Diffusion.",
  couldNotLoadCached:
    "Impossible de charger Diffusion. Affichage des dernières données vues sur cet appareil.",
  needsConnection: "Ces réglages nécessitent une connexion.",
  nothingSetUp: "Rien n’est configuré",
  tryAgain: "Réessayer",
});

export const FR_SHOW_TEMPLATE: UiWordTables["showTemplate"] = Object.freeze({
  heading: "Modèles",
  saveCommand: "Enregistrer comme modèle…",
  saveAction: "Enregistrer le modèle",
  nameLabel: "Nom",
  whereLabel: "Où l’utiliser",
  projectDefault: "Par défaut pour ce projet",
  sharedInWorkspace: (workspace: string): string => `Partagé dans ${workspace}`,
  projectDefaultHelp: (project: string): string =>
    `Chaque nouveau conducteur de ${project} démarre à partir de ce modèle.`,
  sharedInWorkspaceHelp: (workspace: string): string =>
    `Disponible dans chaque projet Émission et Journal de ${workspace}.`,
  rundownStripNote:
    "Conserve lignes, en-têtes et colonnes. Efface dates, minutages et valeurs précédentes.",
  scriptStripNote:
    "Conserve structure et en-têtes. Efface commentaires et marques de révision.",
  defaultRundown: "Conducteur par défaut",
  defaultScript: "Script par défaut",
  noneStartsBlank: "Aucun — démarre vierge",
  clear: "Effacer",
  useAsProjectDefault: "Définir par défaut pour ce projet",
  blankRundown: "Conducteur vierge",
  moreNewRundownChoices: "Autres choix de nouveau conducteur",
  savedProjectDefault: (name: string): string =>
    `${frQuote(name)} enregistré par défaut pour ce projet.`,
  savedInWorkspace: (name: string, workspace: string): string =>
    `${frQuote(name)} enregistré dans ${workspace}.`,
  clearedDefaultRundown: "Conducteur par défaut effacé.",
  clearedDefaultScript: "Script par défaut effacé.",
  removeConfirm: (name: string): string => `Retirer ${frQuote(name)}\u202f?`,
});
