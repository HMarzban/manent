// Textos en español de avisos de confianza y recibos de reconexión.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { fmtCount, fmtJoin, pluralEs, quotedEs } from "./helpers.ts";

const pagesTransition = (
  before: number | null,
  after: number | null,
): string =>
  before === null || after === null
    ? ""
    : ` · ${fmtCount(before)} → ${pluralEs(after, "página", "páginas")}`;

const USED_OTHER = "Se usó la otra redacción";

export const ES_MESSAGES: UiWordTables["messages"] = Object.freeze({
  receipt: Object.freeze({
    synced: (n: number): string =>
      n === 1
        ? "1 cambio sincronizado"
        : `${fmtCount(n)} cambios sincronizados`,
    overlaps: (n: number): string =>
      n === 1
        ? "1 pasaje se superpone — revisar"
        : `${fmtCount(n)} pasajes se superponen — revisar`,
    unplaced: (n: number): string =>
      n === 1
        ? "1 no se pudo ubicar — guardado en Texto recuperado"
        : `${fmtCount(n)} no se pudieron ubicar — guardados en Texto recuperado`,
  }),
  actions: Object.freeze({
    review: "Revisar",
    seeWhatChanged: "Ver qué cambió",
    openBeside: "Abrir al lado",
    openThem: "Abrirlos",
    exportCopy: "Exportar",
    scriptSettings: "Ajustes del guion",
    undo: "Deshacer",
  }),
  offlineDataCleared: (
    restored: number,
    lostTitles: readonly string[],
  ): string => {
    const back =
      restored === 1
        ? "Volvió 1 guion sincronizado."
        : `Volvieron ${fmtCount(restored)} guiones sincronizados.`;
    if (lostTitles.length === 0) {
      return `Este navegador borró los datos sin conexión de Manent. ${back}`;
    }
    const quoted = lostTitles.map((title) => quotedEs(title));
    const verb =
      lostTitles.length === 1
        ? "existía solo aquí y no se puede recuperar."
        : "existían solo aquí y no se pueden recuperar.";
    return `Este navegador borró los datos sin conexión de Manent. ${back} ${fmtJoin(quoted)} ${verb}`;
  },
  rebuiltNone:
    "Manent reorganizó cómo se guarda este guion. El historial para deshacer comienza de nuevo a partir de ahora.",
  rebuiltReapplied: (reapplied: number): string =>
    `Manent reorganizó cómo se guarda este guion mientras no estabas. ${
      reapplied === 1
        ? "Se volvió a aplicar 1 cambio tuyo."
        : `Se volvieron a aplicar ${fmtCount(reapplied)} cambios tuyos.`
    } El historial para deshacer comienza de nuevo a partir de ahora.`,
  oldOfflineWork: (before: string | null): string =>
    before === null
      ? `Los cambios hechos sin conexión no se pudieron combinar automáticamente. Se guardaron como ${quotedEs("Recuperado — este dispositivo")}.`
      : `Los cambios hechos sin conexión desde ${before} no se pudieron combinar automáticamente. Se guardaron como ${quotedEs(`Recuperado — este dispositivo, ${before}`)}.`,
  accessRemoved: (title: string, notSent: number): string =>
    `Ya no tienes acceso a ${quotedEs(title)}. ${
      notSent === 1
        ? "Tu cambio sin enviar se conserva"
        : `Tus ${fmtCount(notSent)} cambios sin enviar se conservan`
    } en este dispositivo.`,
  deletedWhileOffline: (
    title: string,
    byName: string,
    on: string,
    notSent: number,
  ): string =>
    `${byName} eliminó ${quotedEs(title)} el ${on}. ${
      notSent === 1
        ? "Tu cambio sin enviar se conserva"
        : `Tus ${fmtCount(notSent)} cambios sin enviar se conservan`
    } en este dispositivo.`,
  changesRefusedAll: `Manent no pudo aceptar los cambios de este dispositivo. Se guardaron como ${quotedEs("Recuperado — este dispositivo")}.`,
  changesRefusedSome: `Manent no pudo aceptar algunos cambios de este dispositivo. Se guardaron como ${quotedEs("Recuperado — este dispositivo")} y el resto se volvió a aplicar.`,
  crashRecovered: (count: number): string =>
    count === 1
      ? "Tu último cambio ya estaba guardado."
      : `Tus últimos ${fmtCount(count)} cambios ya estaban guardados.`,
  settingChangedByOther: (
    byName: string,
    noun: string,
    valueLabel: string,
    pagesBefore: number | null,
    pagesAfter: number | null,
  ): string =>
    `${byName} cambió ${noun} a ${valueLabel}${pagesTransition(pagesBefore, pagesAfter)}.`,
  settingChangedByYou: (
    noun: string,
    valueLabel: string,
    pagesBefore: number | null,
    pagesAfter: number | null,
  ): string => {
    const capitalised = noun.charAt(0).toUpperCase() + noun.slice(1);
    return `${capitalised} ahora es ${valueLabel}${pagesTransition(pagesBefore, pagesAfter)}.`;
  },
  settingRefused: (noun: string): string =>
    `Tu cambio en ${noun} se hizo antes de bloquear los números de página y no se aplicó.`,
  preferencesReset: (count: number): string =>
    count === 1
      ? "Se restableció 1 preferencia."
      : `Se restablecieron ${fmtCount(count)} preferencias.`,
  reviewSettled: (
    choice: "theirs" | "other" | "mine" | "merged" | "recovered",
    names: string | null,
    scene: string | null,
  ): string => {
    const action =
      choice === "theirs"
        ? names === null
          ? USED_OTHER
          : `Se usó la redacción de ${names}`
        : choice === "other"
          ? USED_OTHER
          : choice === "mine"
            ? "Se usó tu redacción"
            : choice === "merged"
              ? "Se conservó la redacción combinada"
              : "Se restauró el texto recuperado";
    return scene === null ? `${action}.` : `${action} en ${scene}.`;
  },
});
