// Sticky column header row and accessible pointer/keyboard column resize edges.
import { cn } from "cn";
import { useRef } from "react";
import type { ReactNode } from "react";
import { useEdgeResize } from "../../i18n-react/rtl.ts";
import {
  clampColumnWidth,
  columnBounds,
  columnStyle,
  resolveColumnWidth,
} from "./navigation.ts";
import type { GridColumn } from "./types.ts";

const KEY_STEP_PX = 8;
const SHIFT_STEP_PX = 24;

interface ColumnResizeHandleProps {
  readonly column: GridColumn;
  onResize(columnId: string, widthPx: number): void;
}

function ColumnResizeHandle({
  column,
  onResize,
}: ColumnResizeHandleProps): ReactNode {
  const dragRef = useRef<{ offset: number; lastWidth: number } | null>(null);
  const { min, max } = columnBounds(column);
  const width = resolveColumnWidth(column);

  const handlers = useEdgeResize({
    edge: "end",
    value: width,
    min,
    max,
    step: KEY_STEP_PX,
    coarseStep: SHIFT_STEP_PX,
    deltaToValue: (signedDeltaPx) =>
      Math.round((dragRef.current?.offset ?? 0) + signedDeltaPx),
    onChange: (next) => {
      const clamped = clampColumnWidth(column, next);
      if (dragRef.current !== null) {
        if (clamped === dragRef.current.lastWidth) return;
        dragRef.current.lastWidth = clamped;
        onResize(column.id, clamped);
        return;
      }
      if (clamped !== width) onResize(column.id, clamped);
    },
    onReset: () => {
      if (column.defaultWidthPx === undefined) return;
      const next = clampColumnWidth(column, column.defaultWidthPx);
      if (next !== width) onResize(column.id, next);
    },
  });

  const endDrag = (
    event: Parameters<typeof handlers.onPointerUp>[0],
    finish: typeof handlers.onPointerUp,
  ): void => {
    finish(event);
    dragRef.current = null;
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={column.resizeLabel ?? column.accessibleLabel ?? column.label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={width}
      aria-valuetext={column.resizeValueText?.(width)}
      tabIndex={-1}
      data-resize-handle={column.id}
      className="group/resize absolute inset-y-0 end-0 flex w-2 cursor-col-resize items-stretch justify-end select-none"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.stopPropagation();
        const measured =
          event.currentTarget.parentElement?.getBoundingClientRect().width ?? 0;
        const startWidth = measured > 0 ? Math.round(measured) : width;
        dragRef.current = {
          offset: startWidth - width,
          lastWidth: startWidth,
        };
        handlers.onPointerDown(event);
      }}
      onPointerMove={handlers.onPointerMove}
      onPointerUp={(event) => endDrag(event, handlers.onPointerUp)}
      onPointerCancel={(event) => endDrag(event, handlers.onPointerCancel)}
      onDoubleClick={handlers.onDoubleClick}
      onKeyDown={(event) => {
        if (
          event.key === "ArrowLeft" ||
          event.key === "ArrowRight" ||
          event.key === "Home" ||
          event.key === "End"
        ) {
          event.stopPropagation();
        }
        handlers.onKeyDown(event);
      }}
    >
      <span
        aria-hidden="true"
        className="w-0.5 bg-transparent transition-colors group-hover/resize:bg-accent-solid group-focus-visible/resize:bg-accent-solid"
      />
    </div>
  );
}

interface GridHeaderProps {
  readonly columns: readonly GridColumn[];
  readonly onColumnResize?: (columnId: string, widthPx: number) => void;
}

export function GridHeader({
  columns,
  onColumnResize,
}: GridHeaderProps): ReactNode {
  return (
    <div role="rowgroup" className="sticky top-0 z-10 bg-chrome">
      <div
        role="row"
        aria-rowindex={1}
        className="mn-table-head flex w-full items-stretch border-b border-line"
      >
        {columns.map((column, colIndex) => {
          const resizable =
            onColumnResize !== undefined && column.resizable !== false;
          return (
            <div
              key={column.id}
              role="columnheader"
              aria-colindex={colIndex + 1}
              data-tour={column.tourTarget}
              style={columnStyle(column)}
              className={cn(
                "relative flex min-h-row min-w-0 items-center border-e border-line px-3 last:border-e-0",
                column.numeric && "mn-num",
              )}
            >
              {column.accessibleLabel === undefined ? (
                <span className="truncate">{column.label}</span>
              ) : (
                <>
                  <span aria-hidden="true" className="truncate">
                    {column.label}
                  </span>
                  <span className="sr-only">{column.accessibleLabel}</span>
                </>
              )}
              {resizable ? (
                <ColumnResizeHandle column={column} onResize={onColumnResize} />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
