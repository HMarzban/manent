// Shared DOM primitives for the Tour spotlight, pointer overlay, and Showcase adapters.

/** Escapes a string for safe interpolation inside a CSS attribute selector. */
export function escapeCss(value: string): string {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(value);
  }
  return value.replaceAll(/([^a-zA-Z0-9_-])/g, "\\$1");
}

/** True when the user prefers reduced motion in the active browser window. */
export function prefersReducedMotion(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Cancels a Web Animation without throwing if it is already inactive. */
export function cancelSafe(animation: Animation | null): void {
  if (animation === null) return;
  try {
    animation.cancel();
  } catch {
    // animation already inactive
  }
}

/** True when `el` is connected to the document and not hidden via `[hidden]` or CSS. */
export function isElementVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  if (el.hasAttribute("hidden") || el.closest("[hidden]") !== null) {
    return false;
  }
  const style =
    typeof window !== "undefined" &&
    typeof window.getComputedStyle === "function"
      ? window.getComputedStyle(el)
      : null;
  if (
    style !== null &&
    (style.display === "none" || style.visibility === "hidden")
  ) {
    return false;
  }
  return true;
}

/** Returns the first visible connected element, falling back to the first connected one. */
export function firstVisibleElement(
  nodes: Iterable<HTMLElement>,
): HTMLElement | null {
  let fallback: HTMLElement | null = null;
  for (const node of nodes) {
    if (!node.isConnected) continue;
    if (fallback === null) fallback = node;
    if (isElementVisible(node)) return node;
  }
  return fallback;
}
