// Textos en español de la sala, registro de sala, ventana de sala, compartir y pantalla de envío.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import type { RoomLogTagWord } from "../../words/room-log.ts";
import { fmtCount, fmtJoin, pluralEs, quotedEs } from "./helpers.ts";

type ShareRole = "edit" | "comment" | "view";

const DOES_ES: Readonly<Record<ShareRole, string>> = Object.freeze({
  edit: "editar",
  comment: "comentar",
  view: "leer",
});

const ASK_SENDER_ES = "Pide un enlace nuevo a quien te lo envió.";

export const ES_ROOM: UiWordTables["room"] = Object.freeze({
  stoppedFollowing: (name: string): string => `Dejaste de seguir a ${name}.`,
  followedLeft: (name: string): string =>
    `Dejaste de seguir a ${name}, que ya no está en este guion.`,
  takeKeysAction: "Tomar el control",
  takeKeysLost: (name: string): string =>
    `No se pudo tomar el control. ${name} lo tomó primero.`,
  driverTookKeys: (name: string): string =>
    `${name} tomó el control. La ventana de sala ahora sigue a ${name}.`,
  driverStoppedPresenting: (name: string): string =>
    `${name} dejó de presentar.`,
  pitchAction: "Proponer",
  pitchFieldLabel: "Proponer una línea",
  pitchFieldPlaceholder:
    "Escribe otra forma de decir esta línea. Intro la propone.",
  pitchNeedsSpeech: (name: string): string =>
    `requiere el cursor de ${name} en una intervención`,
  noDriverHint:
    "Elige Tomar el control en el guion para que esta ventana te siga.",
});

export const ES_ROOM_LOG_TAG: UiWordTables["roomLogTag"] = Object.freeze({
  landed: "acierto",
  showrunner: "showrunner",
  joke: "chiste",
  future: "futuro",
});

export const ES_ROOM_LOG: UiWordTables["roomLog"] = Object.freeze({
  entry: "Registro de sala",
  title: (episodeTitle: string): string => `${episodeTitle} · Registro de sala`,
  empty:
    "Anota lo que se dice en la sala. Empieza una línea con /landed, /showrunner, /joke o /future para etiquetarla.",
  tagsGroup: "Etiquetas",
  tagButton: (tag: RoomLogTagWord): string =>
    `Etiqueta: ${ES_ROOM_LOG_TAG[tag]}`,
  tags: ES_ROOM_LOG_TAG,
  linkCommand: "Vincular a golpe dramático o escena",
  unlinkCommand: "Quitar vínculo",
  sceneMarker: (sceneNumber: string): string => `Esc. ${sceneNumber}`,
  linkedScene: (sceneNumber: string): string =>
    `Vinculado a la escena ${sceneNumber}`,
  linkedBeat: (beatText: string): string =>
    `Vinculado al golpe dramático ${quotedEs(beatText)}`,
  tagged: (tags: readonly string[]): string => `Etiquetado: ${fmtJoin(tags)}`,
  needsLine: "requiere el cursor en una línea",
});

export const ES_PRESENT: UiWordTables["present"] = Object.freeze({
  roomWindowTitle: (title: string): string => `Ventana de sala — ${title}`,
  backToScript: "Volver al guion",
  backToBook: "Volver al libro",
  outline: "Esquema",
  minimapLabel: "Esquema del guion",
  toggleOutline: "Mostrar esquema del guion",
  pinOutline: "Mantener abierto el esquema",
  filterScenes: "Filtrar escenas",
  filterPlaceholder: "Ir a escena…",
  noMatchingScenes: "Ninguna escena coincide",
  sceneCount: (n: number): string => pluralEs(n, "escena", "escenas"),
  following: (name: string): string => `Siguiendo a ${name}`,
  roomView: "Ventana de sala",
  jumpTo: (label: string): string => `Ir a ${label}`,
  progressPercent: (pct: number): string => `${fmtCount(pct)}\u00A0%`,
  sceneProgress: (current: number, total: number): string =>
    `Escena ${fmtCount(current)} de ${fmtCount(total)}`,
  chapterProgress: (current: number, total: number): string =>
    `Capítulo ${fmtCount(current)} de ${fmtCount(total)}`,
  previousScene: "Escena anterior",
  nextScene: "Escena siguiente",
  previousChapter: "Capítulo anterior",
  nextChapter: "Capítulo siguiente",
});

