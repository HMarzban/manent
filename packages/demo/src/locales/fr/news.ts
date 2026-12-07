// French studio live news broadcast project with rundown and Prompter stories: Journal de 20 Heures.
import type { LocaleProjectSpec } from "../types.ts";

export const FR_NEWS_PROJECT: LocaleProjectSpec =
  Object.freeze<LocaleProjectSpec>({
    slug: "journal-20h",
    title: "Journal de 20 Heures",
    kind: "news",
    createdByUserId: "ana",
    createdAt: "D−10 08:30",
    docs: [
      {
        suffix: "rundowns/day",
        title: "Conducteur du 20 Heures",
        kind: "rundown",
        format: "variety",
        authorUserId: "ana",
        createdAt: "N−4:10",
        blocks: [],
      },
      {
        suffix: "stories/01",
        title: "01 LGV Marseille-Nice\u00a0: essais de nuit",
        kind: "script",
        format: "variety",
        authorUserId: "ana",
        createdAt: "N−3:45",
        blocks: [
          { element: "slug", text: "01 LGV MARSEILLE-NICE — ESSAIS DE NUIT" },
          {
            element: "bracket",
            text: "[LUCIE — CAM 1 — BANDEAU\u00a0: ESSAIS NOCTURNES SUR LA LIGNE MARSEILLE-NICE]",
          },
          { element: "character", text: "LUCIE" },
          {
            element: "dialogue",
            text: "Bonsoir à toutes et à tous. Premiers essais nocturnes réussis cette semaine sur le nouveau tronçon ferroviaire entre Marseille et Nice, après trois ans de travaux sur les ouvrages d’art.",
          },
          {
            element: "bracket",
            text: "[OFF\u00a0: LA RAME D’ESSAI FRANCHIT LE VIADUC AU CRÉPUSCULE T=0:16]",
          },
          { element: "character", text: "LUCIE (OFF)" },
          {
            element: "dialogue",
            text: "Pendant quinze nuits, les ingénieurs mesurent la tenue des rails, le freinage et la signalisation embarquée avant l’ouverture commerciale prévue au printemps.",
          },
          {
            element: "graphic",
            text: "CAMILLE LAURENT · DIRECTRICE D’EXPLOITATION FERROVIAIRE",
            graphic: {
              kind: "lower_third",
              label: "Bandeau",
              heightLines: 3,
              alt: "Bandeau d’identification\u00a0: Camille Laurent, directrice d’exploitation ferroviaire",
            },
          },
          {
            element: "bracket",
            text: "[SONORE\u00a0: CAMILLE LAURENT — GARE SAINT-CHARLES T=0:18]",
          },
          {
            element: "bracket",
            text: "[OUTCUE\u00a0: «\u00a0…nous gagnons vingt-cinq minutes sur chaque trajet direct.\u00a0»]",
          },
          { element: "character", text: "LUCIE" },
          {
            element: "dialogue",
            text: "Les premiers horaires voyageurs seront publiés dès la fin du mois.",
          },
        ],
        notes: [
          {
            userId: "ana",
            at: "N−2:15",
            quote: "CAMILLE LAURENT · DIRECTRICE D’EXPLOITATION FERROVIAIRE",
            text: "Confirmer l’intitulé exact du bandeau avec le service de presse ferroviaire avant l’antenne.",
          },
        ],
      },
      {
        suffix: "stories/02",
        title: "02 Paris\u00a0: ateliers de reliure",
        kind: "script",
        format: "variety",
        authorUserId: "ana",
        createdAt: "N−3:30",
        blocks: [
          { element: "slug", text: "02 PARIS — ATELIERS DE RELIURE" },
          {
            element: "bracket",
            text: "[THOMAS — CAM 2 — BANDEAU\u00a0: RÉOUVERTURE DES ATELIERS DE RELIURE]",
          },
          { element: "character", text: "THOMAS" },
          {
            element: "dialogue",
            text: "À Paris, les ateliers de reliure de la Bibliothèque historique rouvrent leurs portes au public pour une semaine de démonstrations consacrées au papier chiffon et à la couture au fil de lin.",
          },
          {
            element: "bracket",
            text: "[OFF\u00a0: GESTES DU RELIEUR SUR UN CAHIER DU XIXe SIÈCLE T=0:14]",
          },
          { element: "character", text: "THOMAS (OFF)" },
          {
            element: "dialogue",
            text: "Quatorze artisans y restaurent chaque année près de six cents volumes fragilisés par le temps, en conservant chaque marque de propriété d’origine.",
          },
          {
            element: "graphic",
            text: "HENRI DELACROIX · MAÎTRE RELIEUR",
            graphic: {
              kind: "lower_third",
              label: "Bandeau",
              heightLines: 3,
              alt: "Bandeau d’identification\u00a0: Henri Delacroix, maître relieur",
            },
          },
          {
            element: "bracket",
            text: "[SONORE\u00a0: HENRI DELACROIX — MAÎTRE RELIEUR T=0:15]",
          },
          {
            element: "bracket",
            text: "[OUTCUE\u00a0: «\u00a0…un livre bien cousu traverse deux siècles sans perdre une feuille.\u00a0»]",
          },
          { element: "character", text: "THOMAS" },
          {
            element: "dialogue",
            text: "Les visites guidées sont gratuites sur réservation jusqu’à samedi soir.",
          },
        ],
      },
      {
        suffix: "stories/03",
        title: "03 Sujet de fin\u00a0: le carillon d’Annecy",
        kind: "script",
        format: "variety",
        authorUserId: "ana",
        createdAt: "N−3:15",
        blocks: [
          { element: "slug", text: "03 SUJET DE FIN — LE CARILLON D’ANNECY" },
          { element: "bracket", text: "[THOMAS — CAM 1 — SANS BANDEAU]" },
          { element: "character", text: "THOMAS" },
          {
            element: "dialogue",
            text: "Et pour refermer ce journal, trente-sept cloches ont sonné à nouveau ce matin au-dessus des toits d’Annecy.",
          },
          {
            element: "bracket",
            text: "[OFF\u00a0: LE CARILLONNEUR FRAPPE LE CLAVIER DE BOIS T=0:12]",
          },
          { element: "character", text: "LUCIE" },
          {
            element: "dialogue",
            text: "Muette depuis dix-huit ans, la flèche a retrouvé son accord d’origine grâce à la patience d’une fonderie voisine.",
          },
          { element: "character", text: "THOMAS" },
          {
            element: "dialogue",
            text: "Merci de votre fidélité. Très belle soirée à toutes et à tous.",
          },
        ],
      },
    ],
    rundown: {
      docSuffix: "rundowns/day",
      createdAt: "N−4:10",
      airDayOffset: 0,
      targetMs: 1_800_000,
      rows: [
        { kind: "header", title: "OUVERTURE" },
        {
          kind: "item",
          story: "Générique et titres du journal",
          presenter: "Lucie, Thomas",
          type: "PLATEAU/VT",
          durMs: 60_000,
          unnumbered: true,
        },
        { kind: "header", title: "ACTUALITÉ ET CULTURE" },
        {
          kind: "script",
          rowKey: "01",
          docSuffix: "stories/01",
          story:
            "LGV Marseille-Nice\u00a0: essais de nuit sur le nouveau tronçon",
          presenter: "Lucie / Moreau",
          type: "LANCEMENT + SUJET",
        },
        {
          kind: "script",
          rowKey: "02",
          docSuffix: "stories/02",
          story:
            "Paris\u00a0: réouverture des ateliers de reliure de la Bibliothèque",
          presenter: "Thomas",
          type: "OFF + SONORE",
        },
        { kind: "header", title: "MÉTÉO ET CLÔTURE" },
        {
          kind: "item",
          story: "Météo\u00a0: prévisions pour demain",
          presenter: "Claire Bonnet",
          type: "DIRECT + CARTE",
          durMs: 150_000,
          unnumbered: true,
        },
        {
          kind: "script",
          rowKey: "03",
          docSuffix: "stories/03",
          story: "Sujet de fin\u00a0: le carillon d’Annecy retrouve sa voix",
          presenter: "Lucie, Thomas",
          type: "SUJET",
        },
      ],
      prompterSendRowKeys: ["01", "02"],
      corrections: [
        {
          rowKey: "01",
          sentAt: "N−0:55",
          changedAt: "N−0:38",
          finalPhrase: "quinze nuits",
          earlierPhrase: "dix nuits",
        },
      ],
    },
  });
