// Textos en español de Cuenta, Claves API, Escritorio, Notificaciones y Espacio de trabajo.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { fmtCount, fmtJoin, pluralEs, quotedEs } from "./helpers.ts";

export const ES_ACCOUNT: UiWordTables["account"] = Object.freeze({
  signOut: "Cerrar sesión",
  signedIn: "Sesión iniciada",
  personMenuHint: (name: string): string => `${name} — Cuenta y preferencias`,
  signOutWaitingTitle: (n: number): string =>
    n === 1
      ? "¿Cerrar sesión con 1 cambio pendiente?"
      : `¿Cerrar sesión con ${fmtCount(n)} cambios pendientes?`,
  signOutWaitingBody: (n: number): string =>
    n === 1
      ? "Se queda en este dispositivo y se sincroniza cuando vuelvas a iniciar sesión aquí."
      : "Se quedan en este dispositivo y se sincronizan cuando vuelvas a iniciar sesión aquí.",
  exportCopy: "Exportar una copia",
  exportingFiles: (n: number): string =>
    `Exportando ${pluralEs(n, "archivo", "archivos")}…`,
  exportedScripts: (titles: readonly string[]): string => {
    const quoted = titles.map(quotedEs);
    return titles.length === 1
      ? `Se exportó ${quoted[0]}.`
      : `Se exportaron ${fmtCount(titles.length)} guiones: ${fmtJoin(quoted)}.`;
  },
  exportFailed: (title: string): string =>
    `No se pudo exportar ${quotedEs(title)}. Inténtalo de nuevo.`,
  waitingMore: (n: number): string => `+${fmtCount(n)} más`,
});

export const ES_API_KEYS: UiWordTables["apiKeys"] = Object.freeze({
  intro:
    "Una clave permite que un programa lea las carpetas y guiones de este espacio de trabajo. No puede modificar nada.",
  createKey: "Crear clave",
  nameLabel: "Nombre",
  namePlaceholder: "Para qué sirve, por ejemplo Datos de líneas para el motor",
  needsNameReason: "requiere un nombre",
  createNeedsName: "Crear clave requiere un nombre.",
  shownOnce: "Copia esta clave ahora: no se volverá a mostrar.",
  newKeyLabel: (name: string): string => `Nueva clave para ${quotedEs(name)}`,
  copy: "Copiar",
  copied: "Copiado",
  pressToCopy: (mac: boolean): string =>
    mac
      ? "Pulsa ⌘C para copiar la clave seleccionada."
      : "Pulsa Ctrl+C para copiar la clave seleccionada.",
  columns: Object.freeze({
    name: "Nombre",
    created: "Creada",
    lastUsed: "Último uso",
  }),
  neverUsed: "Nunca usada",
  revokedAt: (when: string): string => `Revocada ${when}`,
  revoke: "Revocar",
  revokeWarning: (name: string): string =>
    `Los programas que usen ${quotedEs(name)} dejarán de leer este espacio de trabajo de inmediato y la clave no podrá volver a usarse.`,
  cancel: "Cancelar",
  revokeNamed: (name: string): string => `Revocar ${quotedEs(name)}`,
  revokedMessage: (name: string): string => `Se revocó ${quotedEs(name)}.`,
  couldNotCreate: "No se pudo crear la clave. Inténtalo de nuevo.",
  couldNotRevoke: (name: string): string =>
    `No se pudo revocar ${quotedEs(name)}. Inténtalo de nuevo.`,
  emptyOwner:
    "Aún no hay claves. Pon un nombre y elige Crear clave para que un programa pueda leer este espacio de trabajo.",
  emptyMember:
    "Las personas propietarias del espacio de trabajo pueden crear claves API aquí.",
});

