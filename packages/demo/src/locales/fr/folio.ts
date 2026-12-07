// Authentic French ChooseScreen miniature folio previews for all six personas in Atelier Scénario.
import type { LocaleFolioSpec } from "../types.ts";

export const FR_FOLIO: LocaleFolioSpec = Object.freeze({
  studioSummaryBadge: "Atelier Scénario · 5 projets",
  blankOpening: "INT. BUREAU DU STUDIO - JOUR",
  rundownRows: Object.freeze([
    {
      code: "01",
      label: "LGV Marseille-Nice\u00a0: essais de nuit",
      time: "01:45",
    },
    { code: "02", label: "Paris\u00a0: ateliers de reliure", time: "01:50" },
    { code: "03", label: "Annecy\u00a0: le carillon retrouvé", time: "00:55" },
  ]),
  rundownTotal: "04:30",
  rundownBadge: "Sur le prompteur",
  personas: Object.freeze({
    dana: Object.freeze({
      deskTitle: "Atelier Scénario · Le Dernier Train de Lyon",
      revisionLabel: "Brouillon blanc",
      workspaceSummary: "Atelier Scénario · 5 projets",
      sheetPage: "14.",
      sheetHeading: "EXT. QUAI 4, LYON PART-DIEU - NUIT",
      sheetLine:
        "La brume du Rhône effleure les caténaires. Claire vérifie le feuillet de marche.",
      sheetSpeaker: "CLAIRE",
      sheetDialogue:
        "«\u00a0Ne libérez pas la voie 4\u00a0: ce wagon transporte l’orgue de 1954.\u00a0»",
      sheetNote: "",
    }),
    sam: Object.freeze({
      deskTitle: "Atelier Scénario · Les Phares de Saint-Malo",
      revisionLabel: "En cours",
      workspaceSummary: "Atelier Scénario · Série et livre",
      sheetPage: "1.",
      sheetHeading: "EXT. DIGUE DE SAINT-MALO - AUBE",
      sheetLine:
        "La marée haute recouvre la cale de granit. Hélène déroule la carte des sondes.",
      sheetSpeaker: "HÉLÈNE",
      sheetDialogue:
        "«\u00a0Le banc s’est déplacé de trente mètres depuis l’automne.\u00a0»",
      sheetNote: "Enregistré sur cet appareil",
    }),
    priya: Object.freeze({
      deskTitle: "Le Dernier Train de Lyon · Pages bleues",
      revisionLabel: "Révision bleue",
      workspaceSummary: "Atelier Scénario · 5 projets",
      sheetPage: "42A.",
      sheetHeading: "12A  INT. POSTE D’AIGUILLAGE - NUIT  12A",
      sheetLine: "Les voyants ambre clignotent sur le tableau optique.",
      sheetSpeaker: "JULIEN",
      sheetDialogue:
        "«\u00a0Gardez le verrouillage — les pages bleues partent à l’équipe.\u00a0»",
      sheetNote: "*",
    }),
    leo: Object.freeze({
      deskTitle: "Atelier Scénario · Tour de commentaires",
      revisionLabel: "Peut commenter",
      workspaceSummary: "Atelier Scénario · Lecture et notes",
      sheetPage: "28.",
      sheetHeading: "INT. WAGON-POSTE - AUBE",
      sheetLine:
        "Une lampe tempête éclaire les tuyaux d’étain numérotés à la craie.",
      sheetSpeaker: "JULIEN",
      sheetDialogue:
        "«\u00a0Personne n’a signé le bordereau de transfert à Dijon.\u00a0»",
      sheetNote:
        "Excellent rythme — gardez le silence ferroviaire juste avant la réplique.",
    }),
    ana: Object.freeze({
      deskTitle: "Journal de 20 Heures · Conducteur",
      revisionLabel: "Conducteur en direct",
      workspaceSummary: "Atelier Scénario · Information",
      sheetPage: "DIRECT",
      sheetHeading: "JOURNAL DE 20 HEURES",
      sheetLine: "Minuté en direct et envoyé directement au prompteur.",
      sheetSpeaker: "LUCIE",
      sheetDialogue:
        "«\u00a0À l’heure pile — premiers essais nocturnes réussis entre Marseille et Nice.\u00a0»",
      sheetNote: "04:30",
    }),
    you: Object.freeze({
      deskTitle: "Votre bureau · Espace vierge",
      revisionLabel: "Espace vierge",
      workspaceSummary: "Votre bureau · Vide",
      sheetPage: "1.",
      sheetHeading: "INT. BUREAU DU STUDIO - JOUR",
      sheetLine:
        "Une page vierge sur votre propre bureau. Rien ne quitte cet appareil.",
      sheetSpeaker: "",
      sheetDialogue: "",
      sheetNote: "",
    }),
  }),
});
