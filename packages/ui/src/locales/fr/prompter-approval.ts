// French UI words for a rundown whose stories need approval before they reach the prompter.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { frPluralForm } from "./grammar.ts";

export const FR_PROMPTER_APPROVAL: UiWordTables["prompterApproval"] =
  Object.freeze({
    ruleLabel: "Les sujets doivent être approuvés",
    ruleHint:
      "Un sujet n’arrive au prompteur que si une personne autorisée à y envoyer l’approuve. Après une modification, le texte approuvé reste jusqu’à la prochaine approbation.",
    ruleTakesOff:
      "Activer ce réglage retire du prompteur les sujets envoyés automatiquement, jusqu’à leur approbation.",
    ruleNeedsConnection: "Modifier ce réglage nécessite une connexion.",
    ruleNeedsAccess:
      "Modifier ce réglage nécessite l’accès pour modifier le conducteur et envoyer au prompteur.",
    ruleOnAir:
      "Impossible de modifier ce réglage\u00a0: la fenêtre d’antenne est ouverte.",
    ruleUnchanged: "Impossible de modifier ce réglage. Réessayez.",
    approve: "Approuver",
    approveRowLabel: (title: string): string =>
      `Approuver ${title} pour le prompteur`,
    approveAndSend: "Approuver et envoyer au prompteur",
    approved: "Approuvé",
    notApproved: "Non approuvé",
    changed: "Modifié depuis l’approbation",
    approvedBy: (name: string, time: string): string =>
      `Approuvé par ${name} à ${time}`,
    approvedAt: (time: string): string => `Approuvé à ${time}`,
    changedDetail: "Le prompteur affiche toujours le texte approuvé.",
    needApproval: (count: number): string =>
      frPluralForm(
        count,
        (c) => `${c} sujet à approuver`,
        (c) => `${c} sujets à approuver`,
      ),
    approvedAndSent: (title: string, time: string): string =>
      `${title} approuvé, au prompteur à ${time}`,
    approveNeedsSync: (count: number): string =>
      frPluralForm(
        count,
        (c) =>
          `Pour approuver, ${c} modification en attente sur cet appareil doit d’abord être synchronisée.`,
        (c) =>
          `Pour approuver, ${c} modifications en attente sur cet appareil doivent d’abord être synchronisées.`,
      ),
    approveNeedsConnection: (title: string): string =>
      `Impossible d’approuver ${title}\u00a0: cet appareil est hors ligne. Approuvez à nouveau une fois la connexion rétablie.`,
    noneApprovedBefore: (title: string): string =>
      `Impossible d’envoyer la version précédente de ${title}\u00a0: aucune version antérieure n’a été approuvée.`,
    leftOutOfText: (count: number): string =>
      frPluralForm(
        count,
        (c) => `${c} sujet n’est pas approuvé. Le texte du prompteur l’omet.`,
        (c) =>
          `${c} sujets ne sont pas approuvés. Le texte du prompteur les omet.`,
      ),
    textNeedsConnection:
      "Impossible d’écrire le texte du prompteur\u00a0: le texte approuvé vient du serveur, que cet appareil ne peut pas joindre. Réessayez une fois la connexion rétablie.",
  });
