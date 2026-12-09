// Physical `event.code` fallback for ProseMirror keymaps on non-Latin (e.g. Arabic) keyboard layouts.
import { keydownHandler } from "prosemirror-keymap";
import type { Command } from "prosemirror-state";
import type { EditorView } from "prosemirror-view";

const CODE_TO_LETTER: Readonly<Record<string, string>> = Object.freeze({
  KeyA: "a",
  KeyB: "b",
  KeyC: "c",
  KeyD: "d",
  KeyE: "e",
  KeyF: "f",
  KeyG: "g",
  KeyH: "h",
  KeyI: "i",
  KeyJ: "j",
  KeyK: "k",
  KeyL: "l",
  KeyM: "m",
  KeyN: "n",
  KeyO: "o",
  KeyP: "p",
  KeyQ: "q",
  KeyR: "r",
  KeyS: "s",
  KeyT: "t",
  KeyU: "u",
  KeyV: "v",
  KeyW: "w",
  KeyX: "x",
  KeyY: "y",
  KeyZ: "z",
});

/**
 * Maps physical `event.code` (`KeyA`–`KeyZ`) to its ASCII letter only when the active keyboard layout produced a
 * non-ASCII character (e.g. Arabic `ش`/`ئ` or ligature `لا`), `keyCode === 0`, or Arabic PC `Shift+KeyZ` (`~`),
 * leaving Latin remappings (AZERTY/QWERTZ/Dvorak) intact.
 */
export function fallbackLatinKey(event: KeyboardEvent): string | null {
  const mapped = CODE_TO_LETTER[event.code];
  if (mapped === undefined) return null;
  if (
    event.keyCode === 0 ||
    (event.key.length > 0 && event.key.charCodeAt(0) > 0x7f) ||
    (event.code === "KeyZ" && event.shiftKey && event.key === "~")
  ) {
    return mapped;
  }
  return null;
}

/** Wraps `prosemirror-keymap`'s `keydownHandler` with `event.code` fallback for non-Latin keyboard layouts. */
export function keydownWithCodeFallback(
  bindings: Record<string, Command>,
): (view: EditorView, event: KeyboardEvent) => boolean {
  const base = keydownHandler(bindings);
  return (view, event) => {
    if (base(view, event)) return true;
    const key = fallbackLatinKey(event);
    if (key === null) return false;
    const synthetic = {
      key,
      code: event.code,
      keyCode: key.toUpperCase().charCodeAt(0),
      altKey: event.altKey,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      shiftKey: event.shiftKey,
    } as KeyboardEvent;
    return base(view, synthetic);
  };
}