export const ES_SHARING: UiWordTables["sharing"] = Object.freeze({
  close: "Cerrar",
  sendDraft: "Enviar un borrador para leer…",
  sendDifference:
    "Quienes están aquí ven el guion a medida que cambia; quienes leen un borrador ven una única versión y nada posterior.",
  signIn: "Inicia sesión para compartir.",
  needsConnection: "Compartir requiere conexión.",
  sendDraftNeedsConnection: "Enviar borrador requiere conexión.",
  roles: Object.freeze({
    owner: "Propietario",
    edit: "Puede editar",
    comment: "Puede comentar",
    view: "Puede ver",
  }),
  presetGroups: Object.freeze({
    room: "Sala",
    producers: "Producción",
    readers: "Lectores",
    guests: "Invitados",
  }),
  copyLink: "Copiar enlace",
  copiedButton: "Copiado",
  clipboardRefused: "No se pudo copiar el enlace. Inténtalo de nuevo.",
  loadingAccess: "Abriendo…",
  unavailable: "No se pudo cargar quién tiene acceso.",
  tryAgain: "Intentar de nuevo",
  peopleGroup: "Personas",
  groupsGroup: "Grupos",
  everyoneAdded:
    "Todas las personas de este espacio de trabajo ya tienen acceso.",
  peopleListLabel: "Personas con acceso",
  linkActiveSummary: (role: string, expiry: string): string =>
    `${role} · ${expiry}`,
  summary: (count: number, link: boolean): string => {
    if (count > 1)
      return link
        ? `${fmtCount(count)} personas y cualquiera con el enlace pueden abrir este guion`
        : `${fmtCount(count)} personas pueden abrir este guion`;
    return link
      ? "Tú y cualquiera con el enlace pueden abrir este guion"
      : "Solo tú puedes abrir este guion";
  },
  lastActive: (when: string): string => `Última actividad: ${when}`,
  fromGroup: (group: string): string => `Del grupo ${group}`,
  remove: "Quitar",
  removeName: (name: string): string => `Quitar a ${name}`,
  addPlaceholder: "Añadir una persona o un grupo",
  chooseRole: "Elegir rol",
  add: "Añadir",
  needsRole: "requiere un rol",
  groupRow: (group: string, role: string, count: number): string =>
    `${group} · ${role} · ${pluralEs(count, "persona", "personas")}`,
  link: "Enlace",
  anyoneWithTheLink: "Cualquiera con el enlace",
  expires: "Caduca",
  expiryChoices: Object.freeze(["Nunca", "1 día", "7 días", "30 días"]),
  expiresOn: (date: string): string => `Caduca el ${date}`,
  neverExpires: "No caduca nunca",
  turnOffLink: "Desactivar enlace",
  copied: (role: ShareRole, title: string, until: string | null): string =>
    `Enlace copiado: quien lo abra podrá ${DOES_ES[role]} ${quotedEs(title)}${until === null ? "" : ` hasta el ${until}`}.`,
  turnedOff: (title: string): string =>
    `Se desactivó el enlace. Ya no abre ${quotedEs(title)}.`,
  ownerOnly: "Solo la persona propietaria puede cambiar quién tiene acceso.",
  roleRefused: (name: string): string =>
    `No se pudo cambiar el rol de ${name}. Inténtalo de nuevo.`,
  removeRefused: (name: string): string =>
    `No se pudo quitar a ${name}. Inténtalo de nuevo.`,
  addRefused: (name: string): string =>
    `No se pudo añadir a ${name}. Inténtalo de nuevo.`,
  notMember: (name: string): string =>
    `No se pudo añadir a ${name} porque no pertenece a este espacio de trabajo.`,
  linkRefused: "No se pudo activar el enlace. Inténtalo de nuevo.",
  removed: (name: string, title: string): string =>
    `Se quitó a ${name} de ${quotedEs(title)}.`,
  removedGroup: (group: string, title: string): string =>
    `Se quitó el grupo ${group} de ${quotedEs(title)}.`,
  undo: "Deshacer",
  joined: (role: ShareRole, title: string): string =>
    `Ahora puedes ${DOES_ES[role]} ${quotedEs(title)}.`,
  linkExpired: `Este enlace ha caducado. ${ASK_SENDER_ES}`,
  linkRevoked: `Este enlace ya no funciona. ${ASK_SENDER_ES}`,
});

export const ES_SEND: UiWordTables["send"] = Object.freeze({
  checks: "Revisiones",
  name: "Nombre",
  what: "Qué",
  as: "Como",
  to: "Para",
  colour: "Color",
  memo: "Nota de envío",
  credits: "Portada",
  includeCredits: "Incluir",
  omitCredits: "Omitir",
  originalCredits: "Original",
  keepOriginal:
    "El archivo conserva la portada original, incluidos los detalles que no se ven aquí.",
  omitPdf:
    "Sin portada, encabezado ni pie de página. Revisa los nombres del guion.",
  omitSource:
    "Sin portada, notas ni otros detalles del archivo. Revisa los nombres del guion.",
  includePage: "El archivo incluye la portada que se muestra aquí.",
  withoutCredits: "Guion",
  pagesRegion: "Las páginas tal como saldrán",
  back: (place: string): string => `‹ ${place}`,
  unavailableTitle: "Esto no está disponible",
  issueNeedsLock: "Bloquea los números de página antes de emitir revisiones.",
  issueNoPermission:
    "Solo alguien con permiso para emitir revisiones puede abrir esto.",
  recallClosed:
    "Ahora mismo no hay ninguna revisión emitida abierta para retirar.",
  recallNoPermission:
    "Solo alguien con permiso para emitir revisiones puede retirar una revisión.",
  formUnavailable: "Esto no está disponible para este guion.",
  backToScript: "Volver al guion",
});
