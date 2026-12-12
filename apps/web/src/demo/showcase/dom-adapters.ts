// DOM interaction drivers (scroll/measure, semantic click, toggle, controlled typing, keys, folder moves) for the Live Demo Showcase.
import { seedProject, typingStepDelays } from "@manent/demo";
import type { ActionTarget, ShowcaseKey, ShowcaseSpeed } from "@manent/demo";
import type { DemoPoint, DemoRect } from "../../editor-host/demo-port.ts";
import type { PersonServices } from "../../services/ports.ts";
import { editorBlockElement } from "./target-resolver.ts";

export { resolveTargetElement, waitForDomTarget } from "./target-resolver.ts";

function nextFrame(signal: AbortSignal): Promise<void> {
  if (signal.aborted || typeof requestAnimationFrame !== "function") {
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    const onAbort = (): void => resolve();
    signal.addEventListener("abort", onAbort, { once: true });
    requestAnimationFrame(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    });
  });
}

/** Measures the live viewport pointer anchor for an editor block, falling back to `fallbackRect` when unmounted. */
export function measureEditorBlockPoint(
  blockId: string,
  fallbackRect: DemoRect,
): {
  readonly element: Element | null;
  readonly x: number;
  readonly y: number;
} {
  const element = editorBlockElement(blockId);
  const box = element?.getBoundingClientRect?.() ?? null;
  const r =
    box && (box.width > 0 || box.height > 0)
      ? { x: box.left, y: box.top, width: box.width, height: box.height }
      : fallbackRect;
  return {
    element,
    x: r.x + Math.min(r.width * 0.7, 220),
    y: r.y + r.height / 2,
  };
}

/** Extracts a concise accessible label (<= 24 chars) for spotlight callouts, or null when absent or verbose. */
export function shortAccessibleLabel(el: Element): string | null {
  const raw = el.getAttribute("aria-label") ?? el.textContent ?? "";
  const cleaned = raw.replaceAll(/\s+/g, " ").trim();
  return cleaned.length > 0 && cleaned.length <= 24 ? cleaned : null;
}

/**
 * Scrolls an off-screen element into view once, waits one animation frame when scrolled,
 * then performs a single `getBoundingClientRect()` read returning its viewport centre.
 */
