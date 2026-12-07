// Cell recent-change corner marks, Previous value popover (`cell_popover`), Restore action and `rundown:cell` hook.
import { restoreCell } from "@manent/crdt";
import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  useI18n,
  useWords,
} from "@manent/ui";
import type { GridCellCoord, RestoredRowPlace } from "@manent/ui";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import type { CSSProperties, ReactNode, RefObject } from "react";
import { useEnvironment, useServices } from "../services/context.tsx";
import { nameOf } from "../services/sync/index-entries.ts";
import { rundownActions } from "../state/rundown.store.ts";
import { columnMenuLabel } from "./columns.tsx";
import { rowTitleOf } from "./dur-format.ts";
import {
  CORNER_MARK_WINDOW_MS,
  STORED_COLUMNS,
  anchorStyleFor,
  formatCellDisplayValue,
  formatPreviousWhen,
  isRecentOtherChange,
  storedCellOf,
  tourCellOf,
} from "./previous-value-model.ts";
import type { RundownSessionControls } from "./rundown-session.ts";
import { useRundownView } from "./rundown-view-store.ts";

export {
  CORNER_MARK_WINDOW_MS,
  formatCellDisplayValue,
  formatPreviousWhen,
  isRecentOtherChange,
  tourCellOf,
} from "./previous-value-model.ts";

function undoLabelOf(
  commands: { state(id: string): { readonly label: string } },
  fallback: string,
): string {
  try {
    return commands.state("edit.undo").label;
  } catch {
    return fallback;
  }
}

/**
 * Returns a predicate `(rowId, columnId) => boolean` true while another person changed that cell in the last minute,
 * scheduling one expiry timer for the soonest-expiring corner mark.
 */
export function useCornerMark(
  docId: string,
): (rowId: string, columnId: string) => boolean {
  const services = useServices();
  const { now, schedule } = useEnvironment();
  const view = useRundownView(docId);
  const [tickCount, tick] = useReducer((count: number) => count + 1, 0);

  const rundown = view?.rundown ?? null;
  const userId = services.userId;

  const { markedKeys, nextExpiryAt } = useMemo(() => {
    const keys = new Set<string>();
    let earliest: number | null = null;
    if (rundown !== null) {
      const current = now();
      for (const row of rundown.rows) {
        for (const col of STORED_COLUMNS) {
          const cell = row.cells[col];
          if (!isRecentOtherChange(cell, userId, current)) continue;
          keys.add(`${row.id}\0${col}`);
          if (row.kind === "header") {
            keys.add(`${row.id}\0segment`);
            keys.add(`${row.id}\0story`);
          }
          const expiresAt = cell!.setAt + CORNER_MARK_WINDOW_MS;
          if (earliest === null || expiresAt < earliest) earliest = expiresAt;
        }
      }
    }
    return { markedKeys: keys, nextExpiryAt: earliest };
  }, [rundown, userId, now, tickCount]);

  useEffect(() => {
    if (nextExpiryAt === null) return;
    const delay = Math.max(1, nextExpiryAt - now());
    return schedule(tick, delay);
  }, [nextExpiryAt, now, schedule]);

  return useCallback(
    (rowId: string, columnId: string) =>
      markedKeys.has(`${rowId}\0${columnId}`),
    [markedKeys],
  );
}

export interface PreviousValueState {
  readonly openCell: GridCellCoord | null;
  readonly tourCell: GridCellCoord | null;
  openFor(rowId: string, columnId: string): void;
  close(): void;
  restore(): void;
}

/**
 * Manages the `cell_popover` open target, `rundown:cell` tour target, and fills the `cells` slot of `rundown.store.ts`
 * with `previousValue` and `restorePrevious`.
 */
