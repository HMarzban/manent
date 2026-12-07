// French UI words for Workspace settings, API keys and Notifications.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { deFr, frQuote } from "./grammar.ts";

export const FR_WORKSPACE: UiWordTables["workspace"] = Object.freeze({
  title: "Paramètres de l’espace",
  windowTitle: (group: string): string => `Paramètres de l’espace — ${group}`,
  backToLibrary: "‹ Bibliothèque",
  scope: "Règles valables pour tout le monde dans cet espace.",
  groups: Object.freeze({
    people: "Personnes",
    notifications: "Notifications",
    api_keys: "Clés API",
    broadcast: "Diffusion",
  }),
  nothingSetUp: "Rien n’est configuré",
  needsConnection: "Ces modifications nécessitent une connexion.",
  ownersOnly:
    "Seuls les propriétaires peuvent modifier les paramètres de l’espace.",
  couldNotLoadCached: (group: string): string =>
    `Impossible de charger ${group}. Affichage de ce que cet appareil a vu en dernier.`,
  couldNotLoad: (group: string): string => `Impossible de charger ${group}.`,
  tryAgain: "Réessayer",
  peopleScope: (workspace: string): string =>
    `Les rôles ici s’appliquent à tous les projets de ${workspace}, sauf accès accordé directement à un script.`,
  roleChanged: (person: string, workspace: string, role: string): string =>
    `Le rôle ${deFr(person)} dans ${workspace} est maintenant ${role}.`,
  yourRoleChanged: (by: string, workspace: string, role: string): string =>
    `${by} a changé votre rôle dans ${workspace} en ${role}.`,
  couldNotChangeRole: (person: string): string =>
    `Impossible de changer le rôle ${deFr(person)}. Réessayez.`,
  needsAnOwner: (person: string, workspace: string): string =>
    `Impossible de changer le rôle ${deFr(person)}\u00a0: ${workspace} doit avoir un propriétaire. Désignez d’abord un autre propriétaire.`,
  canAlso: "Peut aussi",
  canAlsoSendToPrompter: "Envoyer au prompteur",
  canAlsoEditRundowns: "Modifier les conducteurs",
  canAlsoIssueAndLock:
    "Diffuser des révisions et verrouiller les numéros de page",
  canAlsoDelete: "Supprimer",
  canAlsoPhraseSendToPrompter: "envoyer au prompteur",
  canAlsoPhraseEditRundowns: "modifier les conducteurs",
  canAlsoPhraseIssueAndLockGrant:
    "diffuser des révisions et verrouiller les numéros de page",
  canAlsoPhraseIssueAndLockRevoke:
    "diffuser des révisions ou verrouiller les numéros de page",
  canAlsoPhraseDelete: "supprimer",
  canAlsoGroupLabel: (name: string): string =>
    `Ce que ${name} peut aussi faire`,
  canAlsoReadOnly:
    "Seuls le propriétaire du projet et les personnes autorisées à diffuser des révisions peuvent modifier ceci.",
  canAlsoGranted: (person: string, phrase: string, project: string): string =>
    `${person} peut aussi ${phrase} dans ${project}.`,
  canAlsoRevoked: (person: string, phrase: string, project: string): string =>
    `${person} ne peut plus ${phrase} dans ${project}.`,
  canAlsoRefused: (person: string): string =>
    `Impossible de modifier les autorisations ${deFr(person)}. Réessayez.`,
  canNoLongerIssue: (revision: string, project: string): string =>
    `Impossible de diffuser ${revision}\u00a0: vous ne pouvez plus diffuser de révisions dans ${project}.`,
  canNoLongerDelete: (title: string, project: string): string =>
    `Impossible de déplacer ${frQuote(title)} vers la corbeille\u00a0: vous ne pouvez plus supprimer dans ${project}.`,
  undo: "Annuler",
});

