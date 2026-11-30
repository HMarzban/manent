// The floating Chrome-style Find bar in the top-right corner of the page area: text is looked for as it is typed.
import { FindBar } from "@manent/ui";
import { useContext, useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { useEnvironment, useServices } from "../../services/context.tsx";
import { FactsContext } from "../../state/bridge-contexts.ts";
import { useEditorFact } from "../../state/facts.store.ts";
import { findActions, useFindBar } from "../../state/find.store.ts";
import { useCanEdit } from "./ruler-bar.tsx";

const FIND_AREA: CSSProperties = Object.freeze({ gridArea: "page" });

/**
 * The bar while open. Each opening holds the selected text, or keeps what the bar held when nothing is selected;
 * closing it looks for nothing, so no match stays marked.
 */
function OpenFindBar(props: { docId: string; openings: number }): ReactNode {
  const { editor } = useServices();
  const { dom } = useEnvironment();
  const facts = useContext(FactsContext);
  const selected = (): string => facts?.get("selectedText") ?? "";
  const [find, setFind] = useState(selected);
  const [opened, setOpened] = useState(props.openings);
  if (opened !== props.openings) {
    setOpened(props.openings);
    const text = selected();
    if (text !== "") setFind(text);
  }
  useEffect(() => {
    editor.run({ kind: "find", search: find });
  }, [editor, find]);
  useEffect(
    () => () => void editor.run({ kind: "find", search: "" }),
    [editor],
  );
  return (
    <FindBar
      find={find}
      onFindChange={setFind}
      count={useEditorFact("findCount")}
      current={useEditorFact("findCurrent")}
      focusKey={props.openings}
      replaceable={useCanEdit(props.docId)}
      onStep={(direction) =>
        editor.run({ kind: direction === 1 ? "find_next" : "find_previous" })
      }
      onReplace={(text) => editor.run({ kind: "replace", text })}
      onReplaceAll={(text) => editor.run({ kind: "replace_all", text })}
      onClose={() => {
        // the caret is left at the current match
        findActions.close();
        dom.focusPage();
      }}
    />
  );
}

/** Floats in the top-right corner of the page area with zero flow height, so opening or closing never shifts the page. */
export function FindBarRow(props: { docId: string }): ReactNode {
  const { open, openings } = useFindBar();
  // another document opens with the bar closed
  useEffect(() => findActions.close, [props.docId]);
  if (!open) return null;
  return (
    <div
      style={FIND_AREA}
      className="pointer-events-none z-25 max-w-[calc(100%-1.5rem)] justify-self-end self-start pt-3 pe-5"
    >
      <div className="pointer-events-auto max-w-full">
        <OpenFindBar docId={props.docId} openings={openings} />
      </div>
    </div>
  );
}