export function usePreviousValue(options: {
  readonly docId: string;
  readonly session: RundownSessionControls;
  readonly titleColumn: "segment" | "story";
}): PreviousValueState {
  const { docId, session, titleColumn } = options;
  const services = useServices();
  const { dom, now } = useEnvironment();
  const { formatters } = useI18n();
  const rundownWords = useWords("rundown");
  const outlineWords = useWords("outline");
  const [openCell, setOpenCell] = useState<GridCellCoord | null>(null);

  const stateRef = useRef({
    session,
    titleColumn,
    openCell,
    formatters,
    rundownWords,
    outlineWords,
  });
  stateRef.current = {
    session,
    titleColumn,
    openCell,
    formatters,
    rundownWords,
    outlineWords,
  };

  useEffect(() => {
    setOpenCell(null);
  }, [docId]);

  const close = useCallback((): void => {
    setOpenCell(null);
    dom.restoreFocus();
  }, [dom]);

  const openFor = useCallback(
    (rowId: string, columnId: string): void => {
      const rundown = stateRef.current.session.view.rundown;
      if (rundown === null) return;
      const row = rundown.rows.find((candidate) => candidate.id === rowId);
      if (row === undefined) return;
      const found = storedCellOf(row, columnId);
      if (found === null || found.cell.previous === null) return;
      dom.rememberFocus();
      setOpenCell({
        rowId: row.id,
        columnId:
          row.kind === "header" ? stateRef.current.titleColumn : found.columnId,
      });
    },
    [dom],
  );

  const restore = useCallback((): void => {
    const {
      session: cur,
      titleColumn: titleCol,
      openCell: currentOpen,
      formatters: curFormatters,
      rundownWords: curRundownWords,
      outlineWords: curOutlineWords,
    } = stateRef.current;
    const handle = cur.getHandle();
    const rundown = cur.view.rundown;
    if (handle === null || rundown === null || cur.view.access !== "edit")
      return;
    const coord = currentOpen ?? cur.view.activeCell;
    if (coord === null) return;
    const rowIndex = rundown.rows.findIndex(
      (candidate) => candidate.id === coord.rowId,
    );
    if (rowIndex === -1) return;
    const row = rundown.rows[rowIndex]!;
    const found = storedCellOf(
      row,
      row.kind === "header" ? titleCol : coord.columnId,
    );
    if (found === null || found.cell.previous === null) return;

    restoreCell(handle.doc(), row.id, found.columnId, {
      userId: services.userId,
      now,
    });
    cur.recordUndo({ message: curRundownWords.undidRestore });
    setOpenCell(null);
    dom.restoreFocus();

    const timing = cur.view.clock?.rows.find((entry) => entry.id === row.id);
    const title = rowTitleOf(row);
    const fallbackTitle =
      title !== "" ? title : curRundownWords.rowFallback(rowIndex + 1);
    const place: RestoredRowPlace =
      row.kind === "header" ||
      timing?.number === null ||
      timing?.number === undefined
        ? { kind: "header", title: fallbackTitle }
        : { kind: "row", number: timing.number };
    const restoredText =
      formatCellDisplayValue(
        found.columnId,
        found.cell.previous.value,
        curFormatters,
      ) ?? curRundownWords.dash;
    services.messages.withdraw("rundown.action");
    services.messages.withdraw("rundown.undo");
    services.messages.push({
      id: "rundown.action",
      text: curRundownWords.restoredCell(
        columnMenuLabel(found.columnId, curRundownWords),
        place,
        restoredText,
      ),
      lifetime: "reverse",
      ownWork: false,
      actions: [
        {
          label: undoLabelOf(services.commands, curOutlineWords.undo),
          commandId: "edit.undo",
        },
      ],
    });
  }, [services, now, dom]);

  useEffect(() => {
    const actions = Object.freeze({
      previousValue() {
        const { session: cur, titleColumn: titleCol } = stateRef.current;
        const active = cur.view.activeCell;
        if (active === null) return;
        const row = cur.view.rundown?.rows.find(
          (candidate) => candidate.id === active.rowId,
        );
        if (row === undefined) return;
        openFor(row.id, row.kind === "header" ? titleCol : active.columnId);
      },
      restorePrevious: restore,
    });
    rundownActions.provide("cells", actions);
    return () => {
      if (rundownActions.slot("cells") === actions)
        rundownActions.provide("cells", Object.freeze({}));
    };
  }, [docId, openFor, restore]);

  const tourCell = useMemo(
    () => tourCellOf(session.view.rundown, openCell, titleColumn),
    [session.view.rundown, openCell, titleColumn],
  );

  return { openCell, tourCell, openFor, close, restore };
}

