// French UI words for Sharing, Links, Send draft and Reader frame.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  deFr,
  frCount,
  frJoin,
  frPlural,
  frPluralForm,
  frQuote,
} from "./grammar.ts";

type ShareRole = "edit" | "comment" | "view";

const DOES: Readonly<Record<ShareRole, string>> = Object.freeze({
  edit: "modifier",
  comment: "commenter",
  view: "lire",
});

const people = (n: number): string => frPlural(n, "personne", "personnes");
const times = (n: number): string => `${frCount(n)} fois`;
const ASK_SENDER = "Demandez un nouveau lien à l’expéditeur.";

interface SentDraftGroupCount {
  readonly name: string;
  readonly count: number;
}

function formatSentRecipients(
  groups: readonly SentDraftGroupCount[],
  recipientCount: number,
  hasLink: boolean,
  directRecipientCount?: number | null,
): string {
  const groupLabels = groups.map(
    (group) => `${group.name} (${frCount(group.count)})`,
  );
  const groupSum = groups.reduce((sum, group) => sum + group.count, 0);
  const extraPeople =
    directRecipientCount !== undefined && directRecipientCount !== null
      ? Math.max(0, directRecipientCount)
      : Math.max(0, recipientCount - groupSum);
  if (groupLabels.length === 0) {
    const p = people(recipientCount);
    return hasLink ? `${p} et par lien` : p;
  }
  const joinedGroups = groupLabels.join(", ");
  if (extraPeople === 0)
    return hasLink ? `${joinedGroups} et par lien` : joinedGroups;
  const extra = people(extraPeople);
  return hasLink
    ? `${joinedGroups}, ${extra} et par lien`
    : `${joinedGroups} et ${extra}`;
}

export const FR_SHARING: UiWordTables["sharing"] = Object.freeze({
  close: "Fermer",
  sendDraft: "Envoyer un brouillon à lire…",
  sendDifference:
    "Les personnes ici voient le script évoluer en direct\u202f; les lecteurs ne voient qu’un brouillon figé.",
  signIn: "Connectez-vous pour partager.",
  needsConnection: "Le partage nécessite une connexion.",
  sendDraftNeedsConnection: "L’envoi d’un brouillon nécessite une connexion.",
  roles: Object.freeze({
    owner: "Propriétaire",
    edit: "Peut modifier",
    comment: "Peut commenter",
    view: "Peut lire",
  }),
  presetGroups: Object.freeze({
    room: "Salle",
    producers: "Production",
    readers: "Lecteurs",
    guests: "Invités",
  }),
  copyLink: "Copier le lien",
  copiedButton: "Copié",
  clipboardRefused: "Impossible de copier le lien. Réessayez.",
  loadingAccess: "Ouverture…",
  unavailable: "Impossible de charger la liste des accès.",
  tryAgain: "Réessayer",
  peopleGroup: "Personnes",
  groupsGroup: "Groupes",
  everyoneAdded: "Tout le monde dans cet espace a déjà accès.",
  peopleListLabel: "Personnes ayant accès",
  linkActiveSummary: (role: string, expiry: string): string =>
    `${role} · ${expiry}`,
  summary: (count: number, link: boolean): string => {
    if (count > 1)
      return link
        ? `${people(count)} et toute personne disposant du lien peuvent ouvrir ce script`
        : `${people(count)} peuvent ouvrir ce script`;
    return link
      ? "Vous et toute personne disposant du lien pouvez ouvrir ce script"
      : "Vous seul pouvez ouvrir ce script";
  },
  lastActive: (when: string): string => `Dernière activité ${when}`,
  fromGroup: (group: string): string => `Via le groupe ${group}`,
  remove: "Retirer",
  removeName: (name: string): string => `Retirer ${name}`,
  addPlaceholder: "Ajouter une personne ou un groupe",
  chooseRole: "Choisir un rôle",
  add: "Ajouter",
  needsRole: "nécessite un rôle",
  groupRow: (group: string, role: string, count: number): string =>
    `${group} · ${role} · ${people(count)}`,
  link: "Lien",
  anyoneWithTheLink: "Toute personne disposant du lien",
  expires: "Expiration",
  expiryChoices: Object.freeze(["Jamais", "1 jour", "7 jours", "30 jours"]),
  expiresOn: (date: string): string => `Expire le ${date}`,
  neverExpires: "N’expire jamais",
  turnOffLink: "Désactiver le lien",
  copied: (role: ShareRole, title: string, until: string | null): string =>
    `Lien copié\u00a0: toute personne qui l’ouvre peut ${DOES[role]} ${frQuote(title)}${until === null ? "" : ` jusqu’au ${until}`}.`,
  turnedOff: (title: string): string =>
    `Lien désactivé. Il n’ouvre plus ${frQuote(title)}.`,
  ownerOnly: "Seul le propriétaire peut modifier les accès.",
  roleRefused: (name: string): string =>
    `Impossible de modifier le rôle ${deFr(name)}. Réessayez.`,
  removeRefused: (name: string): string =>
    `Impossible de retirer ${name}. Réessayez.`,
  addRefused: (name: string): string =>
    `Impossible d’ajouter ${name}. Réessayez.`,
  notMember: (name: string): string =>
    `Impossible d’ajouter ${name}, qui ne fait pas partie de cet espace.`,
  linkRefused: "Impossible d’activer le lien. Réessayez.",
  removed: (name: string, title: string): string =>
    `${name} a été retiré de ${frQuote(title)}.`,
  removedGroup: (group: string, title: string): string =>
    `Le groupe ${group} a été retiré de ${frQuote(title)}.`,
  undo: "Annuler",
  joined: (role: ShareRole, title: string): string =>
    `Vous pouvez maintenant ${DOES[role]} ${frQuote(title)}.`,
  linkExpired: `Ce lien a expiré. ${ASK_SENDER}`,
  linkRevoked: `Ce lien ne fonctionne plus. ${ASK_SENDER}`,
});

