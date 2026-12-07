// TV series project with pilot script and companion outline for Estudio Guion: Estación Sur.
import type { LocaleBlockSpec, LocaleProjectSpec } from "../types.ts";
import { ES_SERIES_META } from "./series-board.ts";

const PILOT_BLOCKS: readonly LocaleBlockSpec[] = Object.freeze([
  Object.freeze({
    element: "scene_heading",
    text: "INT. CABINA DE DESPACHO - NOCHE",
  }),
  Object.freeze({
    element: "action",
    text: "Luces ámbar sobre el tablero ferroviario. LUCÍA HERRERA (37) anota la salida del tren de las once en el libro de turnos.",
  }),
  Object.freeze({ element: "character", text: "LUCÍA" }),
  Object.freeze({
    element: "dialogue",
    text: "Dos minutos de retraso por lluvia en el empalme sur. Todo despejado en vía cuatro.",
  }),
  Object.freeze({
    element: "scene_heading",
    text: "EXT. ANDÉN CUATRO - NOCHE",
  }),
  Object.freeze({
    element: "action",
    text: "DIEGO PAREDES (45), arquitecto restaurador, observa los arcos de hierro mientras cae una llovizna fina. CLARA IBÁÑEZ (32), periodista de radio, se acerca con un micrófono portátil.",
  }),
  Object.freeze({ element: "character", text: "CLARA" }),
  Object.freeze({
    element: "dialogue",
    text: "¿Es cierto que el informe propone cerrar el ramal nocturno el próximo mes?",
  }),
  Object.freeze({ element: "character", text: "DIEGO" }),
  Object.freeze({
    element: "dialogue",
    text: "El informe mide boletos vendidos, no cuánta gente depende de este tren para llegar al hospital o al puerto.",
  }),
  Object.freeze({
    element: "scene_heading",
    text: "INT. TALLER DE LOCOMOTORAS - MADRUGADA",
  }),
  Object.freeze({
    element: "action",
    text: "Olor a aceite tibio y vapor. TOMÁS VEGA (63) revisa un farol frontal de bronce cuando entra Lucía con dos tazas de café.",
  }),
  Object.freeze({ element: "character", text: "TOMÁS" }),
  Object.freeze({
    element: "dialogue",
    text: "Si cierran el turno de noche, esta estación pierde su pulso.",
  }),
  Object.freeze({ element: "character", text: "LUCÍA" }),
  Object.freeze({
    element: "dialogue",
    text: "Todavía tenemos tres semanas antes de la audiencia pública, Tomás.",
  }),
  Object.freeze({
    element: "scene_heading",
    text: "INT. CABINA DE DESPACHO - AMANECER",
  }),
  Object.freeze({
    element: "action",
    text: "El primer sol atraviesa los ventanales altos. Lucía, Diego y Clara revisan juntos cinco años de cuadernos de pasajeros.",
  }),
  Object.freeze({ element: "character", text: "LUCÍA" }),
  Object.freeze({
    element: "dialogue",
    text: "Aquí está cada viaje nocturno contado a mano. ¿Nos ayudas a llevar esto al aire esta noche?",
  }),
  Object.freeze({ element: "character", text: "CLARA" }),
  Object.freeze({
    element: "dialogue",
    text: "¡A las ocho en punto abrimos el programa desde el andén cuatro!",
  }),
]);

