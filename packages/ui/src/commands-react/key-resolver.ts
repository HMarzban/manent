// The page's one matcher for the editor's keys: the same library match the global keys use, with layout guards and typing kept out.
import { matchesKeyboardEvent, parseHotkey } from "@tanstack/react-hotkeys";
import type { Chord } from "@manent/commands";
import type { Platform } from "@manent/settings";

/** The id of the command a key press runs, or null; structurally the editor's own resolver type. */
export type KeyResolver = (event: KeyboardEvent) => string | null;

const DIGIT_CODE = /^Digit[0-9]$/;
const BRACKET_CODES: Readonly<Record<string, string>> = Object.freeze({
  "[": "BracketLeft",
  "]": "BracketRight",
});

/**
 * Matches a chord against a KeyboardEvent across international keyboard layouts:
 * - Prevents French AZERTY `Digit6` (`key: "-"`) from colliding with `Mod+-` (`view.zoomOut`).
 * - Falls back to physical `BracketLeft`/`BracketRight` codes when `[` or `]` produce dead or remapped keys (AZERTY, Spanish, Arabic).
 */
export function matchesChordEvent(
  event: KeyboardEvent,
  chord: Chord,
  platform?: Platform,
): boolean {
  const parsed = parseHotkey(chord, platform);
  const key = "key" in parsed ? parsed.key : undefined;
  if (key === "-" && DIGIT_CODE.test(event.code)) return false;
  if (matchesKeyboardEvent(event, parsed, platform)) return true;
  if (key === undefined) return false;
  const bracketCode = BRACKET_CODES[key];
  if (bracketCode === undefined || event.code !== bracketCode) return false;
  return (
    event.ctrlKey === parsed.ctrl &&
    event.metaKey === parsed.meta &&
    event.altKey === parsed.alt &&
    event.shiftKey === parsed.shift
  );
}

/** A press with no Control, Meta or Alt that types one character, whatever its Shift. */
function typesCharacter(event: KeyboardEvent): boolean {
  return (
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    [...event.key].length === 1
  );
}

/**
 * Answers the first entry of `table()` whose chord the press matches. A typed character and a press
 * while an input method is composing answer null at once, without reading the table.
 */
export function createKeyResolver(options: {
  table: () => readonly { id: string; chord: Chord }[];
  platform?: Platform;
}): KeyResolver {
  return (event) => {
    if (event.isComposing || typesCharacter(event)) return null;
    return (
      options
        .table()
        .find(({ chord }) => matchesChordEvent(event, chord, options.platform))
        ?.id ?? null
    );
  };
}