export const FR_API_KEYS: UiWordTables["apiKeys"] = Object.freeze({
  intro:
    "Une clé permet à un programme de lire les dossiers et scripts de cet espace. Elle ne peut rien modifier.",
  createKey: "Créer une clé",
  nameLabel: "Nom",
  namePlaceholder: "Son usage, par exemple Données de répliques pour le moteur",
  needsNameReason: "nécessite un nom",
  createNeedsName: "Créer une clé nécessite un nom.",
  shownOnce:
    "Copiez cette clé maintenant\u00a0: elle ne sera plus jamais affichée.",
  newKeyLabel: (name: string): string => `Nouvelle clé pour ${frQuote(name)}`,
  copy: "Copier",
  copied: "Copié",
  pressToCopy: (mac: boolean): string =>
    mac
      ? "Appuyez sur ⌘C pour copier la clé sélectionnée."
      : "Appuyez sur Ctrl+C pour copier la clé sélectionnée.",
  columns: Object.freeze({
    name: "Nom",
    created: "Créée le",
    lastUsed: "Dernière utilisation",
  }),
  neverUsed: "Jamais utilisée",
  revokedAt: (when: string): string => `Révoquée ${when}`,
  revoke: "Révoquer",
  revokeWarning: (name: string): string =>
    `Les programmes utilisant ${frQuote(name)} cessent aussitôt de lire cet espace, et la clé ne pourra plus être utilisée.`,
  cancel: "Annuler",
  revokeNamed: (name: string): string => `Révoquer ${frQuote(name)}`,
  revokedMessage: (name: string): string => `${frQuote(name)} révoquée.`,
  couldNotCreate: "Impossible de créer la clé. Réessayez.",
  couldNotRevoke: (name: string): string =>
    `Impossible de révoquer ${frQuote(name)}. Réessayez.`,
  emptyOwner:
    "Aucune clé pour l’instant. Nommez une clé puis choisissez Créer une clé afin qu’un programme puisse lire cet espace.",
  emptyMember: "Les propriétaires de l’espace peuvent créer des clés API ici.",
});

export const FR_NOTIFICATIONS: UiWordTables["notifications"] = Object.freeze({
  intro: (workspace: string): string =>
    `Les nouveaux commentaires, réponses et mentions dans ${workspace} sont envoyés à chaque adresse activée ici.`,
  adapters: Object.freeze({
    webhook: "Webhook",
    slack: "Slack",
    email: "E-mail",
  }),
  on: "Activé",
  off: "Désactivé",
  addressLabel: "Adresse",
  addressAriaLabel: (adapter: string): string => `Adresse ${adapter}`,
  placeholders: Object.freeze({
    webhook: "https://",
    slack: "https://hooks.slack.com/…",
    email: "nom@exemple.fr",
  }),
  save: "Enregistrer",
  saving: "Enregistrement…",
  remove: "Supprimer",
  goesTo: (hint: string): string =>
    `Envoyé vers ${hint}. Pour la modifier, saisissez à nouveau l’adresse complète.`,
  savedMessage: (adapter: string): string =>
    `Adresse ${adapter} enregistrée. Désormais, seuls ses 4 derniers caractères sont affichés.`,
  removedMessage: (adapter: string): string =>
    `Adresse ${adapter} supprimée. Plus rien n’est envoyé vers ${adapter}.`,
  emailUnavailable:
    "L’envoi par e-mail reste désactivé tant que le serveur ne dispose pas d’une clé Resend et d’une adresse d’expédition.",
  retrying: (time: string): string =>
    `Impossible de joindre cette adresse. Nouvel essai à ${time}.`,
  stopped:
    "Impossible de joindre cette adresse après 6 essais\u202f; Manent a cessé d’essayer. Les nouveaux commentaires continueront d’être envoyés.",
  slackCaveat:
    "L’intégration Slack repose sur son API publique et n’a pas été vérifiée sur un espace Slack réel.",
  notWebAddress: (raw: string): string =>
    `Impossible d’enregistrer l’adresse\u00a0: ${frQuote(raw)} n’est pas une adresse Web commençant par https:// ou http://.`,
  notSlackAddress:
    "Impossible d’enregistrer l’adresse\u00a0: une adresse Slack commence par https://hooks.slack.com/.",
  notEmailAddress: (raw: string): string =>
    `Impossible d’enregistrer l’adresse\u00a0: ${frQuote(raw)} n’est pas une adresse e-mail.`,
  couldNotSave: "Impossible d’enregistrer l’adresse. Réessayez.",
  memberEmpty:
    "Les propriétaires de l’espace peuvent activer Webhook, Slack ou E-mail ici.",
});