export async function scrollAndMeasure(
  el: HTMLElement,
  reducedMotion: boolean,
  signal: AbortSignal,
): Promise<DemoPoint> {
  let rect = el.getBoundingClientRect();
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const offscreen =
    rect.bottom < 44 ||
    rect.top > vh - 16 ||
    rect.right < 8 ||
    rect.left > vw - 8;

  if (offscreen && typeof el.scrollIntoView === "function") {
    try {
      el.scrollIntoView({
        block: "nearest",
        inline: "nearest",
        behavior: reducedMotion ? "auto" : "smooth",
      });
    } catch {
      el.scrollIntoView();
    }
    await nextFrame(signal);
    if (!signal.aborted && el.isConnected) rect = el.getBoundingClientRect();
  }
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

/** Executes a semantic DOM click for `target`, handling Board Scene Peek and EditableGrid inline edit entry cleanly. */
export function clickDomElement(
  el: HTMLElement,
  target: ActionTarget,
): boolean {
  if (!el.isConnected) return false;
  const expanded = el.getAttribute("aria-expanded") === "true";

  // Keep footnotes, Scripted folder (Ch. 02 replay), and Storylines dropdown open when already expanded.
  if (
    (target.kind === "tour" &&
      target.id === "details:footnotes" &&
      target.sub === undefined &&
      expanded) ||
    (target.kind === "demoTarget" &&
      target.id === "library-folder-scripted" &&
      expanded) ||
    (target.kind === "demoTarget" &&
      target.id === "board-storylines" &&
      (expanded || el.hasAttribute("data-popup-open")))
  ) {
    return true;
  }

  // Close the Storylines menu after toggling Storyline C filter back off so it never covers Scene Peek cards.
  if (target.kind === "demoTarget" && target.id === "board-filter-c") {
    const wasChecked =
      el.getAttribute("aria-checked") === "true" ||
      el.hasAttribute("data-checked");
    el.click();
    if (wasChecked) dispatchShowcaseKey("Escape", el);
    return true;
  }

  if (target.kind === "boardCard") {
    el.click();
    if (el.querySelector(".mn-board-scene-pill")) {
      el.dispatchEvent(
        new KeyboardEvent("keydown", { key: "i", bubbles: true }),
      );
    }
    return true;
  }

  if (target.kind === "rundownCell" && target.col === "dur") {
    el.click();
    if (!el.querySelector("input")) {
      el.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    }
    return true;
  }

  el.click();
  return true;
}

/** Sets a toggle (`switch`, checkbox, 2-option `Segmented`, or `aria-pressed` button) to `want`. */
export function toggleDomElement(el: HTMLElement, want: boolean): boolean {
  if (!el.isConnected) return false;
  const switchEl =
    el.getAttribute("role") === "switch"
      ? el
      : el.querySelector<HTMLElement>('[role="switch"]');
  if (switchEl) {
    if ((switchEl.getAttribute("aria-checked") === "true") !== want) {
      switchEl.click();
    }
    return true;
  }
  const checkbox =
    el instanceof HTMLInputElement && el.type === "checkbox"
      ? el
      : el.querySelector<HTMLInputElement>('input[type="checkbox"]');
  if (checkbox) {
    if (checkbox.checked !== want) checkbox.click();
    return true;
  }
  const segments = el.querySelectorAll<HTMLElement>(
    '[data-slot="toggle-group-item"]',
  );
  if (segments.length >= 2) {
    const chosen = segments[want ? 1 : 0];
    if (chosen) {
      if (chosen.getAttribute("aria-pressed") !== "true") chosen.click();
      return true;
    }
  }
  if (el.hasAttribute("aria-pressed")) {
    if ((el.getAttribute("aria-pressed") === "true") !== want) el.click();
    return true;
  }
  el.click();
  return true;
}

/** Updates a React-controlled `<input>` or `<textarea>` cleanly via the native prototype value setter. */
export function setControlledInputValue(
  input: HTMLInputElement | HTMLTextAreaElement,
  value: string,
): void {
  const proto =
    input instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  if (setter) setter.call(input, value);
  else input.value = value;
  try {
    input.dispatchEvent(
      new InputEvent("input", { bubbles: true, data: value }),
    );
  } catch {
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

/** Executes deterministic human-cadence typing steps, catching up behind-schedule characters on slow devices. */
export async function runTypingSteps(options: {
  readonly text: string;
  readonly seedKey: string;
  readonly cadence: "human" | "fast";
  readonly speed: ShowcaseSpeed;
  readonly typo?: { readonly at: number; readonly wrong: string };
  readonly sleep: (ms: number, signal: AbortSignal) => Promise<void>;
  readonly signal: AbortSignal;
  readonly isLive: () => boolean;
  readonly now?: () => number;
  readonly onChars: (text: string) => void;
  readonly onBackspace: (count: number) => void;
}): Promise<boolean> {
  const steps = typingStepDelays(
    options.text,
    options.seedKey,
    options.cadence,
    options.speed,
    options.typo,
  );
  const readNow = options.now ?? null;
  let dueAt = readNow ? readNow() : 0;
  let i = 0;
  while (i < steps.length) {
    if (options.signal.aborted || !options.isLive()) return false;
    const first = steps[i]!;
    if (readNow === null) {
      if (first.delayMs > 0) await options.sleep(first.delayMs, options.signal);
      if (options.signal.aborted || !options.isLive()) return false;
      i += 1;
      if (first.kind === "backspace") options.onBackspace(1);
      else options.onChars(first.char);
      continue;
    }
    dueAt += first.delayMs;
    const waitMs = dueAt - readNow();
    if (waitMs > 0) await options.sleep(waitMs, options.signal);
    if (options.signal.aborted || !options.isLive()) return false;
    const current = readNow();
    if (first.kind === "backspace") {
      let count = 1;
      i += 1;
      while (
        i < steps.length &&
        steps[i]!.kind === "backspace" &&
        dueAt + steps[i]!.delayMs <= current
      ) {
        dueAt += steps[i]!.delayMs;
        count += 1;
        i += 1;
      }
      options.onBackspace(count);
    } else {
      let chunk = first.char;
      i += 1;
      while (i < steps.length && dueAt + steps[i]!.delayMs <= current) {
        const next = steps[i]!;
        if (next.kind !== "char") break;
        dueAt += next.delayMs;
        chunk += next.char;
        i += 1;
      }
      options.onChars(chunk);
    }
  }
  return !options.signal.aborted;
}

/** Streams characters into a React-controlled `<input>` or `<textarea>` with deterministic human cadence. */
export async function typeIntoDomControl(options: {
  readonly element: HTMLElement;
  readonly text: string;
  readonly seedKey: string;
  readonly cadence: "human" | "fast";
  readonly speed: ShowcaseSpeed;
  readonly typo?: { readonly at: number; readonly wrong: string };
  readonly replace?: boolean;
  readonly submit?: boolean;
  readonly now?: () => number;
  readonly sleep: (ms: number, signal: AbortSignal) => Promise<void>;
  readonly signal: AbortSignal;
}): Promise<boolean> {
  const el = options.element;
  const input =
    el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
      ? el
      : el.querySelector<HTMLInputElement | HTMLTextAreaElement>(
          "input, textarea",
        );
  if (!input || options.signal.aborted) return false;
  const wait = waitForDemoControls(options.signal);
  if (wait) await wait;
  if (options.signal.aborted || !input.isConnected) return false;
  input.focus();
  let current = options.replace ? "" : input.value;
  if (options.replace && input.value !== "") setControlledInputValue(input, "");

  const ok = await runTypingSteps({
    ...options,
    isLive: () => input.isConnected,
    onChars: (text) => {
      current += text;
      setControlledInputValue(input, current);
    },
    onBackspace: (count) => {
      current = current.slice(0, -count);
      setControlledInputValue(input, current);
    },
  });
  if (ok && options.submit && input.isConnected) {
    dispatchShowcaseKey("Enter", input);
  }
  return ok;
}

/** Dispatches a synthetic (`isTrusted: false`) keyboard event for declarative `pressKey` actions. */
export function dispatchShowcaseKey(
  key: ShowcaseKey,
  targetEl?: HTMLElement | null,
): void {
  if (typeof document === "undefined") return;
  const shiftKey = key === "Shift+Tab";
  const keyName = shiftKey ? "Tab" : key;
  const target =
    targetEl ??
    (document.activeElement instanceof HTMLElement
      ? document.activeElement
      : document.body);
  target?.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: keyName,
      code: keyName,
      shiftKey,
      bubbles: true,
      cancelable: true,
    }),
  );
}

