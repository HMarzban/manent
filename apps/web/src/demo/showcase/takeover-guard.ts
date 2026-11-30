// Trusted workspace interaction detector for instant, respectful "Your turn" takeover.
// Active strictly during "playing" or "ambient"; ignores synthetic events, Demo chrome, modifiers and F6.

type TakeoverReason = "pointer" | "wheel" | "keyboard";

const IGNORED_KEYS: ReadonlySet<string> = new Set([
  "Shift",
  "Control",
  "Alt",
  "Meta",
  "AltGraph",
  "CapsLock",
  "NumLock",
  "ScrollLock",
  "Fn",
  "OS",
  "ContextMenu",
  "F6",
]);

function elementFromNode(node: EventTarget | null): Element | null {
  if (node === null) return null;
  if (node instanceof Element) return node;
  if (node instanceof Node) return node.parentElement;
  return null;
}

function isInsideDemoSurface(event: Event): boolean {
  if (typeof event.composedPath === "function") {
    for (const entry of event.composedPath()) {
      const el = elementFromNode(entry);
      if (
        el !== null &&
        (el.getAttribute("data-surface") === "demo" ||
          el.getAttribute("data-tour-chrome") === "true")
      ) {
        return true;
      }
    }
  }
  const target = elementFromNode(event.target);
  if (target === null) return false;
  return (
    target.closest('[data-surface="demo"], [data-tour-chrome="true"]') !== null
  );
}

/**
 * Classifies whether `event` represents a genuine human takeover inside the application workspace.
 * Returns null for synthetic events, modifier keys, F6 region jumps, and clicks inside Demo chrome.
 */
export function isWorkspaceTakeoverEvent(event: Event): TakeoverReason | null {
  if (!event.isTrusted) return null;
  if (isInsideDemoSurface(event)) return null;

  if (event.type === "pointerdown") return "pointer";
  if (event.type === "wheel") return "wheel";
  if (event.type === "keydown") {
    const key =
      "key" in event && typeof event.key === "string" ? event.key : "";
    if (key === "" || IGNORED_KEYS.has(key)) return null;
    return "keyboard";
  }
  return null;
}

/**
 * Installs passive capture listeners on `target` (defaults to `window`) and calls `onTakeover`
 * on the first trusted workspace interaction without stealing focus or calling `preventDefault`.
 */
export function installTakeoverGuard(options: {
  readonly onTakeover: (reason: TakeoverReason) => void;
  readonly target?: EventTarget;
}): () => void {
  const target =
    options.target ?? (typeof window !== "undefined" ? window : null);
  if (target === null) return () => {};

  const handle = (event: Event): void => {
    const reason = isWorkspaceTakeoverEvent(event);
    if (reason !== null) options.onTakeover(reason);
  };

  const listenerOptions: AddEventListenerOptions = {
    capture: true,
    passive: true,
  };
  target.addEventListener("pointerdown", handle, listenerOptions);
  target.addEventListener("wheel", handle, listenerOptions);
  target.addEventListener("keydown", handle, listenerOptions);

  return () => {
    target.removeEventListener("pointerdown", handle, listenerOptions);
    target.removeEventListener("wheel", handle, listenerOptions);
    target.removeEventListener("keydown", handle, listenerOptions);
  };
}
