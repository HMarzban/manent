// Shared RTL DOM direction probe, horizontal arrow-key step helper and unified pointer/keyboard edge resizer.
import { useCallback, useRef } from "react";
import type { KeyboardEvent, PointerEvent } from "react";

/**
 * Returns whether `el` resolves to right-to-left direction.
 * Checks the nearest explicit `[dir]` ancestor first (accurate in both browsers and HappyDOM tests and across
 * nested `dir="ltr"` islands), falling back to `getComputedStyle(el).direction`.
 */
export function isRtlElement(el: Element | null): boolean {
  if (el === null) return false;
  const explicit = el.closest("[dir]")?.getAttribute("dir")?.toLowerCase();
  if (explicit === "rtl") return true;
  if (explicit === "ltr") return false;
  const view = el.ownerDocument?.defaultView;
  return view !== null && view !== undefined
    ? view.getComputedStyle(el).direction === "rtl"
    : false;
}

/**
 * Maps `ArrowLeft` / `ArrowRight` to a logical inline step (`-1` toward inline-start, `+1` toward inline-end, `0`
 * for other keys), honouring `el`'s resolved direction with zero allocations.
 */
export function horizontalStep(key: string, el: Element | null): -1 | 0 | 1 {
  if (key !== "ArrowLeft" && key !== "ArrowRight") return 0;
  const raw: -1 | 1 = key === "ArrowRight" ? 1 : -1;
  return isRtlElement(el) ? (raw === 1 ? -1 : 1) : raw;
}

export interface EdgeResizeOptions {
  /** `"end"` widens moving +X in LTR / -X in RTL (LeftPanel, GridHeader); `"start"` widens moving -X in LTR / +X in RTL (SidePosition, BesideFrame). */
  readonly edge: "start" | "end";
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly fineStep?: number;
  readonly coarseStep?: number;
  /** Converts signed pixel delta (positive = widen) into the caller's unit (default: 1:1 pixels). */
  readonly deltaToValue?: (
    signedDeltaPx: number,
    target: HTMLElement,
  ) => number;
  readonly onChange: (next: number) => void;
  readonly onCommit?: (next: number) => void;
  readonly onReset?: () => void;
  readonly disabled?: boolean;
}

export interface EdgeResizeHandlers {
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerUp: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerCancel: (event: PointerEvent<HTMLElement>) => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  readonly onDoubleClick: () => void;
}

interface DragState {
  readonly pointerId: number;
  readonly originX: number;
  readonly originValue: number;
  readonly sign: 1 | -1;
  lastValue: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const signFor = (edge: "start" | "end", el: Element | null): 1 | -1 =>
  ((edge === "end" ? 1 : -1) * (isRtlElement(el) ? -1 : 1)) as 1 | -1;

/** Unified pointer and keyboard resize handlers obeying the single LTR/RTL edge sign law. */
export function useEdgeResize(options: EdgeResizeOptions): EdgeResizeHandlers {
  const {
    edge,
    value,
    min,
    max,
    step,
    fineStep,
    coarseStep,
    deltaToValue,
    onChange,
    onCommit,
    onReset,
    disabled = false,
  } = options;
  const dragRef = useRef<DragState | null>(null);

  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (disabled || event.button !== 0) return;
      event.preventDefault();
      const target = event.currentTarget;
      target.setPointerCapture?.(event.pointerId);
      dragRef.current = {
        pointerId: event.pointerId,
        originX: event.clientX,
        originValue: value,
        sign: signFor(edge, target),
        lastValue: value,
      };
    },
    [disabled, edge, value],
  );

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const drag = dragRef.current;
      if (drag === null || drag.pointerId !== event.pointerId) return;
      const signedDeltaPx = drag.sign * (event.clientX - drag.originX);
      const delta = deltaToValue
        ? deltaToValue(signedDeltaPx, event.currentTarget)
        : signedDeltaPx;
      const next = clamp(drag.originValue + delta, min, max);
      if (next === drag.lastValue) return;
      drag.lastValue = next;
      onChange(next);
    },
    [deltaToValue, max, min, onChange],
  );

  const endDrag = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const drag = dragRef.current;
      if (drag === null || drag.pointerId !== event.pointerId) return;
      dragRef.current = null;
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      onCommit?.(drag.lastValue);
    },
    [onCommit],
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (disabled) return;
      if (event.key === "Home") {
        event.preventDefault();
        onChange(min);
        onCommit?.(min);
        return;
      }
      if (event.key === "End") {
        event.preventDefault();
        onChange(max);
        onCommit?.(max);
        return;
      }
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const physical: 1 | -1 = event.key === "ArrowRight" ? 1 : -1;
      const direction = signFor(edge, event.currentTarget) * physical;
      const stride = event.shiftKey
        ? (coarseStep ?? step * 4)
        : event.altKey
          ? (fineStep ?? step)
          : step;
      const next = clamp(value + direction * stride, min, max);
      onChange(next);
      onCommit?.(next);
    },
    [
      coarseStep,
      disabled,
      edge,
      fineStep,
      max,
      min,
      onChange,
      onCommit,
      step,
      value,
    ],
  );

  const onDoubleClick = useCallback(() => {
    if (!disabled) onReset?.();
  }, [disabled, onReset]);

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
    onKeyDown,
    onDoubleClick,
  };
}
