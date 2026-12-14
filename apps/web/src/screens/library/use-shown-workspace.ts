// Resolves the Library's active workspace id for the signed-in person and active UI locale, auto-seeding non-EN demo studios on demand.
import type { WorkspaceRef } from "@manent/sync-protocol";
import { useCommandState, useI18n } from "@manent/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Api } from "../../api.ts";
import { demoWorkspaceMetaForLocale } from "../../demo/demo-bridge.ts";
import { storageOfServices } from "../../services/api-cache.ts";
import { useEnvironment, useServices } from "../../services/context.tsx";
import { createDeviceMemory } from "../../services/sync/device-memory.ts";
import {
  useWorkspaces,
  WorkspacesOffline,
} from "../../services/use-workspaces.ts";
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
  unknown: boolean;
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
  // A remembered empty list identifies the personal desk only on a known offline return.
  const offline = me.isPaused || me.error instanceof WorkspacesOffline;
  const known = signedIn
    ? (me.data ??
      (cached !== null && (cached.length > 0 || offline) ? cached : null))
    : null;
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const localeMeta =
    signedIn && demo ? demoWorkspaceMetaForLocale(locale) : null;
  const expectedLocaleWs =
    localeMeta !== null && localeMeta.memberUserIds.some((id) => id === userId)
      ? localeMeta.id
      : null;
  const ensureKey = `${userId}:${locale}`;
  const currentKeyRef = useRef(ensureKey);
  currentKeyRef.current = ensureKey;
  const startedKeyRef = useRef<string | null>(null);
  const runSeqRef = useRef(0);
  const activeRunIdRef = useRef(0);
  const [ensuringKey, setEnsuringKey] = useState<string | null>(null);
  const [settledKey, setSettledKey] = useState<string | null>(null);

  useEffect(() => {
    setSettledKey((cur) => (cur === null || cur === ensureKey ? cur : null));
  }, [ensureKey]);
  const hasExpectedLocaleWs =
    expectedLocaleWs !== null &&
    known !== null &&
    known.some((ws) => ws.id === expectedLocaleWs);
  const isEnsuring =
    w === null &&
    expectedLocaleWs !== null &&
    !hasExpectedLocaleWs &&
    ensuringKey === ensureKey &&
    settledKey !== ensureKey;
  const waitingForFreshLocaleMe =
    w === null &&
    expectedLocaleWs !== null &&
    !hasExpectedLocaleWs &&
    settledKey !== ensureKey &&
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
    const runId = ++runSeqRef.current;
    activeRunIdRef.current = runId;
    startedKeyRef.current = ensureKey;
    setEnsuringKey(ensureKey);
    void (async () => {
      try {
        const res = await api.ensureDemoLocaleSeed!(locale);
        if (
          mountedRef.current &&
          currentKeyRef.current === ensureKey &&
          activeRunIdRef.current === runId &&
          res.ok &&
          res.workspaceId !== null
        ) {
          await queryClient.refetchQueries({ queryKey: ["me", userId] });
        }
      } catch {
        // leave settled so fallback opens cleanly when locale seeding is unavailable
      } finally {
        if (
          startedKeyRef.current === ensureKey &&
          activeRunIdRef.current === runId
        ) {
          startedKeyRef.current = null;
        }
        if (mountedRef.current && activeRunIdRef.current === runId) {
          if (currentKeyRef.current === ensureKey) setSettledKey(ensureKey);
          setEnsuringKey((cur) => (cur === ensureKey ? null : cur));
        }
      }
    })();
  }, [canAutoEnsure, api, ensureKey, locale, queryClient, userId]);

  const answered = !signedIn || known !== null || me.isError;
  const holdForLocaleStudio =
    waitingForFreshLocaleMe || canAutoEnsure || isEnsuring;
  const fallback =
    answered && !holdForLocaleStudio
      ? defaultWorkspaceForLocale(known, locale, userId)
      : null;
  return {
    workspaceId: w ?? fallback,
    workspaces: known,
    serverProblem: signedIn && me.isError,
    unknown:
      signedIn && (me.isError || me.isPaused) && (!offline || known === null),
    preparingStudio:
      canAutoEnsure || isEnsuring
        ? (demoWorkspaceMetaForLocale(locale)?.name ?? null)
        : null,
  };
}
