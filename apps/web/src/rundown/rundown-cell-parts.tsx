// Reusable cell-rendering pieces for the rundown grid: Dur cell, presence badges and corner marks.
import type { I18nFormatters } from "@manent/i18n";
import type { RowTiming } from "@manent/pagination";
import type {
  RundownCellJSON,
  RundownColumnId,
  RundownRowJSON,
} from "@manent/schema";
import { Avatar } from "@manent/ui";
import type {
  GridCell,
  GridColumn,
  GridCornerMark,
  UiWordTables,
} from "@manent/ui";
import type { ReactNode } from "react";
import { initialsOf } from "../initials.ts";
import { fullNameOf, nameOf } from "../services/sync/index-entries.ts";
import {
  COLUMN_MAX_WIDTH_PX,
  COLUMN_MIN_WIDTH_PX,
  DEFAULT_COLUMN_WIDTHS_PX,
  columnMenuLabel,
} from "./columns.tsx";
import type { RundownColumnPrefs } from "./columns.tsx";
import type { RundownPerson } from "./rundown-access.ts";
import { WriterEditor } from "./writer-editor.tsx";

const EDITABLE_COLUMNS = new Set<RundownColumnId>([
  "segment",
  "story",
  "writer",
  "presenter",
  "type",
  "dur",
]);
const NUMERIC_COLUMNS = new Set<RundownColumnId>([
  "number",
  "dur",
  "cume",
  "start",
  "back",
]);
const FLEX_COLUMNS = new Set<RundownColumnId>(["segment", "story", "prompter"]);

/** Builds `GridColumn[]` for the rundown's kind with personal widths, hidden flags and resize accessibility labels. */
export function buildGridColumns(options: {
  readonly columnIds: readonly RundownColumnId[];
  readonly prefs: RundownColumnPrefs;
  readonly people: readonly RundownPerson[];
  readonly words: UiWordTables["rundown"];
}): readonly GridColumn[] {
  const { words } = options;
  const hiddenSet = new Set(options.prefs.hidden);
  return options.columnIds.map((id) => {
    const accessible = columnMenuLabel(id, words);
    const widthPx = options.prefs.widthsPx[id];
    const isFlex = FLEX_COLUMNS.has(id) && widthPx === undefined;
    return {
      id,
      label: words.columns[id],
      accessibleLabel: id === "number" ? words.rowNumber : undefined,
      numeric: NUMERIC_COLUMNS.has(id),
      editable: EDITABLE_COLUMNS.has(id),
      hidden: hiddenSet.has(id),
      widthPx,
      defaultWidthPx: DEFAULT_COLUMN_WIDTHS_PX[id],
      minWidthPx: COLUMN_MIN_WIDTH_PX,
      maxWidthPx: COLUMN_MAX_WIDTH_PX,
      flex: isFlex,
      resizeLabel: words.resizeColumn(accessible),
      resizeValueText: words.resizeValue,
      renderEditor:
        id === "writer"
          ? (context) => (
              <WriterEditor context={context} people={options.people} />
            )
          : undefined,
      tourTarget: id === "prompter" ? "rundown:prompter_column" : undefined,
    };
  });
}

export function presenceBadges(
  userIds: readonly string[],
  kind: "cell" | "script",
  words: Pick<UiWordTables["rundown"], "scriptOpen" | "editingCell">,
): ReactNode | undefined {
  if (userIds.length === 0) return undefined;
  const firstNames = userIds.map(nameOf);
  const label =
    kind === "script"
      ? words.scriptOpen(firstNames)
      : words.editingCell(firstNames);
  return (
    <span
      role="img"
      aria-label={label}
      className="inline-flex items-center gap-1"
    >
      {userIds.slice(0, 3).map((uid, idx) => {
        const full = fullNameOf(uid);
        return (
          <Avatar
            key={uid}
            name={full}
            initials={initialsOf(full)}
            colour={(idx % 10) + 1}
            size="sm"
            decorative
          />
        );
      })}
    </span>
  );
}

export function cornerMarkOf(
  cell: RundownCellJSON | undefined,
  marked: boolean,
  openPrevious: () => void,
  words: Pick<UiWordTables["rundown"], "changedAt">,
  formatters: Pick<I18nFormatters, "formatTime">,
): GridCornerMark | null {
  if (!marked || cell === undefined) return null;
  return {
    label: words.changedAt(
      nameOf(cell.userId),
      formatters.formatTime(cell.setAt),
    ),
    onOpen: openPrevious,
  };
}

export function buildDurCell(options: {
  readonly row: RundownRowJSON;
  readonly timing: RowTiming;
  readonly offlineMissing: boolean;
  readonly liveMs: number | null;
  readonly presence: ReactNode | undefined;
  readonly cornerMark: GridCornerMark | null;
  readonly words: Pick<
    UiWordTables["rundown"],
    "dash" | "liveDuration" | "typedOverScript"
  >;
  readonly formatters: Pick<I18nFormatters, "formatDuration">;
}): GridCell {
  const {
    row,
    timing,
    offlineMissing,
    liveMs,
    presence,
    cornerMark,
    words,
    formatters,
  } = options;
  const typedRaw = row.cells.dur?.value;
  const typedMs = typeof typedRaw === "number" ? typedRaw : null;
  const editValue =
    typedMs !== null
      ? formatters.formatDuration(typedMs)
      : timing.durMs !== null
        ? formatters.formatDuration(timing.durMs)
        : "";
  if (offlineMissing) {
    return {
      value: editValue,
      display: words.dash,
      presence,
      cornerMark,
    };
  }
  const formatted =
    timing.durMs === null ? "" : formatters.formatDuration(timing.durMs);
  if (typedMs === null && liveMs !== null) {
    const liveLabel = words.liveDuration(formatted);
    return {
      value: editValue,
      display: (
        <span
          data-live-dur="true"
          className="inline-flex items-center justify-end gap-1"
        >
          <span>{formatted}</span>
          <svg
            width="6"
            height="6"
            viewBox="0 0 6 6"
            aria-hidden="true"
            className="shrink-0 text-fg-accent"
          >
            <circle cx="3" cy="3" r="3" fill="currentColor" />
          </svg>
        </span>
      ),
      accessibleLabel: liveLabel,
      tooltip: liveLabel,
      presence,
      cornerMark,
    };
  }
  const overrideNote =
    typedMs !== null && row.kind === "script" && row.durationMs !== null
      ? words.typedOverScript(formatters.formatDuration(row.durationMs))
      : undefined;
  return {
    value: formatted,
    display:
      overrideNote !== undefined ? (
        <span className="mn-dur-override">{formatted}</span>
      ) : undefined,
    tooltip: overrideNote,
    accessibleLabel: overrideNote ? `${formatted}. ${overrideNote}` : undefined,
    presence,
    cornerMark,
  };
}
