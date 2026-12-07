// French studio TV series project documents: Les Phares de Saint-Malo (pilot 101 + outline 102).
import type { LocaleProjectSpec } from "../types.ts";
import { FR_SERIES_NAMES, FR_SERIES_SPEC } from "./series-board.ts";

export const FR_SERIES_PROJECT: LocaleProjectSpec =
  Object.freeze<LocaleProjectSpec>({
    slug: "phares-saint-malo",
    title: "Les Phares de Saint-Malo",
    kind: "series",
    createdByUserId: "dana",
    createdAt: "D−14 09:30",
    names: FR_SERIES_NAMES,
    docs: [
      {
        suffix: "101",
        title: "101 Grande Marée",
        kind: "script",
        format: "screenplay",
        authorUserId: "sam",
        createdAt: "D−11 10:00",
        titlePage: {
          title: "Les Phares de Saint-Malo — 101 Grande Marée",
          credit: "Écrit par",
          authors: "Sam Okafor",
          draft: "Brouillon blanc",
        },
        blocks: [
          {
            element: "scene_heading",
            text: "EXT. DIGUE DE SAINT-MALO - AUBE",
          },
          {
            element: "action",
            text: "Coefficient 108. La mer se retire loin derrière les remparts. HÉLÈNE KERMORGANT (40), hydrographe, relève les repères de marée sur la cale de granit.",
          },
          { element: "character", text: "HÉLÈNE" },
          {
            element: "dialogue",
            text: "Trente centimètres de sable en plus depuis octobre. Le chenal nord rétrécit.",
          },
          {
            element: "scene_heading",
            text: "INT. BUREAU HYDROGRAPHIQUE - MATIN",
          },
          {
            element: "action",
            text: "Cartes marines épinglées au mur. CAMILLE BUREL (55) examine la nouvelle courbe bathymétrique qu’Hélène vient de tracer.",
          },
          { element: "character", text: "CAMILLE" },
          {
            element: "dialogue",
            text: "Si tu publies cet avis aujourd’hui, la vedette de Dinard devra contourner la balise ouest pendant trois semaines.",
          },
          { element: "character", text: "HÉLÈNE" },
          {
            element: "dialogue",
            text: "Mieux vaut dix minutes de détour qu’une coque immobilisée sur le banc au premier brouillard.",
          },
          {
            element: "scene_heading",
            text: "EXT. CHANTIER NAVAL DE DINARD - APRÈS-MIDI",
          },
          {
            element: "action",
            text: "Odeur de vernis et de chêne fraîchement raboté. YANNICK LE GALL (37) pose son sac marin près de l’établi d’ERWAN (64), qui ne lève pas les yeux.",
          },
          { element: "character", text: "YANNICK" },
          {
            element: "dialogue",
            text: "J’ai vu l’annonce pour la réfection de la balise. Je suis revenu donner un coup de main.",
          },
          { element: "character", text: "ERWAN" },
          {
            element: "dialogue",
            text: "Le chantier n’a pas bougé depuis cinq ans, Yannick. Les marées non plus.",
          },
          {
            element: "scene_heading",
            text: "EXT. PHARE DU GRAND JARDIN - CRÉPUSCULE",
          },
          {
            element: "action",
            text: "La lanterne s’allume dans le vent salé. Hélène et Yannick observent ensemble l’alignement des bouées vertes au large.",
          },
          { element: "character", text: "YANNICK" },
          {
            element: "dialogue",
            text: "Mon père notait chaque dérive du banc dans son carnet bleu. Je l’ai rapporté.",
          },
          { element: "character", text: "HÉLÈNE" },
          {
            element: "dialogue",
            text: "Montre-moi la page de novembre\u202f; c’est exactement celle qui nous manquait.",
          },
        ],
        drafts: [{ name: "Brouillon blanc", userId: "sam", at: "D−5 16:00" }],
        revisionEdits: [
          {
            userId: "priya",
            at: "D−2 11:30",
            find: "pendant trois semaines.",
            replace: "pendant quatre semaines.",
          },
        ],
        comments: [
          {
            userId: "leo",
            at: "D−1 14:20",
            quote: "Le chantier n’a pas bougé depuis cinq ans, Yannick.",
            body: "Belle retenue entre Yannick et Erwan\u00a0: gardez le non-dit jusqu’à l’épisode 102.",
          },
        ],
      },
      {
        suffix: "102-outline",
        title: "102 Le Chenal — Séquencier",
        kind: "outline",
        format: "screenplay",
        authorUserId: "dana",
        createdAt: "D−8 14:00",
        blocks: [
          { element: "act_break", kind: "new_act", text: "ACTE I" },
          {
            element: "scene_heading",
            text: "Les relevés du carnet bleu",
            synopsis:
              "Hélène compare les sondes de 1998 aux mesures actuelles dans le bureau hydrographique.",
          },
          {
            element: "scene_heading",
            text: "Réunion à la capitainerie",
            synopsis:
              "Les armateurs contestent la déviation du chenal nord devant Camille Burel.",
          },
          {
            element: "scene_heading",
            text: "L’atelier d’Erwan",
            synopsis:
              "Yannick restaure l’ancienne vedette de balisage pendant qu’Erwan l’observe en silence.",
          },
          { element: "act_break", kind: "new_act", text: "ACTE II" },
          {
            element: "scene_heading",
            text: "Brouillard de fin d’après-midi",
            synopsis:
              "Une nappe dense coupe la visibilité devant Dinard juste avant la dernière navette.",
          },
          {
            element: "scene_heading",
            text: "Guidage au sondeur",
            synopsis:
              "Hélène et Yannick accompagnent la traversée par radio VHF depuis le phare.",
          },
          {
            element: "scene_heading",
            text: "Nouvelle carte validée",
            synopsis:
              "La capitainerie publie officiellement le tracé révisé du chenal avant la nuit.",
          },
        ],
      },
    ],
    series: FR_SERIES_SPEC,
  });
