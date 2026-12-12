// The outline document beside the page: the script editor unchanged, with its empty-state line and Open beside entry.
import { useSubscribable, useWords } from "@manent/ui";
import { useMemo, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import type { BesideKind } from "../beside/kinds.ts";
import { ScriptBeside } from "../beside/script-beside.tsx";
import { useDocumentTitle } from "../screens/document/title-bar.tsx";
import { useEnvironment, useServices } from "../services/context.tsx";
import { useOutlineEmpty } from "./count.ts";
import { outlineChoices } from "./create-outline.ts";
import { scriptDocIdOfOutline, subscribeOutlineLinks } from "./outline-link.ts";

export { outlineChoices } from "./create-outline.ts";

/** Header title of an outline open beside its script: `{scriptTitle} · Outline`. */
export function useOutlineBesideTitle(outlineDocId: string): string {
  const { library } = useServices();
  const { shellState } = useEnvironment();
  const outlineWords = useWords("outline");
  const shown = useSubscribable(shellState);
  const linkedScriptId = useSyncExternalStore(
    subscribeOutlineLinks,
    () => scriptDocIdOfOutline(outlineDocId),
    () => scriptDocIdOfOutline(outlineDocId),
  );
  const scriptId =
    linkedScriptId ?? (shown.docId !== outlineDocId ? shown.docId : null);
  const scriptTitle = useDocumentTitle(scriptId ?? outlineDocId);
  const ownTitleSource = useMemo(
    () => library.documentTitle(outlineDocId),
    [library, outlineDocId],
  );
  const ownTitle = useSubscribable(ownTitleSource);
  if (scriptId !== null) return outlineWords.besideTitle(scriptTitle);
  const suffix = ` · ${outlineWords.outline}`;
  if (ownTitle !== null)
    return ownTitle.endsWith(suffix)
      ? ownTitle
      : outlineWords.besideTitle(ownTitle);
  return outlineWords.outline;
}

/** The outline beside the page: empty-state guidance until text is written, over the unchanged script editor. */
export function OutlineBeside(props: {
  docId: string;
  at: { blockId: string } | null;
}): ReactNode {
  const empty = useOutlineEmpty(props.docId);
  const outlineWords = useWords("outline");
  return (
    <>
      {empty ? (
        <p className="shrink-0 border-b border-line bg-subtle px-3 py-2 text-meta text-fg-muted">
          {outlineWords.empty}
        </p>
      ) : null}
      <ScriptBeside docId={props.docId} at={props.at} />
    </>
  );
}

export const outlineBesideKind: BesideKind = {
  id: "outline",
  title: useOutlineBesideTitle,
  hasStatus: true,
  Body: OutlineBeside,
  choices: outlineChoices,
};
