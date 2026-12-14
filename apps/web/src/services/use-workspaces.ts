// The person's workspaces as the server lists them: one query, which the Library, its switcher and the Tour all read.
import type { WorkspaceRef } from "@manent/sync-protocol";
import { useI18n } from "@manent/ui";
import { QueryClientContext, useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { useCallback, useContext, useSyncExternalStore } from "react";
import type { Api } from "../api.ts";
import { POLL_MS } from "../demo/use-demo.ts";
import { browserStores, createDeviceMemory } from "./sync/device-memory.ts";

export class WorkspacesOffline extends Error {}

const NO_WORKSPACES: readonly WorkspaceRef[] = [];

const workspaceLocale = (requested: string | null) =>
  requested && requested !== "en" ? requested : null;

function workspaceKey(userId: string, locale: string | null) {
  return locale === null ? ["me", userId] : ["me", userId, locale];
}

/** Follow the Library's list for this person and language without issuing a request. */
export function useListedWorkspaces(
  userId: string,
  enabled: boolean,
): readonly WorkspaceRef[] {
  const client = useContext(QueryClientContext);
  const { locale } = useI18n();
  const cache = enabled ? client?.getQueryCache() : undefined;
  const subscribe = useCallback(
    (notify: () => void) => cache?.subscribe(notify) ?? (() => {}),
    [cache],
  );
  return useSyncExternalStore(subscribe, () =>
    enabled
      ? (client?.getQueryData<readonly WorkspaceRef[]>(
          workspaceKey(userId, workspaceLocale(locale)),
        ) ?? NO_WORKSPACES)
      : NO_WORKSPACES,
  );
}

/** The person's workspaces; a server that cannot list them throws, so the query keeps the last list it heard. */
function listWorkspaces(
  api: Api,
  userId: string,
  locale: string | null,
  onListed?: (workspaces: readonly WorkspaceRef[]) => void,
): () => Promise<readonly WorkspaceRef[]> {
  return async () => {
    const answer = await api.me(locale !== null ? { locale } : undefined);
    if (!answer.ok) {
      const message = `the server did not list the workspaces: ${answer.reason}`;
      if (answer.reason === "unreachable") throw new WorkspacesOffline(message);
      throw new Error(message);
    }
    if (answer.me.userId !== userId) {
      throw new Error("the server answered for another person");
    }
    onListed?.(answer.me.workspaces);
    return answer.me.workspaces;
  };
}

/**
 * `userId`'s workspaces while `enabled`, asked again every POLL_MS while one is getting ready, so that every place
 * showing how far it has come shows the same count. Seeds initial data from `cached` (or DeviceMemory when omitted)
 * as stale so cold offline launches retain remembered workspaces even when `api.me()` fails.
 */
export function useWorkspaces(
  api: Api,
  userId: string,
  enabled: boolean,
  options?: {
    locale?: string | null;
    cached?: readonly WorkspaceRef[] | null;
    onListed?: (workspaces: readonly WorkspaceRef[]) => void;
  },
): UseQueryResult<readonly WorkspaceRef[]> {
  const { locale: activeLocale } = useI18n();
  const requested =
    options?.locale !== undefined ? options.locale : activeLocale;
  const locale = workspaceLocale(requested);
  const remembered =
    options?.cached !== undefined
      ? options.cached
      : enabled
        ? createDeviceMemory(browserStores()).workspaces(userId, locale)
        : null;
  const fallback =
    remembered !== null && remembered.length > 0 ? remembered : undefined;
  return useQuery({
    queryKey: workspaceKey(userId, locale),
    queryFn: listWorkspaces(api, userId, locale, options?.onListed),
    enabled,
    initialData: fallback,
    initialDataUpdatedAt: fallback !== undefined ? 0 : undefined,
    refetchInterval: (query) =>
      query.state.data?.some((ref) => ref.seeding?.failed === false)
        ? POLL_MS
        : false,
  });
}
