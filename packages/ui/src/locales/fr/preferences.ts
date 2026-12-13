// French UI words for Preferences, Account and Desktop chrome.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { frCount, frJoin, frPlural, frPluralForm, frQuote } from "./grammar.ts";

export const FR_PREFERENCES: UiWordTables["preferences"] = Object.freeze({
  title: "Préférences",
  writing: "Écriture",
  appearance: "Apparence",
  language: "Langue",
  keyboard: "Clavier",
  account: "Compte",
  device: (desktop: boolean): string =>
    desktop ? "Cet appareil" : "Ce navigateur",
  search: "Rechercher…",
  setByYouLabel: "Défini par vous",
  setByYouCount: (n: number): string => `Défini par vous · ${frCount(n)}`,
  yoursLine:
    "Personnelles. Elles vous suivent sur chaque appareil et n’affectent personne d’autre.",
  languageLine:
    "Personnelles. Choisissez la langue et le calendrier des menus, des commandes et des dates.",
  calendarAutoNow: (label: string): string => `Automatique (${label})`,
  calendarSwitched: (name: string): string => `Calendrier défini sur ${name}.`,
  calendarLunarNote:
    "Le calendrier hégirien lunaire suit la table d’Oumm al-Qoura et peut différer d’un jour selon votre région.",
  languagePreviewHeading: "Format régional",
  languageScriptNote:
    "La langue de l’interface ne modifie ni ce que vous écrivez ni l’impression des pages.",
  languageSpellingNote:
    "La vérification orthographique suit la langue de votre système.",
  languageOfflineRetry: (name: string): string =>
    `Connectez-vous une fois pour charger ${name}.`,
  languageReadyReload: (name: string): string =>
    `${name} sera prêt après rechargement.`,
  languageSwitched: (name: string): string => `Langue définie sur ${name}.`,
  keyboardLine:
    "Personnelles. Elles vous suivent sur chaque appareil et n’affectent personne d’autre. ⌘ correspond à Ctrl sur Windows et Linux.",
  deviceLine: (desktop: boolean, where: string | null): string => {
    const place = desktop
      ? "Conservées sur cet appareil uniquement"
      : "Conservées dans ce navigateur uniquement";
    return where === null ? `${place}.` : `${place} — ${where}.`;
  },
  setByYou: (
    date: string,
    defaultLabel: string,
    from: string | null,
  ): string =>
    from === null
      ? `Défini par vous le ${date} · Par défaut\u00a0: ${defaultLabel}`
      : `Défini par vous le ${date} · Par défaut\u00a0: ${defaultLabel}, depuis ${from}`,
  defaultIs: (label: string): string => `Par défaut\u00a0: ${label}`,
  reset: "Réinitialiser",
  resetAll: "Tout réinitialiser",
  resetShortcuts: "Réinitialiser les raccourcis",
  undoVisit: "Annuler",
  undoVisitCount: (n: number): string => `Annuler (${frCount(n)})`,
  undoVisitTitle: (keys: string): string => `Annuler (${keys})`,
  preferencesGroup: "Préférences",
  shortcutsGroup: "Raccourcis",
  filterShortcuts: "Filtrer les raccourcis…",
  filterShortcutsLabel: "Filtrer les raccourcis",
  customOnlyCount: (n: number): string => `Personnalisés (${frCount(n)})`,
  clearFilter: "Effacer le filtre",
  noMatchingShortcuts: (q: string): string =>
    `Aucun raccourci ne correspond à ${frQuote(q)}.`,
  workspacesGroup: "Vos espaces de travail",
  allDefault: "Tout est réglé par défaut.",
  resultsCount: (n: number): string => frPlural(n, "préférence", "préférences"),
  noMatch: (q: string): string =>
    `Aucune préférence ne correspond à ${frQuote(q)}.`,
  elsewhere: "Ailleurs",
  searchAllCommands: (q: string): string =>
    `Rechercher ${frQuote(q)} dans toutes les commandes`,
  notSavedHere: "Non enregistré sur cet appareil",
  systemNow: (label: string): string => `Système (actuellement ${label})`,
  contrastNote:
    "Les couleurs de contraste de votre système sont actives. Ceci s’applique lorsqu’elles sont désactivées.",
  accountSaved: (state: "synced" | "waiting"): string =>
    state === "synced"
      ? "Enregistré sur cet appareil · Synchronisé avec votre compte"
      : "Enregistré sur cet appareil · En attente de synchronisation",
  accountNotSignedIn:
    "Non connecté. Vos préférences sont conservées sur cet appareil.",
  demoAndTourGroup: "Démo et Visite guidée",
  demoAndTourOffBody:
    "La Démo et la Visite guidée sont désactivées. Réactivez-les pour essayer les espaces de démonstration, les auteurs en direct et la Visite guidée. Vos propres scripts restent intacts.",
  restoreDemoAndTour: "Réactiver Démo et Visite guidée",
  signIn: "Se connecter pour synchroniser",
  switchPerson: "Changer de personne",
  fromSystem: "Depuis votre système",
  motion: "Animations",
  motionFull: "Complètes",
  motionReduced: "Réduites",
  contrast: "Contraste",
  contrastStandard: "Standard",
  contrastMore: "Élevé",
  contrastForced: "Couleurs de contraste du système",
  changeInSystem: "Modifiez ces réglages dans votre système.",
  storedHere: "Stocké ici",
  browserMayClear:
    "Conservé dans ce navigateur. Celui-ci peut effacer les données de Manent.",
  askToKeep: "Demander au navigateur de les conserver",
  browserKeeps:
    "Conservé dans ce navigateur. Le navigateur a accepté de les garder.",
  offlineRow: "Hors ligne",
  offlineReady: "Prêt — s’ouvre sans connexion",
  offlinePreparing: "Préparation…",
  offlineDataSaver: "En pause avec l’économiseur de données",
  offlineOnlineOnly: "En ligne uniquement dans ce navigateur",
  offlineNoticeLabel: "État hors ligne",
  offlineNoticePreparing: "Préparation pour l’usage hors ligne…",
  offlineNoticeInstallingBody: "Préparation de Manent dans ce navigateur.",
  offlineNoticeWarmingBody:
    "Enregistrement pour l’usage hors ligne dans ce navigateur.",
  offlineNoticeProgress: (cached: number, total: number): string =>
    `${frCount(cached)} sur ${frCount(total)} prêts`,
  offlineNoticeReadyTitle: "Prêt hors ligne",
  offlineNoticeReadyBody: "Manent fonctionne désormais sans connexion.",
  offlineNoticeDismiss: "Masquer l’état hors ligne",
  offlineAnnouncePreparing:
    "Préparation de Manent pour l’usage hors ligne. Vous pouvez continuer à travailler.",
  offlineAnnounceReady:
    "Prêt hors ligne — Manent fonctionne désormais sans connexion.",
  spaceUsedRow: "Espace utilisé",
  spaceUsedValue: (bytes: number): string => {
    if (bytes < 1_000_000) {
      const kb = bytes <= 0 ? 0 : Math.max(1, Math.round(bytes / 1_000));
      return `${frCount(kb)}\u00a0ko`;
    }
    return `${frCount(Math.round(bytes / 1_000_000))}\u00a0Mo`;
  },
  personalRecovery:
    "Impossible de confirmer le studio d’origine. Cet espace reste hors ligne. Exportez vos scénarios, puis ouvrez les copies dans un espace vierge avec un nouveau profil de navigateur.",
  backupBrowser: "Sauvegarder les projets de scénario",
  backupScope:
    "Seuls les scénarios de ce profil enregistrés ici sont exportés avec les versions nommées et les images disponibles. Les séquenciers, l’historique complet et les projets avec conducteur sont exclus. Exportez chaque conducteur séparément.",
  backupBrowserDone: (n: number): string =>
    frPluralForm(
      n,
      (c) => `${c} projet exporté.`,
      (c) => `${c} projets exportés.`,
    ),
  backupPartial: (
    count: number,
    expected: number,
    unreadable: number,
  ): string =>
    `L’export est incomplet. ${frCount(count)} ${count === 1 ? "projet exporté" : "projets exportés"} sur ${frCount(expected)}.${unreadable ? ` Impossible de lire ${frCount(unreadable)} ${unreadable === 1 ? "espace de travail" : "espaces de travail"}.` : ""} Vérifiez les fichiers avant de supprimer des données.`,
  backupBrowserEmpty: "Aucun projet de scénario trouvé dans ce navigateur.",
  safariEvictionNote:
    "Safari peut effacer les données après 7 jours sans ouvrir Manent s’il n’est pas installé.",
  installGroup: "Installer",
  installChromium:
    "Ouvrez Manent dans sa propre fenêtre et depuis vos applications.",
  installManent: "Installer Manent",
  installMacSafari:
    "Dans Safari, choisissez Fichier → Ajouter au Dock pour ouvrir Manent dans sa propre fenêtre.",
  installIosSafari:
    "Dans Safari, choisissez Partager → Sur l’écran d’accueil pour ouvrir Manent comme application.",
  scriptsStored: (n: number, size: string): string =>
    `${frPlural(n, "script", "scripts")} · ${size}`,
  showInLibrary: "Afficher dans la bibliothèque",
  showFolder: "Afficher le dossier",
  exportEverything: "Exporter les projets de scénario…",
  exportingProjects: (n: number): string =>
    `Exportation de ${frPlural(n, "projet", "projets")}…`,
  exportedProjects: (n: number, folder: string): string =>
    frPluralForm(
      n,
      (c) => `${c} projet exporté dans ${frQuote(folder)}.`,
      (c) => `${c} projets exportés dans ${frQuote(folder)}.`,
    ),
  exportEverythingRefused:
    "L’export n’a pas abouti. Conservez vos données et vérifiez vos fichiers.",
  about: "À propos",
  version: (v: string): string => `Manent ${v}`,
  unversioned: "Manent — démo",
  channelStable: "Stable",
  channelCanary: "Canary",
  layoutEngine: (n: number): string => `Moteur de mise en page ${n}`,
  checkForUpdates: "Rechercher des mises à jour",
  checkingForUpdates: "Recherche de mises à jour…",
  upToDate: "Manent est à jour.",
  updateReady: "Mise à jour prête — s’installe au prochain démarrage de Manent",
  webUpdateReady:
    "Mise à jour prête — rechargez pour l’utiliser, ou fermez tous les onglets Manent.",
  webUpdateReadyMessage: "Une mise à jour est prête.",
  reloadToUpdate: "Recharger pour mettre à jour",
  updateCheckFailed:
    "Impossible de vérifier les mises à jour. Réessayez plus tard.",
  noUsageData: "Manent n’envoie aucune donnée d’utilisation.",
  aiPledge:
    "Manent n’intègre aucune fonction qui écrit à votre place, et vos scripts ne servent jamais à entraîner d’IA.",
  readAiPledge: "Lire l’engagement IA",
  aiPledgeFull:
    "Manent n’intègre aucune fonction qui écrit à votre place\u00a0: il ne génère ni scènes, ni répliques, ni résumés, ni suggestions. Vos scripts ne servent jamais à entraîner d’IA, par Manent ou par quiconque travaille avec Manent.",
  findByKeys: "Chercher en appuyant sur les touches",
  capture: "Appuyez sur le nouveau raccourci. Échap annule, Suppr le retire.",
  noShortcut: "Aucun raccourci",
  fixedFlow: "Fixe. Le flux Entrée et Tab est identique pour tout le monde.",
  fixedPicker:
    "Fixe. Les touches du sélecteur d’élément sont identiques pour tout le monde.",
  fixedClipboard:
    "Fixe. Copier, couper, coller et annuler utilisent les touches de votre système.",
  voiceOverNote:
    "VoiceOver utilise Contrôle-Option pour ses propres commandes\u202f; ce raccourci peut donc ne pas atteindre Manent tant que VoiceOver est actif.",
  clash: (keys: string, holder: string, _wanting: string): string =>
    `${keys} est attribué à ${holder}.`,
  useItFor: (label: string): string => `Utiliser pour ${label}`,
  keep: (label: string): string => `Conserver ${label}`,
  warn: (keys: string, effect: string): string =>
    `${keys} ${effect} dans ce navigateur et peut ne jamais atteindre Manent.`,
  useAnyway: "Utiliser quand même",
  chooseAnother: "En choisir un autre",
  leaves: (keys: string, effect: string): string =>
    `${keys} ${effect} dans le navigateur. Non proposé sur le Web, car une touche manquée quitterait votre script.`,
  typesCharacter: (keys: string, char: string): string =>
    `${keys} saisit ${char} sur ce clavier. Ajoutez ⌘.`,
  mayNotWork: (keys: string, effect: string): string =>
    `Peut ne pas fonctionner ici\u00a0: ${keys} ${effect} dans ce navigateur.`,
  alwaysWorksElement: (path: string): string => `${path} fonctionne toujours.`,
  alwaysWorksCommand: (keys: string): string =>
    `${keys}, puis son nom, fonctionne toujours.`,
});

