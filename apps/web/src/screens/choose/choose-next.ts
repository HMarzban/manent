// Post-sign-in target normalisation when entering or returning from ChooseScreen in a chosen language.
import {
  demoWorkspaceIdForLocale,
  localeForDemoEntity,
  localeForDemoWorkspace,
} from "../../demo/demo-bridge.ts";

export interface ResolveChooseNextOptions {
  /** True when the writer explicitly switched languages during this ChooseScreen visit. */
  readonly localeChanged?: boolean;
}

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function isWorkspaceMismatch(
  workspaceId: string,
  activeLocale: string,
): boolean {
  const expectedLocaleWs = demoWorkspaceIdForLocale(activeLocale);
  const workspaceLocale = localeForDemoWorkspace(workspaceId);
  return expectedLocaleWs !== null
    ? workspaceId !== expectedLocaleWs
    : workspaceLocale !== null;
}

function isEntityMismatch(entityId: string, activeLocale: string): boolean {
  const entityLocale = localeForDemoEntity(entityId);
  return entityLocale !== null && entityLocale !== activeLocale;
}

/**
 * Normalises `next` for `activeLocale` so entering or going back from ChooseScreen never drops the writer into
 * a workspace, folder, project or document belonging to a different language studio (which would also open with
 * an untitled header when `/api/me?locale=` scopes to the active locale), while preserving `/join` and `/r` links
 * and neutral deep links when no language change occurred.
 */
export function resolveChooseNext(
  next: string,
  activeLocale: string,
  options?: ResolveChooseNextOptions,
): string {
  const url = new URL(next, "http://manent.invalid");
  const segments = url.pathname.split("/").filter(Boolean);
  const head = segments[0] ?? null;

  // External invite, reader share and About routes are always honoured verbatim.
  if (head === "r" || head === "join" || head === "about") return next;

  const localeChanged = options?.localeChanged === true;

  if (url.pathname === "/") {
    const workspaceId = url.searchParams.get("w");
    const folderId = url.searchParams.get("folder");
    const workspaceMismatch =
      workspaceId !== null && isWorkspaceMismatch(workspaceId, activeLocale);
    const folderMismatch =
      folderId !== null && isEntityMismatch(folderId, activeLocale);
    if (
      !workspaceMismatch &&
      !folderMismatch &&
      !(localeChanged && (workspaceId === null || workspaceMismatch))
    ) {
      return next;
    }
    url.searchParams.delete("w");
    url.searchParams.delete("folder");
    url.searchParams.delete("q");
    if (url.searchParams.get("view") === "folder") {
      url.searchParams.delete("view");
    }
    return `${url.pathname}${url.search}${url.hash}`;
  }

  if (head === "w" && segments[1] !== undefined) {
    const workspaceId = safeDecode(segments[1]);
    return localeChanged || isWorkspaceMismatch(workspaceId, activeLocale)
      ? "/"
      : next;
  }

  if ((head === "s" || head === "p") && segments[1] !== undefined) {
    const entityId = safeDecode(segments[1]);
    return localeChanged || isEntityMismatch(entityId, activeLocale)
      ? "/"
      : next;
  }

  if (head === "preferences") {
    if (localeChanged) return "/";
    const from = url.searchParams.get("from");
    if (from === null) return next;
    const resolvedFrom = resolveChooseNext(from, activeLocale);
    if (resolvedFrom === from) return next;
    url.searchParams.set("from", resolvedFrom);
    return `${url.pathname}${url.search}${url.hash}`;
  }

  return next;
}
