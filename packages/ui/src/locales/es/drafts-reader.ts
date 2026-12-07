// Textos en español de envío de borradores, vista de lector (`/r/$token`) y copias / crear a partir de.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import type { StartFromTarget } from "../../words/copies.ts";
import { fmtCount, fmtJoin, pluralEs, quotedEs } from "./helpers.ts";

interface SentDraftGroupCount {
  readonly name: string;
  readonly count: number;
}

const countPeopleEs = (n: number): string => pluralEs(n, "persona", "personas");
const countTimesEs = (n: number): string => pluralEs(n, "vez", "veces");

function formatSentRecipientsEs(
  groups: readonly SentDraftGroupCount[],
  recipientCount: number,
  hasLink: boolean,
  directRecipientCount?: number | null,
): string {
  const groupLabels = groups.map(
    (group) => `${group.name} (${fmtCount(group.count)})`,
  );
  const groupSum = groups.reduce((sum, group) => sum + group.count, 0);
  const extraPeople =
    directRecipientCount !== undefined && directRecipientCount !== null
      ? Math.max(0, directRecipientCount)
      : Math.max(0, recipientCount - groupSum);
  if (groupLabels.length === 0) {
    const people = countPeopleEs(recipientCount);
    return hasLink ? `${people} y por enlace` : people;
  }
  const joinedGroups = groupLabels.join(", ");
  if (extraPeople === 0)
    return hasLink ? `${joinedGroups} y por enlace` : joinedGroups;
  const extra = countPeopleEs(extraPeople);
  return hasLink
    ? `${joinedGroups}, ${extra} y por enlace`
    : `${joinedGroups} y ${extra}`;
}

export const ES_DRAFTS: UiWordTables["drafts"] = Object.freeze({
  copiedDraftLink: (name: string): string =>
    `Se copió el enlace del borrador ${quotedEs(name)}.`,
  sendAction: (people: number): string =>
    people === 0 ? "Enviar borrador" : `Enviar a ${countPeopleEs(people)}`,
  sendingAction: (people: number): string =>
    people === 0
      ? "Enviando borrador…"
      : `Enviando a ${countPeopleEs(people)}…`,
  sendFailed: (name: string): string =>
    `No se pudo enviar ${quotedEs(name)}. Inténtalo de nuevo.`,
  needsName: "requiere un nombre",
  needsConnection: "requiere conexión",
  draftNameLabel: "Nombre del borrador",
  pagesOption: "Páginas",
  scenesOption: "Escenas",
  revisedPagesOnly: "Solo páginas revisadas",
  pagesRange: (first: number, last: number): string =>
    `Páginas ${fmtCount(first)}–${fmtCount(last)}`,
  scenesRange: (first: number, last: number): string =>
    `Escenas ${fmtCount(first)}–${fmtCount(last)}`,
  firstPage: "Primera página",
  lastPage: "Última página",
  firstScene: "Primera escena",
  lastScene: "Última escena",
  fullDraft: "Borrador completo",
  changedPages: "Páginas modificadas",
  markedAgainstLastSent: (name: string): string =>
    `Marcado con asteriscos frente a ${quotedEs(name)}, el último borrador enviado.`,
  asterisksAgainst: "Asteriscos frente a",
  pdfWithAsterisksAgainst: "PDF con asteriscos frente a",
  watermark: "Marca de agua",
  watermarkLine:
    "El nombre de cada lector en todas las páginas, en pantalla y en su PDF.",
  watermarkLockedLine:
    "Requerida por un grupo seleccionado. El nombre de cada lector aparece en todas las páginas.",
  addPlaceholder: "Añadir una persona o un grupo",
  anyoneWithThisLink: "Cualquiera con este enlace",
  expires: "Caduca",
  askWhoTheyAre: "Preguntar quién es",
  askWhoTheyAreLine:
    "Quienes lean eligen quiénes son antes de abrir el borrador para poder comentar y registrar su apertura.",
  nobodyFileOnly: "Nadie — solo el archivo",
  noEmailLine:
    "Manent aún no envía borradores por correo. Comparte con cada lector el enlace del borrador o el archivo.",
  groupCount: (name: string, count: number): string =>
    `${name} (${fmtCount(count)})`,
  groupCountWatermarked: (name: string, count: number): string =>
    `${name} (${fmtCount(count)}, con marca de agua)`,
  peopleCount: countPeopleEs,
  groupsHeading: "Grupos",
  peopleHeading: "Personas",
  removeName: (name: string): string => `Quitar a ${name}`,
  noMatches: "Sin coincidencias",
  sentToPeople: (name: string, people: number): string =>
    `Se envió ${quotedEs(name)} a ${countPeopleEs(people)}.`,
  sentByLink: (name: string): string =>
    `Se envió ${quotedEs(name)} por enlace.`,
  sentToBoth: (name: string, people: number): string =>
    `Se envió ${quotedEs(name)} a ${countPeopleEs(people)} y por enlace.`,
  sentAsFile: (name: string): string =>
    `Se envió ${quotedEs(name)} como archivo.`,
  copyDraftLink: "Copiar enlace del borrador",
  sentHistoryRow: (input: {
    readonly groups: readonly SentDraftGroupCount[];
    readonly recipientCount: number;
    readonly directRecipientCount?: number | null;
    readonly openedCount: number;
    readonly totalOpens: number;
    readonly hasLink: boolean;
  }): string => {
    const {
      groups,
      recipientCount,
      directRecipientCount,
      openedCount,
      totalOpens,
      hasLink,
    } = input;
    if (groups.length === 0 && recipientCount === 0) {
      return hasLink
        ? `Enviado por enlace · abierto ${countTimesEs(totalOpens)}`
        : "Enviado como archivo";
    }
    const target = formatSentRecipientsEs(
      groups,
      recipientCount,
      hasLink,
      directRecipientCount,
    );
    return `Enviado a ${target} · abierto por ${fmtCount(openedCount)} de ${fmtCount(recipientCount)}`;
  },
  sentHistoryOpenedBy: (names: readonly string[]): string =>
    `Abierto por ${fmtJoin(names)}`,
  sentHistoryNotOpenedYet: "Aún no abierto",
});