export const FR_ACCOUNT: UiWordTables["account"] = Object.freeze({
  signOut: "Se déconnecter",
  signedIn: "Connecté",
  personMenuHint: (name: string): string => `${name} — Compte et préférences`,
  signOutWaitingTitle: (n: number): string =>
    `Se déconnecter avec ${frPlural(n, "modification en attente", "modifications en attente")}\u202f?`,
  signOutWaitingBody: (n: number): string =>
    n <= 1
      ? "Elle reste sur cet appareil et se synchronisera à votre prochaine connexion ici."
      : "Elles restent sur cet appareil et se synchroniseront à votre prochaine connexion ici.",
  exportCopy: "Exporter une copie",
  exportingFiles: (n: number): string =>
    `Exportation de ${frPlural(n, "fichier", "fichiers")}…`,
  exportedScripts: (titles: readonly string[]): string => {
    const quoted = titles.map((title) => frQuote(title));
    return titles.length === 1
      ? `${quoted[0]} exporté.`
      : `${frPlural(titles.length, "script exporté", "scripts exportés")}\u00a0: ${frJoin(quoted)}.`;
  },
  exportFailed: (title: string): string =>
    `Impossible d’exporter ${frQuote(title)}. Réessayez.`,
  waitingMore: (n: number): string => `+${frCount(n)} de plus`,
});

