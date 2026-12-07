// Traducciones al español de las 47 preferencias y ajustes de guion y proyecto.
import type { SettingOverlay } from "../../types.ts";

const COLOUR_ORDER_CHOICES: Readonly<Record<string, string>> = Object.freeze({
  standard:
    "Blanco → Azul → Rosa → Amarillo → Verde → Dorado → Crema → Salmón → Cereza",
  extended:
    "Blanco → Azul → Rosa → Amarillo → Verde → Dorado → Crema → Salmón → Cereza → Canela",
});

const DATE_FORMAT_CHOICES: Readonly<Record<string, string>> = Object.freeze({
  day_month_year: "17 nov 2026",
  month_day_year: "nov 17, 2026",
  iso: "2026-11-17",
});

const NUMBERING_CHOICES: Readonly<Record<string, string>> = Object.freeze({
  suffix: "12A",
  prefix: "A12",
});

export const ES_SETTINGS: Readonly<Record<string, SettingOverlay>> =
  Object.freeze({
    "writing.enterAfterDialogue": Object.freeze({
      label: "Después de Diálogo, Intro inicia",
      choices: Object.freeze({ action: "Acción", character: "Personaje" }),
      keywords: ["diálogo", "intro", "enter", "acción", "personaje"],
    }),
    "writing.typewriterScrolling": Object.freeze({
      label: "Desplazamiento de máquina de escribir",
      description:
        "Mantiene la línea que escribes a la misma altura en la ventana.",
      keywords: ["máquina de escribir", "desplazamiento", "centrar línea"],
    }),
    "writing.checkSpelling": Object.freeze({
      label: "Revisar ortografía al escribir",
      description:
        "Subraya las faltas de ortografía y los nombres casi iguales a los del proyecto. Revisiones sigue listando todo antes de enviar.",
      keywords: ["ortografía", "corrector", "faltas", "revisar"],
    }),
    "writing.showCursors": Object.freeze({
      label: "Mostrar cursores de otras personas",
      description:
        "Oculta sus cursores y pestañas de nombre al desactivarlo. Los avatares del margen permanecen y las demás personas siguen viendo el tuyo.",
      keywords: ["cursores", "colaboradores", "presencia"],
    }),
    "writing.announce": Object.freeze({
      label: "Anunciar al escribir",
      description:
        "Para lectores de pantalla. «¿Dónde estoy?» lee todo a petición, elijas lo que elijas aquí.",
      choices: Object.freeze({
        elements: "Cambios de elemento",
        elements_pages: "Cambios de elemento e inicios de página",
        elements_pages_people:
          "Cambios de elemento, inicios de página y personas que entran o salen",
      }),
      keywords: ["lector de pantalla", "accesibilidad", "anunciar"],
    }),
    "appearance.theme": Object.freeze({
      label: "Tema",
      choices: Object.freeze({
        system: "Sistema",
        light: "Claro",
        dark: "Oscuro",
      }),
      keywords: ["tema", "oscuro", "claro", "modo nocturno", "sistema"],
    }),
    "appearance.palette": Object.freeze({
      label: "Tema de la aplicación",
      noun: "tema de la aplicación",
      description:
        "Calibrado para sesiones largas: superficies sin reflejos y contraste constante.",
      keywords: ["paleta", "colores", "tema", "estudio", "apariencia"],
    }),
    "appearance.whitePage": Object.freeze({
      label: "Página blanca en tema oscuro",
      keywords: ["página blanca", "papel blanco", "tema oscuro"],
    }),
    "appearance.gems": Object.freeze({
      label: "Emblemas ocultos de los temas",
      description: "Emblemas sutiles de colección y breves susurros de género.",
      keywords: ["emblemas", "vitrina", "colección", "temas"],
    }),
    "appearance.autoByFormat": Object.freeze({
      label: "Adaptar al formato de cada proyecto",
      description:
        "Cambia de tema automáticamente según el tipo de guion que abras.",
      keywords: ["automático", "formato", "tema por formato"],
    }),
    "appearance.formatPalettes": Object.freeze({
      label: "Tema para cada formato",
      keywords: ["formato", "tema", "paleta"],
    }),
    "appearance.projectPalettes": Object.freeze({
      label: "Temas personales por proyecto",
      keywords: ["proyecto", "tema personal"],
    }),
    "appearance.language": Object.freeze({
      label: "Idioma de la interfaz",
      noun: "idioma de la interfaz",
      description:
        "El idioma de los menús, controles y fechas. No cambia lo que escribes.",
      choices: Object.freeze({
        system: "Sistema",
        en: "English",
        ar: "العربية",
        fr: "Français",
        es: "Español",
        fa: "فارسی",
      }),
      keywords: [
        "idioma",
        "lengua",
        "región",
        "español",
        "espanol",
        "inglés",
        "árabe",
        "francés",
        "persa",
        "farsi",
        "persian",
        "language",
        "locale",
        "english",
        "arabic",
        "french",
        "spanish",
      ],
    }),
    "appearance.calendar": Object.freeze({
      label: "Calendario",
      noun: "calendario",
      description:
        "El calendario que se usa para las fechas en todo Manent. No cambia lo que escribes.",
      choices: Object.freeze({
        auto: "Automático",
        gregory: "Gregoriano",
        persian: "Hijri solar",
        "islamic-umalqura": "Hijri lunar",
      }),
      keywords: [
        "calendario",
        "fecha",
        "gregoriano",
        "hijri",
        "héjira",
        "solar",
        "lunar",
        "persa",
        "jalali",
        "calendar",
      ],
    }),
    "device.interfaceSize": Object.freeze({
      label: "Tamaño de la interfaz",
      description:
        "Texto y controles alrededor de la página. La página tiene su propio zoom en el menú Ver.",
      choices: Object.freeze({
        "100": "100 %",
        "125": "125 %",
        "150": "150 %",
        "200": "200 %",
      }),
      keywords: ["tamaño", "escala", "interfaz", "accesibilidad", "zoom"],
    }),
    "script.format": Object.freeze({
      label: "Formato",
      noun: "formato",
      choices: Object.freeze({
        screenplay: "Guion de cine",
        multicam: "Multicámara",
        animation: "Animación",
        variety: "Variedades",
        game: "Guion de juego",
        ink: "Ink",
        manuscript: "Manuscrito",
        stage_play: "Obra de teatro",
      }),
      keywords: ["formato", "guion", "manuscrito", "teatro", "variedades"],
    }),
    "script.paper": Object.freeze({
      label: "Papel",
      noun: "tamaño de papel",
      choices: Object.freeze({
        letter: "Carta EE. UU.",
        a4: "A4",
        trade_5x8: 'Libro 5×8"',
        trade_5_5x8_5: 'Libro 5,5×8,5"',
        trade_6x9: 'Libro 6×9"',
      }),
      keywords: ["papel", "carta", "a4", "tamaño"],
    }),
    "script.direction": Object.freeze({
      label: "Dirección del texto",
      noun: "dirección del texto",
      description:
        "El lado desde el que empiezan los párrafos en este guion. Automática sigue el texto.",
      choices: Object.freeze({
        ltr: "De izquierda a derecha",
        rtl: "De derecha a izquierda",
        auto: "Automática",
      }),
      keywords: ["dirección", "rtl", "ltr", "árabe", "escritura"],
    }),
    "script.moresAtBreaks": Object.freeze({
      label: "(MORE) y (CONT'D) en saltos de página",
      noun: "(MORE) y (CONT'D) en saltos de página",
      keywords: ["more", "cont'd", "salto de página", "continuaciones"],
    }),
    "script.sameSpeakerContd": Object.freeze({
      label: "(CONT'D) del mismo personaje",
      noun: "(CONT'D) del mismo personaje",
      keywords: ["cont'd", "mismo personaje", "diálogo"],
    }),
    "script.sceneContinued": Object.freeze({
      label: "CONTINUED de escena",
      noun: "CONTINUED de escena",
      keywords: ["continued", "escena", "continuación"],
    }),
    "script.numbering": Object.freeze({
      label: "Esquema de numeración",
      noun: "esquema de numeración",
      choices: NUMBERING_CHOICES,
      keywords: ["numeración", "escenas", "12a", "a12"],
    }),
    "script.colourOrder": Object.freeze({
      label: "Orden de colores",
      noun: "orden de colores",
      choices: COLOUR_ORDER_CHOICES,
      keywords: ["colores", "revisión", "orden", "producción"],
    }),
    "script.lineSpacing": Object.freeze({
      label: "Interlineado",
      noun: "interlineado",
      choices: Object.freeze({ double: "Doble", single: "Sencillo" }),
      keywords: ["interlineado", "espaciado", "sencillo", "doble"],
    }),
    "script.mirrorMargins": Object.freeze({
      label: "Márgenes izquierdo y derecho",
      noun: "márgenes izquierdo y derecho",
      keywords: ["márgenes", "encuadernación", "libro", "páginas opuestas"],
    }),
    "script.rectoChapters": Object.freeze({
      label: "Empezar capítulos en página derecha",
      noun: "inicio de capítulos",
      description:
        "Añade una página izquierda en blanco antes de un capítulo que empiece a la izquierda",
      keywords: ["capítulo", "página impar", "página derecha", "libro"],
    }),
    "script.includeToc": Object.freeze({
      label: "Índice de contenidos",
      noun: "índice de contenidos",
      description:
        "Añade una página de índice antes del primer capítulo al exportar",
      keywords: ["índice", "tabla de contenidos", "sumario", "libro"],
    }),
    "script.tocSubheadings": Object.freeze({
      label: "Incluir subtítulos en el índice",
      noun: "subtítulos en el índice",
      keywords: ["subtítulos", "índice", "contenidos"],
    }),
    "script.linesPerPage": Object.freeze({
      label: "Líneas por página",
      noun: "líneas por página",
      keywords: ["líneas", "página", "altura"],
    }),
    "script.sceneNumbers": Object.freeze({
      label: "Mostrar",
      noun: "números de escena",
      choices: Object.freeze({
        none: "Ninguno",
        left: "Izquierda",
        right: "Derecha",
        both: "Izquierda y derecha",
      }),
      keywords: ["números de escena", "escenas", "numeración"],
    }),
    "script.engineVersion": Object.freeze({
      label: "Motor de maquetación",
      noun: "motor de maquetación",
      keywords: ["motor", "maquetación", "paginación"],
    }),
    "script.header": Object.freeze({
      label: "Encabezado",
      noun: "encabezado",
      keywords: ["encabezado", "cabecera"],
    }),
    "script.footer": Object.freeze({
      label: "Pie de página",
      noun: "pie de página",
      keywords: ["pie", "pie de página"],
    }),
    "script.dateFormat": Object.freeze({
      label: "Formato de fecha",
      noun: "formato de fecha",
      choices: DATE_FORMAT_CHOICES,
      keywords: ["fecha", "formato de fecha"],
    }),
    "script.style": Object.freeze({
      label: "Estilo de elemento",
      noun: "estilo de elemento",
      keywords: ["estilo", "elemento", "márgenes", "sangría"],
    }),
    "project.template": Object.freeze({
      label: "Plantilla",
      noun: "plantilla",
      choices: Object.freeze({
        screenplay: "Guion de cine",
        drama: "Drama",
        single_camera: "Monocámara",
        multi_camera: "Multicámara",
        animation: "Animación",
        variety: "Variedades",
        news: "Noticias",
        podcast: "Pódcast",
        manuscript: "Manuscrito",
        game: "Guion de juego",
        stage_play: "Obra de teatro",
        custom: "Personalizada",
      }),
      keywords: ["plantilla", "formato", "proyecto"],
    }),
    "project.style": Object.freeze({
      label: "Estilo de elemento",
      noun: "estilo de elemento",
      keywords: ["estilo", "elemento"],
    }),
    "project.titlePage": Object.freeze({
      label: "Portada",
      noun: "portada",
      keywords: ["portada", "título"],
    }),
    "project.header": Object.freeze({
      label: "Encabezado",
      noun: "encabezado",
      keywords: ["encabezado", "cabecera"],
    }),
    "project.footer": Object.freeze({
      label: "Pie de página",
      noun: "pie de página",
      keywords: ["pie", "pie de página"],
    }),
    "project.acts": Object.freeze({
      label: "Estructura de actos",
      noun: "estructura de actos",
      keywords: ["actos", "estructura"],
    }),
    "project.numbering": Object.freeze({
      label: "Esquema de numeración",
      noun: "esquema de numeración",
      choices: NUMBERING_CHOICES,
      keywords: ["numeración", "escenas"],
    }),
    "project.colourOrder": Object.freeze({
      label: "Orden de colores",
      noun: "orden de colores",
      choices: COLOUR_ORDER_CHOICES,
      keywords: ["colores", "revisión"],
    }),
    "project.targetPages": Object.freeze({
      label: "Extensión objetivo",
      noun: "extensión objetivo",
      keywords: ["extensión", "páginas objetivo", "duración"],
    }),
    "project.dateFormat": Object.freeze({
      label: "Formato de fecha",
      noun: "formato de fecha",
      choices: DATE_FORMAT_CHOICES,
      keywords: ["fecha", "formato de fecha"],
    }),
    "project.ladder": Object.freeze({
      label: "Escalera de borradores",
      noun: "escalera de borradores",
      keywords: ["escalera", "etapas", "borradores"],
    }),
    "project.readRate": Object.freeze({
      label: "Velocidad de lectura",
      noun: "velocidad de lectura",
      description:
        "Caracteres por segundo, para calcular tiempos en guiones de Variedades.",
      keywords: ["velocidad", "lectura", "ritmo", "tiempos", "teleprónter"],
    }),
  });
