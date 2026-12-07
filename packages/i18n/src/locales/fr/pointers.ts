// French search pointers in Preferences (keyed by canonical English pointer label).
import type { PointerOverlay } from "../../types.ts";

export const FR_POINTERS: Readonly<Record<string, PointerOverlay>> =
  Object.freeze({
    "Paper size": Object.freeze({
      label: "Format de papier",
      says: "Paramètres du script — partagés avec tout le monde sur le script",
      keywords: ["papier", "a4", "letter", "format"],
    }),
    "Auto-save": Object.freeze({
      label: "Enregistrement automatique",
      says: "Rien à régler. Manent enregistre chaque frappe sur cet appareil avant l’envoi. L’état à côté du titre indique où se trouve votre travail.",
      keywords: ["enregistrement automatique", "sauvegarde", "enregistrer"],
    }),
    Backup: Object.freeze({
      label: "Sauvegarde",
      says: "Rien à régler. Chaque frappe est enregistrée sur cet appareil, et un script synchronisé est aussi sur le serveur. L’état à côté du titre indique où se trouve votre travail.",
      keywords: ["sauvegarde", "sauvegarder", "copie"],
    }),
    Font: Object.freeze({
      label: "Police",
      says: "Rien à régler. Les scripts sont toujours composés en Courier Prime afin que les pages s’impriment telles qu’elles s’affichent. Taille de l’interface ajuste le texte autour de la page.",
      keywords: ["police", "typographie", "courier"],
    }),
    "Auto-capitalise": Object.freeze({
      label: "Majuscules automatiques",
      says: "Rien à régler. Manent conserve les lettres que vous saisissez\u202f; un format affiche un élément en majuscules lorsque l’usage professionnel le prévoit.",
      keywords: ["majuscules", "capitales", "automatique"],
    }),
    "Smart quotes": Object.freeze({
      label: "Guillemets typographiques",
      says: "Rien à régler. Les guillemets et apostrophes sont conservés tels que vous les saisissez, afin que vos fichiers importés et exportés correspondent.",
      keywords: ["guillemets", "apostrophes"],
    }),
    Autocomplete: Object.freeze({
      label: "Saisie semi-automatique",
      says: "Rien à régler. Les noms, en-têtes de scène et transitions de votre script vous sont proposés en cours de frappe\u202f; Échap ferme la liste.",
      keywords: ["complétion", "auto-complétion", "suggestions"],
    }),
    "Reduce motion": Object.freeze({
      label: "Réduire les animations",
      says: "Rien à régler. Manent suit votre système\u00a0: activez la réduction des animations dans les réglages système.",
      keywords: ["animations", "mouvement", "accessibilité"],
    }),
    Contrast: Object.freeze({
      label: "Contraste",
      says: "Rien à régler. Manent suit votre système\u00a0: activez un contraste plus élevé dans les réglages système.",
      keywords: ["contraste", "contraste élevé", "accessibilité"],
    }),
    "Date format": Object.freeze({
      label: "Format de date",
      says: "Les dates d’un script suivent le format de date de son projet, dans Paramètres du projet → Format et style.",
      keywords: ["format de date", "dates"],
    }),
    Updates: Object.freeze({
      label: "Mises à jour",
      says: Object.freeze({
        desktop:
          "Rien à régler. Manent se met à jour au prochain démarrage\u202f; Cet appareil indique votre version de Manent et son canal.",
        web: "Rien à régler. Manent se met à jour dès que tous les onglets Manent ont été fermés.",
      }),
      keywords: ["mises à jour", "mise à jour", "version"],
    }),
    "Usage data": Object.freeze({
      label: "Données d’utilisation",
      says: "Rien à régler. Manent n’envoie aucune donnée d’utilisation.",
      keywords: ["données d’utilisation", "télémétrie", "suivi", "analytique"],
    }),
    Notifications: Object.freeze({
      label: "Notifications",
      says: "Rien à régler ici. Les propriétaires d’un espace de travail choisissent où vont les commentaires et mentions, dans Paramètres de l’espace → Notifications.",
      keywords: ["notifications", "e-mail", "mentions"],
    }),
  });
