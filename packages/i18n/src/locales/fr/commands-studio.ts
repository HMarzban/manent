// French command labels and studio synonyms (collaboration, board, rundown, prompter, library, Ink, writing tools, graphics).
import type { CommandOverlay } from "../../types.ts";

export const FR_COMMANDS_STUDIO: Readonly<Record<string, CommandOverlay>> =
  Object.freeze({
    "comment.add": Object.freeze({
      label: "Commentaire",
      keywords: ["commenter"],
    }),
    "comment.onScene": Object.freeze({
      label: "Commenter cette scène",
      keywords: ["commentaire", "scène"],
    }),
    "comment.onScript": Object.freeze({
      label: "Commenter le script",
      keywords: ["commentaire", "script"],
    }),
    "note.add": Object.freeze({
      label: "Note d’auteur",
      keywords: ["note", "auteurs uniquement"],
    }),
    "writing.forEveryone": Object.freeze({
      label: "Écriture\u00a0: Pour tous",
    }),
    "writing.asSuggestions": Object.freeze({
      label: "Écriture\u00a0: En suggestions",
      keywords: ["suggérer"],
    }),
    "writing.privately": Object.freeze({
      label: "Écriture\u00a0: En privé",
      keywords: ["mon brouillon", "privé"],
    }),
    "writing.stopSuggestions": Object.freeze({ label: "Arrêter" }),
    "writing.handIn": Object.freeze({ label: "Remettre…" }),
    "writing.restoreBeforeHandIn": Object.freeze({
      label: "Restaurer «\u00a0Avant remise\u00a0»",
    }),
    "writing.seeHandedIn": Object.freeze({ label: "Voir les modifications" }),
    "alternate.show": Object.freeze({
      label: "Alternatives",
      keywords: ["variantes", "répliques"],
    }),
    "alternate.add": Object.freeze({ label: "Ajouter une alternative" }),
    "material.moveToCuts": Object.freeze({
      label: "Déplacer vers les coupes",
      keywords: ["coupe", "coupes"],
    }),
    "scene.moveUp": Object.freeze({ label: "Monter la scène" }),
    "scene.moveDown": Object.freeze({ label: "Descendre la scène" }),
    "room.follow": Object.freeze({ label: "Suivre" }),
    "room.stopFollowing": Object.freeze({ label: "Arrêter" }),
    "room.takeKeys": Object.freeze({
      label: "Prendre la main",
      keywords: ["salle", "piloter", "présenter"],
    }),
    "room.pitch": Object.freeze({
      label: "Proposer une réplique…",
      keywords: ["salle", "suggérer", "réplique", "pitch"],
    }),
    "view.presentToRoom": Object.freeze({ label: "Présenter à la salle" }),
    "share.open": Object.freeze({ label: "Partager…" }),
    "draft.send": Object.freeze({
      label: "Envoyer un brouillon…",
      keywords: ["partager", "lecteurs", "brouillon", "pdf"],
    }),
    "draft.copyLink": Object.freeze({
      label: "Copier le lien du brouillon",
    }),
    "doc.copyLink": Object.freeze({
      label: "Copier le lien",
      keywords: ["url", "adresse"],
    }),
    "history.copyLink": Object.freeze({ label: "Copier le lien" }),
    "project.openSettings": Object.freeze({
      label: "Paramètres du projet",
      keywords: ["projet", "paramètres"],
    }),
    "project.readRate": Object.freeze({
      label: "Débit de lecture",
      keywords: ["minutage", "vitesse", "cadence", "caractères par seconde"],
    }),
    "project.targetPages": Object.freeze({
      label: "Longueur cible",
      keywords: ["pages cibles", "objectif", "longueur d’épisode"],
    }),
    "series.openBoard": Object.freeze({
      label: "Tableau",
      keywords: ["tableau", "série", "épisodes", "intrigues", "fiches"],
    }),
    "name.useListed": Object.freeze({
      label: "Utiliser l’orthographe du projet",
    }),
    "name.addToProject": Object.freeze({ label: "Ajouter aux noms" }),
    "checks.open": Object.freeze({
      label: "Vérifications",
      keywords: ["vérifications", "contrôle", "orthographe", "relecture"],
    }),
    "board.addStoryline": Object.freeze({
      label: "Ajouter une intrigue",
      keywords: ["intrigue", "ligne"],
    }),
    "board.addCard": Object.freeze({
      label: "Ajouter une fiche",
      keywords: ["fiche", "temps fort", "beat"],
    }),
    "board.linkScene": Object.freeze({
      label: "Lier à une scène",
      keywords: ["scène", "lien"],
    }),
    "board.moveCardUp": Object.freeze({
      label: "Monter la fiche",
      keywords: ["déplacer", "fiche", "haut"],
    }),
    "board.moveCardDown": Object.freeze({
      label: "Descendre la fiche",
      keywords: ["déplacer", "fiche", "bas"],
    }),
    "board.moveCardLeft": Object.freeze({
      label: "Déplacer la fiche vers l’épisode précédent",
      keywords: ["déplacer", "fiche", "gauche", "épisode", "précédent"],
    }),
    "board.moveCardRight": Object.freeze({
      label: "Déplacer la fiche vers l’épisode suivant",
      keywords: ["déplacer", "fiche", "droite", "épisode", "suivant"],
    }),
    "board.print": Object.freeze({
      label: "Imprimer le tableau",
      keywords: ["imprimer", "mur", "tableau", "paysage", "pdf"],
    }),
    "outline.startScript": Object.freeze({
      label: "Démarrer le script depuis le séquencier",
      keywords: ["temps forts", "en-têtes", "synopsis", "séquencier"],
    }),
    "roomLog.link": Object.freeze({
      label: "Lier à un temps fort ou une scène",
    }),
    "roomLog.unlink": Object.freeze({ label: "Supprimer le lien" }),
    "doc.duplicate": Object.freeze({
      label: "Dupliquer",
      keywords: ["copie", "copier"],
    }),
    "doc.duplicateVersion": Object.freeze({ label: "Dupliquer" }),
    "copy.openCopyBeside": Object.freeze({ label: "Ouvrir à côté" }),
    "copy.startFilm": Object.freeze({
      label: "Créer un film à partir de ceci…",
      keywords: ["film", "copie"],
    }),
    "copy.startEpisode": Object.freeze({
      label: "Créer un épisode à partir de ceci…",
      keywords: ["épisode", "série", "copie"],
    }),
    "copy.startStagePlay": Object.freeze({
      label: "Créer une pièce de théâtre à partir de ceci…",
      keywords: ["pièce de théâtre", "théâtre", "copie"],
    }),
    "history.sinceLastRead": Object.freeze({
      label: "Modifications depuis votre dernière lecture",
    }),
    "doc.openBeside": Object.freeze({ label: "Ouvrir à côté" }),
    "library.exportProject": Object.freeze({ label: "Exporter…" }),
    "timing.exclude": Object.freeze({
      label: "Exclure du minutage",
      keywords: ["minutage"],
    }),
    "timing.include": Object.freeze({
      label: "Inclure dans le minutage",
      keywords: ["minutage"],
    }),
    "rundown.addRow": Object.freeze({
      label: "Ajouter une ligne",
      keywords: ["conducteur", "ligne"],
    }),
    "rundown.addHeaderRow": Object.freeze({
      label: "Ajouter une ligne d’en-tête",
      keywords: ["conducteur", "en-tête", "section"],
    }),
    "rundown.deleteRows": Object.freeze({
      label: "Supprimer",
      keywords: ["conducteur", "retirer", "ligne"],
    }),
    "rundown.moveUp": Object.freeze({
      label: "Monter",
      keywords: ["conducteur", "réorganiser", "ligne"],
    }),
    "rundown.moveDown": Object.freeze({
      label: "Descendre",
      keywords: ["conducteur", "réorganiser", "ligne"],
    }),
    "rundown.copyRows": Object.freeze({
      label: "Copier",
      keywords: ["conducteur", "ligne"],
    }),
    "rundown.pasteRows": Object.freeze({
      label: "Coller",
      keywords: ["conducteur", "ligne"],
    }),
    "rundown.openBeside": Object.freeze({
      label: "Ouvrir à côté",
      keywords: ["conducteur", "sujet", "script"],
    }),
    "rundown.importRows": Object.freeze({
      label: "Importer des lignes depuis un script",
      keywords: ["conducteur", "rubrique", "découper"],
    }),
    "rundown.splitBySlug": Object.freeze({
      label: "Découper en lignes par rubrique",
    }),
    "rundown.startScript": Object.freeze({
      label: "Démarrer un script",
      keywords: ["conducteur", "sujet", "séquence"],
    }),
    "rundown.previousValue": Object.freeze({
      label: "Valeur précédente",
      keywords: ["conducteur", "cellule", "historique"],
    }),
    "rundown.restorePrevious": Object.freeze({
      label: "Restaurer",
      keywords: ["conducteur", "précédente", "cellule"],
    }),
    "rundown.columns": Object.freeze({
      label: "Colonnes",
      keywords: ["conducteur", "masquer", "afficher"],
    }),
    "rundown.new": Object.freeze({
      label: "Nouveau conducteur",
      keywords: ["conducteur", "émission", "journal"],
    }),
    "rundown.leaveUnnumbered": Object.freeze({
      label: "Laisser sans numéro",
      keywords: ["conducteur", "ligne", "numéro"],
    }),
    "rundown.numberRow": Object.freeze({
      label: "Numéroter cette ligne",
      keywords: ["conducteur", "ligne", "numéro"],
    }),
    "prompter.send": Object.freeze({
      label: "Envoyer au prompteur",
      keywords: ["prompteur", "envoyer"],
    }),
    "prompter.sendPrevious": Object.freeze({
      label: "Renvoyer la précédente",
      keywords: ["prompteur"],
    }),
    "view.presentOnPrompter": Object.freeze({
      label: "Présenter au prompteur",
    }),
    "prompter.files": Object.freeze({ label: "Fichiers du prompteur…" }),
    "prompter.reopenFiles": Object.freeze({ label: "Fichiers du prompteur…" }),
    "prompter.stopFiles": Object.freeze({ label: "Arrêter" }),
    "prompter.takeControl": Object.freeze({
      label: "Prendre le contrôle",
      keywords: ["prompteur", "contrôle", "défilement"],
    }),
    "prompter.takeOver": Object.freeze({ label: "Reprendre le contrôle" }),
    "prompter.stopControlling": Object.freeze({
      label: "Arrêter le contrôle",
      keywords: ["prompteur", "contrôle", "arrêter"],
    }),
    "prompter.jumpHere": Object.freeze({
      label: "Placer le prompteur ici",
      keywords: ["prompteur", "sauter", "défilement"],
    }),
    "library.newFolder": Object.freeze({
      label: "Nouveau dossier",
      keywords: ["dossier"],
    }),
    "library.renameFolder": Object.freeze({ label: "Renommer" }),
    "library.moveToFolder": Object.freeze({
      label: "Déplacer vers un dossier",
    }),
    "library.favourite": Object.freeze({
      label: "Favori",
      keywords: ["favori"],
    }),
    "doc.moveToTrash": Object.freeze({
      label: "Déplacer vers la corbeille",
      keywords: ["corbeille", "supprimer"],
    }),
    "library.restore": Object.freeze({ label: "Restaurer" }),
    "library.search": Object.freeze({
      label: "Rechercher dans cet espace",
    }),
    "workspace.settings": Object.freeze({
      label: "Paramètres de l’espace",
      keywords: [
        "espace",
        "paramètres",
        "personnes",
        "notifications",
        "api",
        "diffusion",
        "mos",
        "prompteur",
        "webhook",
        "slack",
      ],
    }),
    "ink.play": Object.freeze({
      label: "Jouer",
      keywords: ["ink", "jeu", "lecteur", "tester"],
    }),
    "ink.playFromHere": Object.freeze({
      label: "Jouer à partir d’ici",
      keywords: ["ink", "jeu", "nœud", "scène", "lecteur"],
    }),
    "ink.back": Object.freeze({
      label: "Retour",
      keywords: ["ink", "jeu", "lecteur"],
    }),
    "ink.restart": Object.freeze({
      label: "Recommencer",
      keywords: ["ink", "jeu", "lecteur"],
    }),
    "script.renameCharacter": Object.freeze({
      label: "Renommer un personnage",
      keywords: ["personnage", "réplique", "remplacer"],
    }),
    "readAloud.start": Object.freeze({
      label: "Lire à voix haute",
      keywords: ["voix", "synthèse vocale", "lecture", "écouter"],
    }),
    "readAloud.stop": Object.freeze({ label: "Arrêter" }),
    "script.goal": Object.freeze({
      label: "Objectif",
      keywords: ["objectif d’écriture", "quotidien", "pages", "mots"],
    }),
    "sprint.start": Object.freeze({
      label: "Démarrer un sprint",
      keywords: ["minuteur", "sprint", "compte à rebours", "minutes"],
    }),
    "sprint.end": Object.freeze({ label: "Terminer" }),
    "script.numbers": Object.freeze({
      label: "Chiffres",
      keywords: [
        "statistiques",
        "pages",
        "scènes",
        "durée",
        "personnages",
        "dialogue",
      ],
    }),
    "script.reports": Object.freeze({
      label: "Rapports…",
      keywords: [
        "rapport personnages",
        "rapport scènes",
        "rapport décors",
        "csv",
        "pdf",
        "dépouillement",
        "répliques à reprendre",
      ],
    }),
    "view.focusMode": Object.freeze({
      label: "Mode concentration",
      keywords: ["sans distraction", "panneaux", "masquer les panneaux"],
    }),
    "graphics.insertImage": Object.freeze({
      label: "Insérer une image",
      keywords: ["visuel", "image"],
    }),
    "graphics.insertLowerThird": Object.freeze({
      label: "Insérer un bandeau",
      keywords: ["visuel", "bandeau", "synthé", "chyron"],
    }),
    "graphics.insertOts": Object.freeze({
      label: "Insérer une incrustation épaule",
      keywords: ["visuel", "épaule", "ots"],
    }),
    "graphics.insertFullScreen": Object.freeze({
      label: "Insérer un plein écran",
      keywords: ["visuel", "plein écran"],
    }),
    "production.includeInSides": Object.freeze({
      label: "Inclure dans les pages de tournage…",
      keywords: ["pages de tournage", "sides"],
    }),
    "template.save": Object.freeze({
      label: "Enregistrer le modèle…",
      keywords: ["modèle"],
    }),
  });
