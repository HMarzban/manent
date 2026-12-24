import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import { SEED_DOCS, TOUR, docPath } from "@manent/demo";
import { clearMarks, mark, setMarksEnabled } from "@manent/perf";
import {
  createMemoryNetwork,
  createMemoryStoreSpace,
} from "@manent/sync-client/testing";
import { soloLeader } from "@manent/sync-client";
import type { DemoResponse, WritersRequest } from "@manent/sync-protocol";
import { DEMO_WORDS, SHOWCASE_WORDS, TimingProvider } from "@manent/ui";
import {
  QueryClient,
  QueryClientProvider,
  notifyManager,
} from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { act } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { resolveSmartCompanion } from "../src/demo/demo-context.ts";
import { ResetControl } from "../src/demo/reset-control.tsx";
import { ServerStatusControl } from "../src/demo/server-status-control.tsx";
import { useCopyCompanionLink } from "../src/demo/showcase/use-copy-companion-link.ts";
import { TOUR_SHARED_KEY } from "../src/demo/tour-progress.ts";
import { SERVER_STATUS_QUERY, useDemo } from "../src/demo/use-demo.ts";
import { WritersControl } from "../src/demo/writers-control.tsx";
import { RootLayout } from "../src/root-layout.tsx";
import { FindBarRow } from "../src/screens/document/find-bar.tsx";
import {
  EnvironmentProvider,
  ServicesProvider,
} from "../src/services/context.tsx";
import { createPersonSync } from "../src/services/sync/create-sync.ts";
import type { PersonSync } from "../src/services/sync/create-sync.ts";
import { createDeviceMemory } from "../src/services/sync/device-memory.ts";
import { AnnouncerRegion } from "../src/shell/announcer-region.tsx";
import { createShellDom } from "../src/shell/regions.tsx";
import { FactsContext } from "../src/state/bridge-contexts.ts";
import { createFactsStore } from "../src/state/facts.store.ts";
import { findActions } from "../src/state/find.store.ts";
import { bindGuard } from "../src/state/guard.ts";
import { panelsActions } from "../src/state/panels.store.ts";
import { createPersonStore } from "../src/state/person.store.ts";
import { tourActions } from "../src/state/tour.store.ts";
import {
  MemoryStorage,
  V1,
  createClock,
  fakeApi,
  fixedRandom,
  testEnvironment,
  testServices,
} from "./services.fixtures.ts";
import { createSyncWorld, settle, until } from "./sync.fixtures.ts";

withDom();
notifyManager.setScheduler((notify) => notify());

let mounted: Root | null = null;
afterEach(() => {
  act(() => {
    mounted?.unmount();
    tourActions.close();
    tourActions.select(null);
    tourActions.setTrack(null);
    tourActions.setBlockedWindow(null);
    panelsActions.close("side");
    panelsActions.close("left");
  });
  clearMarks();
  mounted = null;
  document.body.replaceChildren();
});

async function mountStage(options?: {
  withControl?: boolean;
  sync?: Promise<PersonSync>;
  serverState?: (url: string) => string | Promise<string>;
  session?: MemoryStorage;
}): Promise<{
  container: HTMLElement;
  clock: ReturnType<typeof createClock>;
  session: MemoryStorage;
  client: QueryClient;
  environment: ReturnType<typeof testEnvironment>;
}> {
  const clock = createClock();
  const local = new MemoryStorage();
  const session = options?.session ?? new MemoryStorage();
  const stores = createMemoryStoreSpace();
  const demo: DemoResponse = {
    demo: true,
    seedId: "seed-1",
    control: options?.withControl
      ? { url: "http://127.0.0.1:4748", token: "tok" }
      : null,
  };
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    storage: local,
    tabStorage: session,
    dom: createShellDom(document),
    startSync: (person, deviceId) =>
      options?.sync ??
      createPersonSync({
        person,
        baseUrl: "http://manent.test",
        deviceId,
        build: "test",
        versions: V1,
        minServer: V1,
        ports: {
          transport: createMemoryNetwork({ random: () => 0 }).transport(
            person.userId,
          ),
          store: stores.store(person.userId),
          leader: soloLeader(deviceId),
          clock: { now: clock.now, schedule: clock.schedule },
          random: fixedRandom(),
          frames: { request: (fn) => clock.schedule(fn, 16) },
        },
        memory: createDeviceMemory({ local, session }),
        onlineEvents: null,
        visible: () => true,
        now: clock.now,
      }),
  });
  bindGuard(environment.guard);
  const usePerson = createPersonStore(null);
  usePerson
    .getState()
    .setPerson({ token: "tok-dana", userId: "dana", name: "Dana Reyes" });
  const api = fakeApi({ demo: async () => demo });
  const fakeFetch = (async (url: string) =>
    new Response(
      JSON.stringify({
        server: (await options?.serverState?.(url)) ?? "running",
      }),
      {
        status: 200,
        headers: { "content-type": "application/json" },
      },
    )) as unknown as typeof fetch;

  const rootRoute = createRootRoute({
    component: () => (
      <RootLayout api={api} fetch={fakeFetch} usePerson={usePerson} />
    ),
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({ getParentRoute: () => rootRoute, path: "/" }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/choose",
        component: () => <h1 tabIndex={-1}>Choose who you are</h1>,
      }),
    ]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();
  const client = new QueryClient();
  client.setQueryData(["demo"], demo);
  if (demo.control !== null)
    client.setQueryData(["server-status", demo.control.url], "running");

  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);
  await act(async () => {
    await Promise.all([
      import("../src/demo/demo-bar-controls.tsx"),
      import("../src/shell/shell-palette.tsx"),
    ]);
    mounted?.render(
      <QueryClientProvider client={client}>
        <EnvironmentProvider environment={environment}>
          <RouterProvider router={router} />
        </EnvironmentProvider>
      </QueryClientProvider>,
    );
  });
  await act(() =>
    until(
      () => container.querySelector("button[aria-label='Timings']") !== null,
    ),
  );
  return { container, clock, session, client, environment };
}

