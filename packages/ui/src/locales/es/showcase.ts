// Textos en español del recorrido guiado en directo de 11 capítulos, controles y subtítulos.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { fmtCount, pluralEs } from "./helpers.ts";

const SHOWCASE_CHAPTERS_ES = Object.freeze({
  "showcase-true-pages": Object.freeze({
    title: "Páginas tal como se imprimen",
    caption:
      "Mira a Sam escribir la escena 14 mientras los saltos de página y pies se actualizan en directo.",
  }),
  "showcase-organise-studio": Object.freeze({
    title: "Organiza tu estudio",
    caption:
      "Organiza carpetas, busca proyectos y explora Favoritos, borradores Privados y Papelera.",
  }),
  "showcase-writers-room": Object.freeze({
    title: "Sala de guionistas, en directo",
    caption:
      "Ve cursores en directo, alternativas propuestas y comentarios de sala moverse en una sola página.",
  }),
  "showcase-series-board": Object.freeze({
    title: "Tablero de serie y esquemas",
    caption:
      "Filtra una trama de temporada, asómate a escenas enlazadas y añade un golpe dramático nuevo.",
  }),
  "showcase-locked-pages": Object.freeze({
    title: "Bloqueos de página y revisiones",
    caption:
      "Mira a Priya revisar la página bloqueada 18 mientras las líneas nuevas pasan a la 18A.",
  }),
  "showcase-history-diffs": Object.freeze({
    title: "Historial de versiones y diferencias",
    caption:
      "Compara borradores lado a lado y rastrea quién escribió cada línea modificada.",
  }),
  "showcase-book-studio": Object.freeze({
    title: "Estudio de edición de libros",
    caption:
      "Cambia el tamaño de corte del libro, revisa dobles páginas y salta directo a notas al pie de archivo.",
  }),
  "showcase-broadcast-prompter": Object.freeze({
    title: "Emisión y teleprónter en directo",
    caption:
      "Ajusta una indicación de escaleta, envía una noticia revisada y mira avanzar el teleprónter.",
  }),
  "showcase-game-ink": Object.freeze({
    title: "Guion de juego e Ink en directo",
    caption:
      "Juega decisiones ramificadas junto al guion y mira cómo se actualiza Ink al instante.",
  }),
  "showcase-offline-scale": Object.freeze({
    title: "Sin conexión y manuscritos extensos",
    caption:
      "Pasa a modo sin conexión en un manuscrito extenso, sigue escribiendo y combina al reconectar.",
  }),
  "showcase-commands-themes": Object.freeze({
    title: "Comandos y 24 temas",
    caption:
      "Prueba temas de estudio y comandos sin mover un solo salto de línea.",
  }),
});

