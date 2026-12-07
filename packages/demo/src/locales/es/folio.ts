// ChooseScreen miniature folio previews for Estudio Guion across all six personas.
import type { LocaleFolioSpec } from "../types.ts";

export const ES_FOLIO: LocaleFolioSpec = Object.freeze({
  studioSummaryBadge: "Estudio Guion · 5 proyectos",
  blankOpening: "INT. ESCRITORIO DE ESTUDIO - DÍA",
  rundownRows: Object.freeze([
    Object.freeze({
      code: "01",
      label: "Tren eléctrico: pruebas nocturnas",
      time: "01:45",
    }),
    Object.freeze({
      code: "02",
      label: "Mil mapas marítimos digitalizados",
      time: "01:50",
    }),
    Object.freeze({
      code: "03",
      label: "Cierre: el reloj de la torre",
      time: "00:55",
    }),
  ]),
  rundownTotal: "04:30",
  rundownBadge: "En el teleprónter",
  personas: Object.freeze({
    dana: Object.freeze({
      deskTitle: "Estudio Guion · Niebla en el Mirador",
      revisionLabel: "Borrador blanco",
      workspaceSummary: "Estudio Guion · 5 proyectos",
      sheetPage: "14.",
      sheetHeading: "EXT. ESTACIÓN DEL FUNICULAR - AMANECER",
      sheetLine:
        "La neblina costera envuelve los rieles de acero. Mateo revisa el freno de mano.",
      sheetSpeaker: "MATEO",
      sheetDialogue:
        "¿Escuchas esa polea? ¡El plano municipal sigue detrás del tablero!",
      sheetNote: "",
    }),
    sam: Object.freeze({
      deskTitle: "Estudio Guion · Estación Sur",
      revisionLabel: "Borrador en curso",
      workspaceSummary: "Estudio Guion · Serie y libro",
      sheetPage: "1.",
      sheetHeading: "INT. CABINA DE DESPACHO - NOCHE",
      sheetLine:
        "El tablero de vías parpadea bajo una lámpara verde. Lucía anota la hora.",
      sheetSpeaker: "LUCÍA",
      sheetDialogue:
        "¿De verdad creen que nadie toma el último tren hacia el puerto?",
      sheetNote: "Guardado en este dispositivo",
    }),
    priya: Object.freeze({
      deskTitle: "Niebla en el Mirador · Páginas azules",
      revisionLabel: "Revisión azul",
      workspaceSummary: "Estudio Guion · 5 proyectos",
      sheetPage: "42A.",
      sheetHeading: "12A  INT. SALA DE POLEAS - DÍA  12A",
      sheetLine:
        "El cable engrasado gira despacio junto a las ventanas empañadas.",
      sheetSpeaker: "VALERIA",
      sheetDialogue:
        "¡Mantén el bloqueo de páginas — las azules salen en cinco minutos!",
      sheetNote: "*",
    }),
    leo: Object.freeze({
      deskTitle: "Estudio Guion · Ronda de comentarios",
      revisionLabel: "Puede comentar",
      workspaceSummary: "Estudio Guion · Lectura y notas",
      sheetPage: "28.",
      sheetHeading: "INT. ARCHIVO MUNICIPAL - ATARDECER",
      sheetLine:
        "Polvo dorado flota sobre los cajones de cedro. Valeria despliega el mapa.",
      sheetSpeaker: "VALERIA",
      sheetDialogue:
        "Nadie firmó el cierre del funicular en el acta de octubre.",
      sheetNote:
        "Gran giro — deja respirar el silencio antes de abrir el cajón.",
    }),
    ana: Object.freeze({
      deskTitle: "Informativo Nocturno · Escaleta",
      revisionLabel: "Escaleta en directo",
      workspaceSummary: "Estudio Guion · Noticias",
      sheetPage: "DIRECTO",
      sheetHeading: "INFORMATIVO NOCTURNO",
      sheetLine: "Cronometrado en directo y enviado al teleprónter.",
      sheetSpeaker: "ELENA",
      sheetDialogue:
        "Al toque de la hora, comienzan las pruebas del tren eléctrico.",
      sheetNote: "04:30",
    }),
    you: Object.freeze({
      deskTitle: "Tu escritorio · Espacio limpio",
      revisionLabel: "Espacio limpio",
      workspaceSummary: "Tu escritorio · Vacío",
      sheetPage: "1.",
      sheetHeading: "INT. ESCRITORIO DE ESTUDIO - DÍA",
      sheetLine:
        "Una página limpia en tu propio escritorio. Nada sale de este dispositivo.",
      sheetSpeaker: "",
      sheetDialogue: "",
      sheetNote: "",
    }),
  }),
});
