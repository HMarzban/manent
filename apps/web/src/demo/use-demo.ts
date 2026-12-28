// The demo's seed and server control, read once for the whole app.

import {
  skipToken,
  useIsMutating,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { MutationFilters, QueryClient } from "@tanstack/react-query";
import type { DemoResponse } from "@manent/sync-protocol";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createServerControl } from "../api.ts";
import { afterButtonPress } from "../focus.ts";
import type { Api, ControlState, ServerControl } from "../api.ts";
import type { ConnectionControl } from "./connection-transport.ts";
import type { DeviceMemory } from "../services/sync/device-memory.ts";

export const POLL_MS = 2000;

/**
 * Navigates cleanly back to the Library root on reload after a demo reset so tabs that were on a pre-reset script or
 * project URL never bounce through Choose into "You no longer have access".
 */
export function reloadAtHome(
  loc: Pick<Location, "pathname" | "search" | "hash" | "reload" | "replace">,
): void {
  if (loc.pathname === "/" && loc.search === "" && loc.hash === "")
    loc.reload();
  else loc.replace("/");
}

const DEMO_QUERY = "demo";
/** The first element of the server status query's key. */
export const SERVER_STATUS_QUERY = "server-status";

const DEMO_DEDUPE_MS = 1_000;
const demoCache = new WeakMap<
  Api,
  {
    inFlight: Promise<DemoResponse | null> | null;
    settledAt: number;
    value: DemoResponse | null | undefined;
  }
>();

/** Coalesces concurrent or immediate back-to-back `/api/demo` checks (e.g. `useDemo` and `followSeed`). */
export function readDemoCached(api: Api): Promise<DemoResponse | null> {
  let state = demoCache.get(api);
  if (state === undefined) {
    state = { inFlight: null, settledAt: 0, value: undefined };
    demoCache.set(api, state);
  }
  const now = Date.now();
  if (state.value !== undefined && now - state.settledAt < DEMO_DEDUPE_MS)
    return Promise.resolve(state.value);
  if (state.inFlight !== null) return state.inFlight;
  const pending = api.demo().then(
    (answer) => {
      if (state.inFlight === pending) state.inFlight = null;
      state.value = answer;
      state.settledAt = Date.now();
      return answer;
    },
    (error: unknown) => {
      if (state.inFlight === pending) state.inFlight = null;
      throw error;
    },
  );
  state.inFlight = pending;
  return pending;
}

/** The first key elements of the queries a reset keeps: the demo bar's own, whose loss would blank the bar and set off the reset again. */
const KEPT_ON_RESET = [DEMO_QUERY, SERVER_STATUS_QUERY] as const;

/** The demo's server control; `id` changes when the control does. */
export interface DemoControl {
  id: string;
  client: ServerControl;
}

function stopping(id: string | null): MutationFilters {
  return {
    mutationKey: [SERVER_STATUS_QUERY, id],
    predicate: ({ state }) => state.variables === "stop" && !state.isPaused,
  };
}

function waitingForServer(state: ControlState | null | undefined): boolean {
  return state === "stopped" || state === "starting";
}

function serverPause(
  client: QueryClient,
  id: string,
): "requested" | "reported" | null {
  if (client.isMutating(stopping(id)) > 0) return "requested";
  const state = client.getQueryData<ControlState>([SERVER_STATUS_QUERY, id]);
  return waitingForServer(state) ? "reported" : null;
}

/** Start closing this tab's main link before the supervisor receives Stop. */
export function watchDemoServer(
  client: QueryClient,
  id: string,
  connection: ConnectionControl,
): () => void {
  let held = false;
  const update = () => {
    const pause = serverPause(client, id);
    const next = pause !== null;
    if (next === held) return;
    held = next;
    connection.serverStopped?.(held, pause === "requested");
  };
  const stopActions = client.getMutationCache().subscribe(update);
  const stopStatus = client.getQueryCache().subscribe(({ query }) => {
    const key = query.queryKey;
    if (key[0] === SERVER_STATUS_QUERY && key[1] === id) update();
  });
  const stopLink = connection.onLinkLost?.(() => {
    if (!held)
      void client.invalidateQueries({ queryKey: [SERVER_STATUS_QUERY, id] });
  });
  update();
  return () => {
    stopActions();
    stopStatus();
    stopLink?.();
    if (held) connection.serverStopped?.(false);
  };
}

