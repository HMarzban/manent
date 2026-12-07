// Library target normalisation when signing in from ChooseScreen in a newly chosen language.
import {
  demoWorkspaceIdForLocale,
  localeForDemoWorkspace,
} from "../../demo/demo-bridge.ts";

/**
 * Strips stale `?w=` and `&folder=` when `next` is a Library URL targeting a demo workspace that belongs to
 * a different language than `activeLocale`, so entering from ChooseScreen lands in the chosen language's studio.
 */
export function resolveChooseNext(next: string, activeLocale: string): string {
  const url = new URL(next, "http://manent.invalid");
  if (url.pathname !== "/") return next;
  const workspaceId = url.searchParams.get("w");
  if (workspaceId === null) return next;
  const expectedLocaleWs = demoWorkspaceIdForLocale(activeLocale);
  const workspaceLocale = localeForDemoWorkspace(workspaceId);
  const mismatched =
    expectedLocaleWs !== null
      ? workspaceId !== expectedLocaleWs
      : workspaceLocale !== null;
  if (!mismatched) return next;
  url.searchParams.delete("w");
  url.searchParams.delete("folder");
  return `${url.pathname}${url.search}${url.hash}`;
}
