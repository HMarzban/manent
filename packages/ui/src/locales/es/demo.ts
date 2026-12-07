// Textos en español de la barra de demostración, controles en directo y panel del recorrido.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { fmtCount, pluralEs } from "./helpers.ts";
import { ES_LIBRARY } from "./library.ts";

export const ES_DEMO: UiWordTables["demo"] = Object.freeze({
  demo: "Demo",
  person: (name: string): string => `Persona: ${name}`,
  connection: "Conexión",
  online: "En línea",
  offline: "Sin conexión",
  slow: "Lenta",
  addWriters: "Añadir guionistas",
  writersChoice: "Guionistas escribiendo en otras escenas",
  writersHereChoice: "Guionistas escribiendo en esta escena",
  writersOtherScenes: "Otras escenas",
  writersThisScene: "Esta escena",
  writersWhereLabel: "Dónde escriben los guionistas",
  stopWriters: "Detener guionistas",
  writersTyping: (n: number): string =>
    n === 1
      ? "1 guionista escribiendo"
      : `${fmtCount(n)} guionistas escribiendo`,
  writersShort: (count: number, asked: number): string =>
    `${fmtCount(count)} de ${fmtCount(asked)} guionistas escribiendo — cada persona necesita su propia escena`,
  needsScript: "requiere un guion abierto",
  needsConnection: "requiere conexión",
  needsServer: "requiere el servidor en marcha",
  needsEdit: "requiere permiso de edición",
  needsSyncedScript: "requiere un guion sincronizado",
  stopServer: "Detener el servidor",
  startServer: "Iniciar el servidor",
  serverStopped: "Servidor detenido. Inícialo antes de recargar esta pestaña.",
  serverStarting: "Iniciando el servidor…",
  serverFailed: "No se pudo iniciar el servidor. Revisa la terminal.",
  demoUnreachable: "La demo no está en marcha. Ejecuta make demo de nuevo.",
  stopServerHint:
    "Detiene el servidor al instante. Nada sincronizado se pierde y cada ventana se reconecta sola.",
  timings: "Tiempos",
  timingsHint:
    "Tiempos de escritura, paginación y sincronización de esta ventana, medidos en directo.",
  timingRows: [
    "De la tecla al fotograma",
    "Tiempo de paginación",
    "Ida y vuelta de sincronización",
    "Tamaño del documento",
  ],
  stats: (p50: number, p95: number, n: number): string =>
    `p50 ${p50.toFixed(1)} ms · p95 ${p95.toFixed(1)} ms · ${pluralEs(n, "muestra", "muestras")}`,
  bytes: (kb: number): string =>
    `${kb < 10 ? kb.toFixed(1) : fmtCount(Math.round(kb))} KB`,
  nothingMeasured: "—",
  reset: "Restablecer",
  resetHint:
    "Todos los espacios de trabajo vuelven a su estado inicial para todas las personas que usan esta demo.",
  resetTitle: "¿Restablecer la demo?",
  resetAction: "Restablecer la demo",
  resetting: "Restableciendo la demo…",
  resettingBody:
    "Todos los espacios de trabajo vuelven a su estado inicial. Esta pestaña se recargará cuando la demo esté lista.",
  resetBody:
    "Todos los espacios de trabajo vuelven a su estado inicial para todas las personas que usan esta demo. Los cambios hechos desde entonces no se conservan. Cada navegador y la aplicación de escritorio limpian sus copias al reconectarse.",
  seedingFailed:
    "No se pudo preparar. Restablece la demo para intentarlo de nuevo.",
  chooseStageHint:
    "Elige una persona para empezar — abre una segunda pestaña en cualquier momento para ver los cambios combinarse en directo.",
  chooseStageHintDesktop:
    "Elige una persona para empezar — funciona sin conexión en este dispositivo y se sincroniza al volver en línea.",
  proofLab: "Controles de demo",
  proofLabSubtitle: "Cada control agrupado según su alcance.",
  scopeWindow: "01 · Esta ventana",
  scopeWindowHint: "Solo esta pestaña",
  scopeScript: "02 · Este guion",
  scopeScriptHint: "Solo este guion",
  scopeAll: "03 · Todas las ventanas",
  scopeAllHint: "Compartido",
  switchDesk: "Cambiar de persona",
  allPeople: "Todas las personas de la demo…",
  openSecondWindowHint:
    "Ve los cursores en directo y los cambios combinarse lado a lado.",
  popupBlocked:
    "Permite las ventanas emergentes para abrir una segunda ventana, o abre una nueva pestaña.",
  live: "En directo",
  localLabel: "en este dispositivo",
  reconnect: "Volver en línea",
  backToNormal: "Normal",
  connectionHeading: "Conexión de esta ventana",
  offlineBanner:
    "Sin conexión — los cambios siguen guardados en este dispositivo",
  slowBanner:
    "Conexión lenta — la escritura sigue siendo rápida en este dispositivo",
  speedHeading: "Tiempos en directo",
  speedBudget: "Límite de fotograma: 16.6 ms",
  speedNote:
    "La escritura y la paginación se ejecutan en este dispositivo — nunca necesitan el servidor ni conexión.",
  pausedOffline: "En pausa sin conexión",
  pausedServer: "En pausa con el servidor detenido",
  openScriptPrompt: "Abre un guion",
  hideDemoBar: "Ocultar barra de demo",
  showDemoBar: "Mostrar barra de demo",
  writersRefused: "No se pudo cambiar los guionistas de demo en este momento.",
  serverRefused: "No se pudo conectar con la demo en este momento.",
  resetRefused: "No se pudo conectar con la demo para restablecerla.",
  resettingAction: "Restableciendo…",
  allWindowsNote:
    "Se aplica a todas las ventanas abiertas y a la aplicación de escritorio.",
  serverLive: "Servidor en marcha",
  serverPaused: "Servidor detenido",
  stop: "Detener",
  msShort: (ms: number): string => `${ms.toFixed(1)} ms`,
  trackProgress: (done: number, total: number): string =>
    `${fmtCount(done)} de ${fmtCount(total)} verificados`,
  trackOverviewTitle: "Destacados",
  trackOverviewBody:
    "Páginas tal como se imprimen, guionistas en directo, vistas de sala, escritura sin conexión, números de página bloqueados y escaletas en directo.",
  trackScreenwriterTitle: "Escritura y exportación",
  trackScreenwriterBody:
    "Páginas tal como se imprimen, esquemas, cambio de nombre de personaje y exportación a PDF.",
  trackShowrunnerTitle: "Showrunner y sala",
  trackShowrunnerBody:
    "El Tablero, cursores en directo, comentarios y ventana de Sala.",
  trackCoordinatorTitle: "Producción y bloqueos",
  trackCoordinatorBody:
    "Bloquear números de página, editar una página bloqueada, emitir páginas Azules y exportar separatas.",
  trackBroadcastTitle: "Emisión y noticias",
  trackBroadcastBody:
    "Tiempos del programa en directo, pantalla de teleprónter, envío de noticias y control del teleprónter.",
  trackGameTitle: "Videojuegos e Ink",
  trackGameBody:
    "Elementos de guion de juego, líneas de juego y una historia de Ink en directo junto a tu guion.",
  trackResilienceTitle: "Sin conexión y guiones extensos",
  trackResilienceBody:
    "Revisión sin conexión, detenciones del servidor, veinte guionistas y un libro extenso.",
  openInNewTab: "Abrir en una nueva pestaña",
  continueTrack: (title: string): string => `Siguiente en ${title}`,
});

