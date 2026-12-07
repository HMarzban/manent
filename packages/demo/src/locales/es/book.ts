// Book manuscript project for Estudio Guion: Cuaderno de la Cordillera.
import type { LocaleBlockSpec, LocaleProjectSpec } from "../types.ts";

const MANUSCRIPT_BLOCKS: readonly LocaleBlockSpec[] = Object.freeze([
  Object.freeze({
    element: "chapter",
    text: "Capítulo 1. El paso del viento",
    targetWords: 600,
  }),
  Object.freeze({
    element: "epigraph",
    text: "«Quien cruza la cordillera en otoño aprende a leer las nubes antes que los letreros.» — Cuaderno de posta, 1914",
  }),
  Object.freeze({
    element: "body",
    firstLine: "drop_cap",
    text: "En la alta montaña el aire llega limpio y seco, como una hoja recién salida del taller de encuadernación. A tres mil metros, cada sonido recorre el valle entero antes de apagarse contra la piedra.",
  }),
  Object.freeze({
    element: "body",
    text: "En la vieja casa de correo todavía cuelga un barómetro de latón junto a la puerta de pino. Durante medio siglo, los arrieros golpeaban suavemente el vidrio con el nudillo antes de decidir si salían al amanecer.",
    marks: Object.freeze([
      Object.freeze({
        type: "footnote",
        id: "fn-es-barometro",
        phrase: "barómetro de latón",
        note: "Los barómetros aneroides de latón fueron instalados en las postas cordilleranas a partir de 1908 para prever temporales.",
      }),
    ]),
  }),
  Object.freeze({
    element: "break",
    text: "* * *",
  }),
  Object.freeze({
    element: "quote",
    text: "«Nevazón del 18 de mayo: paso despejado al mediodía; valija entregada sin novedad.» — Libro de posta, 1922",
  }),
  Object.freeze({
    element: "body",
    text: "Comenzamos a copiar estos registros a finales de septiembre, con una regla plegable, dos lápices blandos y la calma de las tardes sin tránsito.",
  }),
  Object.freeze({
    element: "chapter",
    text: "Capítulo 2. Cartas de invierno",
    targetWords: 650,
  }),
  Object.freeze({
    element: "subheading",
    text: "La última estación de madera",
  }),
  Object.freeze({
    element: "body",
    text: "Detrás de la curva de álamos aparece el techo de cinc de la estación. Allí se guardaban las bolsas de correspondencia cuando la nieve cerraba el camino principal.",
    marks: Object.freeze([
      Object.freeze({
        type: "italic",
        phrase: "techo de cinc",
      }),
    ]),
  }),
]);

export const ES_BOOK_PROJECT: LocaleProjectSpec = Object.freeze({
  slug: "cuaderno-cordillera",
  title: "Cuaderno de la Cordillera",
  kind: "book",
  createdByUserId: "sam",
  createdAt: "D−16 10:00",
  names: Object.freeze([
    Object.freeze({ kind: "set", name: "CASA DE CORREO" }),
    Object.freeze({ kind: "set", name: "ESTACIÓN DE MADERA" }),
    Object.freeze({ kind: "term", name: "barómetro de latón" }),
    Object.freeze({ kind: "term", name: "libro de posta" }),
    Object.freeze({ kind: "term", name: "paso del viento" }),
  ]),
  docs: Object.freeze([
    Object.freeze({
      suffix: "manuscript",
      title: "Cuaderno de la Cordillera",
      kind: "script",
      format: "manuscript",
      authorUserId: "sam",
      createdAt: "D−16 10:20",
      blocks: MANUSCRIPT_BLOCKS,
      titlePage: Object.freeze({
        title: "Cuaderno de la Cordillera",
        authors: "Dana Reyes y Sam Okafor",
      }),
      bookMatter: Object.freeze({
        subtitle:
          "Crónicas de pasos de altura, barómetros y postas de invierno",
        copyright:
          "© 2026 Editorial Estudio Guion. Todos los derechos reservados.",
        isbn: "978-956-01-4747-9",
        dedication:
          "Para quienes miden el camino por el ritmo del viento y no por el reloj.",
        acknowledgments:
          "Agradecimiento especial a los archivos ferroviarios y a las bibliotecas de montaña.",
        aboutAuthor:
          "Crónicas literarias sobre oficios de altura, caminos antiguos y memoria geográfica.",
      }),
      drafts: Object.freeze([
        Object.freeze({
          name: "Primer borrador editorial",
          userId: "sam",
          at: "D−9 16:30",
        }),
      ]),
      comments: Object.freeze([
        Object.freeze({
          userId: "leo",
          at: "D−3 12:15",
          quote: "En la alta montaña el aire llega limpio y seco",
          body: "Apertura muy nítida; conserva la cita del libro de posta justo después del separador.",
        }),
      ]),
      notes: Object.freeze([
        Object.freeze({
          userId: "sam",
          at: "D−2 17:10",
          quote: "Capítulo 2. Cartas de invierno",
          text: "Confirmar la fecha de inauguración de la posta de madera en el archivo regional.",
        }),
      ]),
    }),
  ]),
});