/** Transient `cell_popover` showing who wrote a cell's current value, when, its previous value and a Restore action. */
export function PreviousValuePopover(props: {
  readonly docId: string;
  readonly state: PreviousValueState;
  readonly canEdit: boolean;
  readonly gridContainerRef: RefObject<HTMLDivElement | null>;
}): ReactNode {
  const { docId, state, canEdit, gridContainerRef } = props;
  const { now } = useEnvironment();
  const { formatters } = useI18n();
  const rundownWords = useWords("rundown");
  const view = useRundownView(docId);
  const restoreButtonRef = useRef<HTMLButtonElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [anchorStyle, setAnchorStyle] = useState<CSSProperties>(() => ({
    top: 0,
    left: 0,
    width: 0,
    height: 0,
  }));

  const target = useMemo(() => {
    if (state.openCell === null || view === null || view.rundown === null)
      return null;
    const row = view.rundown.rows.find(
      (candidate) => candidate.id === state.openCell!.rowId,
    );
    if (row === undefined) return null;
    const found = storedCellOf(row, state.openCell.columnId);
    if (found === null || found.cell.previous === null) return null;
    return { row, columnId: found.columnId, cell: found.cell };
  }, [state.openCell, view]);

  useLayoutEffect(() => {
    if (target === null) return;
    setAnchorStyle(anchorStyleFor(state.openCell, gridContainerRef.current));
  }, [target, state.openCell, gridContainerRef]);

  useEffect(() => {
    if (target === null) return;
    if (canEdit) restoreButtonRef.current?.focus();
    else contentRef.current?.focus();
  }, [target, canEdit]);

  if (target === null) return null;

  const who = nameOf(target.cell.userId);
  const when = formatPreviousWhen(target.cell.setAt, now(), formatters);
  const heading = rundownWords.previousValue(who, when);
  const was = rundownWords.wasValue(
    formatCellDisplayValue(
      target.columnId,
      target.cell.previous!.value,
      formatters,
    ),
  );

  return (
    <Popover
      open={true}
      onOpenChange={(next) => {
        if (!next) state.close();
      }}
    >
      <PopoverTrigger
        aria-hidden="true"
        tabIndex={-1}
        style={anchorStyle}
        className="pointer-events-none fixed opacity-0"
      />
      <PopoverContent
        ref={contentRef}
        data-surface="cell_popover"
        data-arrival={canEdit ? undefined : ""}
        tabIndex={canEdit ? undefined : -1}
        side="bottom"
        align="end"
        sideOffset={4}
        aria-label={heading}
        className="w-auto min-w-menu-min max-w-popover gap-2 rounded-surface border border-line bg-overlay p-3 text-ui text-fg shadow-overlay"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="font-medium text-fg tabular-nums">{heading}</span>
          {canEdit ? (
            <Button
              ref={restoreButtonRef}
              type="button"
              variant="outline"
              size="sm"
              data-tour="rundown.restorePrevious"
              className="shrink-0 cursor-pointer hover:bg-subtle"
              onClick={state.restore}
            >
              {rundownWords.restore}
            </Button>
          ) : null}
        </div>
        <p className="text-meta text-fg-muted tabular-nums">{was}</p>
      </PopoverContent>
    </Popover>
  );
}