export const ES_TOUR: UiWordTables["tour"] = Object.freeze({
  setItUp: "Prepararlo",
  setItUpAgain: "Prepararlo de nuevo",
  whatToCheck: "Qué comprobar",
  nowPerson: (name: string): string =>
    `Esta pestaña ahora es ${name}, la persona asignada a esta parte del Recorrido.`,
  setupFailed: "No se pudo preparar esto.",
  setupUnreachable:
    "No se pudo conectar con Manent. Inicia el servidor y vuelve a prepararlo.",
  setupUsed:
    "Esto ya se ha hecho en esta demo. Restablece la demo para hacerlo de nuevo.",
  setupPopupBlocked:
    "El navegador bloqueó la segunda ventana. Permite las ventanas emergentes para esta dirección y vuelve a prepararlo.",
  setupSeeding: (workspace: string, done: number, total: number): string =>
    `${ES_LIBRARY.gettingReady(workspace, done, total)} Se abrirá en cuanto esté listo.`,
  setupSeedingFailed: (workspace: string): string =>
    `No se pudo preparar ${workspace}. Restablece la demo para intentarlo de nuevo.`,
  desktopOnly:
    "Esta parte requiere la aplicación de escritorio. Ejecuta make desktop y abre allí el Recorrido.",
  progressLabel: "Progreso del recorrido",
  progress: (ticked: number, total: number): string =>
    total > 0 && ticked === total
      ? `Los ${fmtCount(total)} marcados`
      : `${fmtCount(ticked)} de ${fmtCount(total)} marcados`,
  filterLabel: "Mostrar",
  filterAll: "Todo",
  filterHighlights: "Destacados",
  filterRemaining: "Pendientes",
  inProgress: "En curso",
  continueAction: "Continuar",
  allParts: "Todas las partes",
  previous: "Anterior",
  next: "Siguiente",
  markTicked: "Marcar como listo",
  markTickedAndNext: "Marcar y seguir",
  ticked: "Listo",
  windows: (count: number): string => pluralEs(count, "ventana", "ventanas"),
  desktopApp: "Aplicación de escritorio",
  ofSteps: (at: number, total: number): string =>
    `${fmtCount(at)} de ${fmtCount(total)}`,
  tabBecomes: (name: string): string => `Esta pestaña pasa a ser ${name}`,
  opensWindow: (name: string): string => `Abre a ${name} en otra ventana`,
  tabAndWindow: (name: string, other: string): string =>
    `Esta pestaña pasa a ser ${name}, y ${other} se abre en otra ventana`,
  inWindow: (name: string): string => `En la ventana de ${name}`,
  openTour: "Abrir recorrido",
  closeFloating: "Cerrar",
  allTickedTitle: "No queda nada pendiente",
  allTickedBody: "Has marcado todas las partes del Recorrido.",
  showAll: "Mostrar todo",
});
