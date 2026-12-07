// French UI words for Production revisions, locking, Pages tab and Sides outputs.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  frCount,
  frJoin,
  frPlural,
  frPluralForm,
  frQuote,
  frRevisionColour,
} from "./grammar.ts";

const people = (n: number): string => frPlural(n, "personne", "personnes");
const corrected = (name: string): string => `${name} (corrigée)`;

const frWaitingReason = (n: number): string =>
  frPluralForm(
    n,
    (c) =>
      `nécessite d’abord la synchronisation de ${c} modification en attente sur cet appareil`,
    (c) =>
      `nécessite d’abord la synchronisation des ${c} modifications en attente sur cet appareil`,
  );

export const FR_PRODUCTION: UiWordTables["production"] = Object.freeze({
  lockTitle: "Verrouiller pour la production",
  lockButton: "Verrouiller pour la production",
  unlockedHint:
    "Verrouillez les numéros de page pour démarrer les révisions et diffuser des pages modifiées.",
  lockBody: (script: string, next: string): string =>
    `Les numéros de page et de scène ne bougent plus pour toute l’équipe sur ${script}. Le texte reste modifiable et les changements seront marqués comme révisions, en commençant par ${frRevisionColour(next, "fem")}.`,
  lockDefaults: (numbering: string, order: string): string =>
    `Numérotation des scènes ${numbering} · ${order}`,
  locked: (next: string): string =>
    `Numéros de page et de scène verrouillés. Les modifications sont désormais marquées ${frRevisionColour(next, "fem")}.`,
  change: "Modifier",
  numberingChoices: Object.freeze({ suffix: "12A", prefix: "A12" }),
  lockTooltip: (next: string): string =>
    `Les numéros de page sont verrouillés. Vous pouvez toujours écrire\u202f; le texte ajouté passe en ${next}.`,
  lockMarkerName: "Numéro de page verrouillé",
  pagesTab: "Pages",
  omittedMessage: (scene: string): string =>
    `Scène ${scene} omise. Son numéro reste, marqué OMISE.`,
  broughtBack: (scene: string): string =>
    `Scène ${scene} rétablie et marquée comme révisée.`,
  bringBackScene: "Rétablir la scène",
  unlockTitle: "Déverrouiller les numéros de page\u202f?",
  unlockButton: "Déverrouiller les numéros de page",
  unlockBody: (script: string): string =>
    `Les numéros de page évolueront à nouveau au fil des modifications sur ${script}, pour toute l’équipe. Les numéros de scène, les révisions et la mise en page figée sont conservés. Le script actuel est gardé sous le nom ${frQuote("Avant déverrouillage")}.`,
  endTitle: "Terminer la production\u202f?",
  endButton: "Terminer la production",
  endBody: (active: string, script: string): string =>
    `Les numéros de page et de scène sont déverrouillés et la révision ${frRevisionColour(active, "fem")} se termine sans diffusion, pour toute l’équipe sur ${script}. Les réglages du script redeviennent modifiables. Le script actuel est gardé sous le nom ${frQuote("Avant fin de production")}.`,
  changeLayoutTitle: (what: string): string => `Modifier ${what}\u202f?`,
  changeLayoutButton: (what: string): string => `Modifier ${what}`,
  changeLayoutBody: (gain: number, short: number, active: string): string => {
    const parts = [
      gain === 0
        ? null
        : frPluralForm(
            gain,
            (c) => `${c} page ajoute des pages A`,
            (c) => `${c} pages ajoutent des pages A`,
          ),
      short === 0
        ? null
        : frPluralForm(
            short,
            (c) => `${c} page se termine plus tôt`,
            (c) => `${c} pages se terminent plus tôt`,
          ),
    ].filter((part) => part !== null);
    const stays = `Les numéros de page et de scène restent verrouillés et chaque page concernée est marquée ${frRevisionColour(active, "fem")}.`;
    return parts.length === 0 ? stays : `${parts.join(" et ")}. ${stays}`;
  },
  tintInFile: "Teinter les pages révisées dans le fichier",
  issueTitle: (name: string): string =>
    `Diffuser ${frRevisionColour(name, "fem")}`,
  recallTitle: (name: string): string =>
    `Rappeler ${frRevisionColour(name, "fem")}`,
  lastIssued: (nameCaps: string, when: string): string =>
    `dernière diffusion\u00a0: ${nameCaps}, ${when}`,
  checkNumbersUnchanged: "Numéros de scène inchangés",
  checkPagesIntact: "Numéros de page verrouillés intacts",
  checkNumbersChanged: (scenes: string): string =>
    `Numéros de scène modifiés\u00a0: ${scenes}`,
  checkPagesChanged: (pages: string): string =>
    `Numéros de page verrouillés modifiés\u00a0: ${pages}`,
  checkOverflow: (page: string, next: string): string =>
    `p.\u00a0${page} déborde → crée ${next}`,
  checkFragments: (first: string, last: string): string =>
    `pp.\u00a0${first}–${last} sont des fragments → regrouper sur ${first}\u202f?`,
  checkOmitted: (scenes: readonly string[]): string =>
    `Omises\u00a0: ${scenes.length === 1 ? "scène" : "scènes"} ${frJoin(scenes)}`,
  checkEmpty: (page: string): string =>
    `p.\u00a0${page} est désormais vide → s’imprime comme page omise`,
  seePage: "Voir la page",
  consolidate: "Regrouper",
  changedPages: (n: number, scenes: number, added: string): string =>
    `Pages modifiées (${frCount(n)}) · ${frPlural(scenes, "scène", "scènes")}${added === "" ? "" : ` · ajoutées ${added}`}`,
  nothingSince: (name: string): string =>
    `Rien n’a changé depuis ${frRevisionColour(name, "fem")}.`,
  fullDraft: (name: string): string =>
    `Version complète ${frRevisionColour(name, "fem")}`,
  pdfMarked: "PDF avec astérisques",
  pdfClean: "PDF propre",
  people,
  colourLine: (nameCaps: string, order: string): string =>
    `${nameCaps}      ordre\u00a0: ${order}`,
  startsNext: (name: string, next: string): string =>
    `Diffuser ${frRevisionColour(name, "fem")} ouvre ${frRevisionColour(next, "fem")}\u00a0: les modifications suivantes seront marquées ${frRevisionColour(next, "fem")}.`,
  edit: "Modifier",
  packet: (pages: number, name: string): string =>
    `ENVOI · note + ${frPlural(pages, "page", "pages")} · ${frRevisionColour(name, "fem")}`,
  issueButton: (name: string): string =>
    `Diffuser ${frRevisionColour(name, "fem")}`,
  issuingButton: (name: string): string =>
    `Diffusion de ${frRevisionColour(name, "fem")}…`,
  issued: (name: string, n: number): string =>
    `${frRevisionColour(name, "fem")} diffusée à ${people(n)}.`,
  alreadyIssued: (
    byName: string,
    name: string,
    time: string,
    next: string,
  ): string =>
    `${byName} a diffusé ${frRevisionColour(name, "fem")} à ${time}. Vérifiez ce qui a changé depuis, puis diffusez ${frRevisionColour(next, "fem")}.`,
  waitingReason: frWaitingReason,
  connectionReason: "nécessite une connexion",
  recallButton: (name: string): string =>
    `Rappeler ${frRevisionColour(name, "fem")}`,
  recallingButton: (name: string): string =>
    `Rappel de ${frRevisionColour(name, "fem")}…`,
  corrected,
  sentCorrected: (name: string, n: number): string =>
    `${corrected(frRevisionColour(name, "fem"))} envoyée à ${people(n)}.`,
  recallRow: (
    name: string,
    byName: string,
    time: string,
    pages: number,
  ): string =>
    `${frRevisionColour(name, "fem")} · rappelée par ${byName} à ${time} · ${frPluralForm(
      pages,
      (c) => `${c} page corrigée`,
      (c) => `${c} pages corrigées`,
    )}`,
  issuedOffline: (byName: string, name: string, active: string): string =>
    `Pendant que vous étiez hors ligne, ${byName} a diffusé ${frRevisionColour(name, "fem")}. Vos modifications depuis lors sont marquées ${frRevisionColour(active, "fem")}.`,
  frozenRow: (day: string): string =>
    `Figée lors du verrouillage des numéros de page, ${day}.`,
  askToChangeLayout:
    "Demandez à une personne habilitée à diffuser les révisions de modifier la mise en page.",
  lockingButton: "Verrouillage des numéros de page…",
  unlockingButton: "Déverrouillage des numéros de page…",
  endingButton: "Clôture de la production…",
  changingLayoutButton: (what: string): string => `Modification de ${what}…`,
  lockRefused: "Impossible de verrouiller les numéros de page.",
  unlockRefused: "Impossible de déverrouiller les numéros de page.",
  endRefused: "Impossible de terminer la production.",
  changeLayoutRefused: (what: string): string =>
    `Impossible de modifier ${what}.`,
  issueRefused: (name: string): string =>
    `Impossible de diffuser ${frRevisionColour(name, "fem")}.`,
  recallRefused: (name: string): string =>
    `Impossible de rappeler ${frRevisionColour(name, "fem")}.`,
  groupTitle: "Production",
  revisionRow: (
    name: string,
    date: string,
    mark: string,
    fullDraft: boolean,
  ): string =>
    `${frRevisionColour(name, "fem")} · ${date} · ${mark}${fullDraft ? " · version complète" : ""}`,
  revisedDescription: (name: string): string =>
    `révisé, ${frRevisionColour(name, "fem")}`,
  selectedCount: (n: number): string =>
    frPluralForm(
      n,
      (c) => `${c} sélectionnée`,
      (c) => `${c} sélectionnées`,
    ),
  clearSelection: "Effacer",
  activeRevision: "En cours",
  applyLayoutValue: "Appliquer",
  cancelLayoutValue: "Annuler",
  invalidLayoutValue: "Saisissez un autre nombre dans la plage autorisée.",
  layoutCountsUpdated:
    "Le serveur dispose d’un décompte de pages plus récent. Vérifiez les nouveaux totaux avant de modifier.",
  pagesGainingAPages: (pages: string): string =>
    `Ajout de pages A\u00a0: ${pages}`,
  pagesEndingEarly: (pages: string): string =>
    `Fin de page anticipée\u00a0: ${pages}`,
});

export const FR_PRODUCTION_OUTPUTS: UiWordTables["productionOutputs"] =
  Object.freeze({
    sides: "Pages de tournage",
    rangeOfScenes: "Une plage de scènes",
    firstScene: "Première scène",
    lastScene: "Dernière scène",
    sceneChoice: (number: string, heading: string): string =>
      heading === "" ? `Sc.\u00a0${number}` : `Sc.\u00a0${number} · ${heading}`,
    sidesFileName: (title: string, first: string, last: string): string =>
      first === last
        ? `${title} — Pages de tournage ${first}`
        : `${title} — Pages de tournage ${first}–${last}`,
    includeInSides: "Inclure dans les pages de tournage…",
    noScenesForSides: "Aucune scène disponible pour l’instant.",
  });
