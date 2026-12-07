// French UI words for the Broadcast Rundown grid, columns, timing and Library rows.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import type { RestoredRowPlace } from "../../words/rundown.ts";
import { frCount, frJoin, frPlural, frPluralForm, frQuote } from "./grammar.ts";

const SHOW_COLUMN_LABELS = Object.freeze({
  number: "#",
  segment: "Séquence",
  writer: "Auteur",
  dur: "Durée",
  cume: "Cumul",
  start: "Début",
  back: "Retour",
  prompter: "Prompteur",
});

const NEWS_COLUMN_LABELS = Object.freeze({
  number: "#",
  story: "Sujet",
  presenter: "Présentateur",
  type: "Type",
  dur: "Durée",
  cume: "Cumul",
  start: "Début",
  back: "Retour",
  prompter: "Prompteur",
});

const COLUMN_LABELS = Object.freeze({
  ...SHOW_COLUMN_LABELS,
  ...NEWS_COLUMN_LABELS,
});

function pastedRows(rows: number, scripts: number): string {
  const base = frPluralForm(
    rows,
    (c) => `${c} ligne collée`,
    (c) => `${c} lignes collées`,
  );
  if (scripts === 0) return `${base}.`;
  if (scripts === 1) return `${base}, avec une nouvelle copie de son script.`;
  return `${base}, avec de nouvelles copies de ${frCount(scripts)} scripts.`;
}

function splitIntoRows(title: string, rows: number, headers: number): string {
  const rowPart = frPlural(rows, "ligne", "lignes");
  if (headers === 0) return `${frQuote(title)} découpé en ${rowPart}.`;
  const headerPart = frPlural(headers, "ligne d’en-tête", "lignes d’en-tête");
  return `${frQuote(title)} découpé en ${rowPart} et ${headerPart}.`;
}

