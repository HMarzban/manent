import { useEffect, useRef } from "react";

const OPENER = '[data-tour="app.palette"]';

/** Calls `close` on a press outside `surface`, as on any popover, but not on the palette's own control. */
export function useOutsidePress(
  surface: { current: HTMLElement | null },
  close: () => void,
): void {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target;
      if (target instanceof Element && target.closest(OPENER) !== null) return;
      if (target instanceof Node && surface.current?.contains(target)) return;
      latest.current();
    };
    document.addEventListener("pointerdown", onPointerDown, { capture: true });
    return () =>
      document.removeEventListener("pointerdown", onPointerDown, {
        capture: true,
      });
  }, [surface]);
}
