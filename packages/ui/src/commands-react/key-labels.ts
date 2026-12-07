// How a chord is written for a person: symbols run together on macOS, names joined by "+" elsewhere.
import type { Chord } from "@manent/commands";
import type { Platform } from "@manent/settings";

const MAC_SYMBOLS: Readonly<Record<string, string>> = Object.freeze({
  Mod: "⌘",
  Control: "⌃",
  Alt: "⌥",
  Shift: "⇧",
  Enter: "↵",
  Backspace: "⌫",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
});

const MAC_WORDS: Readonly<Record<string, string>> = Object.freeze({
  Escape: "Esc",
});

const OTHER_PARTS: Readonly<Record<string, string>> = Object.freeze({
  Mod: "Ctrl",
  Control: "Ctrl",
  Escape: "Esc",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
});

/** "⌘K", "⌥↵", "⇧F6" on macOS; "Ctrl+K", "Ctrl+Shift+Z" on Windows and Linux (with optional localized key labels). */
export function keyLabel(
  chord: Chord,
  platform: Platform,
  labels?: Readonly<Record<string, string>>,
): string {
  // no chord's key is "+", so every "+" separates two parts
  const parts = chord.split("+");
  if (platform === "mac") {
    return parts
      .map(
        (part) =>
          MAC_SYMBOLS[part] ?? labels?.[part] ?? MAC_WORDS[part] ?? part,
      )
      .join("");
  }
  return parts
    .map((part) => labels?.[part] ?? OTHER_PARTS[part] ?? part)
    .join("+");
}
