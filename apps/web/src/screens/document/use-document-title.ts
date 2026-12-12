import { useSubscribable, useWords } from "@manent/ui";
import { useMemo } from "react";
import { useServices } from "../../services/context.tsx";

/** The title of `docId` as the Library holds it, or `Untitled script` before it has one. */
export function useDocumentTitle(docId: string): string {
  const { library } = useServices();
  const libraryWords = useWords("library");
  const titleSource = useMemo(
    () => library.documentTitle(docId),
    [library, docId],
  );
  return useSubscribable(titleSource) ?? libraryWords.untitledScript;
}
