// Textos en español del Escritorio de estudio (pantalla Elegir quién eres).
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import type { ChooseSpotlightCopy } from "../../words/choose.ts";
import { pluralEs } from "./helpers.ts";

const ES_PERSONA_TITLES: Readonly<Record<string, string>> = Object.freeze({
  dana: "Showrunner, propietaria del espacio",
  sam: "Guionista, editor",
  priya: "Coordinadora de guion, editora con permisos de producción",
  leo: "Ejecutivo, lector y comentarista",
  ana: "Productora de noticias, editora de escaletas",
  you: "Persona nueva con un espacio vacío",
});

export const ES_CHOOSE: UiWordTables["choose"] = Object.freeze({
  chooseTitle: "Elige quién eres",
  chooseHintWeb:
    "Elige a cualquier persona. Puedes cambiar en cualquier momento y cada pestaña del navegador puede ser una persona distinta.",
  chooseHintDesktop:
    "Elige a cualquier persona. Puedes cambiar en cualquier momento y tu trabajo queda guardado en este dispositivo.",
  chooseUnreachable:
    "No se puede conectar con Manent. Inicia el servidor y vuelve a elegir.",
  chosen: "Elegido",
  youName: "Tú",
  personaTitle: (userId: string, fallback: string): string =>
    ES_PERSONA_TITLES[userId] ?? fallback,
  deskRegion: "Escritorio",
  themeSwitchLabel: "Tema",
  languageSwitchLabel: "Idioma",
  stepLanguageLabel: "Idioma",
  stepPersonLabel: "Elige una persona",
  studioSeedSummary: (studio: string, count: number): string =>
    `${studio} · ${pluralEs(count, "proyecto", "proyectos")}`,
  footerLabel: "Obtener Manent",
  footerDesktopTitle: "Aplicación de escritorio",
  footerDesktopBody: "Mac, Windows y Linux",
  footerPwaInstalled: "Aplicación instalada",
  footerPwaFallback: "Funciona sin conexión en este navegador",
  footerGithubTitle: "GitHub",
  footerGithubBody: "Código público y compilaciones",
  pillarsLabel: "Qué incluye",
  studioSpecs: ["8 formatos", "5 idiomas", "3 calendarios", "24 temas"],
  pillars: [
    {
      title: "Páginas tal como se imprimen",
      body: "Todos los formatos comparten la misma maquetación en pantalla, impresión y PDF.",
    },
    {
      title: "Sin conexión primero, sincronización en vivo",
      body: "Cada cambio se guarda primero en este dispositivo y se sincroniza entre pestañas abiertas.",
    },
    {
      title: "Pensado para la sala",
      body: "Páginas bloqueadas, colores de revisión, historial completo, escaletas y teleprónter.",
    },
  ],
  pillarsDesktop: [
    {
      title: "Páginas tal como se imprimen",
      body: "Todos los formatos comparten la misma maquetación en pantalla, impresión y PDF.",
    },
    {
      title: "Sin conexión primero, sincronización en vivo",
      body: "Cada cambio se guarda primero en este dispositivo y se sincroniza cuando el servidor está en línea.",
    },
    {
      title: "Pensado para la sala",
      body: "Páginas bloqueadas, colores de revisión, historial completo, escaletas y teleprónter.",
    },
  ],
  tourTip:
    "Una vez dentro, abre Recorrido en el panel lateral para explorar Manent — o abre una segunda pestaña como otra persona para ver cursores en vivo.",
  tourTipDesktop:
    "Una vez dentro, abre Recorrido en el panel lateral para explorar Manent — o abre Manent en un navegador para ver cursores en vivo lado a lado.",
  rundownRows: [
    { code: "01", label: "Titulares de las nueve", time: "01:30" },
    { code: "02", label: "En directo desde el puerto", time: "02:15" },
    { code: "03", label: "Cierre de estudio", time: "00:45" },
  ],
  rundownTotal: "04:30",
  rundownBadge: "En el teleprónter",
  blankOpening: "INT. ESCRITORIO DE ESTUDIO - DÍA",
  cleanWorkspaceTitle: "Empezar en un espacio limpio",
  cleanWorkspaceName: "Espacio limpio",
  cleanWorkspaceBodyWeb:
    "Oculta la barra de demo y el Recorrido — un espacio vacío guardado en este navegador.",
  cleanWorkspaceBodyDesktop:
    "Oculta la barra de demo y el Recorrido — un espacio vacío guardado en este dispositivo.",
  cleanWorkspaceOpening: "Abriendo tu espacio de trabajo…",
  cleanSpotlightWeb: {
    deskTitle: "Tu escritorio · Espacio limpio",
    revisionLabel: "Espacio en blanco",
    workspaceSummary: "Vacío · Sin barra de demo ni Recorrido",
    craftLine:
      "Un escritorio tranquilo sin barra de demo, sin Recorrido y sin guiones de ejemplo. Vuelve a activar Demo y Recorrido en cualquier momento desde Preferencias.",
    tags: ["Sin barra de demo", "Sin Recorrido", "En este navegador"],
    sheetPage: "1.",
    sheetHeading: "INT. ESCRITORIO DE ESTUDIO - DÍA",
    sheetLine:
      "Una página limpia en tu propio escritorio, guardada en este navegador.",
    sheetSpeaker: "",
    sheetDialogue: "",
    sheetNote: "",
  } satisfies ChooseSpotlightCopy,
  cleanSpotlightDesktop: {
    deskTitle: "Tu escritorio · Espacio limpio",
    revisionLabel: "Espacio en blanco",
    workspaceSummary: "Vacío · Sin barra de demo ni Recorrido",
    craftLine:
      "Un escritorio tranquilo sin barra de demo, sin Recorrido y sin guiones de ejemplo. Vuelve a activar Demo y Recorrido en cualquier momento desde Preferencias.",
    tags: ["Sin barra de demo", "Sin Recorrido", "En este dispositivo"],
    sheetPage: "1.",
    sheetHeading: "INT. ESCRITORIO DE ESTUDIO - DÍA",
    sheetLine:
      "Una página limpia en tu propio escritorio. Nada sale de este dispositivo.",
    sheetSpeaker: "",
    sheetDialogue: "",
    sheetNote: "",
  } satisfies ChooseSpotlightCopy,
  fallback: {
    deskTitle: "Escritorio de estudio",
    revisionLabel: "Borrador blanco",
    workspaceSummary: "Listo para abrir",
    craftLine:
      "Elige a esta persona para abrir la Biblioteca y empezar a escribir.",
    tags: ["Sin conexión", "Sincronización en vivo"],
    sheetPage: "1.",
    sheetHeading: "INT. ESCRITORIO DE ESTUDIO - DÍA",
    sheetLine: "Una hoja limpia espera sobre el escritorio.",
    sheetSpeaker: "GUIONISTA",
    sheetDialogue: "Cada palabra se guarda primero en este dispositivo.",
    sheetNote: "",
  } satisfies ChooseSpotlightCopy,
  personas: {
    dana: {
      deskTitle: "Estudio Guion · Marea Baja",
      revisionLabel: "Borrador blanco",
      workspaceSummary: "Estudio Guion · 5 proyectos",
      craftLine:
        "Define roles del espacio, estilos compartidos, rondas de revisión y todo el catálogo.",
      tags: ["Propietaria", "Tablero y esquema", "Rondas de revisión"],
      sheetPage: "14.",
      sheetHeading: "EXT. MUELLE DE VALPARAÍSO - AMANECER",
      sheetLine:
        "La neblina cubre las lanchas. Dos faroles brillan sobre la madera húmeda.",
      sheetSpeaker: "DANA",
      sheetDialogue:
        "Conserva el momento del puerto — guarda el giro para el acto 2.",
      sheetNote: "",
    },
    sam: {
      deskTitle: "Estudio Guion · Cuaderno del Sur",
      revisionLabel: "Borrador en curso",
      workspaceSummary: "Estudio Guion · 5 proyectos",
      craftLine:
        "Escribe cine, libros, pódcast, teatro e Ink, con alternativas y copias privadas.",
      tags: ["Cine y libro", "Alternativas", "Copia privada"],
      sheetPage: "1.",
      sheetHeading: "INT. LIBRERÍA ANTIGUA, MADRID - ATARDECER",
      sheetLine:
        "La lluvia golpea el ventanal. Un cuaderno abierto espera junto a la lámpara.",
      sheetSpeaker: "SAM",
      sheetDialogue: "¿Salimos antes de que la primera luz alcance el puerto?",
      sheetNote: "Guardado en este dispositivo",
    },
    priya: {
      deskTitle: "Calle del Norte · Páginas azules",
      revisionLabel: "Revisión azul",
      workspaceSummary: "Estudio Guion · 5 proyectos",
      craftLine:
        "Bloquea páginas y escenas, emite revisiones y exporta separatas en PDF.",
      tags: ["Bloqueo de páginas", "Colores de revisión", "Separatas PDF"],
      sheetPage: "42A.",
      sheetHeading: "34A  INT. REDACCIÓN CENTRAL - NOCHE  34A",
      sheetLine: "La lluvia fría recorre el cristal exterior.",
      sheetSpeaker: "PRIYA",
      sheetDialogue:
        "Mantén el bloqueo — las páginas azules salen en cinco minutos.",
      sheetNote: "*",
    },
    leo: {
      deskTitle: "Estudio Guion · Ronda de comentarios",
      revisionLabel: "Puede comentar",
      workspaceSummary: "Estudio Guion · 5 proyectos",
      craftLine:
        "Lee borradores, deja comentarios en rondas de revisión y sigue escaletas en solo lectura.",
      tags: ["Puede comentar", "Rondas de revisión", "Escaleta en lectura"],
      sheetPage: "28.",
      sheetHeading: "INT. SALA DE LECTURA - ATARDECER",
      sheetLine:
        "La lluvia resbala por el cristal. El silencio permanece en el escritorio.",
      sheetSpeaker: "LEO",
      sheetDialogue: "Nadie firmó la página después del último borrador.",
      sheetNote: "¡Giro certero! Mantén este momento al inicio de la escena 6.",
    },
    ana: {
      deskTitle: "Noticias · Informativo de las Nueve",
      revisionLabel: "Escaleta en directo",
      workspaceSummary: "Estudio Guion · Noticias",
      craftLine:
        "Cronometra escaletas en directo, añade gráficos y controla el teleprónter.",
      tags: ["Escaleta cronometrada", "Gráficos", "Teleprónter"],
      sheetPage: "DIRECTO",
      sheetHeading: "INFORMATIVO DE LAS NUEVE",
      sheetLine: "Cronometrado en directo y enviado directo al teleprónter.",
      sheetSpeaker: "ANA",
      sheetDialogue:
        "Buenas noches — abrimos la edición en directo desde el puerto.",
      sheetNote: "04:30",
    },
    you: {
      deskTitle: "Tu escritorio · Página en blanco",
      revisionLabel: "Espacio en blanco",
      workspaceSummary: "Tu escritorio · Vacío",
      craftLine:
        "Empieza un guion en blanco o importa FDX, Fountain, Word o texto sin formato en un escritorio tranquilo.",
      tags: ["Espacio en blanco", "Importar archivos", "En este dispositivo"],
      sheetPage: "1.",
      sheetHeading: "INT. ESCRITORIO DE ESTUDIO - DÍA",
      sheetLine:
        "Una página limpia en tu propio escritorio. Nada sale de este dispositivo.",
      sheetSpeaker: "",
      sheetDialogue: "",
      sheetNote: "",
    },
  },
});