test("LiveInstrument stays active offline, shows offline banner and offers 1-click Go online", async () => {
  const { container } = await mountStage();
  const timingsBtn = container.querySelector<HTMLButtonElement>(
    "button[aria-label='Timings']",
  );
  await act(async () => timingsBtn?.click());
  await act(() =>
    until(
      () => document.querySelector("[data-tour='demo:connection']") !== null,
    ),
  );

  const offlineBtn = [
    ...document.querySelectorAll("[data-tour='demo:connection'] button"),
  ].find((b) => b.textContent === DEMO_WORDS.offline) as HTMLButtonElement;
  await act(async () => offlineBtn.click());

  expect(document.body.textContent).toContain(DEMO_WORDS.offlineBanner);
  expect(document.body.textContent).toContain(DEMO_WORDS.pausedOffline);
  expect(document.body.textContent).toContain(DEMO_WORDS.speedHeading);

  const reconnectBtn = [...container.querySelectorAll("button")].find(
    (b) => b.textContent === DEMO_WORDS.reconnect,
  );
  expect(reconnectBtn).toBeDefined();
  await act(async () => reconnectBtn?.click());
  expect(
    [...container.querySelectorAll("button")].find(
      (b) => b.textContent === DEMO_WORDS.reconnect,
    ),
  ).toBeUndefined();
});

test("Chapter jump popover lists all 3 acts and 11 chapters, and Demo controls isolates 3 vertical bands", async () => {
  const { container } = await mountStage({ withControl: true });

  const chapterTrigger = container.querySelector<HTMLButtonElement>(
    `button[aria-label='${SHOWCASE_WORDS.chooseChapter}']`,
  );
  expect(chapterTrigger).not.toBeNull();
  await act(async () => chapterTrigger?.click());
  expect(document.body.textContent).toContain(SHOWCASE_WORDS.acts.craft);
  expect(document.body.textContent).toContain(SHOWCASE_WORDS.acts.formats);
  expect(document.body.textContent).toContain(SHOWCASE_WORDS.acts.scale);
  for (const chapter of Object.values(SHOWCASE_WORDS.chapters)) {
    expect(document.body.textContent).toContain(chapter.title);
  }
  expect(document.body.textContent).toContain(
    SHOWCASE_WORDS.allChecks(TOUR.scenarios.length),
  );

  const controlsTrigger = container.querySelector<HTMLButtonElement>(
    `button[aria-label='${DEMO_WORDS.proofLab}']`,
  );
  expect(controlsTrigger).not.toBeNull();
  await act(async () => controlsTrigger?.click());

  expect(document.body.textContent).toContain(DEMO_WORDS.scopeWindow);
  expect(document.body.textContent).toContain(DEMO_WORDS.scopeScript);
  expect(document.body.textContent).toContain(
    SHOWCASE_WORDS.controls.writersNonScript,
  );
  expect(document.body.textContent).toContain(
    SHOWCASE_WORDS.controls.jumpToWritersRoom,
  );
  expect(document.body.textContent).toContain(DEMO_WORDS.scopeAll);
  expect(document.body.textContent).toContain(DEMO_WORDS.allWindowsNote);
  expect(document.querySelector("[data-tour='demo:server']")).not.toBeNull();
  expect(document.querySelector("[data-tour='demo:reset']")).not.toBeNull();
});