export const FR_RUNDOWN: UiWordTables["rundown"] = Object.freeze({
  showColumns: SHOW_COLUMN_LABELS,
  newsColumns: NEWS_COLUMN_LABELS,
  columns: COLUMN_LABELS,
  rowNumber: "Numéro de ligne",
  columnsHeading: "Vos colonnes, sur ce conducteur",
  columnsButton: "Colonnes",
  resetColumns: "Réinitialiser les colonnes",
  openBesideRow: (title: string): string => `Ouvrir ${frQuote(title)} à côté`,
  totalRuntime: (duration: string): string => `Total ${duration}`,
  prompterSentSummary: (sent: number, total: number): string =>
    `${frCount(sent)} sur ${frCount(total)} au prompteur`,
  prompterChangedCount: (count: number): string =>
    frPluralForm(
      count,
      (c) => `${c} modifiée`,
      (c) => `${c} modifiées`,
    ),
  sectionTotal: (duration: string): string => `Sous-total ${duration}`,
  expandRundown: (date: string): string => `Afficher les lignes du ${date}`,
  collapseRundown: (date: string): string => `Masquer les lignes du ${date}`,
  timingSummary: "Minutage",
  totalLabel: "Total",
  overUnderText: (over: string): string =>
    over.startsWith("-") ? `Sous ${over.slice(1)}` : `Dépassement ${over}`,
  airWindowRange: (start: string, end: string): string => `${start}–${end}`,
  inAirWindow: "Fenêtre d’antenne",
  dateHasRundown: "Possède déjà un conducteur",
  datePickerToday: "Aujourd’hui",
  datePickerPreviousMonth: "Mois précédent",
  datePickerNextMonth: "Mois suivant",
  datePickerPreviousYear: "Année précédente",
  datePickerNextYear: "Année suivante",
  datePickerJumpToday: "Aller à aujourd’hui",
  datePickerCalendarHint: (calendar: string): string =>
    `Calendrier\u00a0: ${calendar}`,
  gridLabel: (date: string): string => `Conducteur du ${date}`,
  resizeColumn: (column: string): string =>
    `Redimensionner la colonne ${column}`,
  resizeValue: (px: number): string => `${frCount(px)}\u00a0px`,
  rowHandle: (title: string): string => `${title} — menu de ligne`,
  rowFallback: (n: number): string => `Ligne ${frCount(n)}`,
  pickedUp: (label: string): string =>
    `${label} saisie. Utilisez les flèches pour la déplacer, Espace pour la déposer et Échap pour annuler.`,
  movedAfter: (label: string, after: string): string =>
    `${label} déplacée après ${after}.`,
  movedToTop: (label: string): string =>
    `${label} déplacée en haut du conducteur.`,
  moveCancelled: (label: string): string => `${label} reste à sa place.`,
  headerPlaceholder: "Ligne d’en-tête — par exemple ACTE DEUX",
  empty: "Ajoutez une ligne ou glissez un script ici",
  addRow: "Ajouter une ligne",
  opening: "Ouverture…",
  dash: "—",
  viewOnly: "Lecture seule",
  needsEditRundowns:
    "Vous pouvez modifier les scripts de ce conducteur. Modifier le conducteur lui-même nécessite le droit de modification des conducteurs, sous Peut aussi.",
  liveDuration: (duration: string): string =>
    `${duration}, minutée en direct sur cet appareil`,
  typedOverScript: (scriptDuration: string): string =>
    `Remplace la durée du script (${scriptDuration}). Effacez-la pour revenir au minutage du script.`,
  invalidDuration: (raw: string): string =>
    `${raw} n’est pas une durée — indiquez les minutes et deux chiffres de secondes, comme 2:07.`,
  rowReadout: (n: number, total: number, title: string | null): string =>
    title !== null && title !== ""
      ? `Ligne ${frCount(n)} sur ${frCount(total)} · ${title}`
      : `Ligne ${frCount(n)} sur ${frCount(total)}`,
  rowsSelected: (count: number): string =>
    frPluralForm(
      count,
      (c) => `${c} ligne sélectionnée`,
      (c) => `${c} lignes sélectionnées`,
    ),
  titleBar: (project: string, date: string): string => `${project} · ${date}`,
  timingLine: (air: string, target: string, over: string): string => {
    const delta = over.startsWith("-")
      ? `Sous ${over.slice(1)}`
      : `Dépassement ${over}`;
    return `Antenne ${air} · Objectif ${target} · ${delta}`;
  },
  airWindow:
    "Fenêtre d’antenne — le texte du prompteur ne change qu’au moment où vous l’envoyez.",
  editingCell: (names: readonly string[]): string =>
    names.length === 1
      ? `${names[0]} modifie cette cellule`
      : `${frJoin(names)} modifient cette cellule`,
  scriptOpen: (names: readonly string[]): string =>
    names.length === 1
      ? `${names[0]} a ouvert ce script`
      : `${frJoin(names)} ont ouvert ce script`,
  changedAt: (name: string, time: string): string =>
    `${name} a modifié ceci à ${time}`,
  previousValue: (who: string, when: string): string =>
    `Valeur précédente — ${who} ${when}`,
  you: "vous",
  restore: "Restaurer",
  wasValue: (value: string | null): string =>
    value === null || value === "" ? "Était vide" : `Était ${value}`,
  deletedRows: (count: number): string =>
    frPluralForm(
      count,
      (c) => `${c} ligne supprimée.`,
      (c) => `${c} lignes supprimées.`,
    ),
  pastedRows,
  droppedScript: (title: string): string =>
    `${frQuote(title)} ajouté comme ligne.`,
  droppedImport: (fileName: string): string =>
    `${frQuote(fileName)} importé dans une nouvelle ligne.`,
  cannotAddFile: (fileName: string): string =>
    `Impossible d’ajouter ${frQuote(fileName)} au conducteur\u00a0: seul un script Manent ou un fichier importable par Manent peut devenir une ligne.`,
  cannotAddOtherProject: (title: string, project: string): string =>
    `Impossible d’ajouter ${frQuote(title)} au conducteur\u00a0: le script d’une ligne doit appartenir à ${project}.`,
  splitIntoRows,
  startedScript: (title: string): string =>
    `Script créé pour ${frQuote(title)}.`,
  restoredCell: (
    column: string,
    place: RestoredRowPlace,
    value: string,
  ): string =>
    place.kind === "header"
      ? `${column} dans ${frQuote(place.title)} restauré à ${value}.`
      : `${column} à la ligne ${frCount(place.number)} restauré à ${value}.`,
  rowUnnumbered: (title: string): string =>
    `${frQuote(title)} n’a désormais plus de numéro.`,
  rowNumbered: (title: string, n: number): string =>
    `${frQuote(title)} est désormais la ligne ${frCount(n)}.`,
  undidAddRow: "Annulé\u00a0: Ajouter une ligne.",
  undidAddHeaderRow: "Annulé\u00a0: Ajouter une ligne d’en-tête.",
  undidDelete: "Annulé\u00a0: Suppression.",
  undidMoveRows: "Annulé\u00a0: Déplacer les lignes.",
  undidPaste: "Annulé\u00a0: Coller.",
  undidSplitBySlug: "Annulé\u00a0: Découper en lignes par rubrique.",
  undidImportRows: "Annulé\u00a0: Importer des lignes depuis un script.",
  undidRestore: "Annulé\u00a0: Restaurer.",
  undidCellChange: (column: string, rowNumber: number): string =>
    `Annulé\u00a0: modification de ${column} à la ligne ${frCount(rowNumber)}.`,
  newRundownFor: (date: string): string => `Nouveau conducteur pour ${date}.`,
  rundownScope: "Conducteur",
  dateLabel: "Date",
  airLabel: "Antenne",
  airHint: (date: string): string =>
    `Heure au format 24\u00a0h le ${date}, comme 23:35`,
  targetLabel: "Objectif",
  targetHint: "Minutes et secondes, comme 42:00, ou heures, comme 1:02:07",
  airWindowStartsLabel: "Début de la fenêtre d’antenne",
  airWindowUnit: "min avant l’antenne",
  airWindowStartsValue: (minutes: number): string =>
    `${frCount(minutes)}\u00a0min avant l’antenne`,
  invalidAirTime: (raw: string): string =>
    `${raw} n’est pas une heure — écrivez-la sur 24 heures, comme 23:35.`,
  invalidTarget: (raw: string): string =>
    `${raw} n’est pas une durée — indiquez les minutes et deux chiffres de secondes, comme 42:00, ou les heures, comme 1:02:07.`,
  invalidAirWindow: (raw: string): string =>
    `${raw} n’est pas un nombre de minutes — indiquez un entier entre 0 et 240.`,
  airTimeRequired: "Un conducteur nécessite une heure d’antenne.",
  targetRequired: "Un conducteur nécessite une durée cible.",
  dateAlreadyHasRundown: (date: string): string =>
    `Le ${date} possède déjà un conducteur.`,
  continueMeta: (date: string, air: string): string =>
    `${date} · Antenne ${air}`,
  libraryDate: "Date",
  libraryAir: "Antenne",
  libraryRows: "Lignes",
  libraryLastEdited: "Dernière modif.",
  rowCount: (count: number): string => frPlural(count, "ligne", "lignes"),
  storyRowLabel: (n: number): string => `Ligne ${frCount(n)}`,
  noRundownsYet: "Aucun conducteur pour l’instant",
  newRundown: "Nouveau conducteur",
  cannotOpenWithRole:
    "Vous ne pouvez pas encore ouvrir ce conducteur avec Peut lire ou Peut commenter. Présenter au prompteur affiche ce qui a été envoyé.",
  presentOnPrompter: "Présenter au prompteur",
});
