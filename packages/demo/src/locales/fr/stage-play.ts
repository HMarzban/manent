// French studio stage play project: La Loge du Souffleur.
import type { LocaleProjectSpec } from "../types.ts";

export const FR_STAGE_PLAY_PROJECT: LocaleProjectSpec =
  Object.freeze<LocaleProjectSpec>({
    slug: "loge-du-souffleur",
    title: "La Loge du Souffleur",
    kind: "stage_play",
    createdByUserId: "sam",
    createdAt: "D−13 11:00",
    names: [
      { kind: "character", name: "MARCEL" },
      { kind: "character", name: "SOLÈNE" },
      { kind: "set", name: "Le Trou du souffleur" },
      { kind: "term", name: "brochure bleue" },
    ],
    docs: [
      {
        suffix: "script",
        title: "La Loge du Souffleur",
        kind: "script",
        format: "stage_play",
        authorUserId: "sam",
        createdAt: "D−13 11:20",
        titlePage: {
          title: "LA LOGE DU SOUFFLEUR",
          credit: "Comédie en un acte de",
          authors: "Sam Okafor et Dana Reyes",
          cast: "MARCEL (67), souffleur chevronné\nSOLÈNE (31), comédienne principale",
          setting:
            "Sous la scène d’un théâtre de province, un soir de première.",
        },
        blocks: [
          { element: "general", text: "LA LOGE DU SOUFFLEUR" },
          { element: "general", text: "Comédie en un acte" },
          { element: "general", text: "par Sam Okafor et Dana Reyes" },
          { element: "general", text: "PERSONNAGES" },
          {
            element: "general",
            text: "MARCEL (67) — souffleur chevronné, calme et méthodique.",
          },
          {
            element: "general",
            text: "SOLÈNE (31) — comédienne principale, précise et inquiète à dix minutes du lever de rideau.",
          },
          {
            element: "general",
            text: "DÉCOR\u00a0: Sous la scène d’un théâtre de province, un soir de première. Une chaise de bois, une lampe verte, et la brochure annotée au crayon bleu.",
          },
          { element: "page_break", text: "" },
          { element: "act_break", kind: "new_act", text: "ACTE PREMIER" },
          {
            element: "scene_heading",
            text: "Scène 1\u00a0: Le Trou du souffleur",
          },
          {
            element: "action",
            text: "Une petite niche boisée sous l’avant-scène. De lointains murmures de salle s’étouffent au-dessus. MARCEL ajuste sa lampe verte. SOLÈNE descend l’escalier de coulisse en costume, un feuillet froissé à la main.",
            marks: [{ type: "italic" }],
          },
          { element: "character", text: "SOLÈNE" },
          {
            element: "dialogue",
            text: "Marcel, dites-moi que vous avez la vraie page quarante-deux.",
          },
          { element: "character", text: "MARCEL" },
          { element: "parenthetical", text: "(sans quitter son crayon)" },
          {
            element: "dialogue",
            text: "J’ai toujours la vraie page quarante-deux, mademoiselle.",
          },
          { element: "character", text: "SOLÈNE" },
          {
            element: "dialogue",
            text: "Dans ma brochure, quelqu’un a glissé un horaire de train Avignon-Marseille à la place du monologue final.",
          },
          { element: "character", text: "MARCEL" },
          {
            element: "dialogue",
            text: "Un horaire d’hiver ou d’été\u202f? L’horaire d’hiver manque un peu de rythme.",
          },
          { element: "character", text: "SOLÈNE" },
          {
            element: "dialogue",
            text: "Ne riez pas\u202f! Le rideau lève dans neuf minutes.",
          },
          { element: "scene_heading", text: "Scène 2\u00a0: Les Trois Coups" },
          {
            element: "action",
            text: "MARCEL détache proprement une page de sa brochure bleue et la tend à SOLÈNE. Au-dessus d’eux, le régisseur frappe les trois coups.",
            marks: [{ type: "italic" }],
          },
          { element: "character", text: "MARCEL" },
          {
            element: "dialogue",
            text: "Vous connaissez cette scène depuis trois semaines, Solène. Gardez la feuille dans votre manche si cela vous rassure.",
          },
          { element: "character", text: "SOLÈNE" },
          { element: "parenthetical", text: "(retrouvant son sourire)" },
          {
            element: "dialogue",
            text: "Et si j’hésite sur le troisième vers\u202f?",
          },
          { element: "character", text: "MARCEL" },
          {
            element: "dialogue",
            text: "Alors vous baisserez les yeux vers la rampe, et je serai là avant même le silence.",
          },
        ],
        drafts: [
          { name: "Texte de répétition", userId: "sam", at: "D−8 15:00" },
        ],
        revisionEdits: [
          {
            userId: "dana",
            at: "D−3 15:20",
            find: "dans neuf minutes.",
            replace: "dans sept minutes.",
          },
        ],
        alternates: [
          {
            userId: "sam",
            at: "D−3 15:35",
            quote: "L’horaire d’hiver manque un peu de rythme.",
            text: "Un horaire d’hiver ou d’été\u202f? Au moins, avec le train de vingt-deux heures, vous savez exactement quand sortir de scène.",
            pitched: true,
          },
        ],
        comments: [
          {
            userId: "leo",
            at: "D−2 11:20",
            quote: "J’ai toujours la vraie page quarante-deux, mademoiselle.",
            body: "Rythme comique impeccable\u00a0: laissez Marcel répondre sans lever les yeux de sa brochure.",
          },
        ],
      },
    ],
  });