test("resolveSmartCompanion stays workspace-compatible and falls back to Slack Water on solo or library surfaces", () => {
  const heavyDoc = SEED_DOCS.find((d) => d.projectKey.startsWith("heavy/"));
  expect(heavyDoc).toBeDefined();
  const onHeavy = resolveSmartCompanion({
    currentUserId: "dana",
    docId: heavyDoc!.docId,
    screen: "document",
  });
  expect(onHeavy.person.userId).toBe("priya");
  expect(onHeavy.needsSharedScript).toBe(false);

  const onLibrary = resolveSmartCompanion({
    currentUserId: "dana",
    docId: null,
    screen: "library",
  });
  expect(onLibrary.person.userId).toBe("sam");
  expect(onLibrary.targetPath).toBe(docPath("medium/harbour-lights/205"));
  expect(onLibrary.needsSharedScript).toBe(true);

  const asYou = resolveSmartCompanion({
    currentUserId: "you",
    docId: null,
    screen: "library",
  });
  expect(asYou.person.userId).toBe("dana");
  expect(asYou.needsSharedScript).toBe(true);
});

test("Offline -> typed -> online surfaces calm Zone B reconnect feedback and clears Go online", async () => {
  const { container } = await mountStage();
  const timingsBtn = container.querySelector<HTMLButtonElement>(
    "button[aria-label='Timings']",
  );
  await act(async () => timingsBtn?.click());
  await act(() =>
    until(
      () => document.querySelector("[data-tour='demo:connection']") !== null,
    ),
  );
  const offlineBtn = [
    ...document.querySelectorAll("[data-tour='demo:connection'] button"),
  ].find((b) => b.textContent === DEMO_WORDS.offline) as HTMLButtonElement;
  await act(async () => offlineBtn.click());
  expect(container.textContent).toContain(SHOWCASE_WORDS.offlineLocal);

  setMarksEnabled(true);
  mark("editor.keystroke", () => {});

  const reconnectBtn = [...container.querySelectorAll("button")].find(
    (b) => b.textContent === DEMO_WORDS.reconnect,
  );
  expect(reconnectBtn).toBeDefined();
  await act(async () => reconnectBtn?.click());

  await act(() =>
    until(
      () =>
        container.textContent?.includes(SHOWCASE_WORDS.feedback.online) ??
        false,
    ),
  );
  expect(container.textContent).toContain(SHOWCASE_WORDS.feedback.online);
  expect(
    [...container.querySelectorAll("button")].find(
      (b) => b.textContent === DEMO_WORDS.reconnect,
    ),
  ).toBeUndefined();
});

test("Blocked second-window pop-up surfaces a clickable Open in a new tab recovery link on the Demo Bar", async () => {
  const { container } = await mountStage();
  const originalOpen = window.open;
  window.open = (() => null) as typeof window.open;
  try {
    const labTrigger = container.querySelector<HTMLButtonElement>(
      `button[aria-label='${DEMO_WORDS.proofLab}']`,
    );
    await act(async () => labTrigger?.click());
    const secondWinBtn = [...document.querySelectorAll("button")].find((b) =>
      b.textContent?.includes(
        SHOWCASE_WORDS.controls.openSecondWindow("Sam Okafor"),
      ),
    ) as HTMLButtonElement | undefined;
    expect(secondWinBtn).toBeDefined();
    await act(async () => secondWinBtn?.click());

    const recoveryLink =
      container.querySelector<HTMLAnchorElement>("a[target='_blank']");
    expect(recoveryLink).not.toBeNull();
    expect(recoveryLink?.textContent).toContain(DEMO_WORDS.openInNewTab);
  } finally {
    window.open = originalOpen;
  }
});

test("Hide demo bar collapses to a restore tab and auto-expands for a demo:* Tour highlight", async () => {
  const { container } = await mountStage();
  const hideBtn = container.querySelector<HTMLButtonElement>(
    `button[aria-label='${DEMO_WORDS.hideDemoBar}']`,
  );
  expect(hideBtn).not.toBeNull();
  await act(async () => hideBtn?.click());

  const showBtn = container.querySelector<HTMLButtonElement>(
    `button[aria-label='${DEMO_WORDS.showDemoBar}']`,
  );
  expect(showBtn).not.toBeNull();

  // Activating offline-write step 0 (highlights demo:connection) auto-expands the bar and opens Connection
  await act(async () => {
    tourActions.open("offline-write", 0);
  });
  await act(() =>
    until(
      () => document.querySelector("[data-tour='demo:connection']") !== null,
    ),
  );
  expect(
    container.querySelector(`button[aria-label='${DEMO_WORDS.showDemoBar}']`),
  ).toBeNull();
  expect(
    document.querySelector("[data-tour='demo:connection']"),
  ).not.toBeNull();
});

