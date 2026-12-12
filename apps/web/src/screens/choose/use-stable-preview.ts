import type { LocaleId } from "@manent/i18n";
import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

/** At the bottom of the chooser a shorter preview clamps the scroll position and can move
 * the card out from under a pressed pointer. Keep the tallest desk seen at this width and locale. */
export function useStablePreview(
  locale: LocaleId,
): RefObject<HTMLDivElement | null> {
  const preview = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const body = preview.current;
    const desk = body?.parentElement;
    if (!body || !desk || typeof ResizeObserver === "undefined") return;
    let width = desk.clientWidth;
    const reserve = (): void => {
      if (width !== desk.clientWidth) {
        width = desk.clientWidth;
        desk.style.minHeight = "";
      }
      desk.style.minHeight = `${desk.getBoundingClientRect().height}px`;
    };
    reserve();
    // Observing the changing content keeps the parent's minimum height out of the measurement loop.
    const observer = new ResizeObserver(reserve);
    observer.observe(body);
    return () => {
      observer.disconnect();
      desk.style.minHeight = "";
    };
  }, [locale]);
  return preview;
}