export const ES_DESKTOP: UiWordTables["desktop"] = Object.freeze({
  handoffRefused: (title: string, reason: string): string =>
    `No se pudo sincronizar ${quotedEs(title)}: ${reason}. Se queda solo en este dispositivo.`,
  handoffReason: Object.freeze({
    forbidden: "no puedes añadir guiones a este espacio de trabajo",
    deleted: "se eliminó en el servidor",
    exists_elsewhere:
      "el servidor ya guarda un guion distinto con esa identidad",
    invalid: "Manent no pudo leer parte del guion",
    too_large: "Manent no pudo leer parte del guion",
  }),
  scriptsRow: "Guiones",
  folderRow: "Carpeta",
  channelRow: "Canal",
  fileTypesRow: "Tipos de archivo",
  fileTypesValue: ".fdx, .fountain, .ink, .docx",
  connectionGroup: "Conexión",
  connectionOnline: "En línea · Sincronizando con el servidor",
  connectionOffline: "Sin conexión · Guardado en este dispositivo",
  connectionNote:
    "Cada cambio se guarda primero en este dispositivo y se sincroniza cuando el servidor está en línea.",
  checkConnection: "Comprobar conexión",
  checkingConnection: "Comprobando…",
  copyPath: "Copiar ruta",
  copiedPath: "Copiada",
  updatesSchedule: "Comprueba al abrir Manent y cada 6 horas.",
  aboutTitle: "Acerca de Manent",
  versionRow: "Versión",
  layoutEngineRow: "Motor de maquetación",
  systemRow: "Sistema",
  systemMac: "macOS",
  systemWindows: "Windows",
  systemLinux: "Linux",
  copyVersionInfo: "Copiar detalles",
  aboutVersionInfo: (
    version: string,
    channel: string,
    engine: number,
    system: string,
  ): string =>
    `Manent ${version} (${channel}) · Motor de maquetación ${fmtCount(engine)} · ${system}`,
  windowTitlebar: "Barra de título de la ventana",
  minimizeWindow: "Minimizar ventana",
  maximizeWindow: "Maximizar ventana",
  restoreWindow: "Restaurar ventana",
  closeWindow: "Cerrar ventana",
  appMenu: "Menú",
  commandPalette: "Comandos",
  offlineBadge: "Sin conexión · Guardado en este dispositivo",
  offlineShort: "Sin conexión",
  restartToUpdate: "Reiniciar para actualizar",
  deviceVaultTitle: "Este dispositivo",
  deviceVaultBody: "Guardado en este dispositivo · sincroniza en línea",
  openDataFolder: "Abrir carpeta",
  openInBrowser: "Abrir en el navegador",
  storedSize: (bytes: number): string =>
    `${fmtCount(Math.max(1, Math.round(bytes / 1_000_000)))} MB`,
});

export const ES_NOTIFICATIONS: UiWordTables["notifications"] = Object.freeze({
  intro: (workspace: string): string =>
    `Los nuevos comentarios, respuestas y menciones en ${workspace} se envían a cada dirección activada aquí.`,
  adapters: Object.freeze({
    webhook: "Webhook",
    slack: "Slack",
    email: "Correo electrónico",
  }),
  on: "Activado",
  off: "Desactivado",
  addressLabel: "Dirección",
  addressAriaLabel: (adapter: string): string => `Dirección de ${adapter}`,
  placeholders: Object.freeze({
    webhook: "https://",
    slack: "https://hooks.slack.com/…",
    email: "nombre@ejemplo.com",
  }),
  save: "Guardar",
  saving: "Guardando…",
  remove: "Quitar",
  goesTo: (hint: string): string =>
    `Se envía a ${hint}. Para cambiarla, escribe la dirección completa otra vez.`,
  savedMessage: (adapter: string): string =>
    `Se guardó la dirección de ${adapter}. A partir de ahora solo se muestran sus últimos 4 caracteres.`,
  removedMessage: (adapter: string): string =>
    `Se quitó la dirección de ${adapter}. Ya no se envía nada a ${adapter}.`,
  emailUnavailable:
    "El correo está desactivado hasta que el servidor tenga una clave de Resend y una dirección remitente.",
  retrying: (time: string): string =>
    `No se pudo contactar con esta dirección. Nuevo intento a las ${time}.`,
  stopped:
    "No se pudo contactar con esta dirección tras 6 intentos, así que Manent dejó de reintentar. Los comentarios nuevos se seguirán intentando.",
  slackCaveat:
    "Slack está implementado según su API pública y aún no se ha verificado contra un espacio de trabajo real de Slack.",
  notWebAddress: (raw: string): string =>
    `No se pudo guardar la dirección: ${quotedEs(raw)} no es una dirección web que empiece por https:// o http://.`,
  notSlackAddress:
    "No se pudo guardar la dirección: una dirección de Slack empieza por https://hooks.slack.com/.",
  notEmailAddress: (raw: string): string =>
    `No se pudo guardar la dirección: ${quotedEs(raw)} no es una dirección de correo electrónico.`,
  couldNotSave: "No se pudo guardar la dirección. Inténtalo de nuevo.",
  memberEmpty:
    "Las personas propietarias del espacio de trabajo pueden activar Webhook, Slack o Correo electrónico aquí.",
});

