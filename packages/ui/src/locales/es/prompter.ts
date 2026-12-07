// Textos en español del teleprónter, control remoto, archivos de teleprónter, ventana y MOS.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { fmtCount, pluralEs } from "./helpers.ts";

export const ES_PROMPTER: UiWordTables["prompter"] = Object.freeze({
  send: "Enviar",
  sendRowLabel: (title: string): string => `Enviar al teleprónter, ${title}`,
  sendToPrompter: "Enviar al teleprónter",
  sendPrevious: "Enviar anterior",
  tryAgain: "Intentar de nuevo",
  waitingChanges: (count: number): string =>
    `Enviar al teleprónter requiere sincronizar primero ${count === 1 ? "el cambio pendiente" : `los ${fmtCount(count)} cambios pendientes`} de este dispositivo.`,
  onPrompter: "En el teleprónter",
  changed: "Modificada — no está en el teleprónter",
  offline: "Sin conexión — no se envía",
  noScript: "—",
  sent: (title: string, time: string): string =>
    `${title} en el teleprónter a las ${time}`,
  sentPrevious: (title: string, time: string, firstSentTime: string): string =>
    `${title} en el teleprónter a las ${time}, tal como se envió a las ${firstSentTime}`,
  refusedForbidden: (title: string): string =>
    `No se pudo enviar ${title} al teleprónter: tu acceso a esta escaleta ya no incluye enviar al teleprónter. Consulta con su propietario.`,
  refusedNotInRundown: (title: string): string =>
    `No se pudo enviar ${title} al teleprónter: su fila ya no está en esta escaleta.`,
  refusedNoScript: (title: string): string =>
    `No se pudo enviar ${title} al teleprónter: su fila no tiene guion.`,
  refusedNoPrevious: (title: string): string =>
    `No se pudo enviar la versión anterior de ${title}: no se había enviado nada antes.`,
  refusedDeleted: (title: string): string =>
    `No se pudo enviar ${title} al teleprónter: la escaleta fue eliminada.`,
  refusedOffline: (title: string): string =>
    `No se pudo enviar ${title} al teleprónter: este dispositivo está sin conexión. Envíalo de nuevo al recuperar la conexión.`,
  refusedOther: (title: string): string =>
    `No se pudo enviar ${title} al teleprónter.`,
});

export const ES_PROMPTER_CONTROL: UiWordTables["prompterControl"] =
  Object.freeze({
    takeControl: "Tomar control",
    takingControl: "Tomando control…",
    stopControlling: "Dejar de controlar",
    takeOver: "Asumir el control",
    controlPrompter: "Controlar teleprónter",
    prompterReady: "Teleprónter listo",
    controlsPrompter: (name: string): string =>
      `${name} controla el teleprónter`,
    alreadyControlsPrompter: (name: string): string =>
      `${name} ya controla el teleprónter.`,
    play: "Reproducir",
    pause: "Pausar",
    scrollRate: "Velocidad de desplazamiento",
    slow: "Lento",
    normal: "Normal",
    fast: "Rápido",
    backLine: "Retroceder una línea",
    forwardLine: "Avanzar una línea",
    jumpHere: "Llevar el teleprónter aquí",
    jumpHereUnavailable:
      "Llevar el teleprónter aquí — esta fila no tiene nada en el teleprónter",
    follow: "Seguir",
    freeScroll: "Desplazamiento libre",
    feedLostPaused: (time: string): string =>
      `Señal perdida a las ${time} — desplazamiento en pausa`,
    offlinePaused: "Sin conexión — desplazamiento en pausa",
    linesPerSecond: (n: number): string => `${n} l/s`,
    playingAt: (n: number): string => `En marcha · ${n} l/s`,
    paused: "En pausa",
    decreaseSpeed: "Reducir velocidad",
    increaseSpeed: "Aumentar velocidad",
    onAirPlaying: "Desplazando",
  });

export const ES_PROMPTER_FILES: UiWordTables["prompterFiles"] = Object.freeze({
  command: "Archivos de teleprónter…",
  title: (title: string): string =>
    `¿Escribir archivos de teleprónter para ${title}?`,
  body: "Manent escribe una lista con las filas de esta escaleta y un archivo de texto por cada noticia enviada al teleprónter, y vuelve a escribir cada archivo cada vez que se envía su noticia. Los demás archivos del lugar no se tocan. Se detiene cuando eliges Detener o cierras Manent.",
  encodingLabel: "Codificación",
  utf8: "UTF-8",
  windows1252: "Windows-1252",
  windows1252Help:
    "Para programas de teleprónter que no leen UTF-8. Cualquier carácter fuera de Windows-1252 se escribe como ?.",
  utf8Bom: "UTF-8 con BOM",
  utf8BomHelp:
    "Para programas de teleprónter en Windows que requieren BOM para leer árabe y otras escrituras de derecha a izquierda como UTF-8.",
  windows1256: "Windows-1256",
  windows1256Help:
    "Para programas antiguos de teleprónter en árabe que no leen UTF-8. Cualquier carácter fuera de Windows-1256 se escribe como ?.",
  placeLabel: "Escribir en",
  choose: "Elegir…",
  chooseLabel: "Elegir dónde escribir los archivos de teleprónter",
  action: "Escribir archivos de teleprónter",
  writingAction: "Escribiendo archivos de teleprónter…",
  emptyPlaceReason: "requiere una ubicación donde escribir",
  refusedBusy:
    "No se pudieron escribir los archivos de teleprónter: esta aplicación ya los escribe para otra escaleta. Detén esa primero desde su barra de estado.",
  refusedUnreachable:
    "No se pudieron escribir los archivos de teleprónter: esta aplicación no está sincronizando con el servidor. Inicia sesión para sincronizar e inténtalo de nuevo.",
  refusedOther:
    "No se pudieron escribir los archivos de teleprónter. Inténtalo de nuevo.",
  stoppedMessage: (path: string): string =>
    `Se detuvo la escritura de archivos de teleprónter. Los archivos permanecen en ${path}.`,
  replacedMessage: (count: number, encodingLabel: string): string =>
    count === 1
      ? `Se escribió 1 carácter como ? porque ${encodingLabel} no lo admite.`
      : `Se escribieron ${fmtCount(count)} caracteres como ? porque ${encodingLabel} no los admite.`,
  unwritableMessage: (path: string): string =>
    `Se detuvo la escritura de archivos de teleprónter: Manent no pudo escribir en ${path}.`,
});

