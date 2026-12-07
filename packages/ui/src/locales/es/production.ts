// Textos en español de producción, bloqueo de páginas, colores de revisión, separatas y archivo de proyecto.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { fmtCount, fmtJoin, pluralEs } from "./helpers.ts";

const peopleEs = (n: number): string => pluralEs(n, "persona", "personas");
const correctedEs = (name: string): string => `${name} (corregida)`;

const waitingReasonEs = (n: number): string =>
  `requiere sincronizar primero ${n === 1 ? "1 cambio pendiente" : `${fmtCount(n)} cambios pendientes`} de este dispositivo`;

export const ES_PRODUCTION: UiWordTables["production"] = Object.freeze({
  lockTitle: "Bloquear para producción",
  lockButton: "Bloquear para producción",
  unlockedHint:
    "Bloquea los números de página para iniciar revisiones y emitir páginas modificadas.",
  lockBody: (script: string, next: string): string =>
    `Los números de página y de escena dejan de moverse para todas las personas en ${script}. El texto sigue siendo editable y los cambios a partir de ahora se marcan como revisiones, empezando por ${next}.`,
  lockDefaults: (numbering: string, order: string): string =>
    `Números de escena ${numbering} · ${order}`,
  locked: (next: string): string =>
    `Los números de página y de escena están bloqueados. Los cambios ahora se marcan en ${next}.`,
  change: "Cambiar",
  numberingChoices: Object.freeze({ suffix: "12A", prefix: "A12" }),
  lockTooltip: (next: string): string =>
    `Los números de página están bloqueados. Puedes seguir editando; el texto extra pasa a ${next}.`,
  lockMarkerName: "Número de página bloqueado",
  pagesTab: "Páginas",
  omittedMessage: (scene: string): string =>
    `Escena ${scene} omitida. Su número se mantiene, marcado como OMITIDA.`,
  broughtBack: (scene: string): string =>
    `La escena ${scene} volvió y quedó marcada como revisada.`,
  bringBackScene: "Recuperar escena",
  unlockTitle: "¿Desbloquear números de página?",
  unlockButton: "Desbloquear números de página",
  unlockBody: (script: string): string =>
    `Los números de página volverán a moverse a medida que cambie ${script}, para todas las personas. Se mantienen los números de escena, las revisiones y el diseño fijado. El guion tal como está ahora se guarda como el borrador «Antes de desbloquear».`,
  endTitle: "¿Finalizar producción?",
  endButton: "Finalizar producción",
  endBody: (active: string, script: string): string =>
    `Los números de página y escena dejan de estar bloqueados y ${active} termina sin emitirse, para todas las personas en ${script}. Los ajustes del guion vuelven a poderse cambiar. El guion actual se guarda como el borrador «Antes de finalizar producción».`,
  changeLayoutTitle: (what: string): string => `¿Cambiar ${what}?`,
  changeLayoutButton: (what: string): string => `Cambiar ${what}`,
  changeLayoutBody: (gain: number, short: number, active: string): string => {
    const parts = [
      gain === 0
        ? null
        : gain === 1
          ? "1 página añade páginas A"
          : `${fmtCount(gain)} páginas añaden páginas A`,
      short === 0
        ? null
        : short === 1
          ? "1 página termina antes"
          : `${fmtCount(short)} páginas terminan antes`,
    ].filter((part) => part !== null);
    const stays = `Los números de página y escena siguen bloqueados y cada página afectada queda marcada en ${active}.`;
    return parts.length === 0 ? stays : `${parts.join(" y ")}. ${stays}`;
  },
  tintInFile: "Colorear páginas revisadas en el archivo",
  issueTitle: (name: string): string => `Emitir ${name}`,
  recallTitle: (name: string): string => `Retirar ${name}`,
  lastIssued: (nameCaps: string, when: string): string =>
    `última emisión: ${nameCaps}, ${when}`,
  checkNumbersUnchanged: "Números de escena sin cambios",
  checkPagesIntact: "Números de página bloqueados intactos",
  checkNumbersChanged: (scenes: string): string =>
    `Números de escena modificados: ${scenes}`,
  checkPagesChanged: (pages: string): string =>
    `Números de página bloqueados modificados: ${pages}`,
  checkOverflow: (page: string, next: string): string =>
    `p. ${page} desborda → crea ${next}`,
  checkFragments: (first: string, last: string): string =>
    `pp. ${first}–${last} son fragmentos → ¿consolidar en ${first}?`,
  checkOmitted: (scenes: readonly string[]): string =>
    `Omitidas: ${scenes.length === 1 ? "escena" : "escenas"} ${fmtJoin(scenes)}`,
  checkEmpty: (page: string): string =>
    `p. ${page} quedó vacía → se imprime como página omitida`,
  seePage: "Ver página",
  consolidate: "Consolidar",
  changedPages: (n: number, scenes: number, added: string): string =>
    `Páginas modificadas (${fmtCount(n)}) · ${pluralEs(scenes, "escena", "escenas")}${added === "" ? "" : ` · añadidas ${added}`}`,
  nothingSince: (name: string): string => `Nada ha cambiado desde ${name}.`,
  fullDraft: (name: string): string => `Borrador completo (${name})`,
  pdfMarked: "PDF con asteriscos",
  pdfClean: "PDF limpio",
  people: peopleEs,
  colourLine: (nameCaps: string, order: string): string =>
    `${nameCaps}      orden: ${order}`,
  startsNext: (name: string, next: string): string =>
    `Emitir ${name} inicia ${next}: los cambios posteriores serán ${next}.`,
  edit: "Editar",
  packet: (pages: number, name: string): string =>
    `PAQUETE · nota + ${pluralEs(pages, "página", "páginas")} · ${name}`,
  issueButton: (name: string): string => `Emitir ${name}`,
  issuingButton: (name: string): string => `Emitiendo ${name}…`,
  issued: (name: string, n: number): string =>
    `Se emitió ${name} a ${peopleEs(n)}.`,
  alreadyIssued: (
    byName: string,
    name: string,
    time: string,
    next: string,
  ): string =>
    `${byName} emitió ${name} a las ${time}. Revisa qué cambió desde entonces y luego emite ${next}.`,
  waitingReason: waitingReasonEs,
  connectionReason: "requiere conexión",
  recallButton: (name: string): string => `Retirar ${name}`,
  recallingButton: (name: string): string => `Retirando ${name}…`,
  corrected: correctedEs,
  sentCorrected: (name: string, n: number): string =>
    `Se envió ${correctedEs(name)} a ${peopleEs(n)}.`,
  recallRow: (
    name: string,
    byName: string,
    time: string,
    pages: number,
  ): string =>
    `${name} · retirada por ${byName} ${time} · ${pluralEs(pages, "página corregida", "páginas corregidas")}`,
  issuedOffline: (byName: string, name: string, active: string): string =>
    `Mientras estabas sin conexión, ${byName} emitió ${name}. Tus cambios desde entonces están marcados en ${active}.`,
  frozenRow: (day: string): string =>
    `Fijado al bloquear los números de página, ${day}.`,
  askToChangeLayout:
    "Pide a alguien con permiso para emitir revisiones que cambie el diseño.",
  lockingButton: "Bloqueando números de página…",
  unlockingButton: "Desbloqueando números de página…",
  endingButton: "Finalizando producción…",
  changingLayoutButton: (what: string): string => `Cambiando ${what}…`,
  lockRefused: "No se pudieron bloquear los números de página.",
  unlockRefused: "No se pudieron desbloquear los números de página.",
  endRefused: "No se pudo finalizar la producción.",
  changeLayoutRefused: (what: string): string => `No se pudo cambiar ${what}.`,
  issueRefused: (name: string): string => `No se pudo emitir ${name}.`,
  recallRefused: (name: string): string => `No se pudo retirar ${name}.`,
  groupTitle: "Producción",
  revisionRow: (
    name: string,
    date: string,
    mark: string,
    fullDraft: boolean,
  ): string =>
    `${name} · ${date} · ${mark}${fullDraft ? " · borrador completo" : ""}`,
  revisedDescription: (name: string): string => `revisada, ${name}`,
  selectedCount: (n: number): string =>
    n === 1 ? "1 seleccionada" : `${fmtCount(n)} seleccionadas`,
  clearSelection: "Limpiar",
  activeRevision: "Activa",
  applyLayoutValue: "Aplicar",
  cancelLayoutValue: "Cancelar",
  invalidLayoutValue: "Introduce un número distinto dentro del rango.",
  layoutCountsUpdated:
    "El servidor tiene conteos de páginas más recientes. Comprueba los nuevos conteos antes de cambiar.",
  pagesGainingAPages: (pages: string): string => `Añaden páginas A: ${pages}`,
  pagesEndingEarly: (pages: string): string => `Terminan antes: ${pages}`,
});

export const ES_PRODUCTION_OUTPUTS: UiWordTables["productionOutputs"] =
  Object.freeze({
    sides: "Separatas",
    rangeOfScenes: "Un rango de escenas",
    firstScene: "Primera escena",
    lastScene: "Última escena",
    sceneChoice: (number: string, heading: string): string =>
      heading === "" ? `Esc. ${number}` : `Esc. ${number} · ${heading}`,
    sidesFileName: (title: string, first: string, last: string): string =>
      first === last
        ? `${title} — Separatas ${first}`
        : `${title} — Separatas ${first}–${last}`,
    includeInSides: "Incluir en separatas…",
    noScenesForSides: "Aún no hay escenas para elegir.",
  });

export const ES_ARCHIVE: UiWordTables["archive"] = Object.freeze({
  projectArchive: "Archivo de proyecto",
});
