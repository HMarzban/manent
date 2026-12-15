// Builds EditableGrid columns and rows from the rundown CRDT snapshot and timing clock.
import { enFormatters } from "@manent/i18n";
import type { I18nFormatters } from "@manent/i18n";
import type { RowTiming, RundownClock } from "@manent/pagination";
import type {
  RundownColumnId,
  RundownJSON,
  RundownRowJSON,
} from "@manent/schema";
import type {
  GridCell,
  GridCellCoord,
  GridRow,
  UiWordTables,
} from "@manent/ui";
import { ChevronRightIcon } from "lucide-react";
import {
  PrompterCell,
  ReadOnlyPrompterStatus,
} from "../prompter/prompter-cell.tsx";
import { rowTitleOf } from "./dur-format.ts";
import { ROW_MENU_ITEMS, RowMenu } from "./rows.tsx";
import {
  buildDurCell,
  cornerMarkOf,
  presenceBadges,
} from "./rundown-cell-parts.tsx";
import { ReadOnlyRowMenu } from "./rundown-states.tsx";
import { sectionDurationsByHeader } from "./section-timing.ts";

export { buildGridColumns } from "./rundown-cell-parts.tsx";

const EMPTY_TIMING: Omit<RowTiming, "id"> = Object.freeze({
  number: null,
  durMs: null,
  cumeMs: null,
  startAt: null,
  backAt: null,
});

function buildItemCells(options: {
  readonly docId: string;
  readonly row: RundownRowJSON;
  readonly label: string;
  readonly timing: RowTiming;
  readonly columnIds: readonly RundownColumnId[];
  readonly online: boolean;
  readonly readOnly: boolean;
  readonly offlineMissing: boolean;
  readonly liveDuration: (rowId: string) => number | null;
  readonly cellPresence: (rowId: string, columnId: string) => readonly string[];
  readonly cornerMark: (rowId: string, columnId: string) => boolean;
  readonly tourCell: GridCellCoord | null;
  readonly onOpenBeside: (rowId: string) => void;
  readonly onOpenPrevious: (rowId: string, columnId: RundownColumnId) => void;
  readonly words: UiWordTables["rundown"];
  readonly formatters: I18nFormatters;
}): Record<string, GridCell> {
  const {
    docId,
    row,
    label,
    timing,
    columnIds,
    offlineMissing,
    liveDuration,
    cellPresence,
    cornerMark,
    tourCell,
    onOpenBeside,
    onOpenPrevious,
    words,
    formatters,
  } = options;
  const cells: Record<string, GridCell> = {};
  for (const colId of columnIds) {
    const stored = row.cells[colId];
    const cellPresenceNode = presenceBadges(
      cellPresence(row.id, colId),
      "cell",
      words,
    );
    const mark = cornerMarkOf(
      stored,
      cornerMark(row.id, colId),
      () => onOpenPrevious(row.id, colId),
      words,
      formatters,
    );
    const tourTarget =
      tourCell !== null &&
      tourCell.rowId === row.id &&
      tourCell.columnId === colId
        ? "rundown:cell"
        : undefined;
    switch (colId) {
      case "number":
        cells[colId] = {
          value: timing.number === null ? "" : String(timing.number),
        };
        break;
      case "segment":
      case "story": {
        const text = typeof stored?.value === "string" ? stored.value : "";
        const storyBadge = presenceBadges(
          cellPresence(row.id, "story_open"),
          "script",
          words,
        );
        // attach story presence directly on Segment/Story so hiding `#` never misplaces it
        const presence =
          cellPresenceNode !== undefined && storyBadge !== undefined ? (
            <>
              {cellPresenceNode}
              {storyBadge}
            </>
          ) : (
            (cellPresenceNode ?? storyBadge)
          );
        cells[colId] = {
          value: text,
          display:
            row.kind === "script" ? (
              <span className="flex w-full min-w-0 items-center gap-1">
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={words.openBesideRow(label)}
                  title={words.openBesideRow(label)}
                  className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-subtle hover:text-fg"
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpenBeside(row.id);
                  }}
                >
                  <ChevronRightIcon
                    aria-hidden="true"
                    className="mn-dir-icon size-icon"
                  />
                </button>
                <span className="min-w-0 flex-1 truncate font-medium text-fg">
                  {text}
                </span>
              </span>
            ) : (
              <span className="block truncate ps-7 text-fg">{text}</span>
            ),
          tooltip: text !== "" ? text : undefined,
          presence,
          cornerMark: mark,
          tourTarget,
        };
        break;
      }
      case "writer":
      case "presenter":
      case "type": {
        const text = typeof stored?.value === "string" ? stored.value : "";
        cells[colId] = {
          value: text,
          tooltip: text !== "" ? text : undefined,
          presence: cellPresenceNode,
          cornerMark: mark,
          tourTarget,
        };
        break;
      }
      case "dur":
        cells[colId] = {
          ...buildDurCell({
            row,
            timing,
            offlineMissing,
            liveMs: liveDuration(row.id),
            presence: cellPresenceNode,
            cornerMark: mark,
            words,
            formatters,
          }),
          tourTarget,
        };
        break;
      case "cume":
      case "start":
      case "back": {
        const ms =
          colId === "cume"
            ? timing.cumeMs
            : colId === "start"
              ? timing.startAt
              : timing.backAt;
        const fmt =
          colId === "cume"
            ? formatters.formatDuration
            : formatters.formatClockTime;
        cells[colId] = {
          value: offlineMissing ? words.dash : ms === null ? "" : fmt(ms),
        };
        break;
      }
      case "prompter":
        cells[colId] = {
          value: "",
          display: options.readOnly ? (
            <ReadOnlyPrompterStatus
              rundownId={docId}
              row={row}
              online={options.online}
            />
          ) : (
            <PrompterCell rundownId={docId} rowId={row.id} />
          ),
        };
        break;
    }
  }
  return cells;
}