const SHOWCASE_CAPTIONS_ES: Readonly<Record<string, string>> = Object.freeze({
  "showcase-true-pages:intro":
    SHOWCASE_CHAPTERS_ES["showcase-true-pages"].caption,
  "truePages.typing": "Sam está escribiendo…",
  "truePages.autocomplete": "Autocompletado: LILY",
  "truePages.cards": "Escenas: Tarjetas",

  "showcase-organise-studio:intro":
    SHOWCASE_CHAPTERS_ES["showcase-organise-studio"].caption,
  "organise.folders": "Carpetas anidadas: Ficción › Largometrajes",
  "organise.moved": "Se movió The Lamp Room a Largometrajes",
  "organise.favourites": "Favoritos entre proyectos y guiones",
  "organise.private": "Borradores privados guardados en tu escritorio",
  "organise.search": "Buscando en el espacio de trabajo: Harbour",
  "organise.trash": "Papelera · restaurable durante 30 días",

  "showcase-writers-room:intro":
    SHOWCASE_CHAPTERS_ES["showcase-writers-room"].caption,
  "writersRoom.writers": "5 guionistas escribiendo",
  "writersRoom.alternates": "Probando la propuesta de Sam",
  "writersRoom.comment": "Comentario resuelto",
  "writersRoom.caret": "Colaborador en directo en la escena 6",

  "showcase-series-board:intro":
    SHOWCASE_CHAPTERS_ES["showcase-series-board"].caption,
  "seriesBoard.filter": "Filtrado: C — Finn",
  "seriesBoard.peek": "Leyendo 204 · esc. 11",
  "seriesBoard.card": "Tarjeta añadida: C — Finn · 205",
  "seriesBoard.outline": "Abriendo 206 · Esquema de The Bar",

  "showcase-locked-pages:intro":
    SHOWCASE_CHAPTERS_ES["showcase-locked-pages"].caption,
  "lockedPages.lock": "Página 18 bloqueada",
  "lockedPages.revising": "Priya está revisando…",
  "lockedPages.overflow": "Pasó a 18A · Rosa",
  "lockedPages.preflight": "Emitir Rosa · comprobaciones previas",

  "showcase-history-diffs:intro":
    SHOWCASE_CHAPTERS_ES["showcase-history-diffs"].caption,
  "historyDiffs.baseline": "Desde: Borrador de rodaje",
  "historyDiffs.sideBySide": "Lado a lado",
  "historyDiffs.author": "Filtrado: Sam Okafor",

  "showcase-book-studio:intro":
    SHOWCASE_CHAPTERS_ES["showcase-book-studio"].caption,
  "bookStudio.engine": "Maquetación de libro · Motor 3",
  "bookStudio.trim": "Corte: 6×9″",
  "bookStudio.footnotes": "Nota al pie [2] · Capitana Mara Kerr",
  "bookStudio.spread": "Diseño: Doble página",

  "showcase-broadcast-prompter:intro":
    SHOWCASE_CHAPTERS_ES["showcase-broadcast-prompter"].caption,
  "broadcast.timing": "Duración +0:15",
  "broadcast.sent": "07 en el teleprónter",
  "broadcast.control": "Operador de teleprónter activo",
  "broadcast.prompter": "Teleprónter · desplazamiento en directo",

  "showcase-game-ink:intro": SHOWCASE_CHAPTERS_ES["showcase-game-ink"].caption,
  "gameInk.gameChoice": "Indicador: finn_found",
  "gameInk.inkChoice": "Opción · trust = 1",
  "gameInk.recompile": "Al día",
  "gameInk.knots": "Esquema de nodos",

  "showcase-offline-scale:intro":
    SHOWCASE_CHAPTERS_ES["showcase-offline-scale"].caption,
  "offlineScale.offline": "Sin conexión · en este dispositivo",
  "offlineScale.timings": "Guardado · 1 pendiente",
  "offlineScale.synced": "Reconectado · sincronizado",

  "showcase-commands-themes:intro":
    SHOWCASE_CHAPTERS_ES["showcase-commands-themes"].caption,
  "commandsThemes.palette": "Comandos · Tema de la aplicación",
  "commandsThemes.themes": "Tema: Tela cosida",
  "commandsThemes.dark": "Saltos de página sin cambios",
  "commandsThemes.gem": "Vitrina",
  "commandsThemes.finale":
    "Recorrido completado — sigue escribiendo aquí, Reinicia o abre un Espacio limpio.",
});