export const FR_LINKS: UiWordTables["links"] = Object.freeze({
  copiedScript: (title: string): string => `Lien vers ${frQuote(title)} copié.`,
  copiedVersion: (ref: string): string => `Lien vers ${ref} copié.`,
  copiedChanges: (ref: string): string =>
    `Lien vers les modifications depuis ${ref} copié.`,
  comparedEarlier: (name: string): string =>
    `Ce lien comparait deux versions antérieures\u202f; ${frQuote(name)} s’ouvre tel quel.`,
  notInHistory:
    "Impossible d’ouvrir ce lien\u00a0: cette version ne figure pas dans l’historique de ce script.",
  linkUnavailable: "Impossible d’ouvrir ce lien",
  versionUnavailable: "Version absente de l’historique",
  backToLibrary: "Retour à la bibliothèque",
  openScript: "Ouvrir ce script",
});

export const FR_DRAFTS: UiWordTables["drafts"] = Object.freeze({
  copiedDraftLink: (name: string): string =>
    `Lien du brouillon ${frQuote(name)} copié.`,
  sendAction: (n: number): string =>
    n === 0 ? "Envoyer le brouillon" : `Envoyer à ${people(n)}`,
  sendingAction: (n: number): string =>
    n === 0 ? "Envoi du brouillon…" : `Envoi à ${people(n)}…`,
  sendFailed: (name: string): string =>
    `Impossible d’envoyer ${frQuote(name)}. Réessayez.`,
  needsName: "nécessite un nom",
  needsConnection: "nécessite une connexion",
  draftNameLabel: "Nom du brouillon",
  pagesOption: "Pages",
  scenesOption: "Scènes",
  revisedPagesOnly: "Pages révisées uniquement",
  pagesRange: (first: number, last: number): string =>
    `Pages ${frCount(first)}–${frCount(last)}`,
  scenesRange: (first: number, last: number): string =>
    `Scènes ${frCount(first)}–${frCount(last)}`,
  firstPage: "Première page",
  lastPage: "Dernière page",
  firstScene: "Première scène",
  lastScene: "Dernière scène",
  fullDraft: "Brouillon complet",
  changedPages: "Pages modifiées",
  markedAgainstLastSent: (name: string): string =>
    `Marqué d’astérisques par rapport à ${frQuote(name)}, le dernier brouillon envoyé.`,
  asterisksAgainst: "Astérisques par rapport à",
  pdfWithAsterisksAgainst: "PDF avec astérisques par rapport à",
  watermark: "Filigrane",
  watermarkLine:
    "Le nom de chaque lecteur sur chaque page, à l’écran et dans son PDF.",
  watermarkLockedLine:
    "Exigé par un groupe sélectionné. Le nom de chaque lecteur figure sur chaque page.",
  addPlaceholder: "Ajouter une personne ou un groupe",
  anyoneWithThisLink: "Toute personne disposant de ce lien",
  expires: "Expiration",
  askWhoTheyAre: "Demander qui ouvre le lien",
  askWhoTheyAreLine:
    "Les lecteurs choisissent leur nom avant l’ouverture du brouillon afin de pouvoir commenter et d’être comptabilisés.",
  nobodyFileOnly: "Personne — fichier seul",
  noEmailLine:
    "Manent n’envoie pas encore les brouillons par courriel. Transmettez à chaque lecteur le lien du brouillon ou le fichier.",
  groupCount: (name: string, count: number): string =>
    `${name} (${frCount(count)})`,
  groupCountWatermarked: (name: string, count: number): string =>
    `${name} (${frCount(count)}, filigrané)`,
  peopleCount: (count: number): string => people(count),
  groupsHeading: "Groupes",
  peopleHeading: "Personnes",
  removeName: (name: string): string => `Retirer ${name}`,
  noMatches: "Aucun résultat",
  sentToPeople: (name: string, count: number): string =>
    `${frQuote(name)} envoyé à ${people(count)}.`,
  sentByLink: (name: string): string => `${frQuote(name)} envoyé par lien.`,
  sentToBoth: (name: string, count: number): string =>
    `${frQuote(name)} envoyé à ${people(count)} et par lien.`,
  sentAsFile: (name: string): string => `${frQuote(name)} envoyé en fichier.`,
  copyDraftLink: "Copier le lien du brouillon",
  sentHistoryRow: (input: {
    readonly groups: readonly SentDraftGroupCount[];
    readonly recipientCount: number;
    readonly directRecipientCount?: number | null;
    readonly openedCount: number;
    readonly totalOpens: number;
    readonly hasLink: boolean;
  }): string => {
    const {
      groups,
      recipientCount,
      directRecipientCount,
      openedCount,
      totalOpens,
      hasLink,
    } = input;
    if (groups.length === 0 && recipientCount === 0) {
      return hasLink
        ? `Envoyé par lien · ouvert ${times(totalOpens)}`
        : "Envoyé en fichier";
    }
    const target = formatSentRecipients(
      groups,
      recipientCount,
      hasLink,
      directRecipientCount,
    );
    return `Envoyé à ${target} · ouvert par ${frCount(openedCount)} sur ${frCount(recipientCount)}`;
  },
  sentHistoryOpenedBy: (names: readonly string[]): string =>
    `Ouvert par ${frJoin(names)}`,
  sentHistoryNotOpenedYet: "Pas encore ouvert",
});

