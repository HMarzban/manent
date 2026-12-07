// Film screenplay project for Estudio Guion: Niebla en el Mirador.
import type { LocaleBlockSpec, LocaleProjectSpec } from "../types.ts";

const SCREENPLAY_BLOCKS: readonly LocaleBlockSpec[] = Object.freeze([
  Object.freeze({
    element: "scene_heading",
    text: "EXT. ESTACIÓN DEL FUNICULAR - AMANECER",
  }),
  Object.freeze({
    element: "action",
    text: "Una neblina espesa sube desde la bahía y cubre los rieles inclinados. El vagón de madera permanece inmóvil junto al andén superior.",
  }),
  Object.freeze({
    element: "action",
    text: "MATEO SALAZAR (41), mecánico del funicular, apoya una llave inglesa sobre la baranda y escucha el zumbido leve del cable. VALERIA RÍOS (35), cartógrafa municipal, sube los últimos peldaños con un tubo de planos.",
  }),
  Object.freeze({
    element: "character",
    text: "VALERIA",
  }),
  Object.freeze({
    element: "dialogue",
    text: "¿Todavía funciona el ascensor esta mañana, o la niebla cerró el cerro?",
  }),
  Object.freeze({
    element: "character",
    text: "MATEO",
  }),
  Object.freeze({
    element: "dialogue",
    text: "El cable aguanta la niebla; lo que no aguanta es que nadie haya revisado el tablero desde octubre.",
  }),
  Object.freeze({
    element: "character",
    text: "VALERIA",
  }),
  Object.freeze({
    element: "parenthetical",
    text: "(señalando la puerta de la sala de máquinas)",
  }),
  Object.freeze({
    element: "dialogue",
    text: "Busco el archivo antiguo de trazados. Me dijeron que lo guardaron detrás del panel de madera.",
  }),
  Object.freeze({
    element: "character",
    text: "MATEO",
  }),
  Object.freeze({
    element: "dialogue",
    text: "¿Detrás del panel? ¡Llevo diez años engrasando esas poleas y nadie me dijo una palabra!",
  }),
  Object.freeze({
    element: "scene_heading",
    text: "INT. SALA DE POLEAS - DÍA",
  }),
  Object.freeze({
    element: "action",
    text: "Ruedas de hierro fundido ocupan el centro de la habitación. Mateo desatornilla una compuerta estrecha en la pared lateral. Aparece un cajón de cedro sellado con lacre rojo.",
  }),
  Object.freeze({
    element: "character",
    text: "VALERIA",
  }),
  Object.freeze({
    element: "dialogue",
    text: "Aquí está. El plano de mil novecientos diecinueve.",
  }),
  Object.freeze({
    element: "character",
    text: "MATEO",
  }),
  Object.freeze({
    element: "parenthetical",
    text: "(limpiando el polvo de la tapa)",
  }),
  Object.freeze({
    element: "dialogue",
    text: "Si el túnel inferior atraviesa toda la ladera, el barrio entero puede mantener el funicular abierto.",
  }),
  Object.freeze({
    element: "scene_heading",
    text: "INT. ARCHIVO MUNICIPAL - ATARDECER",
  }),
  Object.freeze({
    element: "action",
    text: "Luz cálida de lámpara sobre una mesa amplia. Valeria sujeta las esquinas del plano con pesas de latón mientras Mateo marca el recorrido con lápiz suave.",
  }),
  Object.freeze({
    element: "character",
    text: "VALERIA",
  }),
  Object.freeze({
    element: "dialogue",
    text: "Nadie firmó el cierre definitivo en el acta. Todavía llegamos a tiempo.",
  }),
  Object.freeze({
    element: "character",
    text: "MATEO",
  }),
  Object.freeze({
    element: "dialogue",
    text: "Entonces mañana a las siete vuelve a sonar la campana del vagón.",
  }),
  Object.freeze({
    element: "transition",
    text: "CORTE A:",
  }),
]);

export const ES_FILM_PROJECT: LocaleProjectSpec = Object.freeze({
  slug: "niebla-en-el-mirador",
  title: "Niebla en el Mirador",
  kind: "film",
  createdByUserId: "dana",
  createdAt: "D−12 10:00",
  names: Object.freeze([
    Object.freeze({ kind: "character", name: "Mateo Salazar" }),
    Object.freeze({ kind: "character", name: "Valeria Ríos" }),
    Object.freeze({ kind: "set", name: "ESTACIÓN DEL FUNICULAR" }),
    Object.freeze({ kind: "set", name: "SALA DE POLEAS" }),
    Object.freeze({ kind: "set", name: "ARCHIVO MUNICIPAL" }),
    Object.freeze({ kind: "term", name: "funicular" }),
    Object.freeze({ kind: "term", name: "plano original" }),
    Object.freeze({ kind: "term", name: "campana del vagón" }),
  ]),
  docs: Object.freeze([
    Object.freeze({
      suffix: "script",
      title: "Niebla en el Mirador",
      kind: "script",
      format: "screenplay",
      authorUserId: "dana",
      createdAt: "D−12 10:15",
      blocks: SCREENPLAY_BLOCKS,
      titlePage: Object.freeze({
        title: "NIEBLA EN EL MIRADOR",
        credit: "Guion de",
        authors: "Dana Reyes",
        draft: "Revisión azul",
        contact: "Estudio Guion",
      }),
      drafts: Object.freeze([
        Object.freeze({
          name: "Primer borrador",
          userId: "dana",
          at: "D−6 11:00",
        }),
        Object.freeze({
          name: "Revisión azul",
          userId: "priya",
          at: "D−2 16:00",
        }),
      ]),
      revisionEdits: Object.freeze([
        Object.freeze({
          userId: "priya",
          at: "D−3 15:20",
          find: "El plano de mil novecientos diecinueve.",
          replace: "El plano original de mil novecientos diecinueve.",
        }),
      ]),
      comments: Object.freeze([
        Object.freeze({
          userId: "leo",
          at: "D−4 14:10",
          quote: "Si el túnel inferior atraviesa toda la ladera",
          body: "Gran hallazgo dramático en la sala de poleas; mantén el silencio metálico de los cables antes de abrir el cajón.",
          replies: Object.freeze([
            Object.freeze({
              userId: "dana",
              at: "D−4 15:05",
              body: "Anotado: dejaremos dos compases en silencio antes de levantar la tapa de cedro.",
            }),
          ]),
        }),
      ]),
      notes: Object.freeze([
        Object.freeze({
          userId: "sam",
          at: "D−5 09:45",
          quote: "EXT. ESTACIÓN DEL FUNICULAR - AMANECER",
          text: "Confirmar el sonido característico de la campana de salida con el equipo de sonido.",
        }),
      ]),
      alternates: Object.freeze([
        Object.freeze({
          userId: "sam",
          at: "D−3 17:15",
          quote:
            "Entonces mañana a las siete vuelve a sonar la campana del vagón.",
          text: "Entonces mañana a las siete abrimos las puertas y vuelve a subir el primer vagón.",
          pitched: true,
        }),
      ]),
    }),
  ]),
});
