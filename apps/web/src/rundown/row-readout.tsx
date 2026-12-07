// Status bar row readout for an open rundown: "Row 2 of 15 · Monologue", a header/unnumbered title alone, or "3 rows selected".
import { useWords } from "@manent/ui";
import type { ReactNode } from "react";
import { rowReadoutText } from "./row-line.ts";
import { useRundownView } from "./rundown-session.ts";

export { rowReadoutText } from "./row-line.ts";

export function RowReadout(props: { docId: string }): ReactNode {
  const view = useRundownView(props.docId);
  const words = useWords("rundown");
  const text = rowReadoutText(view, words);
  if (text === null) return null;
  return (
    <span
      data-tour="status:row"
      title={text}
      className="max-w-64 shrink-0 truncate px-2 text-meta font-normal text-fg-muted tabular-nums"
    >
      {text}
    </span>
  );
}