test("ResetControl keeps ConsequenceDialog open with refusal and preserves Tour progress on supervisor rejection", async () => {
  const storage = new MemoryStorage();
  storage.setItem(
    TOUR_SHARED_KEY,
    JSON.stringify({ "offline-write": { done: true, at: 1 } }),
  );
  const environment = testEnvironment({ storage });
  bindGuard(environment.guard);
  const client = new QueryClient();
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  await act(async () => {
    mounted?.render(
      <QueryClientProvider client={client}>
        <TimingProvider timing={{ now: () => 0, schedule: () => () => {} }}>
          <EnvironmentProvider environment={environment}>
            <ResetControl
              id="ctrl"
              client={{
                status: async () => "running",
                stop: async () => {},
                start: async () => {},
                reset: async () => {
                  throw new Error("unreachable");
                },
              }}
            />
          </EnvironmentProvider>
        </TimingProvider>
      </QueryClientProvider>,
    );
  });

  const resetBtn = container.querySelector<HTMLButtonElement>(
    "[data-tour='demo:reset']",
  );
  await act(async () => resetBtn?.click());

  const confirmBtn = [...document.querySelectorAll("button")].find(
    (b) => b.textContent === DEMO_WORDS.resetAction,
  );
  expect(confirmBtn).toBeDefined();
  await act(async () => confirmBtn?.click());

  expect(document.body.textContent).toContain(DEMO_WORDS.resetRefused);
  expect(storage.getItem(TOUR_SHARED_KEY)).not.toBeNull();
});

