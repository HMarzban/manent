// The Export form's As choice for a rundown: the file types offered, those ticked, and their checkboxes.
import { useWords } from "@manent/ui";
import { useRouterState } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { typesOffered } from "../../send/file-types.ts";
import type { ExportFileType } from "../../send/script-file.ts";
import { isRundownFileTypeId } from "./rundown-file-work.ts";
import type { RundownFileTypeId } from "./rundown-file-work.ts";
import { CheckOption } from "./rundown-send-parts.tsx";

const RUNDOWN_OFFERED_TO = Object.freeze({
  docKind: "rundown" as const,
  format: "variety" as const,
  locked: false,
});

type RundownFileType = ExportFileType & { readonly id: RundownFileTypeId };

const isRundownFileType = (type: ExportFileType): type is RundownFileType =>
  isRundownFileTypeId(type.id);

export interface RundownTypeChoice {
  readonly offered: readonly RundownFileType[];
  readonly ticked: ReadonlySet<RundownFileTypeId>;
  toggle(id: RundownFileTypeId, on: boolean): void;
}

/** The ticked file types, starting from the address's `as`, or the rundown PDF when it names none. */
export function useRundownTypeChoice(): RundownTypeChoice {
  const offered = useMemo(
    () => typesOffered("export", RUNDOWN_OFFERED_TO).filter(isRundownFileType),
    [],
  );
  const searchStr = useRouterState({
    select: (state): string => state.location.searchStr,
  });
  const [ticked, setTicked] = useState<ReadonlySet<RundownFileTypeId>>(() => {
    const asked = new URLSearchParams(searchStr).get("as");
    const type = offered.find((entry) => entry.id === asked);
    return new Set([type?.id ?? "rundown_pdf"]);
  });
  return {
    offered,
    ticked,
    toggle: (id, on) =>
      setTicked((prev) => {
        const next = new Set(prev);
        if (on) next.add(id);
        else next.delete(id);
        return next;
      }),
  };
}

/** As row body: one checkbox per offered file type. */
export function RundownTypeContent(props: {
  readonly choice: RundownTypeChoice;
  onToggle(id: RundownFileTypeId, on: boolean): void;
}): ReactNode {
  const { choice, onToggle } = props;
  const words = useWords("rundownSend");
  return (
    <div data-tour="send:as" className="flex flex-col items-start gap-2">
      {choice.offered.map(({ id }) => (
        <CheckOption
          key={id}
          label={words.types[id]}
          checked={choice.ticked.has(id)}
          onChange={(on) => onToggle(id, on)}
        />
      ))}
    </div>
  );
}