/** The local stop can still be in flight when the server drops its sockets. */
export function useServerPause(
  control: DemoControl | null,
  state: ControlState | null,
): boolean {
  const pending = useIsMutating(stopping(control?.id ?? null));
  return pending > 0 || waitingForServer(state);
}

/** Null `demo` outside demo mode, while clean workspace is active, or until the server answers; resets every query but the demo bar's own when the seed changes. */
export function useDemo(deps: {
  api: Api;
  fetch: typeof fetch;
  disabled?: boolean;
}): {
  demo: DemoResponse | null;
  control: DemoControl | null;
} {
  const disabled = deps.disabled === true;
  const queryClient = useQueryClient();
  const demo = useQuery({
    queryKey: [DEMO_QUERY],
    queryFn: () => {
      const current = queryClient.getQueryData<DemoResponse>([DEMO_QUERY]);
      if (current?.control && serverPause(queryClient, current.control.url))
        return current;
      return readDemoCached(deps.api);
    },
    enabled: !disabled,
    refetchInterval: (query) => (query.state.data === null ? false : POLL_MS),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  }).data;

  // Someone reset the demo: nothing cached before it still holds.
  const seenSeed = useRef<string | null | undefined>(undefined);
  const seedId = demo?.seedId;
  useEffect(() => {
    if (seedId === undefined) return;
    if (seenSeed.current !== undefined && seenSeed.current !== seedId)
      void queryClient.resetQueries({
        predicate: (query) =>
          !KEPT_ON_RESET.some((kept) => kept === query.queryKey[0]),
      });
    seenSeed.current = seedId;
  }, [seedId, queryClient]);

  const controlUrl = demo?.control?.url;
  const controlToken = demo?.control?.token;
  const fetchFn = deps.fetch;
  const control = useMemo(
    () =>
      controlUrl && controlToken
        ? {
            id: controlUrl,
            client: createServerControl({
              fetch: fetchFn,
              endpoint: { url: controlUrl, token: controlToken },
            }),
          }
        : null,
    [controlUrl, controlToken, fetchFn],
  );

  // The query can settle before pointerdown and notify React during the press.
  // Gate the first display here, leaving the bar in place on later refreshes.
  const available = !disabled && demo != null;
  const [visible, setVisible] = useState(false);
  useLayoutEffect(() => {
    if (!available || !document.querySelector("button:active")) {
      setVisible(available);
      return;
    }
    let current = true;
    void afterButtonPress(true).then(() => {
      if (current) setVisible(true);
    });
    return () => {
      current = false;
    };
  }, [available]);

  return !available || !visible
    ? { demo: null, control: null }
    : { demo, control };
}

/** The server's state as its control last answered, asked every POLL_MS; null without a control and before the first answer. */
export function useServerState(
  control: DemoControl | null,
): ControlState | null {
  const client = useQueryClient();
  const queryKey = [SERVER_STATUS_QUERY, control?.id ?? null];
  const cached = client.getQueryData<ControlState>(queryKey);
  return (
    useQuery({
      queryKey,
      queryFn: control === null ? skipToken : control.client.status,
      refetchInterval: POLL_MS,
      // A hidden leader must hear about a restart even after a lost status reply.
      refetchIntervalInBackground:
        waitingForServer(cached) || cached === "unreachable",
      refetchOnWindowFocus: true,
    }).data ?? null
  );
}

/**
 * Run before any store opens. When the demo's seed differs from the one this device's data belongs to, clears
 * everything this browser kept for Manent, remembers the new seed and reloads the page, never settling then. With no
 * seed remembered the seed is written once the server answers, and nothing waits for it; offline, or outside demo
 * mode, nothing is cleared.
 */
export async function followDemoSeed(options: {
  demo: () => Promise<DemoResponse | null>;
  memory: Pick<DeviceMemory, "seed" | "setSeed">;
  clear: () => Promise<void>;
  reload: () => void;
}): Promise<void> {
  const { memory } = options;
  const remembered = memory.seed();
  const answer = options.demo().then(
    (demo) => demo?.seedId ?? null,
    // offline, or a server that cannot tell: this device's data stays
    () => null,
  );
  if (remembered === null) {
    void answer.then((seedId) => {
      if (seedId !== null && memory.seed() === null) memory.setSeed(seedId);
    });
    return;
  }
  const seedId = await answer;
  if (seedId === null || seedId === remembered) return;
  await options.clear();
  memory.setSeed(seedId);
  options.reload();
  await new Promise<never>(() => {});
}
