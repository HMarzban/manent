// What production adds to a version's row in History: when an issued revision was recalled, and Recall while it can be.
import type { VersionItem } from "@manent/sync-protocol";
import { PRODUCTION_WORDS, formatTime, useI18n, useWords } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import type { RowExtension } from "../history/row-extensions.ts";
import { productionContextActions } from "../state/production-context.store.ts";
import { productionServicesFor } from "./live-services.ts";

const stateOf = (docId: string) =>
  productionServicesFor(docId)?.client.current().get()?.state ?? null;

function recallLine(
  docId: string,
  item: VersionItem,
  words: UiWordTables["production"],
  fmtTime: (at: number) => string,
): string | null {
  const state = stateOf(docId);
  const set = state?.sets.find(
    (held) => held.issuedVersionId === item.id && held.recalledAt !== null,
  );
  const correction = state?.issues.find(
    (issue) => issue.kind === "correction" && issue.setId === set?.setId,
  );
  if (set === undefined || correction === undefined) return null;
  return words.recallRow(
    set.name,
    correction.issuedByName,
    fmtTime(correction.issuedAt),
    correction.pages.length,
  );
}

export const productionHistoryRow: RowExtension = {
  useLine(docId, item) {
    const words = useWords("production");
    const { formatters } = useI18n();
    const text = recallLine(docId, item, words, formatters.formatTime);
    return text === null ? null : { text, tooltip: null };
  },
  line(docId, item) {
    return recallLine(docId, item, PRODUCTION_WORDS, formatTime);
  },
  menu(docId, item) {
    const recalled = stateOf(docId)?.sets.at(-2);
    const open = productionContextActions.get(docId)?.recallOpen === true;
    return open && recalled?.issuedVersionId === item.id
      ? ["production.recall"]
      : [];
  },
};
