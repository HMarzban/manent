import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";
import type { PaletteAsk } from "./palette-ask.tsx";
import type { Entry } from "./palette-entries.ts";
import type {
  PaletteFilter,
  PaletteRow,
  PaletteSource,
} from "./palette-sources.ts";

/** Text entered in the shell while this palette was loading. */
export interface PaletteOpening {
  query: string;
  start: number;
  end: number;
  direction: "forward" | "backward" | "none";
  submit: boolean;
}

export interface PaletteProps {
  opening?: PaletteOpening | null;
  open: boolean;
  filter: PaletteFilter;
  sources: readonly PaletteSource[];
  /** The field's placeholder outside a menu; none when not given. */
  placeholder?: string;
  /** When set, switches the open palette to the interactive ask step. */
  ask?: PaletteAsk | null;
  onRun(row: PaletteRow, query?: string): void;
  onClose(): void;
  /** Ids of the commands run last, most recent first. */
  recent: readonly string[];
  /** Calm context caption describing where the palette was opened (e.g. "Screenplay · Scene 4"). */
  context?: string | null;
  /** Runnable contextual command ids for Smart Home's "Suggested here" section. */
  suggested?: readonly string[];
  /** Contextual quick-jump row ids (scripts, next character line, collaborators) for "Jump to". */
  jumpTo?: readonly string[];
  /** Runnable real setting ids for Smart Home's "Settings here" section. */
  quickSettings?: readonly string[];
  /** Optional contextual + frecency boost used inside query ranking. */
  boost?: (row: PaletteRow) => number;
  /** When true, renders the scope filter strip and enables Tab and prefix shortcuts. */
  enableScopes?: boolean;
}

/** Carry over the caret once. An early Enter is safe only on an exact, unambiguous enabled command. */
export function usePaletteOpening(
  surface: RefObject<HTMLDivElement | null>,
  opening: PaletteOpening | null | undefined,
  entries: readonly Entry[],
  activate: (entry: Entry) => void,
) {
  const consumed = useRef(false);
  useLayoutEffect(() => {
    if (!opening || consumed.current) return;
    consumed.current = true;
    const input = surface.current?.querySelector("input");
    if (
      !input ||
      input.ownerDocument.activeElement !== input ||
      input.value !== opening.query
    )
      return;
    input.setSelectionRange(opening.start, opening.end, opening.direction);
    if (!opening.submit || opening.query === "") return;
    const first = entries[0];
    if (
      first?.type === "row" &&
      first.row.kind === "command" &&
      first.row.enabled &&
      first.row.label === opening.query &&
      !entries
        .slice(1)
        .some(
          (entry) => entry.type === "row" && entry.row.label === opening.query,
        )
    )
      activate(first);
  }, [surface, opening, entries, activate]);
}