/** Builds `GridRow[]` from the rundown CRDT snapshot and timing clock. */
export function buildGridRows(options: {
  readonly docId: string;
  readonly rundown: RundownJSON;
  readonly clock: RundownClock;
  readonly columnIds: readonly RundownColumnId[];
  readonly titleColumn: "segment" | "story";
  readonly online: boolean;
  readonly readOnly?: boolean;
  readonly besideDocId?: string | null;
  readonly onDevice: ReadonlySet<string>;
  readonly liveDuration: (rowId: string) => number | null;
  readonly cellPresence: (rowId: string, columnId: string) => readonly string[];
  readonly cornerMark: (rowId: string, columnId: string) => boolean;
  readonly activeCell: GridCellCoord | null;
  readonly tourCell: GridCellCoord | null;
  readonly onBeforeMenuOpen: (rowId: string) => void;
  readonly onOpenBeside: (rowId: string) => void;
  readonly onOpenPrevious: (rowId: string, columnId: RundownColumnId) => void;
  readonly words: UiWordTables["rundown"];
  readonly formatters?: I18nFormatters;
}): readonly GridRow[] {
  const { words } = options;
  const formatters = options.formatters ?? enFormatters();
  const {
    rundown,
    clock,
    titleColumn,
    online,
    onDevice,
    cornerMark,
    activeCell,
    tourCell,
    onBeforeMenuOpen,
    onOpenPrevious,
  } = options;
  const timingById = new Map(clock.rows.map((entry) => [entry.id, entry]));
  const sectionDurs = sectionDurationsByHeader(rundown.rows, clock);
  const besideDocId = options.besideDocId ?? null;

  return rundown.rows.map((row, index) => {
    const timing = timingById.get(row.id) ?? { id: row.id, ...EMPTY_TIMING };
    const title = rowTitleOf(row);
    const label =
      title !== "" ? title : words.rowFallback(timing.number ?? index + 1);
    const readOnly = options.readOnly === true;
    const menu = readOnly ? (
      <ReadOnlyRowMenu
        row={row}
        label={words.rowHandle(label)}
        activeCell={activeCell}
        onBeforeOpen={onBeforeMenuOpen}
        onOpenBeside={options.onOpenBeside}
        onOpenPrevious={onOpenPrevious}
      />
    ) : ROW_MENU_ITEMS.length > 0 ? (
      <RowMenu
        rundownId={options.docId}
        row={row}
        rowIndex={index}
        rowCount={rundown.rows.length}
        label={words.rowHandle(label)}
        activeCell={activeCell}
        onBeforeOpen={onBeforeMenuOpen}
        onOpenPrevious={onOpenPrevious}
      />
    ) : undefined;

    if (row.kind === "header") {
      const storedCell =
        row.cells[titleColumn] ?? row.cells.segment ?? row.cells.story;
      const sectionMs = sectionDurs.get(row.id);
      const sectionDurText =
        sectionMs !== undefined ? formatters.formatDuration(sectionMs) : null;
      return {
        id: row.id,
        kind: "header",
        label,
        cells: {},
        headerValue: title,
        headerDisplay:
          title !== "" && sectionDurText !== null ? (
            <span className="flex w-full min-w-0 items-center justify-between gap-2">
              <span className="min-w-0 truncate">{title}</span>
              <span
                aria-label={words.sectionTotal(sectionDurText)}
                className="shrink-0 font-normal tracking-normal text-fg-muted normal-case tabular-nums"
              >
                {sectionDurText}
              </span>
            </span>
          ) : undefined,
        headerCornerMark: cornerMarkOf(
          storedCell,
          cornerMark(row.id, titleColumn),
          () => onOpenPrevious(row.id, titleColumn),
          words,
          formatters,
        ),
        headerTourTarget:
          tourCell !== null && tourCell.rowId === row.id
            ? "rundown:cell"
            : undefined,
        menu,
      };
    }

    const offlineMissing =
      !online &&
      row.kind === "script" &&
      row.docId !== null &&
      !onDevice.has(row.docId);

    return {
      id: row.id,
      kind: "item",
      label,
      current:
        besideDocId !== null &&
        row.kind === "script" &&
        row.docId === besideDocId,
      cells: buildItemCells({
        ...options,
        words,
        formatters,
        readOnly,
        row,
        label,
        timing,
        offlineMissing,
      }),
      menu,
    };
  });
}