test("the demo keeps its control while stopped and asks for the seed again after restart", async () => {
  bindGuard(testEnvironment().guard);
  const client = new QueryClient();
  const control = { url: "control", token: "test" };
  const demo = { demo: true, seedId: "seed-1", control } as const;
  client.setQueryData(["demo"], demo);
  const key = [SERVER_STATUS_QUERY, control.url];
  client.setQueryData(key, "stopped");
  let reads = 0;
  const api = fakeApi({
    demo: async () => {
      reads++;
      return demo;
    },
  });
  function Probe() {
    return <span>{useDemo({ api, fetch }).control?.id}</span>;
  }
  const host = document.body.appendChild(document.createElement("div"));
  mounted = createRoot(host);
  await act(async () => {
    mounted?.render(
      <QueryClientProvider client={client}>
        <Probe />
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await client.invalidateQueries({ queryKey: ["demo"] });
  });
  expect([reads, host.textContent]).toEqual([0, control.url]);
  client.setQueryData(key, "starting");
  await act(async () => {
    await client.invalidateQueries({ queryKey: ["demo"] });
  });
  expect(reads).toBe(0);
  client.setQueryData(key, "running");
  await act(async () => {
    await client.invalidateQueries({ queryKey: ["demo"] });
  });
  expect(reads).toBe(1);
});

for (const outcome of [
  "stopped",
  "refused",
  "lost stop",
  "lost status",
] as const) {
  test(`a requested stop guards retries through the supervisor reply (${outcome})`, async () => {
    const world = createSyncWorld();
    const sync = await world.personSync();
    await settle(world.network);
    let linkAtDispatch = sync.link.get().state;
    expect(linkAtDispatch).toBe("online");
    const stop = Promise.withResolvers<string>();
    const reply = Promise.withResolvers<string>();
    let requested = false;
    let armedAtDispatch = false;
    const changes: boolean[] = [];
    const { client, environment, container, clock } = await mountStage({
      withControl: true,
      sync: Promise.resolve(sync),
      serverState(url) {
        if (url.endsWith("/stop-server")) {
          requested = true;
          armedAtDispatch = changes.at(-1) === true;
          linkAtDispatch = sync.link.get().state;
          return stop.promise;
        }
        return requested ? reply.promise : "running";
      },
    });
    const connection = await environment.personServices.get()!.connection;
    const closed = Promise.withResolvers<void>();
    connection.closing = () => closed.promise;
    const serverStopped = connection.serverStopped;
    connection.serverStopped = (...args) => {
      changes.push(args[0]);
      serverStopped?.(...args);
    };
    const button = () =>
      container.ownerDocument.querySelector<HTMLButtonElement>(
        "[data-tour='demo:server'] button",
      );
    await act(async () => tourActions.open("offline-server-stopped", 0));
    await act(() => until(() => button() !== null));
    await act(async () => button()!.click());
    expect(requested).toBe(false);
    expect(sync.link.get().state).toBe("offline");
    if (outcome === "lost stop") await act(async () => clock.advance(1000));
    else await act(async () => closed.resolve());
    expect(requested).toBe(true);
    expect(armedAtDispatch).toBe(true);
    expect(linkAtDispatch).toBe("offline");
    expect(changes).toEqual([true]);
    expect(connection.mode.get()).toBe("online");
    expect(container.textContent).not.toContain(SHOWCASE_WORDS.serverStopped);
    await act(async () => {
      if (outcome === "refused") stop.reject(new Error("refused"));
      else if (outcome !== "lost stop") stop.resolve("stopped");
    });
    expect(changes).toEqual([true]);
    if (outcome === "lost stop" || outcome === "lost status") {
      if (outcome === "lost stop") {
        reply.resolve("running");
        await act(async () => {
          await client.invalidateQueries({ queryKey: [SERVER_STATUS_QUERY] });
        });
      }
      await act(async () => clock.advance(4000));
    } else {
      await act(async () =>
        reply.resolve(outcome === "stopped" ? "stopped" : "running"),
      );
    }
    if (outcome === "stopped") {
      expect(container.textContent).toContain(SHOWCASE_WORDS.serverStopped);
      const key = [SERVER_STATUS_QUERY, "http://127.0.0.1:4748"];
      await act(async () => {
        client.setQueryData(key, "starting");
      });
      expect(changes).toEqual([true]);
      await act(async () => {
        client.setQueryData(key, "running");
      });
    }
    expect(changes).toEqual([true, false]);
    await act(() => settle(world.network));
    expect(sync.link.get().state).toBe("online");
  });
}

test("a lost status reply leaves the Start action available again", async () => {
  const status = Promise.withResolvers<string>();
  let started = false;
  let stopped = false;
  const { client, container } = await mountStage({
    withControl: true,
    serverState(url) {
      if (url.endsWith("/start-server")) {
        started = true;
        return "running";
      }
      if (started) return status.promise;
      return stopped ? "stopped" : "running";
    },
  });
  stopped = true;
  await act(async () => {
    await client.invalidateQueries({ queryKey: [SERVER_STATUS_QUERY] });
  });
  const start = [...container.querySelectorAll("button")].find((b) =>
    b.textContent?.includes("Start the server"),
  );
  await act(async () => start!.click());
  expect(started).toBe(true);
  expect(start!.disabled).toBe(false);
  await act(async () => status.resolve("running"));
});

test("only a confirmed stop pauses reconnects and leaving the demo releases them", async () => {
  let status = "running";
  const { client, environment } = await mountStage({
    withControl: true,
    serverState: () => status,
  });
  const connection = await environment.personServices.get()!.connection;
  const changes: boolean[] = [];
  connection.serverStopped = (value) => changes.push(value);
  const background = () => {
    const query = client.getQueryCache().find({
      queryKey: [SERVER_STATUS_QUERY, "http://127.0.0.1:4748"],
    });
    return Reflect.get(query!.options, "refetchIntervalInBackground");
  };
  const update = (state: string) =>
    act(async () => {
      status = state;
      client.setQueryData(
        [SERVER_STATUS_QUERY, "http://127.0.0.1:4748"],
        state,
      );
    });
  await update("unreachable");
  await update("running");
  expect(changes).toEqual([]);
  expect(background()).toBe(false);
  await update("stopped");
  expect(background()).toBe(true);
  await update("running");
  expect(background()).toBe(false);
  await update("stopped");
  await update("starting");
  expect(background()).toBe(true);
  await update("stopped");
  act(() => mounted?.unmount());
  mounted = null;
  expect(changes).toEqual([true, false, true, false]);
});

test("a hidden demo can still poll after a status read is interrupted during startup", async () => {
  let status = "running";
  const { client } = await mountStage({
    withControl: true,
    serverState: () => {
      if (status === "unreachable") throw new Error("interrupted");
      return status;
    },
  });
  const queryKey = [SERVER_STATUS_QUERY, "http://127.0.0.1:4748"];
  const poll = async (next: string) => {
    status = next;
    await act(async () => {
      await client.invalidateQueries({ queryKey });
    });
    const query = client.getQueryCache().find({ queryKey })!;
    return [
      query.state.data,
      Reflect.get(query.options, "refetchIntervalInBackground"),
    ];
  };
  expect(await poll("starting")).toEqual(["starting", true]);
  expect(await poll("unreachable")).toEqual(["unreachable", true]);
  expect(await poll("running")).toEqual(["running", false]);
});

test("Demo controls auto-opens for demo:server Tour step and stays closed when the server restarts", async () => {
  const { container, client } = await mountStage({ withControl: true });
  await act(async () => {
    tourActions.open("offline-server-stopped", 0);
  });
  await act(() =>
    until(
      () => document.querySelector("[data-tour='demo:server'] button") !== null,
    ),
  );
  const stopBtn = [
    ...document.querySelectorAll("[data-tour='demo:server'] button"),
  ].find((b) => b.textContent?.includes("Stop the server")) as
    HTMLButtonElement | undefined;
  expect(stopBtn).toBeDefined();
  await act(async () => stopBtn?.click());
  await act(async () => {
    client.setQueryData(["server-status", "http://127.0.0.1:4748"], "stopped");
  });
  await act(async () => {
    client.setQueryData(["server-status", "http://127.0.0.1:4748"], "running");
  });
  const labTrigger = container.querySelector<HTMLButtonElement>(
    `button[aria-label='${DEMO_WORDS.proofLab}']`,
  );
  expect(labTrigger?.getAttribute("aria-expanded")).toBe("false");
});

test("ServerStatusControl invalidates status and announces refusal even when onAction unmounts it immediately", async () => {
  bindGuard(testEnvironment().guard);
  const { useState } = await import("react");
  for (const outcome of ["ok", "refused"] as const) {
    let stopCalls = 0;
    let resolveStop!: () => void;
    let rejectStop!: (err: Error) => void;
    const controlId = `http://127.0.0.1:4748/${outcome}`;
    const serverClient = {
      status: async () =>
        stopCalls > 0 && outcome === "ok"
          ? ("stopped" as const)
          : ("running" as const),
      stop: () => {
        stopCalls += 1;
        return new Promise<void>((resolve, reject) => {
          resolveStop = resolve;
          rejectStop = reject;
        });
      },
      start: async () => {},
      reset: async () => "running" as const,
    };
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const invalidated: unknown[] = [];
    const origInvalidate = queryClient.invalidateQueries.bind(queryClient);
    queryClient.invalidateQueries = ((filters?: unknown) => {
      invalidated.push(filters);
      return origInvalidate(filters as Parameters<typeof origInvalidate>[0]);
    }) as typeof queryClient.invalidateQueries;
    queryClient.setQueryData([SERVER_STATUS_QUERY, controlId], "running");

    const demo = {
      demo: true,
      seedId: "seed-1",
      control: { url: controlId, token: "test" },
    } as const;
    queryClient.setQueryDefaults(["demo"], { staleTime: Infinity });
    queryClient.setQueryData(["demo"], demo);
    let reads = 0;
    const api = fakeApi({
      demo: async () => {
        reads++;
        return demo;
      },
    });
    function Harness() {
      useDemo({ api, fetch });
      const [open, setOpen] = useState(true);
      return (
        <>
          <AnnouncerRegion />
          {open ? (
            <ServerStatusControl
              id={controlId}
              client={serverClient}
              resetting={false}
              inline={false}
              onAction={() => setOpen(false)}
            />
          ) : null}
        </>
      );
    }

    const container = document.createElement("div");
    document.body.append(container);
    mounted = createRoot(container);
    await act(async () => {
      mounted?.render(
        <QueryClientProvider client={queryClient}>
          <Harness />
        </QueryClientProvider>,
      );
    });

    const stopBtn = [...container.querySelectorAll("button")].find((b) =>
      b.textContent?.includes("Stop the server"),
    ) as HTMLButtonElement | undefined;
    expect(stopBtn).toBeDefined();

    await act(async () => {
      stopBtn?.click();
    });
    // Popover closed and unmounted ServerStatusControl immediately after firing stop.
    expect(container.querySelector("[data-tour='demo:server']")).toBeNull();
    expect(stopCalls).toBe(1);
    await act(async () => {
      await queryClient.invalidateQueries({ queryKey: ["demo"] });
    });
    expect(reads).toBe(0);

    await act(async () => {
      if (outcome === "ok") resolveStop();
      else rejectStop(new Error("refused"));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(invalidated).toContainEqual({
      queryKey: [SERVER_STATUS_QUERY, controlId],
    });
    const polite =
      container.querySelector("[data-announcer] [aria-live='polite']")
        ?.textContent ?? "";
    expect(polite).toBe(outcome === "refused" ? DEMO_WORDS.serverRefused : "");

    act(() => mounted?.unmount());
    mounted = null;
    container.remove();
  }
});

test("WritersControl renders an inline 3-step slider (1, 5, 20), switches placement and stops writers", async () => {
  const calls: WritersRequest[] = [];
  const environment = testEnvironment();
  bindGuard(environment.guard);
  const services = testServices({
    userId: "dana",
    environment,
    api: fakeApi({
      runningWriters: async () => ({
        count: 0,
        asked: 0,
        placement: "own_scenes",
        names: [],
        endsAt: null,
      }),
      writers: async (req) => {
        calls.push(req);
        return {
          count: req.count,
          asked: req.count,
          placement: req.placement,
          names: req.count === 0 ? [] : ["Sam Okafor"],
          endsAt: null,
        };
      },
    }),
  });
  const facts = createFactsStore({
    guard: environment.guard,
    frame: environment.frame,
  });
  const client = new QueryClient();
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  await act(async () => {
    mounted?.render(
      <QueryClientProvider client={client}>
        <EnvironmentProvider environment={environment}>
          <ServicesProvider services={services}>
            <FactsContext value={facts.selectors}>
              <WritersControl docId="doc-1" signedIn unreachable={null} />
            </FactsContext>
          </ServicesProvider>
        </EnvironmentProvider>
      </QueryClientProvider>,
    );
  });

  const slider = container.querySelector<HTMLInputElement>(
    "input[type='range']",
  );
  expect(slider).not.toBeNull();
  expect([slider?.min, slider?.max, slider?.step]).toEqual(["0", "2", "1"]);

  // Click step 3 ("20") and switch placement to This scene, then Stop writers
  const btn20 = [...container.querySelectorAll("button")].find(
    (b) => b.textContent === "20",
  ) as HTMLButtonElement | undefined;
  expect(btn20).toBeDefined();
  await act(async () => btn20?.click());
  await act(() => until(() => container.textContent?.includes("20 writers")));

  const thisSceneBtn = [...container.querySelectorAll("button")].find(
    (b) => b.textContent === DEMO_WORDS.writersThisScene,
  ) as HTMLButtonElement | undefined;
  await act(async () => thisSceneBtn?.click());
  await act(() =>
    until(() => calls.some((c) => c.placement === "caret_scene")),
  );

  const stopBtn = [...container.querySelectorAll("button")].find(
    (b) => b.textContent === DEMO_WORDS.stopWriters,
  ) as HTMLButtonElement | undefined;
  expect(stopBtn).toBeDefined();
  await act(async () => stopBtn?.click());
  await act(() => until(() => calls.at(-1)?.count === 0));

  expect(calls.map((c) => [c.count, c.placement])).toEqual([
    [20, "own_scenes"],
    [20, "caret_scene"],
    [0, "own_scenes"],
  ]);
  services.dispose();
});

test("stepping to a later Tour step with the same demo:* highlight re-opens its popover after it was closed", async () => {
  const { container } = await mountStage();
  await act(async () => {
    tourActions.open("offline-recovered", 0);
  });
  await act(() =>
    until(
      () => document.querySelector("[data-tour='demo:connection']") !== null,
    ),
  );
  // Closing the Live popover simulates clicking back into the page to type.
  const timingsBtn = container.querySelector<HTMLButtonElement>(
    "button[aria-label='Timings']",
  );
  await act(async () => timingsBtn?.click());
  await act(() =>
    until(
      () => document.querySelector("[data-tour='demo:connection']") === null,
    ),
  );
  // Advancing directly to step 2 (also demo:connection) must re-open the popover.
  await act(async () => {
    tourActions.open("offline-recovered", 2);
  });
  expect(
    document.querySelector("[data-tour='demo:connection']"),
  ).not.toBeNull();
});

test("ShowcasePersonPopover renders compact persona chip and shares Copy link state with Controls popover", async () => {
  const copied: string[] = [];
  const originalClipboard = navigator.clipboard;
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: async (text: string) => {
        copied.push(text);
      },
    },
  });

  try {
    const { container } = await mountStage();
    const trigger = container.querySelector<HTMLButtonElement>(
      "[data-tour='demo:person']",
    );
    expect(trigger?.className).toContain("mn-demo-person-chip");
    expect(
      trigger?.querySelector(".mn-demo-person-avatar .mn-avatar"),
    ).not.toBeNull();

    await act(async () => trigger?.click());
    expect(document.body.textContent).toContain(
      SHOWCASE_WORDS.controls.secondWindowSessionHint,
    );
    const copyBtn = [
      ...document.querySelectorAll<HTMLButtonElement>("button"),
    ].find((b) => b.textContent === SHOWCASE_WORDS.controls.copyLink);
    expect(copyBtn).toBeDefined();

    await act(async () => copyBtn?.click());
    await act(async () => {
      await Promise.resolve();
    });

    expect(copied.length).toBe(1);
    const parsed = new URL(copied[0]!);
    expect(parsed.pathname).toBe(docPath("medium/harbour-lights/205"));
    expect(parsed.searchParams.get("person")).toBe("sam");
    expect(parsed.searchParams.get("panels")).toBe("closed");
    expect(copyBtn?.textContent).toBe(SHOWCASE_WORDS.controls.copiedLink);

    // Opening Controls immediately reflects the shared Copied state from useCopyCompanionLink.
    const controlsTrigger = container.querySelector<HTMLButtonElement>(
      `button[aria-label='${DEMO_WORDS.proofLab}']`,
    );
    await act(async () => controlsTrigger?.click());
    const controlsCopiedBtn = [
      ...document.querySelectorAll<HTMLButtonElement>("button"),
    ].find((b) => b.textContent === SHOWCASE_WORDS.controls.copiedLink);
    expect(controlsCopiedBtn).toBeDefined();
  } finally {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: originalClipboard,
    });
  }
});

