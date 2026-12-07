// French command labels and studio synonyms (app, edit, view, elements, format, navigation, library, history, production).
import type { CommandOverlay } from "../../types.ts";

export const FR_COMMANDS_CORE: Readonly<Record<string, CommandOverlay>> =
  Object.freeze({
    "setting._turnOn": Object.freeze({ label: "Activer" }),
    "setting._turnOff": Object.freeze({ label: "Désactiver" }),
    "app.palette": Object.freeze({ label: "Commandes", keywords: ["palette"] }),
    "app.goTo": Object.freeze({ label: "Aller à", keywords: ["saut"] }),
    "app.preferences": Object.freeze({
      label: "Préférences",
      keywords: ["réglages", "paramètres", "options"],
    }),
    "app.shortcuts": Object.freeze({
      label: "Raccourcis clavier",
      keywords: ["clavier", "raccourcis", "préférences clavier"],
    }),
    "app.aiPledge": Object.freeze({
      label: "Engagement IA",
      keywords: ["ia", "confidentialité"],
    }),
    "app.benchmarkReport": Object.freeze({
      label: "Rapport de performance",
      keywords: ["performance", "mesures", "budgets"],
    }),
    "app.nextRegion": Object.freeze({ label: "Zone suivante" }),
    "app.previousRegion": Object.freeze({ label: "Zone précédente" }),
    "app.library": Object.freeze({ label: "Bibliothèque" }),
    "app.syncCentre": Object.freeze({ label: "Centre de synchronisation" }),
    "app.signInToSync": Object.freeze({
      label: "Se connecter pour synchroniser",
    }),
    "app.switchPerson": Object.freeze({ label: "Changer de personne" }),
    "app.reloadToUpdate": Object.freeze({
      label: "Recharger pour mettre à jour",
    }),
    "app.install": Object.freeze({
      label: "Installer Manent",
      keywords: ["application", "pwa"],
    }),
    "app.preferencesWriting": Object.freeze({
      label: "Préférences\u00a0: Écriture",
      keywords: ["écriture", "orthographe", "machine à écrire"],
    }),
    "app.preferencesAppearance": Object.freeze({
      label: "Préférences\u00a0: Apparence",
      keywords: ["apparence", "thème", "palette", "couleurs"],
    }),
    "app.preferencesLanguage": Object.freeze({
      label: "Préférences\u00a0: Langue",
      keywords: [
        "langue",
        "français",
        "anglais",
        "arabe",
        "espagnol",
        "language",
      ],
    }),
    "app.preferencesAccount": Object.freeze({
      label: "Préférences\u00a0: Compte",
      keywords: ["compte", "synchronisation", "connexion"],
    }),
    "app.preferencesDevice": Object.freeze({
      label: "Préférences\u00a0: Cet appareil",
      labelActive: "Préférences\u00a0: Ce navigateur",
      keywords: [
        "appareil",
        "navigateur",
        "stockage",
        "à propos",
        "mises à jour",
      ],
    }),
    "app.openInBrowser": Object.freeze({ label: "Ouvrir dans le navigateur" }),
    "app.signOut": Object.freeze({ label: "Se déconnecter" }),
    "edit.undo": Object.freeze({ label: "Annuler" }),
    "edit.redo": Object.freeze({ label: "Rétablir" }),
    "edit.find": Object.freeze({
      label: "Rechercher",
      keywords: ["remplacer", "chercher"],
    }),
    "settings.undo": Object.freeze({ label: "Annuler" }),
    "view.leftPanel": Object.freeze({ label: "Panneau de gauche" }),
    "view.sidePanel": Object.freeze({ label: "Panneau latéral" }),
    "history.open": Object.freeze({
      label: "Historique",
      keywords: ["historique des versions", "chronologie"],
    }),
    "view.scenes": Object.freeze({
      label: "Scènes",
      keywords: ["scènes", "chapitres", "nœuds", "séquencier"],
    }),
    "view.cuts": Object.freeze({
      label: "Coupes",
      keywords: ["coupes", "passages coupés", "extraits"],
    }),
    "view.details": Object.freeze({
      label: "Détails",
      keywords: ["détails", "propriétés", "informations"],
    }),
    "view.comments": Object.freeze({
      label: "Commentaires",
      keywords: ["commentaires", "notes", "fils"],
    }),
    "doc.scriptSettings": Object.freeze({ label: "Paramètres du script" }),
    "doc.rename": Object.freeze({ label: "Renommer" }),
    "doc.linesPerPage": Object.freeze({
      label: "Lignes par page",
      keywords: ["hauteur de page", "lignes"],
    }),
    "format.element": Object.freeze({
      label: "Élément",
      keywords: ["type de ligne", "type de bloc"],
    }),
    "element.sceneHeading": Object.freeze({
      label: "En-tête de scène",
      keywords: ["intitulé", "scène"],
    }),
    "element.action": Object.freeze({ label: "Action" }),
    "element.character": Object.freeze({ label: "Personnage" }),
    "element.parenthetical": Object.freeze({
      label: "Parenthèse",
      keywords: ["indication de jeu"],
    }),
    "element.dialogue": Object.freeze({ label: "Dialogue" }),
    "element.transition": Object.freeze({ label: "Transition" }),
    "element.shot": Object.freeze({ label: "Plan" }),
    "element.section": Object.freeze({ label: "Section" }),
    "element.newAct": Object.freeze({ label: "Nouvel acte" }),
    "element.general": Object.freeze({ label: "Général" }),
    "element.endOfAct": Object.freeze({ label: "Fin d’acte" }),
    "element.emote": Object.freeze({ label: "Émotion" }),
    "element.camera": Object.freeze({ label: "Caméra" }),
    "element.engineDirection": Object.freeze({ label: "Instruction moteur" }),
    "format.dualDialogue": Object.freeze({ label: "Double dialogue" }),
    "format.pageBreak": Object.freeze({ label: "Saut de page" }),
    "format.bold": Object.freeze({ label: "Gras" }),
    "format.italic": Object.freeze({ label: "Italique" }),
    "format.underline": Object.freeze({ label: "Souligné" }),
    "format.strike": Object.freeze({ label: "Barré" }),
    "format.caps": Object.freeze({ label: "Tout en majuscules" }),
    "format.superscript": Object.freeze({
      label: "Exposant",
      keywords: ["note de bas de page", "exposant"],
    }),
    "format.subscript": Object.freeze({
      label: "Indice",
      keywords: ["formule", "indice"],
    }),
    "format.clearFormatting": Object.freeze({
      label: "Effacer le style",
      keywords: ["brut", "supprimer le style", "réinitialiser"],
    }),
    "format.alignLeft": Object.freeze({ label: "Aligner à gauche" }),
    "format.alignCenter": Object.freeze({ label: "Centrer" }),
    "format.alignRight": Object.freeze({ label: "Aligner à droite" }),
    "format.spaceBefore": Object.freeze({ label: "Espace avant" }),
    "format.colour.none": Object.freeze({
      label: "Couleur du texte\u00a0: Aucune",
    }),
    "format.colour.red": Object.freeze({
      label: "Couleur du texte\u00a0: Rouge",
    }),
    "format.colour.orange": Object.freeze({
      label: "Couleur du texte\u00a0: Orange",
    }),
    "format.colour.green": Object.freeze({
      label: "Couleur du texte\u00a0: Vert",
    }),
    "format.colour.blue": Object.freeze({
      label: "Couleur du texte\u00a0: Bleu",
    }),
    "format.colour.violet": Object.freeze({
      label: "Couleur du texte\u00a0: Violet",
    }),
    "format.highlight.none": Object.freeze({
      label: "Surlignage\u00a0: Aucun",
    }),
    "format.highlight.yellow": Object.freeze({
      label: "Surlignage\u00a0: Jaune",
    }),
    "format.highlight.green": Object.freeze({
      label: "Surlignage\u00a0: Vert",
    }),
    "format.highlight.pink": Object.freeze({
      label: "Surlignage\u00a0: Rose",
    }),
    "format.highlight.orange": Object.freeze({
      label: "Surlignage\u00a0: Orange",
    }),
    "format.highlight.violet": Object.freeze({
      label: "Surlignage\u00a0: Violet",
    }),
    "view.pageView": Object.freeze({ label: "Affichage page" }),
    "view.reflow": Object.freeze({ label: "Affichage continu" }),
    "view.formattingBar": Object.freeze({
      label: "Barre de format",
      keywords: ["barre livre", "barre de style", "format"],
    }),
    "view.ruler": Object.freeze({ label: "Règle" }),
    "format.titlePage": Object.freeze({ label: "Page de titre" }),
    "doc.export": Object.freeze({
      label: "Exporter…",
      keywords: ["pdf", "télécharger", "enregistrer sous"],
    }),
    "doc.print": Object.freeze({ label: "Imprimer…" }),
    "view.zoomIn": Object.freeze({ label: "Zoom avant" }),
    "view.zoomOut": Object.freeze({ label: "Zoom arrière" }),
    "view.zoomFitWidth": Object.freeze({
      label: "Zoom\u00a0: Ajuster à la largeur",
    }),
    "view.zoom50": Object.freeze({ label: "Zoom\u00a0: 50\u00a0%" }),
    "view.zoom75": Object.freeze({ label: "Zoom\u00a0: 75\u00a0%" }),
    "view.zoom100": Object.freeze({ label: "Zoom\u00a0: 100\u00a0%" }),
    "view.zoom125": Object.freeze({ label: "Zoom\u00a0: 125\u00a0%" }),
    "view.zoom150": Object.freeze({ label: "Zoom\u00a0: 150\u00a0%" }),
    "view.zoom200": Object.freeze({ label: "Zoom\u00a0: 200\u00a0%" }),
    "view.zoom300": Object.freeze({ label: "Zoom\u00a0: 300\u00a0%" }),
    "nav.nextScene": Object.freeze({ label: "Scène suivante" }),
    "nav.previousScene": Object.freeze({ label: "Scène précédente" }),
    "nav.whereAmI": Object.freeze({ label: "Où suis-je\u202f?" }),
    "library.newScript": Object.freeze({ label: "Nouveau script" }),
    "library.newProject": Object.freeze({ label: "Nouveau projet" }),
    "file.import": Object.freeze({
      label: "Importer…",
      keywords: ["fdx", "fountain", "final draft", "importer"],
    }),
    "file.open": Object.freeze({
      label: "Ouvrir…",
      keywords: ["ouvrir", "fdx", "fountain"],
    }),
    "file.importAgain": Object.freeze({
      label: "Importer à nouveau comme nouveau script",
    }),
    "history.review": Object.freeze({ label: "Examiner" }),
    "review.undo": Object.freeze({ label: "Annuler" }),
    "demo.tour": Object.freeze({ label: "Visite guidée" }),
    "history.markVersion": Object.freeze({
      label: "Marquer une version",
      keywords: ["instantané", "sauvegarde"],
    }),
    "history.nameDraft": Object.freeze({ label: "Nommer ce brouillon…" }),
    "history.changesSince": Object.freeze({
      label: "Modifications depuis",
      keywords: ["comparer", "différences", "nouveautés"],
    }),
    "history.hideChanges": Object.freeze({ label: "Masquer" }),
    "history.showSinceOpened": Object.freeze({ label: "Afficher" }),
    "history.dismissSinceOpened": Object.freeze({ label: "Fermer" }),
    "history.backToWorking": Object.freeze({ label: "Revenir à En cours" }),
    "history.nextChange": Object.freeze({ label: "Modification suivante" }),
    "history.previousChange": Object.freeze({
      label: "Modification précédente",
    }),
    "history.restore": Object.freeze({
      label: "Restaurer",
      keywords: ["revenir", "rétablir"],
    }),
    "history.restoreScene": Object.freeze({ label: "Restaurer cette scène" }),
    "history.restoreBefore": Object.freeze({
      label: "Restaurer «\u00a0Avant restauration\u00a0»",
    }),
    "history.seeWhatChanged": Object.freeze({
      label: "Voir les modifications",
    }),
    "history.openRecoveredBeside": Object.freeze({ label: "Ouvrir à côté" }),
    "history.whoWrote": Object.freeze({ label: "Qui a écrit ceci\u202f?" }),
    "production.lock": Object.freeze({
      label: "Verrouiller pour la production…",
      keywords: ["diffuser", "pages bleues", "révision"],
    }),
    "production.issue": Object.freeze({ label: "Diffuser…" }),
    "production.recall": Object.freeze({ label: "Rappeler…" }),
    "production.markRevised": Object.freeze({ label: "Marquer comme révisé" }),
    "production.clearRevised": Object.freeze({ label: "Retirer la révision" }),
    "production.lockPages": Object.freeze({
      label: "Verrouiller ou déverrouiller les numéros de page",
    }),
    "production.lockAPages": Object.freeze({
      label: "Verrouiller les pages A",
    }),
    "production.renumber": Object.freeze({ label: "Renuméroter" }),
    "production.omitScene": Object.freeze({ label: "Omettre la scène" }),
    "production.bringBackScene": Object.freeze({
      label: "Rétablir la scène",
    }),
    "production.changeLayout": Object.freeze({
      label: "Modifier la mise en page…",
    }),
    "production.unlock": Object.freeze({ label: "Déverrouiller…" }),
    "production.end": Object.freeze({ label: "Terminer la production…" }),
    "view.pages": Object.freeze({ label: "Pages" }),
    "view.marks.collated": Object.freeze({
      label: "Marques de révision\u00a0: Assemblées",
    }),
    "view.marks.this_revision": Object.freeze({
      label: "Marques de révision\u00a0: Cette révision uniquement",
    }),
    "view.marks.all": Object.freeze({
      label: "Marques de révision\u00a0: Toutes les révisions",
    }),
    "view.marks.since_full_draft": Object.freeze({
      label: "Marques de révision\u00a0: Depuis le dernier brouillon complet",
    }),
    "view.marks.none": Object.freeze({
      label: "Marques de révision\u00a0: Aucune",
    }),
    "view.colourRevised": Object.freeze({
      label: "Teinter les pages révisées",
    }),
  });
