// The Library Continue row's second line for a rundown: formatted broadcast date and air time.
import { observeRundown, readRundown } from "@manent/crdt";
import type { DocHandle } from "@manent/sync-client";
import { RUNDOWN_WORDS, useI18n, useSubscribable, useWords } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import { useEffect, useMemo, useState } from "react";
import type { DocumentRowLine } from "../screens/library/document-row-lines.ts";
import { useEnvironment, useServices } from "../services/context.tsx";
import { formatAirDate, rowTitleOf } from "./dur-format.ts";
import type { RundownViewState } from "./rundown-view-store.ts";

/** Computes the status-bar readout text for the active or selected row(s); null when nothing is focused or selected. */
export function rowReadoutText(
  view: RundownViewState | null,
  words: UiWordTables["rundown"] = RUNDOWN_WORDS,
): string | null {
  if (view === null || view.rundown === null || view.clock === null)
    return null;
  if (view.selectedRowIds.size > 1)
    return words.rowsSelected(view.selectedRowIds.size);

  const focusedId =
    view.activeCell?.rowId ??
    (view.selectedRowIds.size === 1
      ? [...view.selectedRowIds][0]
      : (view.rundown.rows[0]?.id ?? null));
  if (focusedId === null) return null;

  const row = view.rundown.rows.find((candidate) => candidate.id === focusedId);
  const timing = view.clock.rows.find(
    (candidate) => candidate.id === focusedId,
  );
  if (row === undefined || timing === undefined) return null;

  const title = rowTitleOf(row);
  if (row.kind === "header" || timing.number === null)
    return title === "" ? null : title;

  const numberedTotal = view.clock.rows.filter(
    (entry) => entry.number !== null,
  ).length;
  return words.rowReadout(
    timing.number,
    numberedTotal,
    title === "" ? null : title,
  );
}

function useRundownLine(docId: string): string | null {
  const services = useServices();
  const { now } = useEnvironment();
  const { formatters } = useI18n();
  const rundownWords = useWords("rundown");
  const kindSource = useMemo(
    () => services.library.docKindOf(docId),
    [services.library, docId],
  );
  const isRundown = useSubscribable(kindSource) === "rundown";
  const [fields, setFields] = useState<{
    readonly airDate: string;
    readonly airAt: number | null;
  } | null>(null);

  useEffect(() => {
    if (!isRundown) {
      setFields(null);
      return undefined;
    }
    let live = true;
    let stopDoc = (): void => {};
    let opened: DocHandle | null = null;
    void services
      .openHandle(docId)
      .then((handle) => {
        if (!live) {
          void handle.close();
          return;
        }
        opened = handle;
        const read = (): void => {
          if (!live) return;
          const { airDate, airAt } = readRundown(handle.doc()).rundown;
          setFields({ airDate, airAt });
        };
        read();
        stopDoc = observeRundown(handle.doc(), read);
      })
      .catch(() => {
        // handle unavailable offline: fall back to project and kind
      });
    return () => {
      live = false;
      stopDoc();
      if (opened !== null) void opened.close();
    };
  }, [services, docId, isRundown]);

  if (!isRundown || fields === null) return null;
  const date =
    fields.airDate === ""
      ? ""
      : formatAirDate(fields.airDate, now(), formatters);
  const air = fields.airAt === null ? "" : formatters.formatTime(fields.airAt);
  return date !== "" && air !== ""
    ? rundownWords.continueMeta(date, air)
    : null;
}

export const rundownRowLine: DocumentRowLine = Object.freeze({
  id: "rundown",
  useLine: useRundownLine,
});
