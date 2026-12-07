// Live news broadcast rundown and three prompter-ready stories for Estudio Guion: Informativo Nocturno.
import type {
  LocaleBlockSpec,
  LocaleProjectSpec,
  LocaleRundownSpec,
} from "../types.ts";

const STORY_01_BLOCKS: readonly LocaleBlockSpec[] = Object.freeze([
  Object.freeze({
    element: "slug",
    text: "01 CORREDOR FERROVIARIO — PRUEBAS NOCTURNAS",
  }),
  Object.freeze({
    element: "bracket",
    text: "[ELENA — CAM 1 — RÓTULO: PRUEBAS NOCTURNAS DEL NUEVO TREN ELÉCTRICO]",
  }),
  Object.freeze({ element: "character", text: "ELENA" }),
  Object.freeze({
    element: "dialogue",
    text: "Buenas noches. Comenzaron esta madrugada las pruebas dinámicas del nuevo corredor ferroviario eléctrico del valle, una obra que enlazará seis municipios con trenes cada quince minutos.",
  }),
  Object.freeze({
    element: "graphic",
    text: "ING. SOFÍA MENDOZA · DIRECTORA DE OPERACIONES FERROVIARIAS",
    graphic: Object.freeze({
      kind: "lower_third",
      label: "Rótulo inferior",
      heightLines: 4,
    }),
  }),
  Object.freeze({
    element: "bracket",
    text: "[VO: EL TREN ELÉCTRICO CRUZA EL PUENTE ILUMINADO T=0:16]",
  }),
  Object.freeze({ element: "character", text: "ELENA (VO)" }),
  Object.freeze({
    element: "dialogue",
    text: "Durante dos semanas, los equipos técnicos verificarán la señalización, el frenado y el consumo energético en horario nocturno para no alterar la circulación diurna.",
  }),
  Object.freeze({
    element: "bracket",
    text: "[SOT: ING. SOFÍA MENDOZA — ESTACIÓN CENTRAL T=0:17]",
  }),
  Object.freeze({
    element: "bracket",
    text: "[OUTCUE: «…el viaje completo bajará de una hora a treinta y dos minutos.»]",
  }),
  Object.freeze({ element: "character", text: "ELENA" }),
  Object.freeze({
    element: "dialogue",
    text: "Las autoridades confirmaron que el servicio con pasajeros comenzará el primer lunes del próximo mes.",
  }),
]);

const STORY_02_BLOCKS: readonly LocaleBlockSpec[] = Object.freeze([
  Object.freeze({
    element: "slug",
    text: "02 BIBLIOTECA HISTÓRICA — MAPAS MARÍTIMOS",
  }),
  Object.freeze({
    element: "bracket",
    text: "[MARTÍN — CAM 2 — RÓTULO: MIL MAPAS MARÍTIMOS EN ACCESO ABIERTO]",
  }),
  Object.freeze({ element: "character", text: "MARTÍN" }),
  Object.freeze({
    element: "dialogue",
    text: "La Biblioteca Histórica presentó hoy un archivo digital abierto con más de mil cartas náuticas y mapas portuarios trazados a mano durante el siglo diecinueve.",
  }),
  Object.freeze({
    element: "graphic",
    text: "DR. ANDRÉS CÁRDENAS · CONSERVADOR DE CARTOGRAFÍA",
    graphic: Object.freeze({
      kind: "lower_third",
      label: "Rótulo inferior",
      heightLines: 4,
    }),
  }),
  Object.freeze({
    element: "bracket",
    text: "[VO: ESCÁNER DE ALTA RESOLUCIÓN SOBRE CARTA NÁUTICA T=0:14]",
  }),
  Object.freeze({ element: "character", text: "MARTÍN (VO)" }),
  Object.freeze({
    element: "dialogue",
    text: "Cada lámina fue fotografiada sin contacto directo para proteger los pigmentos originales y ya puede consultarse en detalle por investigadores y escuelas.",
  }),
  Object.freeze({
    element: "bracket",
    text: "[SOT: DR. ANDRÉS CÁRDENAS — CONSERVADOR DE CARTOGRAFÍA T=0:15]",
  }),
  Object.freeze({
    element: "bracket",
    text: "[OUTCUE: «…cada mapa cuenta cómo cambiaron nuestras costas y nuestros puertos.»]",
  }),
  Object.freeze({ element: "character", text: "MARTÍN" }),
  Object.freeze({
    element: "dialogue",
    text: "La colección incluirá una exposición presencial abierta de martes a domingo.",
  }),
]);

