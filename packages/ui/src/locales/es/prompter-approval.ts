// Textos en español de una escaleta cuyas noticias necesitan aprobación antes de llegar al teleprónter.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { fmtCount } from "./helpers.ts";

export const ES_PROMPTER_APPROVAL: UiWordTables["prompterApproval"] =
  Object.freeze({
    ruleLabel: "Las noticias necesitan aprobación",
    ruleHint:
      "Una noticia solo llega al teleprónter cuando la aprueba alguien que puede enviar a él. Tras un cambio, el texto aprobado se mantiene hasta que se apruebe de nuevo.",
    ruleTakesOff:
      "Al activar esto, las noticias enviadas automáticamente salen del teleprónter hasta que se aprueben.",
    ruleNeedsConnection: "Cambiar esto requiere conexión.",
    ruleNeedsAccess:
      "Cambiar esto requiere permiso para editar la escaleta y enviar al teleprónter.",
    ruleOnAir: "No se pudo cambiar: la ventana de emisión está abierta.",
    ruleUnchanged: "No se pudo cambiar. Inténtalo de nuevo.",
    approve: "Aprobar",
    approveRowLabel: (title: string): string =>
      `Aprobar ${title} para el teleprónter`,
    approveAndSend: "Aprobar y enviar al teleprónter",
    approved: "Aprobada",
    notApproved: "Sin aprobar",
    changed: "Modificada tras la aprobación",
    approvedBy: (name: string, time: string): string =>
      `Aprobada por ${name} a las ${time}`,
    approvedAt: (time: string): string => `Aprobada a las ${time}`,
    changedDetail: "El teleprónter sigue mostrando el texto aprobado.",
    needApproval: (count: number): string =>
      count === 1
        ? "1 noticia por aprobar"
        : `${fmtCount(count)} noticias por aprobar`,
    approvedAndSent: (title: string, time: string): string =>
      `${title} aprobada, en el teleprónter a las ${time}`,
    approveNeedsSync: (count: number): string =>
      count === 1
        ? "Para aprobar, primero debe sincronizarse 1 cambio pendiente de este dispositivo."
        : `Para aprobar, primero deben sincronizarse ${fmtCount(count)} cambios pendientes de este dispositivo.`,
    approveNeedsConnection: (title: string): string =>
      `No se pudo aprobar ${title}: este dispositivo está sin conexión. Apruébala de nuevo al recuperar la conexión.`,
    noneApprovedBefore: (title: string): string =>
      `No se pudo enviar la versión anterior de ${title}: no se aprobó ninguna versión anterior.`,
    leftOutOfText: (count: number): string =>
      count === 1
        ? "1 noticia está sin aprobar. El texto del teleprónter la omite."
        : `${fmtCount(count)} noticias están sin aprobar. El texto del teleprónter las omite.`,
    textNeedsConnection:
      "No se pudo escribir el texto del teleprónter: el texto aprobado viene del servidor y este dispositivo no puede conectar con él. Inténtalo de nuevo al recuperar la conexión.",
  });