export const ES_PROMPTER_WINDOW: UiWordTables["prompterWindow"] = Object.freeze(
  {
    live: "En directo",
    feedLost: (time: string): string =>
      `Señal perdida a las ${time} — mostrando lo último recibido`,
    feedLostNothing: "Señal perdida — aún no se ha recibido nada",
    nothingSent: "Aún no se ha enviado nada",
    nothingSentDetail:
      "Envía una noticia desde la escaleta para mostrarla aquí.",
    backToRundown: "Volver a la escaleta",
    prompterLive: "Presentar en el teleprónter · En directo",
    prompterControlling: "Presentar en el teleprónter · Controlando",
    prompterChanged: (n: number): string =>
      `Presentar en el teleprónter · ${pluralEs(n, "modificada", "modificadas")}`,
    prompterWithStatus: (status: string): string =>
      `Presentar en el teleprónter · ${status}`,
    linkRefused: "Enlace rechazado",
    linkRefusedDetail:
      "Este enlace de teleprónter requiere acceso a la escaleta. Pide a su propietario que la comparta contigo.",
    opening: "Abriendo…",
    textSize: "Tamaño del texto",
    textSizeValue: (px: number): string => `${px} px`,
    smallerText: "Texto más pequeño",
    largerText: "Texto más grande",
    dark: "Oscuro",
    mirror: "Espejo",
    smallerUnavailable: "Texto más pequeño — no disponible a 32 px",
    largerUnavailable: "Texto más grande — no disponible a 80 px",
    barLabel: "Ventana del teleprónter",
    readingAreaLabel: "Texto del teleprónter",
    windowTitle: (show: string, date: string): string =>
      `Teleprónter · ${show} · ${date}`,
    windowTitleSingle: (title: string): string => `Teleprónter · ${title}`,
    popupBlocked:
      "No se pudo abrir la ventana del teleprónter: el navegador la bloqueó. Permite las ventanas emergentes para Manent e inténtalo de nuevo.",
  },
);

export const ES_BROADCAST_MOS: UiWordTables["broadcastMos"] = Object.freeze({
  group: "Emisión",
  title: "Teleprónter externo (MOS)",
  description:
    "Envía las escaletas de Programa y Noticias a un teleprónter externo mediante MOS.",
  systemLabel: "Sistema de teleprónter",
  autoscript: "Autoscript WinPlus-IP",
  mosStandard: "MOS 2.8.5",
  addressLabel: "Dirección del teleprónter",
  addressHint:
    "Dirección IP o nombre en tu red de estudio. Los puertos 10540 y 10541 se usan automáticamente.",
  save: "Guardar",
  saving: "Guardando…",
  check: "Comprobar teleprónter",
  checking: "Comprobando…",
  remove: "Quitar",
  removeConfirmTitle: "¿Quitar la configuración del teleprónter?",
  cancel: "Cancelar",
  advancedToggle: "Detalles avanzados del estudio",
  lowerPortLabel: "Puerto inferior",
  upperPortLabel: "Puerto superior",
  ncsIdLabel: "ID de NCS",
  mosIdLabel: "ID de MOS",
  allowedNetworksLabel: "Redes de estudio permitidas",
  allowedNetworksHint:
    "Las redes privadas de estudio están permitidas de forma predeterminada.",
  statusLive: "En directo",
  statusWaiting: "Esperando al teleprónter",
  statusLost: "Señal perdida",
  statusOff: "Desactivado",
  statusOn: "Activado",
  rundownHeading: "Teleprónter de emisión",
  rundownToggle: "Enviar esta escaleta por MOS",
  airWindowNote:
    "Respeta la ventana de emisión: el texto del teleprónter solo se envía cuando lo envías.",
  notSetUp: "Ningún teleprónter externo configurado",
  unreachable:
    "No se pudo conectar con el teleprónter. Comprueba la dirección y que esté en esta red de estudio.",
  outsideStudioNetwork: (host: string): string =>
    `${host} está fuera de la red de estudio. Usa una dirección privada del estudio o añade su red en Detalles avanzados del estudio.`,
  couldNotLoad: "No se pudo cargar Emisión.",
  couldNotLoadCached:
    "No se pudo cargar Emisión. Se muestra lo último que vio este dispositivo.",
  needsConnection: "Cambiar esto requiere conexión.",
  nothingSetUp: "No hay nada configurado",
  tryAgain: "Intentar de nuevo",
});
