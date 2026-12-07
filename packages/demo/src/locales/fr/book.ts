// French studio book manuscript project: Carnets de la Loire.
import type { LocaleProjectSpec } from "../types.ts";

export const FR_BOOK_PROJECT: LocaleProjectSpec =
  Object.freeze<LocaleProjectSpec>({
    slug: "carnets-de-la-loire",
    title: "Carnets de la Loire",
    kind: "book",
    createdByUserId: "dana",
    createdAt: "D−15 10:00",
    names: [
      { kind: "set", name: "Orléans" },
      { kind: "set", name: "Port de Saumur" },
      { kind: "term", name: "toue cabanée" },
      { kind: "term", name: "tuffeau" },
    ],
    docs: [
      {
        suffix: "manuscript",
        title: "Carnets de la Loire",
        kind: "script",
        format: "manuscript",
        authorUserId: "dana",
        createdAt: "D−15 10:20",
        titlePage: {
          title: "Carnets de la Loire",
          authors: "Dana Reyes et Sam Okafor",
          draft: "Manuscrit de travail",
        },
        bookMatter: {
          subtitle: "Notes de fleuve, bancs de sable et toues cabanées",
          copyright:
            "© 2026 Éditions de l’Atelier Scénario. Tous droits réservés.",
          isbn: "978-2-900123-45-8",
          dedication:
            "À ceux qui lisent le courant avant de pousser la perche.",
          acknowledgments:
            "Merci aux mariniers d’Orléans, de Tours et de Saumur pour leurs carnets de bord.",
          aboutAuthor:
            "Chroniques fluviales écrites au fil des saisons entre Orléans et l’estuaire.",
        },
        blocks: [
          {
            element: "chapter",
            text: "Chapitre 1. Les Bancs de Sable",
            targetWords: 600,
          },
          {
            element: "epigraph",
            text: "«\u00a0La Loire ne conserve jamais la même carte d’un hiver à l’autre.\u00a0» — Cahier de mariniers, Orléans, 1892",
          },
          {
            element: "body",
            firstLine: "drop_cap",
            text: "Au lever du jour, le fleuve ressemble à une page fraîchement pressée dont personne n’a encore coupé les marges. La brume glisse entre les saules et découvre lentement des îlots blonds qui n’existaient pas la veille.",
          },
          {
            element: "body",
            text: "À bord d’une toue cabanée, on apprend vite à lire les rides de l’eau\u00a0: une eau trop lisse annonce souvent le sable à deux paumes sous la coque.",
            marks: [
              {
                type: "footnote",
                id: "fn-fr-toue",
                phrase: "toue cabanée",
                note: "Toue cabanée\u00a0: barque traditionnelle de Loire à fond plat dotée d’une petite cabine de bois.",
              },
            ],
          },
          { element: "break", text: "* * *" },
          {
            element: "quote",
            text: "«\u00a0Crue de novembre\u00a0: trois pieds au-dessus de la borne du quai\u202f; amarres doublées avant la nuit.\u00a0» — Journal du port de Saumur, 1919",
          },
          {
            element: "body",
            text: "Nous avons commencé ces carnets en septembre, avec un fil à plomb, un crayon tendre et un carnet cousu main emprunté au chantier.",
          },
          {
            element: "chapter",
            text: "Chapitre 2. L’Encre des Bateliers",
            targetWords: 600,
          },
          { element: "subheading", text: "Sous les arches de pierre" },
          {
            element: "body",
            text: "Passé le pont vieux, la rivière s’élargit d’un coup. Les hirondelles rasent les piles de tuffeau tandis que la perche heurte les galets avec un bruit clair.",
          },
        ],
        drafts: [
          { name: "Premier manuscrit", userId: "dana", at: "D−7 16:30" },
        ],
        comments: [
          {
            userId: "leo",
            at: "D−3 14:15",
            quote:
              "une page fraîchement pressée dont personne n’a encore coupé les marges.",
            body: "Image d’ouverture très juste\u00a0: gardez l’enchaînement direct avec la citation du port de Saumur.",
          },
        ],
        notes: [
          {
            userId: "sam",
            at: "D−2 15:40",
            quote: "Chapitre 2. L’Encre des Bateliers",
            text: "Vérifier aux archives d’Orléans la date précise de la dernière flottille de gabares.",
          },
        ],
      },
    ],
  });