export const FR_DESKTOP: UiWordTables["desktop"] = Object.freeze({
  handoffRefused: (title: string, reason: string): string =>
    `Impossible de synchroniser ${frQuote(title)}\u00a0: ${reason}. Il reste uniquement sur cet appareil.`,
  handoffReason: {
    forbidden: "vous ne pouvez pas ajouter de scripts à cet espace",
    deleted: "il a été supprimé sur le serveur",
    exists_elsewhere:
      "le serveur détient déjà un autre script portant cette identité",
    invalid: "Manent n’a pas pu en lire une partie",
    too_large: "Manent n’a pas pu en lire une partie",
  },
  scriptsRow: "Scripts",
  folderRow: "Dossier",
  channelRow: "Canal",
  fileTypesRow: "Types de fichiers",
  fileTypesValue: ".fdx, .fountain, .ink, .docx",
  connectionGroup: "Connexion",
  connectionOnline: "En ligne · Synchronisation avec le serveur",
  connectionOffline: "Hors ligne · Enregistré sur cet appareil",
  connectionNote:
    "Chaque modification s’enregistre d’abord sur cet appareil et se synchronise lorsque le serveur est en ligne.",
  checkConnection: "Vérifier la connexion",
  checkingConnection: "Vérification…",
  copyPath: "Copier le chemin",
  copiedPath: "Copié",
  updatesSchedule: "Vérifie au démarrage de Manent puis toutes les 6 heures.",
  aboutTitle: "À propos de Manent",
  versionRow: "Version",
  layoutEngineRow: "Moteur de mise en page",
  systemRow: "Système",
  systemMac: "macOS",
  systemWindows: "Windows",
  systemLinux: "Linux",
  copyVersionInfo: "Copier les détails",
  aboutVersionInfo: (
    version: string,
    channel: string,
    engine: number,
    system: string,
  ): string =>
    `Manent ${version} (${channel}) · Moteur de mise en page ${engine} · ${system}`,
  windowTitlebar: "Barre de titre de la fenêtre",
  minimizeWindow: "Réduire la fenêtre",
  maximizeWindow: "Agrandir la fenêtre",
  restoreWindow: "Restaurer la fenêtre",
  closeWindow: "Fermer la fenêtre",
  appMenu: "Menu",
  commandPalette: "Commandes",
  offlineBadge: "Hors ligne · Enregistré sur cet appareil",
  offlineShort: "Hors ligne",
  restartToUpdate: "Redémarrer pour mettre à jour",
  deviceVaultTitle: "Cet appareil",
  deviceVaultBody:
    "Enregistré sur cet appareil · se synchronise dès que connecté",
  openDataFolder: "Ouvrir le dossier",
  openInBrowser: "Ouvrir dans le navigateur",
  storedSize: (bytes: number): string =>
    `${frCount(Math.max(1, Math.round(bytes / 1_000_000)))}\u00a0Mo`,
});