const STORY_03_BLOCKS: readonly LocaleBlockSpec[] = Object.freeze([
  Object.freeze({
    element: "slug",
    text: "03 CIERRE — EL RELOJ DE LA TORRE",
  }),
  Object.freeze({
    element: "bracket",
    text: "[MARTÍN — CAM 1 — SIN RÓTULO]",
  }),
  Object.freeze({ element: "character", text: "MARTÍN" }),
  Object.freeze({
    element: "dialogue",
    text: "Y antes de despedirnos, una noticia que se escuchó en toda la plaza mayor: tras cuarenta años en silencio, el reloj mecánico de la torre volvió a dar las campanadas.",
  }),
  Object.freeze({
    element: "bracket",
    text: "[VO: ENGRANAJES DE BRONCE GIRANDO EN LA TORRE T=0:12]",
  }),
  Object.freeze({ element: "character", text: "ELENA" }),
  Object.freeze({
    element: "dialogue",
    text: "Tres relojeros locales dedicaron nueve meses a limpiar cada rueda a mano sin sustituir una sola pieza histórica.",
  }),
  Object.freeze({ element: "character", text: "MARTÍN" }),
  Object.freeze({
    element: "dialogue",
    text: "Gracias por acompañarnos en Informativo Nocturno. ¡Muy buenas noches!",
  }),
]);

const NEWS_RUNDOWN: LocaleRundownSpec = Object.freeze({
  docSuffix: "rundowns/day",
  createdAt: "N−3:30",
  airDayOffset: 0,
  targetMs: 1_800_000,
  rows: Object.freeze([
    Object.freeze({ kind: "header", title: "APERTURA" }),
    Object.freeze({
      kind: "item",
      story: "Apertura y titulares de la noche",
      presenter: "Elena, Martín",
      type: "ESTUDIO/VT",
      durMs: 60_000,
      unnumbered: true,
    }),
    Object.freeze({ kind: "header", title: "BLOQUE PRINCIPAL" }),
    Object.freeze({
      kind: "script",
      rowKey: "01",
      docSuffix: "stories/01",
      story: "Corredor ferroviario eléctrico: pruebas nocturnas en el valle",
      presenter: "Elena / Navarro",
      type: "PRESENTADOR + NOTA",
    }),
    Object.freeze({
      kind: "script",
      rowKey: "02",
      docSuffix: "stories/02",
      story:
        "Biblioteca Histórica digitaliza mil mapas marítimos del siglo XIX",
      presenter: "Martín",
      type: "VO + SOT",
    }),
    Object.freeze({ kind: "header", title: "TIEMPO Y CIERRE" }),
    Object.freeze({
      kind: "item",
      story: "Pronóstico del tiempo para todo el país",
      presenter: "Paula Vega",
      type: "VIVO + MAPA",
      durMs: 150_000,
      unnumbered: false,
    }),
    Object.freeze({
      kind: "script",
      rowKey: "03",
      docSuffix: "stories/03",
      story: "Cierre: el reloj de la torre vuelve a marcar las horas",
      presenter: "Elena, Martín",
      type: "NOTA CIERRE",
    }),
  ]),
  prompterSendRowKeys: Object.freeze(["01", "02"]),
  corrections: Object.freeze([
    Object.freeze({
      rowKey: "01",
      sentAt: "N−0:55",
      changedAt: "N−0:35",
      finalPhrase: "trenes cada quince minutos",
      earlierPhrase: "trenes cada veinte minutos",
    }),
  ]),
});

export const ES_NEWS_PROJECT: LocaleProjectSpec = Object.freeze({
  slug: "informativo-nocturno",
  title: "Informativo Nocturno",
  kind: "news",
  createdByUserId: "ana",
  createdAt: "D−5 08:30",
  rundown: NEWS_RUNDOWN,
  docs: Object.freeze([
    Object.freeze({
      suffix: "rundowns/day",
      title: "Informativo Nocturno",
      kind: "rundown",
      format: "variety",
      authorUserId: "ana",
      createdAt: "N−3:30",
      blocks: Object.freeze([]),
    }),
    Object.freeze({
      suffix: "stories/01",
      title: "01 Corredor ferroviario eléctrico",
      kind: "script",
      format: "variety",
      authorUserId: "ana",
      createdAt: "N−3:00",
      blocks: STORY_01_BLOCKS,
      comments: Object.freeze([
        Object.freeze({
          userId: "dana",
          at: "N−1:20",
          quote: "enlazará seis municipios",
          body: "Confirmado con prensa ferroviaria antes de enviar la nota al teleprónter.",
        }),
      ]),
    }),
    Object.freeze({
      suffix: "stories/02",
      title: "02 Biblioteca Histórica: mapas marítimos",
      kind: "script",
      format: "variety",
      authorUserId: "ana",
      createdAt: "N−2:40",
      blocks: STORY_02_BLOCKS,
    }),
    Object.freeze({
      suffix: "stories/03",
      title: "03 Cierre: el reloj de la torre",
      kind: "script",
      format: "variety",
      authorUserId: "ana",
      createdAt: "N−2:15",
      blocks: STORY_03_BLOCKS,
    }),
  ]),
});