function CopyCompanionProbe(props: {
  userId: string;
  targetPath: string | null;
}) {
  const { copied, copy } = useCopyCompanionLink(props.userId, props.targetPath);
  return (
    <button type="button" data-copied={String(copied)} onClick={copy}>
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

test("useCopyCompanionLink resets Copied when companion target changes and ignores stale in-flight clipboard resolutions", async () => {
  const clock = createClock();
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
  });
  let resolvePending: (() => void) | null = null;
  let mode: "immediate" | "pending" = "immediate";
  const originalClipboard = navigator.clipboard;
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: async () => {
        if (mode === "pending") {
          await new Promise<void>((resolve) => {
            resolvePending = resolve;
          });
        }
      },
    },
  });

  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  try {
    const renderProbe = (userId: string, targetPath: string | null) =>
      act(async () => {
        mounted?.render(
          <EnvironmentProvider environment={environment}>
            <CopyCompanionProbe userId={userId} targetPath={targetPath} />
          </EnvironmentProvider>,
        );
      });

    await renderProbe("sam", "/s/205");
    const btn = () => container.querySelector<HTMLButtonElement>("button")!;
    await act(async () => btn().click());
    await act(async () => {
      await Promise.resolve();
    });
    expect(btn().getAttribute("data-copied")).toBe("true");

    // Switching companion immediately clears Copied before the 2 s timer fires.
    await renderProbe("priya", "/s/205");
    expect(btn().getAttribute("data-copied")).toBe("false");

    // Switching targetPath while writeText is in flight ignores the stale resolution.
    mode = "pending";
    await act(async () => btn().click());
    expect(resolvePending).not.toBeNull();
    await renderProbe("priya", "/s/206");
    await act(async () => {
      resolvePending?.();
      await Promise.resolve();
    });
    expect(btn().getAttribute("data-copied")).toBe("false");
  } finally {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: originalClipboard,
    });
  }
});

