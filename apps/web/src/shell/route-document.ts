import { useRouterState } from "@tanstack/react-router";
import { useEnvironment } from "../services/context.tsx";

/** The router may present a pending route before it commits a person switch.
 * Keep the same editor under Send, but never open a new document as the outgoing person. */
export function useRouteDocument(): string | null {
  const { shellState } = useEnvironment();
  return useRouterState({
    select: (state) => {
      const match = state.matches.at(-1);
      const docId: unknown = match?.params.docId;
      if (typeof docId !== "string") return null;
      if (match?.status === "pending" && docId !== shellState.get().docId)
        return null;
      return docId;
    },
  });
}
