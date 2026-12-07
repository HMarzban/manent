// The keys that work everywhere on the page, registered once on the document.
import { COMMANDS } from "@manent/commands";
import type { Chord, CommandService } from "@manent/commands";
import { normalizeHotkey, useHotkeys } from "@tanstack/react-hotkeys";
import { useEffect, useMemo } from "react";
import { useSubscribable } from "../subscribable/use-subscribable.ts";
import { useCommands } from "./commands-context.tsx";
import { matchesChordEvent } from "./key-resolver.ts";

const GLOBAL_IDS: ReadonlySet<string> = new Set(
  COMMANDS.filter((c) => c.scope === "global").map((c) => c.id),
);

// a function key types nothing, so it is ours in a field and in the page as well
const FUNCTION_KEY = /^(.+\+)?F\d{1,2}$/;

function isBracketChord(chord: Chord): boolean {
  const key = chord.split("+").at(-1);
  return key === "[" || key === "]";
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

// the key is ours unless the command passed it on to the field, the page or the dialog; the library
// matches nothing while an input method is composing, so a composing press never gets here
function runFromKey(
  service: CommandService,
  id: string,
  event: KeyboardEvent,
): void {
  if (service.run(id, "key") !== "passed") event.preventDefault();
}

/** Registers every effective chord of a global command on the document; a press while an input method composes runs nothing. */
export function GlobalKeys(): null {
  const { service, resolved, platform } = useCommands();
  const { effective } = useSubscribable(resolved);
  const globalEntries = useMemo(
    () =>
      [...effective]
        .filter(([id]) => GLOBAL_IDS.has(id))
        .flatMap(([id, keys]) => keys.map((chord) => ({ id, chord }))),
    [effective],
  );
  const hotkeys = useMemo(
    () =>
      globalEntries.map(({ id, chord }) => ({
        hotkey: normalizeHotkey(chord, platform),
        callback: (event: KeyboardEvent) => {
          if (!matchesChordEvent(event, chord, platform)) return;
          runFromKey(service, id, event);
        },
        options: FUNCTION_KEY.test(chord) ? { ignoreInputs: false } : {},
      })),
    [globalEntries, service, platform],
  );
  useHotkeys(hotkeys, {
    ignoreInputs: "auto",
    preventDefault: false,
    stopPropagation: false,
    platform,
  });

  const bracketEntries = useMemo(
    () => globalEntries.filter(({ chord }) => isBracketChord(chord)),
    [globalEntries],
  );
  useEffect(() => {
    if (bracketEntries.length === 0) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.isComposing || event.key === "[" || event.key === "]") return;
      if (!event.ctrlKey && !event.metaKey && isEditableTarget(event.target)) {
        return;
      }
      for (const { id, chord } of bracketEntries) {
        if (matchesChordEvent(event, chord, platform)) {
          runFromKey(service, id, event);
          return;
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [bracketEntries, platform, service]);

  return null;
}
