// French studio film screenplay project: Le Dernier Train de Lyon.
import type { LocaleProjectSpec } from "../types.ts";

export const FR_SCREENPLAY_PROJECT: LocaleProjectSpec =
  Object.freeze<LocaleProjectSpec>({
    slug: "dernier-train-lyon",
    title: "Le Dernier Train de Lyon",
    kind: "film",
    createdByUserId: "dana",
    createdAt: "D−12 10:00",
    names: [
      { kind: "character", name: "Claire Vasseur" },
      { kind: "character", name: "Julien Moreau" },
      { kind: "set", name: "QUAI 4, GARE DE LYON PART-DIEU" },
      { kind: "set", name: "POSTE D’AIGUILLAGE" },
      { kind: "set", name: "WAGON-POSTE" },
      { kind: "term", name: "wagon 412" },
      { kind: "term", name: "orgue de 1954" },
      { kind: "term", name: "carnet de quart" },
    ],
    docs: [
      {
        suffix: "script",
        title: "Le Dernier Train de Lyon",
        kind: "script",
        format: "screenplay",
        authorUserId: "dana",
        createdAt: "D−12 10:15",
        titlePage: {
          title: "Le Dernier Train de Lyon",
          credit: "Un scénario de",
          authors: "Dana Reyes",
          draft: "Premier jet",
          contact: "Atelier Scénario · Lyon",
        },
        blocks: [
          {
            element: "scene_heading",
            text: "EXT. QUAI 4, GARE DE LYON PART-DIEU - NUIT",
          },
          {
            element: "action",
            text: "Une brume légère venue du Rhône effleure les caténaires. Le dernier express vient de partir. Seul un wagon-poste ancien reste attelé sur la voie 4, sous un réverbère pâle.",
          },
          {
            element: "action",
            text: "CLAIRE VASSEUR (38), régulatrice de nuit, traverse le quai en vérifiant un feuillet de marche humide. JULIEN MOREAU (42), facteur d’orgues, l’attend près de la porte coulissante.",
          },
          { element: "character", text: "CLAIRE" },
          {
            element: "dialogue",
            text: "Vous avez vingt minutes avant que la voie ne soit rendue au fret du matin.",
          },
          { element: "character", text: "JULIEN" },
          { element: "parenthetical", text: "(ouvrant la porte latérale)" },
          {
            element: "dialogue",
            text: "Regardez ce qu’ils voulaient envoyer au triage sans escorte\u202f! Sur l’étiquette, quelqu’un a simplement tamponné «\u00a0Matériel réformé — Dijon\u00a0».",
          },
          {
            element: "action",
            text: "À l’intérieur, des caisses de sapin numérotées à la craie abritent les tuyaux d’étain d’un orgue de cinéma de 1954.",
          },
          { element: "character", text: "CLAIRE" },
          {
            element: "dialogue",
            text: "Personne n’a signé le bordereau de transfert à Dijon\u202f?",
          },
          { element: "character", text: "JULIEN" },
          {
            element: "dialogue",
            text: "Non\u202f; et si ce wagon part vers le sud sans bâche étanche, l’humidité abîme tout le sommier avant l’aube.",
          },
          {
            element: "scene_heading",
            text: "INT. POSTE D’AIGUILLAGE - NUIT",
          },
          {
            element: "action",
            text: "Le tableau optique dessine les voies en lignes vertes et ambre. Claire ajuste une manette, téléphone calé contre l’épaule.",
          },
          { element: "character", text: "CLAIRE" },
          {
            element: "dialogue",
            text: "Ici le poste B\u00a0: je maintiens le wagon 412 sous la halle couverte jusqu’à six heures. Oui, j’en prends la responsabilité sur le carnet de quart.",
          },
          {
            element: "action",
            text: "Elle raccroche et glisse un crayon derrière son oreille. Julien, derrière la vitre, lui fait un signe de remerciement.",
          },
          {
            element: "scene_heading",
            text: "INT. WAGON-POSTE - AUBE",
          },
          {
            element: "action",
            text: "Une lampe tempête éclaire deux gobelets de café fumant posés sur une caisse. Julien souffle doucement dans un tuyau d’étain\u202f; une note grave résonne dans toute la halle déserte.",
          },
          { element: "character", text: "CLAIRE" },
          { element: "dialogue", text: "On dirait une corne de brume." },
          { element: "character", text: "JULIEN" },
          {
            element: "dialogue",
            text: "C’est la voix du vieux Rex de Valence. Grâce à vous, elle rejouera dimanche.",
          },
          { element: "transition", text: "FONDU AU NOIR." },
        ],
        drafts: [{ name: "Premier jet", userId: "dana", at: "D−6 11:00" }],
        revisionEdits: [
          {
            userId: "priya",
            at: "D−2 15:20",
            find: "sous la halle couverte jusqu’à six heures.",
            replace: "sous la halle couverte jusqu’à six heures trente.",
          },
        ],
        comments: [
          {
            userId: "leo",
            at: "D−2 17:10",
            quote: "C’est la voix du vieux Rex de Valence.",
            body: "Très belle scène d’ouverture\u00a0: laissez respirer la note grave de l’orgue avant la dernière réplique.",
            replies: [
              {
                userId: "dana",
                at: "D−1 09:40",
                body: "Noté\u00a0: nous gardons ce silence ferroviaire avant la réponse de Julien pour le prochain jeu de pages.",
              },
            ],
          },
        ],
        notes: [
          {
            userId: "sam",
            at: "D−1 11:15",
            quote: "INT. POSTE D’AIGUILLAGE - NUIT",
            text: "Vérifier la terminologie exacte du carnet de quart ferroviaire auprès du conseiller technique.",
          },
          {
            userId: "priya",
            at: "D−1 14:05",
            quote: "carnet de quart.",
            text: "Révision bleue\u00a0: créneau porté à six heures trente sur la voie 4 pour cohérence avec la fiche de marche.",
          },
        ],
      },
    ],
  });
