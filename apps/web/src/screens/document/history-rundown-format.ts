// Pure rundown History change-navigation builder and cell formatters.
import { enFormatters } from "@manent/i18n";
import type { I18nFormatters } from "@manent/i18n";
import type { RundownComparison, RundownRowDiff } from "@manent/revisions";
import type { RundownColumnId, RundownRowJSON } from "@manent/schema";
import type { RestoreScopeBody } from "@manent/sync-protocol";
import { RUNDOWN_HISTORY_WORDS, RUNDOWN_WORDS } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import { columnMenuLabel } from "../../rundown/columns.tsx";
import { rowTitleOf } from "../../rundown/dur-format.ts";

export interface RundownNavChange {
  readonly key: string;
  readonly rowId: string;
  readonly columnId: RundownColumnId | null;
  readonly announce: (index: number, total: number) => string;
}

export interface RundownNavWords {
  readonly rundownHistory?: UiWordTables["rundownHistory"];
  readonly rundown?: UiWordTables["rundown"];
  readonly formatters?: I18nFormatters;
}

export function formatRundownCellValue(
  columnId: RundownColumnId,
  value: string | number | null,
  words: UiWordTables["rundownHistory"] = RUNDOWN_HISTORY_WORDS,
  formatters: I18nFormatters = enFormatters(),
): string {
  if (value === null || value === "") return words.emptyValue;
  if (columnId === "dur" && typeof value === "number")
    return formatters.formatDuration(value);
  return String(value);
}

export function rundownCellText(
  row: RundownRowJSON,
  colId: RundownColumnId,
  formatters: I18nFormatters = enFormatters(),
): string {
  const stored = row.cells[colId];
  if (colId === "dur") {
    if (typeof stored?.value === "number")
      return formatters.formatDuration(stored.value);
    return row.durationMs === null
      ? ""
      : formatters.formatDuration(row.durationMs);
  }
  return typeof stored?.value === "string" ? stored.value : "";
}

export function rowDisplayNum(
  row: RundownRowDiff,
  fallbackIndex: number,
): number {
  return (row.afterIndex ?? row.beforeIndex ?? fallbackIndex) + 1;
}

/** Builds ordered navigable changes for `Previous change` / `Next change` and screen-reader announcements. */
export function buildRundownNavChanges(
  comparison: RundownComparison,
  options?: RundownNavWords,
): readonly RundownNavChange[] {
  const historyWords = options?.rundownHistory ?? RUNDOWN_HISTORY_WORDS;
  const rundownWords = options?.rundown ?? RUNDOWN_WORDS;
  const formatters = options?.formatters ?? enFormatters();
  const list: RundownNavChange[] = [];
  comparison.rows.forEach((rowDiff, idx) => {
    const sample = rowDiff.after ?? rowDiff.before;
    if (sample === null) return;
    const rowNum = rowDisplayNum(rowDiff, idx);
    const title = rowTitleOf(sample) || rundownWords.rowFallback(rowNum);
    if (rowDiff.kind === "added") {
      list.push({
        key: `${rowDiff.id}:added`,
        rowId: rowDiff.id,
        columnId: null,
        announce: (i, n) =>
          historyWords.rowAddedAnnouncement(i, n, rowNum, title),
      });
      return;
    }
    if (rowDiff.kind === "removed") {
      list.push({
        key: `${rowDiff.id}:removed`,
        rowId: rowDiff.id,
        columnId: null,
        announce: (i, n) =>
          historyWords.rowRemovedAnnouncement(i, n, rowNum, title),
      });
      return;
    }
    if (rowDiff.cells.length > 0) {
      for (const cell of rowDiff.cells) {
        const colLabel = columnMenuLabel(cell.columnId, rundownWords);
        const oldVal = formatRundownCellValue(
          cell.columnId,
          cell.before,
          historyWords,
          formatters,
        );
        const newVal = formatRundownCellValue(
          cell.columnId,
          cell.after,
          historyWords,
          formatters,
        );
        list.push({
          key: `${rowDiff.id}:${cell.columnId}`,
          rowId: rowDiff.id,
          columnId: cell.columnId,
          announce: (i, n) =>
            historyWords.changeAnnouncement(
              i,
              n,
              rowNum,
              title,
              colLabel,
              oldVal,
              newVal,
            ),
        });
      }
      return;
    }
    if (rowDiff.moved) {
      const fromNum = (rowDiff.beforeIndex ?? idx) + 1;
      list.push({
        key: `${rowDiff.id}:moved`,
        rowId: rowDiff.id,
        columnId: null,
        announce: (i, n) =>
          historyWords.rowMovedAnnouncement(i, n, rowNum, title, fromNum),
      });
    }
  });
  return list;
}

/** Pending restore confirmation for a rundown version (full rundown or single row). */
export type RundownRestoreTarget =
  | {
      readonly kind: "all";
      readonly docId: string;
      readonly versionId: string;
      readonly ref: string;
    }
  | {
      readonly kind: "row";
      readonly docId: string;
      readonly versionId: string;
      readonly ref: string;
      readonly rowId: string;
      /** 1-based display row number for item/script rows; null for header rows. */
      readonly rowNum: number | null;
      /** Header title when `rowNum` is null. */
      readonly rowTitle: string;
    };

export function rundownRestoreDialogCopy(
  target: RundownRestoreTarget,
  w: UiWordTables["rundownHistory"] = RUNDOWN_HISTORY_WORDS,
): {
  readonly title: string;
  readonly action: string;
  readonly body: string;
  readonly scope: RestoreScopeBody;
} {
  if (target.kind === "all")
    return {
      title: w.restoreTitle(target.ref),
      action: w.restoreButton(target.ref),
      body: w.restoreBody,
      scope: { kind: "script" },
    };
  if (target.rowNum !== null)
    return {
      title: w.restoreRowTitle(target.rowNum, target.ref),
      action: w.restoreRowButton(target.rowNum),
      body: w.restoreRowBody(target.rowNum),
      scope: { kind: "row", rowId: target.rowId },
    };
  return {
    title: w.restoreHeaderTitle(target.rowTitle, target.ref),
    action: w.restoreHeaderButton(target.rowTitle),
    body: w.restoreHeaderBody(target.rowTitle),
    scope: { kind: "row", rowId: target.rowId },
  };
}