export const ES_WORKSPACE: UiWordTables["workspace"] = Object.freeze({
  title: "Ajustes del espacio de trabajo",
  windowTitle: (group: string): string =>
    `Ajustes del espacio de trabajo — ${group}`,
  backToLibrary: "‹ Biblioteca",
  scope: "Reglas para todas las personas de este espacio de trabajo.",
  groups: Object.freeze({
    people: "Personas",
    notifications: "Notificaciones",
    api_keys: "Claves API",
    broadcast: "Emisión",
  }),
  nothingSetUp: "No hay nada configurado",
  needsConnection: "Cambiar estos ajustes requiere conexión.",
  ownersOnly:
    "Solo las personas propietarias pueden cambiar los ajustes del espacio de trabajo.",
  couldNotLoadCached: (group: string): string =>
    `No se pudo cargar ${group}. Se muestra lo último visto en este dispositivo.`,
  couldNotLoad: (group: string): string => `No se pudo cargar ${group}.`,
  tryAgain: "Intentar de nuevo",
  peopleScope: (workspace: string): string =>
    `Los roles aquí se aplican a todos los proyectos de ${workspace}, salvo cuando alguien recibió acceso directo a un guion.`,
  roleChanged: (person: string, workspace: string, role: string): string =>
    `El rol de ${person} en ${workspace} ahora es ${role}.`,
  yourRoleChanged: (by: string, workspace: string, role: string): string =>
    `${by} cambió tu rol en ${workspace} a ${role}.`,
  couldNotChangeRole: (person: string): string =>
    `No se pudo cambiar el rol de ${person}. Inténtalo de nuevo.`,
  needsAnOwner: (person: string, workspace: string): string =>
    `No se pudo cambiar el rol de ${person}: ${workspace} necesita una persona propietaria. Nombra antes a otra persona como propietaria.`,
  canAlso: "También puede",
  canAlsoSendToPrompter: "Enviar al teleprónter",
  canAlsoEditRundowns: "Editar escaletas",
  canAlsoIssueAndLock: "Emitir revisiones y bloquear números de página",
  canAlsoDelete: "Eliminar",
  canAlsoPhraseSendToPrompter: "enviar al teleprónter",
  canAlsoPhraseEditRundowns: "editar escaletas",
  canAlsoPhraseIssueAndLockGrant:
    "emitir revisiones y bloquear números de página",
  canAlsoPhraseIssueAndLockRevoke:
    "emitir revisiones o bloquear números de página",
  canAlsoPhraseDelete: "eliminar",
  canAlsoGroupLabel: (name: string): string => `Qué más puede hacer ${name}`,
  canAlsoReadOnly:
    "Solo la persona propietaria del proyecto y quienes pueden emitir revisiones cambian esto.",
  canAlsoGranted: (person: string, phrase: string, project: string): string =>
    `${person} también puede ${phrase} en ${project}.`,
  canAlsoRevoked: (person: string, phrase: string, project: string): string =>
    `${person} ya no puede ${phrase} en ${project}.`,
  canAlsoRefused: (person: string): string =>
    `No se pudo cambiar qué más puede hacer ${person}. Inténtalo de nuevo.`,
  canNoLongerIssue: (revision: string, project: string): string =>
    `No se pudo emitir ${revision}: ya no puedes emitir revisiones en ${project}.`,
  canNoLongerDelete: (title: string, project: string): string =>
    `No se pudo mover ${quotedEs(title)} a la Papelera: ya no puedes eliminar en ${project}.`,
  undo: "Deshacer",
});
