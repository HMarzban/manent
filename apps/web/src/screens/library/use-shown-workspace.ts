// Resolves the Library's active workspace id for the signed-in person and active UI locale, auto-seeding non-EN demo studios on demand.
import type { WorkspaceRef } from "@manent/sync-protocol";
import { useCommandState, useI18n } from "@manent/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Api } from "../../api.ts";
import {
  demoWorkspaceIdForLocale,
  demoWorkspaceMetaForLocale,
} from "../../demo/demo-bridge.ts";
import { storageOfServices } from "../../services/api-cache.ts";
import { useEnvironment, useServices } from "../../services/context.tsx";
import { createDeviceMemory } from "../../services/sync/device-memory.ts";
import { useWorkspaces } from "../../services/use-workspaces.ts";
import type { TabPerson } from "../../session.ts";
import { useLibraryAddress } from "./library-address.ts";
import { defaultWorkspaceForLocale } from "./locale-studio-banner.tsx";

/**
 * The workspace shown: the explicit `?w=` in the address, else the active locale's demo studio (auto-seeded on
 * demand while holding skeleton so English never flashes), else the person's first workspace or own desk.
 */
export function useShownWorkspace(
  api: Api,
  person: TabPerson,
): {
  workspaceId: string | null;
  workspaces: readonly WorkspaceRef[] | null;
  serverProblem: boolean;
  preparingStudio: string | null;
} {
  const environment = useEnvironment();
  const services = useServices();
  const queryClient = useQueryClient();
  const { locale } = useI18n();
  const demo = useCommandState("demo.tour").visible;
  const w = useLibraryAddress().workspaceId;
  const { userId } = person;
  const signedIn = person.token !== null;
  const memory = useMemo(
    () =>
      createDeviceMemory({
        local: storageOfServices(services) ?? environment.storage,
        session: null,
      }),
    [services, environment.storage],
  );
  const cached = useMemo(
    () => (signedIn ? memory.workspaces(userId, locale) : null),
    [memory, userId, locale, signedIn],
  );
  // a person with no session has no workspaces to ask the server about
  const me = useWorkspaces(api, userId, signedIn, {
    locale,
    cached,
    onListed: (list) => memory.setWorkspaces(userId, list, locale),
  });
  const known = signedIn
    ? (me.data ?? (cached !== null && cached.length > 0 ? cached : null))
    : null;
  const expectedLocaleWs =
    signedIn && demo ? demoWorkspaceIdForLocale(locale) : null;
  const ensureKey = `${userId}:${locale}`;
  const startedKeyRef = useRef<string | null>(null);
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const hasExpectedLocaleWs =
    expectedLocaleWs !== null &&
    known !== null &&
    known.some((ws) => ws.id === expectedLocaleWs);
  const waitingForFreshLocaleMe =
    w === null &&
    expectedLocaleWs !== null &&
    !hasExpectedLocaleWs &&
    me.isFetching;
  const missingLocaleWs =
    w === null &&
    expectedLocaleWs !== null &&
    me.isSuccess &&
    !me.isFetching &&
    known !== null &&
    !hasExpectedLocaleWs;
  const canAutoEnsure =
    missingLocaleWs &&
    api.ensureDemoLocaleSeed !== undefined &&
    settledKey !== ensureKey;

  useEffect(() => {
    if (!canAutoEnsure || api.ensureDemoLocaleSeed === undefined) return;
    if (startedKeyRef.current === ensureKey) return;
    startedKeyRef.current = ensureKey;
    let active = true;
    void (async () => {
      try {
        const res = await api.ensureDemoLocaleSeed!(locale);
        if (active && res.ok) {
          await queryClient.refetchQueries({ queryKey: ["me", userId] });
        }
      } catch {
        // leave settled so fallback opens cleanly when locale seeding is unavailable
      } finally {
        if (active) setSettledKey(ensureKey);
      }
    })();
    return () => {
      active = false;
    };
  }, [canAutoEnsure, api, ensureKey, locale, queryClient, userId]);

  const answered = !signedIn || known !== null || me.isError;
  const fallback =
    answered && !waitingForFreshLocaleMe && !canAutoEnsure
      ? defaultWorkspaceForLocale(known, locale, userId)
      : null;
  return {
    workspaceId: w ?? fallback,
    workspaces: known,
    serverProblem: signedIn && me.isError,
    preparingStudio: canAutoEnsure
      ? (demoWorkspaceMetaForLocale(locale)?.name ?? null)
      : null,
  };
}