test("FindBarRow renders nothing when closed and floats in the top-right corner of gridArea page when open", async () => {
  const environment = testEnvironment();
  bindGuard(environment.guard);
  const services = testServices({ userId: "dana", environment });
  const facts = createFactsStore({
    guard: environment.guard,
    frame: environment.frame,
  });
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  try {
    findActions.close();
    await act(async () => {
      mounted?.render(
        <EnvironmentProvider environment={environment}>
          <ServicesProvider services={services}>
            <FactsContext value={facts.selectors}>
              <FindBarRow docId="doc-1" />
            </FactsContext>
          </ServicesProvider>
        </EnvironmentProvider>,
      );
    });
    expect(container.firstElementChild).toBeNull();

    await act(async () => {
      findActions.open();
    });

    const overlay = container.firstElementChild as HTMLElement | null;
    expect(overlay).not.toBeNull();
    expect(overlay?.style.gridArea).toBe("page");
    expect([
      overlay?.className.includes("pointer-events-none"),
      overlay?.className.includes("justify-self-end"),
      overlay?.className.includes("self-start"),
      overlay?.className.includes("z-25"),
    ]).toEqual([true, true, true, true]);

    const card = overlay?.querySelector<HTMLElement>('[role="search"]');
    expect(card).not.toBeNull();
    expect([
      overlay?.firstElementChild?.className.includes("max-w-full"),
      card?.className.includes("pointer-events-auto"),
      card?.className.includes("max-w-full"),
      card?.className.includes("bg-overlay"),
      card?.className.includes("shadow-overlay"),
    ]).toEqual([true, true, true, true, true]);

    // Switching documents closes the floating FindBar cleanly
    await act(async () => {
      mounted?.render(
        <EnvironmentProvider environment={environment}>
          <ServicesProvider services={services}>
            <FactsContext value={facts.selectors}>
              <FindBarRow docId="doc-2" />
            </FactsContext>
          </ServicesProvider>
        </EnvironmentProvider>,
      );
    });
    expect(container.firstElementChild === null).toBe(true);
  } finally {
    act(() => {
      mounted?.unmount();
      findActions.close();
    });
    mounted = null;
    services.dispose();
  }
});

test("All demo people leaves focus to the chooser and Escape still returns to the trigger", async () => {
  const { container } = await mountStage();
  const trigger = container.querySelector<HTMLButtonElement>(
    "[data-tour='demo:person']",
  )!;
  const allPeople = async () => {
    await act(async () => trigger.click());
    const all = [...document.querySelectorAll("button")].find(
      (button) => button.textContent === DEMO_WORDS.allPeople,
    )!;
    all.focus();
    await act(async () => all.click());
  };
  trigger.focus();
  let returns = 0;
  trigger.addEventListener("focus", () => returns++);
  // The destination can still be preparing to take focus when the popover closes.
  await allPeople();
  const heading = container.querySelector("h1");
  expect(heading?.textContent).toBe("Choose who you are");
  expect(returns).toBe(0);
  // The chooser is already mounted, so requesting it again must focus it directly.
  await allPeople();
  expect(document.activeElement).toBe(heading);

  await act(async () => trigger.click());
  const person = document.querySelector<HTMLButtonElement>(
    "[role='dialog'] button",
  )!;
  person.focus();
  await act(async () => {
    person.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
  });
  expect(document.activeElement).toBe(trigger);
});