const demoControlsOpen = () =>
  document.querySelector("[data-demo-controls]:not([data-closed])");

/** Scripted clicks and Escape must leave the visitor's Controls popover alone.
 * Continue as soon as it closes, or release the observer on a chapter change. */
export function waitForDemoControls(signal: AbortSignal): Promise<void> | null {
  if (signal.aborted || !demoControlsOpen()) return null;
  return new Promise((resolve) => {
    const done = () => {
      observer.disconnect();
      signal.removeEventListener("abort", done);
      resolve();
    };
    const observer = new MutationObserver(() => {
      if (!demoControlsOpen()) done();
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ["data-closed"],
    });
    signal.addEventListener("abort", done, { once: true });
  });
}

/** Moves a seeded project to a workspace folder (or root when `folderId === null`) via real CRDT `services.folders.moveProject`. */
export async function moveLibraryProjectToFolder(
  services: PersonServices,
  params: {
    readonly workspaceId: string;
    readonly projectKey: string;
    readonly folderId: string | null;
  },
): Promise<{
  readonly projectId: string;
  readonly previousFolderId: string | null;
} | null> {
  try {
    const project = seedProject(params.projectKey);
    const { previousFolderId } = await services.folders.moveProject(
      params.workspaceId,
      project.projectId,
      params.folderId,
    );
    return { projectId: project.projectId, previousFolderId };
  } catch {
    return null;
  }
}