export const FR_READER: UiWordTables["reader"] = Object.freeze({
  canComment: "Lecture seule — vous pouvez commenter",
  sinceLastRead: "Modifications depuis votre dernière lecture",
  needsEarlierRead: "nécessite un brouillon déjà lu",
  sinceLastReadUnavailable:
    "Modifications depuis votre dernière lecture — nécessite un brouillon déjà lu",
  sinceLastReadReasonMessage:
    "Modifications depuis votre dernière lecture nécessite un brouillon déjà lu.",
  linkExpired: `Ce lien a expiré. ${ASK_SENDER}`,
  linkRevoked: `Ce lien ne fonctionne plus. ${ASK_SENDER}`,
  notSent:
    "Ce brouillon ne vous a pas été envoyé. Demandez à l’expéditeur de vous le transmettre.",
  noChangesSinceLastRead: "Rien n’a changé depuis votre dernière lecture.",
  pagesChangedSinceLastRead: (pages: readonly string[]): string => {
    if (pages.length === 0)
      return "Rien n’a changé depuis votre dernière lecture.";
    if (pages.length === 1)
      return `1 page modifiée depuis votre dernière lecture\u00a0: p.\u00a0${pages[0]}.`;
    return `${frCount(pages.length)} pages modifiées depuis votre dernière lecture\u00a0: pp.\u00a0${frJoin(pages)}.`;
  },
  offlineCopy: (dayDate: string): string =>
    `Hors ligne — affichage de la copie ouverte ${dayDate}`,
  chooseToComment: (title: string): string =>
    `Choisissez votre identité pour commenter ${frQuote(title)}.`,
  addAnotherComment: "Nouveau commentaire",
  inkDraft: (name: string, date: string): string => `${name}, ${date}`,
  inkProblemsTitle: (count: number): string =>
    frPluralForm(
      count,
      (c) => `Ce brouillon présente ${c} problème`,
      (c) => `Ce brouillon présente ${c} problèmes`,
    ),
  inkCompileProblemDetail:
    "Ce brouillon comporte des problèmes et ne peut pas encore être joué. Demandez un nouveau brouillon à l’expéditeur.",
  inkEmptyDetail:
    "Ce brouillon ne contient pas encore d’histoire. Demandez un nouveau brouillon à l’expéditeur.",
  inkWatermark: (name: string): string => `Filigrané pour ${name}`,
});