export const ES_READER: UiWordTables["reader"] = Object.freeze({
  canComment: "Solo lectura — puedes comentar",
  sinceLastRead: "Cambios desde tu última lectura",
  needsEarlierRead: "requiere un borrador que hayas leído antes",
  sinceLastReadUnavailable:
    "Cambios desde tu última lectura — requiere un borrador que hayas leído antes",
  sinceLastReadReasonMessage:
    "Cambios desde tu última lectura requiere un borrador que hayas leído antes.",
  linkExpired:
    "Este enlace ha caducado. Pide un enlace nuevo a quien te lo envió.",
  linkRevoked:
    "Este enlace ya no funciona. Pide un enlace nuevo a quien te lo envió.",
  notSent:
    "Este borrador no fue enviado para ti. Pide a quien lo envió que te lo comparta.",
  noChangesSinceLastRead: "Nada ha cambiado desde tu última lectura.",
  pagesChangedSinceLastRead: (pages: readonly string[]): string => {
    if (pages.length === 0) return "Nada ha cambiado desde tu última lectura.";
    if (pages.length === 1)
      return `1 página cambió desde tu última lectura: p. ${pages[0]}.`;
    return `${fmtCount(pages.length)} páginas cambiaron desde tu última lectura: pp. ${fmtJoin(pages)}.`;
  },
  offlineCopy: (dayDate: string): string =>
    `Sin conexión — mostrando la copia que abriste el ${dayDate}`,
  chooseToComment: (title: string): string =>
    `Elige quién eres para comentar en ${quotedEs(title)}.`,
  addAnotherComment: "Nuevo comentario",
  inkDraft: (name: string, date: string): string => `${name}, ${date}`,
  inkProblemsTitle: (count: number): string =>
    count === 1
      ? "Este borrador tiene 1 problema"
      : `Este borrador tiene ${fmtCount(count)} problemas`,
  inkCompileProblemDetail:
    "Este borrador contiene problemas y aún no puede reproducirse. Pide un borrador nuevo a quien lo envió.",
  inkEmptyDetail:
    "Este borrador aún no tiene líneas de historia. Pide un borrador nuevo a quien lo envió.",
  inkWatermark: (name: string): string => `Marca de agua para ${name}`,
});

const TARGET_NOUN_ES: Readonly<Record<StartFromTarget, string>> = Object.freeze(
  {
    film: "película",
    episode: "episodio",
    stage_play: "obra de teatro",
  },
);

const TARGET_ARTICLE_ES: Readonly<Record<StartFromTarget, string>> =
  Object.freeze({
    film: "una película",
    episode: "un episodio",
    stage_play: "una obra de teatro",
  });

export const ES_COPIES: UiWordTables["copies"] = Object.freeze({
  copyTitle: (title: string): string => `${title} — copia`,
  notSaved: (title: string): string =>
    `No se pudo añadir ${quotedEs(title)} a la Biblioteca. Inténtalo de nuevo.`,
  tryOnCopy: "Probar primero en una copia",
  copying: "Copiando…",
  copyLocked: (title: string): string =>
    `Se creó una copia, ${quotedEs(title)}, y se bloquearon sus números de página. El original sigue intacto.`,
  openBeside: "Abrir al lado",
  copyLockRefused: (title: string): string =>
    `No se pudieron bloquear los números de página de la copia. La copia se conserva como ${quotedEs(title)}.`,
  startFromTitle: (title: string, target: StartFromTarget): string =>
    `${title} — ${TARGET_NOUN_ES[target]}`,
  startedFromBook: (
    target: StartFromTarget,
    sourceTitle: string,
    chapters: number,
  ): string =>
    `Se creó ${TARGET_ARTICLE_ES[target]} a partir de ${quotedEs(sourceTitle)}: ${pluralEs(chapters, "encabezado de escena", "encabezados de escena")}, uno por cada capítulo. El libro sigue intacto.`,
  startedFromScript: (target: StartFromTarget, sourceTitle: string): string =>
    `Se creó ${TARGET_ARTICLE_ES[target]} a partir de ${quotedEs(sourceTitle)}. El original sigue intacto.`,
  startFromRefused: (target: StartFromTarget, sourceTitle: string): string =>
    `No se pudo crear ${TARGET_ARTICLE_ES[target]} a partir de ${quotedEs(sourceTitle)}. Inténtalo de nuevo.`,
  sourceReadOnly: "Solo lectura aquí — ábrelo para editar",
});