const OUTLINE_102_BLOCKS: readonly LocaleBlockSpec[] = Object.freeze([
  Object.freeze({ element: "act_break", kind: "new_act", text: "ACTO UNO" }),
  Object.freeze({
    element: "scene_heading",
    text: "Transmisión desde el andén",
    synopsis: "Clara entrevista en vivo a los viajeros del último tren.",
  }),
  Object.freeze({
    element: "scene_heading",
    text: "Inspección sorpresa",
    synopsis: "Un auditor recorre el taller de locomotoras con Tomás.",
  }),
  Object.freeze({
    element: "scene_heading",
    text: "El plano del puente viejo",
    synopsis: "Diego encuentra la razón real del desvío de presupuestos.",
  }),
  Object.freeze({ element: "act_break", kind: "new_act", text: "ACTO DOS" }),
  Object.freeze({
    element: "scene_heading",
    text: "Lluvia en el empalme sur",
    synopsis: "Una rama obliga a desviar el servicio hacia la vía antigua.",
  }),
  Object.freeze({
    element: "scene_heading",
    text: "Decisión en cabina",
    synopsis: "Lucía coordina el paso manual sin demorar la llegada al puerto.",
  }),
  Object.freeze({
    element: "scene_heading",
    text: "Convocatoria abierta",
    synopsis:
      "Los vecinos llenan la sala de espera para la audiencia municipal.",
  }),
]);

export const ES_SERIES_PROJECT: LocaleProjectSpec = Object.freeze({
  slug: "estacion-sur",
  title: "Estación Sur",
  kind: "series",
  createdByUserId: "dana",
  createdAt: "D−14 09:30",
  names: Object.freeze([
    Object.freeze({ kind: "character", name: "Lucía Herrera" }),
    Object.freeze({ kind: "character", name: "Diego Paredes" }),
    Object.freeze({ kind: "character", name: "Clara Ibáñez" }),
    Object.freeze({ kind: "character", name: "Tomás Vega" }),
    Object.freeze({ kind: "set", name: "CABINA DE DESPACHO" }),
    Object.freeze({ kind: "set", name: "ANDÉN CUATRO" }),
    Object.freeze({ kind: "set", name: "TALLER DE LOCOMOTORAS" }),
    Object.freeze({ kind: "term", name: "ramal nocturno" }),
    Object.freeze({ kind: "term", name: "libro de turnos" }),
    Object.freeze({ kind: "term", name: "campana de salida" }),
  ]),
  series: ES_SERIES_META,
  docs: Object.freeze([
    Object.freeze({
      suffix: "101",
      title: "101 Último Andén",
      kind: "script",
      format: "screenplay",
      authorUserId: "sam",
      createdAt: "D−14 10:00",
      blocks: PILOT_BLOCKS,
      titlePage: Object.freeze({
        title: "ESTACIÓN SUR — 101 ÚLTIMO ANDÉN",
        credit: "Escrito por",
        authors: "Sam Okafor",
        draft: "Borrador blanco",
        contact: "Estudio Guion",
      }),
      drafts: Object.freeze([
        Object.freeze({
          name: "Borrador blanco",
          userId: "sam",
          at: "D−5 17:00",
        }),
      ]),
      revisionEdits: Object.freeze([
        Object.freeze({
          userId: "dana",
          at: "D−4 11:30",
          find: "Dos minutos de retraso por lluvia en el empalme sur.",
          replace: "Tres minutos de retraso por lluvia en el empalme sur.",
        }),
      ]),
      comments: Object.freeze([
        Object.freeze({
          userId: "leo",
          at: "D−3 11:40",
          quote: "¿Nos ayudas a llevar esto al aire esta noche?",
          body: "Excelente cierre de episodio: la alianza con la radio conecta directo con el esquema del 102.",
          replies: Object.freeze([
            Object.freeze({
              userId: "sam",
              at: "D−3 12:10",
              body: "Gracias, Leo. Ya quedó vinculado a la tarjeta del andén cuatro en el Tablero.",
            }),
          ]),
        }),
      ]),
      notes: Object.freeze([
        Object.freeze({
          userId: "sam",
          at: "D−6 10:15",
          quote: "INT. TALLER DE LOCOMOTORAS - MADRUGADA",
          text: "Mantener el contraste entre el vapor cálido del taller y la lluvia fría del andén.",
        }),
      ]),
    }),
    Object.freeze({
      suffix: "102-outline",
      title: "102 Cambio de Vía — Esquema",
      kind: "outline",
      format: "screenplay",
      authorUserId: "dana",
      createdAt: "D−8 11:00",
      blocks: OUTLINE_102_BLOCKS,
    }),
  ]),
});