export const ES_SHOWCASE: UiWordTables["showcase"] = Object.freeze({
  startLiveTour: "Iniciar recorrido en directo",
  startLiveTourLabel: (total: number): string =>
    `Iniciar el recorrido en directo de ${fmtCount(total)} capítulos`,
  startLiveTourSubtitle:
    "Observa escritura en directo, carpetas de estudio, colaboración en sala, maquetación, emisión, Ink y 24 temas.",
  idlePill: (total: number): string => `Recorrido · 0/${fmtCount(total)}`,
  startTour: "Iniciar recorrido",
  startTourLabel: "Iniciar recorrido en directo en el capítulo 1",
  chooseChapter: "Elegir un capítulo",
  chooseChapterOf: (n: number, total: number): string =>
    `Elegir un capítulo (${fmtCount(n)} de ${fmtCount(total)})`,
  chapterPill: (index: number, total: number, title: string): string =>
    `${String(index + 1).padStart(2, "0")}/${String(total).padStart(2, "0")} · ${title}`,
  prev: "Ant.",
  prevLabel: "Capítulo anterior",
  next: "Siguiente",
  nextLabel: "Siguiente capítulo",
  restart: "Reiniciar",
  restartLabel: "Reiniciar el recorrido desde el capítulo 1",
  pause: "Pausar",
  pauseLabel: "Pausar recorrido en directo",
  resume: "Reanudar",
  resumeLabel: "Reanudar recorrido en directo",
  replay: "Repetir",
  replayLabel: "Repetir este capítulo",
  hide: "Ocultar",
  tourLandmark: "Recorrido de demo",
  liveTourHeading: "Recorrido en directo",
  replayChapter: "Repetir este capítulo",
  allChecks: (total: number): string =>
    `Las ${fmtCount(total)} comprobaciones…`,
  allChecksLabel: (total: number): string =>
    `Abrir las ${fmtCount(total)} comprobaciones del Recorrido`,
  acts: Object.freeze({
    craft: "Oficio y sala",
    formats: "Formatos y emisión",
    scale: "Escala y estudio",
  }),
  roles: Object.freeze({
    sam: Object.freeze({
      name: "Sam",
      role: "Guionista",
      chip: "Sam · Guionista",
    }),
    dana: Object.freeze({
      name: "Dana",
      role: "Showrunner",
      chip: "Dana · Showrunner",
    }),
    priya: Object.freeze({
      name: "Priya",
      role: "Coordinadora",
      chip: "Priya · Coordinadora",
    }),
    ana: Object.freeze({
      name: "Ana",
      role: "Productora",
      chip: "Ana · Productora",
    }),
    leo: Object.freeze({
      name: "Leo",
      role: "Ejecutivo",
      chip: "Leo · Ejecutivo",
    }),
    you: Object.freeze({
      name: "Tú",
      role: "Este dispositivo",
      chip: "Tú · Este dispositivo",
    }),
  }),
  personChipLabel: (fullName: string): string =>
    `Sesión iniciada como ${fullName} — cambiar de persona`,
  idleHint:
    "Exploración libre — inicia el recorrido en directo en cualquier momento.",
  popupBlocked:
    "Permite las ventanas emergentes para abrir una segunda ventana, o abre una nueva pestaña.",
  serverStopped:
    "Servidor detenido — tus ediciones siguen guardadas en este dispositivo.",
  startServer: "Iniciar servidor",
  offlineLocal: "Sin conexión — guardado en este dispositivo.",
  pausedYourTurn: "En pausa — tu turno",
  settled: "En directo — explora aquí o pulsa Siguiente.",
  heavyPreparing:
    "Libro (291 páginas) abierto — preparando el libro extenso (2000 páginas) en segundo plano.",
  heavyReady: "Libro extenso (2000 páginas) listo.",
  openHeavyBook: "Abrir libro extenso (2000 páginas)",
  curtainCall:
    "Recorrido completado — sigue escribiendo aquí, Reinicia o abre un Espacio limpio.",
  cleanWorkspace: "Espacio limpio",
  startCleanWorkspace: "Empezar en un espacio limpio",
  startCleanWorkspaceLabel: "Ocultar Demo y Recorrido y abrir Tu escritorio",
  chapters: SHOWCASE_CHAPTERS_ES,
  captions: SHOWCASE_CAPTIONS_ES,
  controls: Object.freeze({
    trigger: "Controles",
    triggerLabel: "Controles en directo",
    themeHeading: "Tema y polaridad",
    themeLight: "Claro",
    themeDark: "Oscuro",
    paletteStudio: "Estudio",
    paletteClothbound: "Tela cosida",
    paletteNightfreq: "Frecuencia nocturna",
    allPalettes: "Los 24…",
    themeHint: "Solo para ti — los colaboradores conservan su propio tema.",
    playback: "Reproducción",
    speedSlow: "0.75×",
    speedNormal: "1×",
    speedFast: "1.5×",
    autoAdvance: "Avanzar capítulos automáticamente",
    playbackHint: "Ajusta el ritmo del recorrido en directo.",
    openSecondWindow: (name: string): string =>
      `Abrir segunda ventana como ${name}`,
    copyLink: "Copiar enlace",
    copiedLink: "Copiado",
    copySecondWindowLinkLabel: (name: string): string =>
      `Copiar enlace para abrir como ${name} en una ventana privada o en otro navegador`,
    secondWindowSessionHint:
      "Se abre en una sesión de pestaña aparte, o copia el enlace para una ventana privada u otro navegador.",
    writersQuickIdle: "Guionistas",
    writersQuickActive: (count: number): string =>
      `${fmtCount(count)} escribiendo`,
    writersNonScript:
      "Los guionistas en directo se aplican a los guiones abiertos.",
    jumpToWritersRoom: "Ir al cap. 3 Sala de guionistas",
    cleanWorkspaceHint: "Oculta Demo y Recorrido y abre Tu escritorio.",
  }),
  feedback: Object.freeze({
    offline: (hasWriters: boolean): string =>
      hasWriters
        ? "Sin conexión — los cambios siguen guardados en este dispositivo; los guionistas remotos están en pausa."
        : "Sin conexión — los cambios siguen guardados en este dispositivo.",
    slow: "Conexión lenta — la escritura sigue siendo rápida en este dispositivo mientras la sincronización va detrás.",
    online:
      "De vuelta en línea — los cambios pendientes se combinaron sin sobresaltos.",
    writersJoined: (count: number): string =>
      count === 1
        ? "1 guionista se unió a este guion — observa su cursor moverse mientras escribir sigue siendo rápido."
        : `${pluralEs(count, "guionista", "guionistas")} se unieron a este guion — observa los cursores moverse mientras escribir sigue siendo rápido.`,
    writersStopped: "Se detuvieron los guionistas de demo.",
    serverStopped:
      "Servidor detenido — nada sincronizado se pierde; sigue escribiendo en este dispositivo.",
    serverRunning:
      "Servidor en marcha — reconectando esta ventana y sincronizando los cambios pendientes.",
    secondWindow: (name: string): string =>
      `Se abrió una segunda ventana como ${name} — observa los cambios combinarse lado a lado.`,
    theme: (palette: string, polarity: string): string =>
      `Cambiado a ${palette} (${polarity}) — personal para ti; los saltos de página no se mueven.`,
    speed: (label: string): string =>
      `Ritmo del recorrido ajustado a ${label}.`,
    autoAdvance: (on: boolean): string =>
      on
        ? "Avance automático activado — los capítulos avanzan solos."
        : "Avance automático desactivado.",
    resetting:
      "Restableciendo la demo… Todos los espacios de trabajo vuelven a su estado inicial.",
  }),
  sr: Object.freeze({
    popupBlocked:
      "Ventana emergente bloqueada. Usa Abrir en una nueva pestaña.",
    serverStopped:
      "Servidor detenido. Tus ediciones siguen guardadas en este dispositivo.",
    offline: "Sin conexión. Los cambios siguen guardados en este dispositivo.",
    yourTurn: "Recorrido en pausa. El escritorio es tuyo.",
    settled: "Capítulo terminado. Explora aquí o elige Siguiente.",
    heavyPreparing:
      "Libro (291 páginas) abierto mientras el libro extenso (2000 páginas) se prepara en segundo plano.",
    heavyReady: "El libro extenso (2000 páginas) está listo para abrir.",
    curtainCall:
      "Recorrido completado. Sigue escribiendo, reinicia o abre un espacio limpio.",
  }),
  connectionToggle: Object.freeze({
    onlineLabel: "En línea — pulsa para pasar a sin conexión",
    offlineLabel: "Sin conexión — pulsa para volver en línea",
    slowLabel: "Lenta — pulsa para volver en línea",
    onlineHint: "Actualmente en línea — pulsa para pasar a sin conexión.",
    offlineHint: "Actualmente sin conexión — pulsa para volver en línea.",
    slowHint: "Conexión lenta — pulsa para volver en línea.",
  }),
  spotlight: Object.freeze({
    putCaret: "Sitúa el cursor aquí",
    typeHere: "Escribe aquí",
    toggleHere: "Cambia aquí",
    lookHere: "Mira aquí",
    clickHere: "Pulsa aquí",
    typing: (sample: string): string => `Escribiendo ${sample}…`,
    clicking: (label: string): string => `Pulsando ${label}`,
    selecting: (sample: string): string => `Seleccionando ${sample}`,
    toggling: (on: boolean): string => (on ? "Activando" : "Desactivando"),
    movingTo: (dest: string): string => `Moviendo a ${dest}`,
    editingHere: "Editando aquí",
  }),
});
