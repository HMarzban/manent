// French UI catalog: trust messages and reconnect receipts.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  deFr,
  frCount,
  frJoin,
  frPlural,
  frPluralForm,
  frQuote,
} from "./grammar.ts";

const pagesTransition = (
  before: number | null,
  after: number | null,
): string =>
  before === null || after === null
    ? ""
    : ` · ${frCount(before)} → ${frPlural(after, "page", "pages")}`;

const USED_OTHER = "L’autre formulation a été retenue";

export const FR_MESSAGES: UiWordTables["messages"] = Object.freeze({
  receipt: Object.freeze({
    synced: (n: number): string =>
      frPluralForm(
        n,
        (c) => `${c} modification synchronisée`,
        (c) => `${c} modifications synchronisées`,
      ),
    overlaps: (n: number): string =>
      frPluralForm(
        n,
        (c) => `${c} passage se chevauche — à revoir`,
        (c) => `${c} passages se chevauchent — à revoir`,
      ),
    unplaced: (n: number): string =>
      frPluralForm(
        n,
        (c) => `${c} n’a pas pu être placé — conservé dans Texte récupéré`,
        (c) => `${c} n’ont pas pu être placés — conservés dans Texte récupéré`,
      ),
  }),
  actions: Object.freeze({
    review: "Revoir",
    seeWhatChanged: "Voir les modifications",
    openBeside: "Ouvrir à côté",
    openThem: "Les ouvrir",
    exportCopy: "Exporter",
    scriptSettings: "Paramètres du script",
    undo: "Annuler",
  }),
  offlineDataCleared: (
    restored: number,
    lostTitles: readonly string[],
  ): string => {
    const back = frPluralForm(
      restored,
      (c) => `${c} script synchronisé est de retour.`,
      (c) => `${c} scripts synchronisés sont de retour.`,
    );
    if (lostTitles.length === 0) {
      return `Ce navigateur a effacé les données hors ligne de Manent. ${back}`;
    }
    const quoted = lostTitles.map((title) => frQuote(title));
    const verb =
      lostTitles.length === 1
        ? "n’existait qu’ici et ne peut pas être récupéré."
        : "n’existaient qu’ici et ne peuvent pas être récupérés.";
    return `Ce navigateur a effacé les données hors ligne de Manent. ${back} ${frJoin(quoted)} ${verb}`;
  },
  rebuiltNone:
    "Manent a réorganisé le stockage de ce script. L’historique d’annulation recommence à partir de maintenant.",
  rebuiltReapplied: (reapplied: number): string => {
    const applied = frPluralForm(
      reapplied,
      (c) => `Votre ${c} modification a été réappliquée.`,
      (c) => `Vos ${c} modifications ont été réappliquées.`,
    );
    return `Manent a réorganisé le stockage de ce script pendant votre absence. ${applied} L’historique d’annulation recommence à partir de maintenant.`;
  },
  oldOfflineWork: (before: string | null): string =>
    before === null
      ? `Vos modifications hors ligne n’ont pas pu être fusionnées automatiquement. Elles sont enregistrées sous ${frQuote("Récupérée — cet appareil")}.`
      : `Vos modifications hors ligne depuis ${before} n’ont pas pu être fusionnées automatiquement. Elles sont enregistrées sous ${frQuote(`Récupérée — cet appareil, ${before}`)}.`,
  accessRemoved: (title: string, notSent: number): string =>
    `Vous n’avez plus accès à ${frQuote(title)}. ${frPluralForm(
      notSent,
      (c) => `Votre ${c} modification non envoyée est conservée`,
      (c) => `Vos ${c} modifications non envoyées sont conservées`,
    )} sur cet appareil.`,
  deletedWhileOffline: (
    title: string,
    byName: string,
    on: string,
    notSent: number,
  ): string =>
    `${frQuote(title)} a été supprimé par ${byName} le ${on}. ${frPluralForm(
      notSent,
      (c) => `Votre ${c} modification non envoyée est conservée`,
      (c) => `Vos ${c} modifications non envoyées sont conservées`,
    )} sur cet appareil.`,
  changesRefusedAll: `Manent n’a pas pu accepter les modifications de cet appareil. Elles sont enregistrées sous ${frQuote("Récupérée — cet appareil")}.`,
  changesRefusedSome: `Manent n’a pas pu accepter certaines modifications de cet appareil. Elles sont enregistrées sous ${frQuote("Récupérée — cet appareil")} et les autres ont été réappliquées.`,
  crashRecovered: (count: number): string =>
    frPluralForm(
      count,
      (c) => `Votre dernière modification (${c}) était déjà enregistrée.`,
      (c) => `Vos ${c} dernières modifications étaient déjà enregistrées.`,
    ),
  settingChangedByOther: (
    byName: string,
    noun: string,
    valueLabel: string,
    pagesBefore: number | null,
    pagesAfter: number | null,
  ): string =>
    `${byName} a réglé ${noun} sur ${valueLabel}${pagesTransition(pagesBefore, pagesAfter)}.`,
  settingChangedByYou: (
    noun: string,
    valueLabel: string,
    pagesBefore: number | null,
    pagesAfter: number | null,
  ): string => {
    const capitalised = noun.charAt(0).toUpperCase() + noun.slice(1);
    return `${capitalised} est maintenant sur ${valueLabel}${pagesTransition(pagesBefore, pagesAfter)}.`;
  },
  settingRefused: (noun: string): string =>
    `Votre modification de ${noun} a été effectuée avant le verrouillage des numéros de page et n’a pas été appliquée.`,
  preferencesReset: (count: number): string =>
    frPluralForm(
      count,
      (c) => `${c} préférence réinitialisée.`,
      (c) => `${c} préférences réinitialisées.`,
    ),
  reviewSettled: (
    choice: "theirs" | "other" | "mine" | "merged" | "recovered",
    names: string | null,
    scene: string | null,
  ): string => {
    const action =
      choice === "theirs"
        ? names === null
          ? USED_OTHER
          : `La formulation ${deFr(names)} a été retenue`
        : choice === "other"
          ? USED_OTHER
          : choice === "mine"
            ? "Votre formulation a été retenue"
            : choice === "merged"
              ? "La formulation fusionnée a été conservée"
              : "Le texte récupéré a été remis en place";
    return scene === null ? `${action}.` : `${action} dans ${scene}.`;
  },
});
