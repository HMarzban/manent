// Rundown History As-it-was read-only historical grid, re-exporting pure nav and cell formatters.
import type { RundownColumnId, RundownJSON } from "@manent/schema";
import { useI18n, useWords } from "@manent/ui";
import { useMemo } from "react";
import type { ReactNode } from "react";
import { buildRundownClock } from "../../rundown/rundown-access.ts";
import { rundownCellText } from "./history-rundown-format.ts";

export {
  buildRundownNavChanges,
  formatRundownCellValue,
  rowDisplayNum,
  rundownCellText,
} from "./history-rundown-format.ts";
export type {
  RundownNavChange,
  RundownNavWords,
} from "./history-rundown-format.ts";

/** Read-only historical rundown grid (`As it was`) with historical timing clock. */
export function AsItWasGrid(props: {
  readonly rundown: RundownJSON;
  readonly columns: readonly RundownColumnId[];
}): ReactNode {
  const rundownWords = useWords("rundown");
  const { formatters } = useI18n();
  const clock = useMemo(
    () => buildRundownClock(props.rundown, () => null),
    [props.rundown],
  );
  const timingById = new Map(clock.rows.map((entry) => [entry.id, entry]));
  return (
    <div role="grid" className="divide-y divide-line text-ui">
      <div
        role="row"
        className="mn-table-head flex items-center gap-2 border-b border-line bg-chrome px-3 py-1.5 text-micro font-medium text-fg-muted"
      >
        {props.columns.map((col) => (
          <span
            key={col}
            role="columnheader"
            className="min-w-14 flex-1 truncate"
          >
            {rundownWords.columns[col]}
          </span>
        ))}
      </div>
      {props.rundown.rows.map((row) => {
        const timing = timingById.get(row.id);
        return (
          <div
            key={row.id}
            role="row"
            data-id={row.id}
            className="flex items-center gap-2 px-3 py-1.5"
          >
            {props.columns.map((col) => {
              let text = "";
              if (col === "number")
                text = timing?.number == null ? "" : String(timing.number);
              else if (col === "cume")
                text =
                  timing?.cumeMs == null
                    ? ""
                    : formatters.formatDuration(timing.cumeMs);
              else if (col === "start")
                text =
                  timing?.startAt == null
                    ? ""
                    : formatters.formatClockTime(timing.startAt);
              else if (col === "back")
                text =
                  timing?.backAt == null
                    ? ""
                    : formatters.formatClockTime(timing.backAt);
              else text = rundownCellText(row, col, formatters);
              return (
                <div
                  key={col}
                  role="gridcell"
                  className="min-w-14 flex-1 truncate text-fg"
                >
                  {text}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
