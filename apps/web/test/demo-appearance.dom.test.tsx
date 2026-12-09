import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import {
  SETTINGS,
  createMemoryBag,
  createSettingsStore,
} from "@manent/settings";
import { DEMO_PEOPLE, TOUR } from "@manent/demo";
import { createDoc, jsonMap } from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import { soloLeader } from "@manent/sync-client";
import type { Random } from "@manent/sync-client";
import {
  createMemoryNetwork,
  createMemoryStoreSpace,
} from "@manent/sync-client/testing";
import type { MemoryNetwork } from "@manent/sync-client/testing";
import {
  FRAME_LIMIT_BYTES,
  MESSAGE_LIMIT_BYTES,
  createFrameDecoder,
  createFrameEncoder,
  createMessageIds,
  indexDocId,
} from "@manent/sync-protocol";
import type { Message, SignInChoice } from "@manent/sync-protocol";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { BOOT_KEY } from "../src/boot/boot-cache.ts";
import { createWebI18nRuntime } from "../src/boot/i18n-runtime.ts";
import {
  DEMO_APPEARANCE_KEY,
  beginDemoAppearanceSuspend,
  bindDemoAppearancePin,
  clearCompanionTabState,
  clearDemoAppearance,
  isDemoAppearanceSuspended,
  readDemoAppearance,
  writeDemoAppearance,
} from "../src/boot/demo-appearance.ts";
import {
  useDemoWindowActions,
  useRunTourScenario,
} from "../src/demo/demo-actions.ts";
import { clearTourUiState } from "../src/demo/demo-mode.ts";
import { createAppRouter } from "../src/router.tsx";
import { ChooseScreen } from "../src/screens/choose.tsx";
import { ThemeToggle } from "../src/screens/choose/theme-toggle.tsx";
import {
  EnvironmentProvider,
  ServicesProvider,
  usePersonServices,
} from "../src/services/context.tsx";
import type { Environment, PersonServices } from "../src/services/ports.ts";
import { createPersonSync } from "../src/services/sync/create-sync.ts";
import { createDeviceMemory } from "../src/services/sync/device-memory.ts";
import { SESSION_KEY } from "../src/session.ts";
import type { TabPerson } from "../src/session.ts";
import { FactsContext } from "../src/state/bridge-contexts.ts";
import { createFactsStore } from "../src/state/facts.store.ts";
import { bindGuard, createGuard } from "../src/state/guard.ts";
import { createPersonStore } from "../src/state/person.store.ts";
import { showcaseActions } from "../src/state/showcase.store.ts";
import { tourActions, useTourBlockedUrl } from "../src/state/tour.store.ts";
import {
  FullStorage,
  MemoryStorage,
  RefusingStorage,
  V1,
  createClock,
  createNavigation,
  fakeApi,
  fixedRandom,
  testEnvironment,
  testServices,
} from "./services.fixtures.ts";
import { settle, turn, until } from "./sync.fixtures.ts";

withDom();
bindGuard(createGuard({ flavour: "test" }));

/** Minimal relaying memory sync server so multi-tab CRDT updates propagate in real time. */
function relayingServer(network: MemoryNetwork): {
  doc(docId: string): CrdtDoc;
  relayedUpdates(): number;
  broadcastUpdate(docId: string, update: Uint8Array): void;
} {
  const docs = new Map<string, CrdtDoc>();
  const subscribers = new Map<string, Set<(message: Message) => void>>();
  let head = 1;
  let relayed = 0;
  const docOf = (docId: string): CrdtDoc => {
    const existing = docs.get(docId);
    if (existing !== undefined) return existing;
    const fresh = createDoc({ clientId: 1 });
    docs.set(docId, fresh);
    return fresh;
  };
  network.serve({
    connected(end) {
      const decoder = createFrameDecoder({ from: "client" });
      const encoder = createFrameEncoder({ ids: createMessageIds() });
      const send = (message: Message): void => {
        for (const frame of encoder.encode(message)) end.send(frame);
      };
      const ownDocs = new Set<string>();
      end.onClose = () => {
        for (const docId of ownDocs) subscribers.get(docId)?.delete(send);
      };
      end.onFrame = (frame) => {
        const result = decoder.push(frame);
        if (result.kind !== "message") return;
        const m = result.message;
        if (m.type === "HELLO") {
          send({
            type: "WELCOME",
            session: { userId: "sam", name: "Sam Okafor" },
            limits: {
              frameBytes: FRAME_LIMIT_BYTES,
              messageBytes: MESSAGE_LIMIT_BYTES,
            },
            server: { current: V1, min: V1 },
          });
        } else if (m.type === "PING") {
          send({ type: "PONG", nonce: m.nonce });
        } else if (m.type === "SUBSCRIBE" && m.mode === "edit") {
          ownDocs.add(m.docId);
          let set = subscribers.get(m.docId);
          if (set === undefined) {
            set = new Set();
            subscribers.set(m.docId, set);
          }
          set.add(send);
          send({
            type: "SUBSCRIBED",
            docId: m.docId,
            generation: Math.max(m.generation, 1),
            role: "edit",
            capabilities: [],
            headSeq: head,
            minSchemaVersion: 1,
            engineVersion: 0,
            lockLevel: 0,
            lockAnchors: null,
            revision: null,
            airWindow: null,
          });
          send({
            type: "SYNC",
            docId: m.docId,
            generation: 1,
            step: "step1",
            data: docOf(m.docId).encodeStateVector(),
          });
        } else if (m.type === "SYNC" && m.step === "step1") {
          send({
            type: "SYNC",
            docId: m.docId,
            generation: 1,
            step: "step2",
            data: docOf(m.docId).diff(m.data),
          });
        } else if (m.type === "SYNC" && m.step === "step2") {
          if (m.data.byteLength > 0) docOf(m.docId).applyUpdate(m.data);
        } else if (m.type === "PUSH") {
          docOf(m.docId).applyUpdate(m.update);
          head += 1;
          send({
            type: "ACK",
            docId: m.docId,
            generation: 1,
            clientSeq: m.clientSeq,
            serverSeq: head,
          });
          for (const peer of subscribers.get(m.docId) ?? []) {
            if (peer !== send) {
              relayed += 1;
              peer({
                type: "SYNC",
                docId: m.docId,
                generation: 1,
                step: "update",
                data: m.update,
              });
            }
          }
        }
      };
    },
    createDocument() {
      return { ok: true };
    },
  });
  return {
    doc: docOf,
    relayedUpdates: () => relayed,
    broadcastUpdate(docId: string, update: Uint8Array): void {
      docOf(docId).applyUpdate(update);
      head += 1;
      for (const peer of subscribers.get(docId) ?? []) {
        relayed += 1;
        peer({
          type: "SYNC",
          docId,
          generation: 1,
          step: "update",
          data: update,
        });
      }
    },
  };
}

const mountedRoots: Root[] = [];

function mountNode(): { container: HTMLDivElement; root: Root } {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  mountedRoots.push(root);
  return { container, root };
}

afterEach(() => {
  while (mountedRoots.length > 0) {
    const root = mountedRoots.pop()!;
    act(() => root.unmount());
  }
  window.localStorage.clear();
  window.sessionStorage.clear();
  tourActions.suppress();
  tourActions.setBlockedWindow(null);
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-palette");
  document.documentElement.removeAttribute("data-switching");
  document.body.replaceChildren();
});

const ROSTER: readonly SignInChoice[] = [
  {
    userId: "sam",
    name: "Sam Okafor",
    title: "Staff writer",
    registered: true,
  },
  {
    userId: "dana",
    name: "Dana Reyes",
    title: "Showrunner, workspace owner",
    registered: true,
  },
  {
    userId: "priya",
    name: "Priya Nair",
    title: "Script coordinator",
    registered: true,
  },
  {
    userId: "ana",
    name: "Ana Costa",
    title: "News producer",
    registered: true,
  },
];

function createSyncedEnvironment(options: {
  clock: ReturnType<typeof createClock>;
  stores: ReturnType<typeof createMemoryStoreSpace>;
  network: ReturnType<typeof createMemoryNetwork>;
  tabStorage: MemoryStorage;
  local?: MemoryStorage;
  random?: Random;
}): Environment {
  const local = options.local ?? new MemoryStorage();
  const { clock, stores, network, tabStorage } = options;
  const random = options.random ?? fixedRandom();
  return testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    storage: local,
    tabStorage,
    startSync: (person, deviceId) =>
      createPersonSync({
        person,
        baseUrl: "http://manent.test",
        deviceId,
        build: "test",
        versions: V1,
        minServer: V1,
        ports: {
          transport: network.transport(person.userId),
          store: stores.store(person.userId),
          leader: soloLeader(deviceId),
          clock: { now: clock.now, schedule: clock.schedule },
          random,
          frames: { request: (fn) => clock.schedule(fn, 16) },
        },
        memory: createDeviceMemory({ local, session: tabStorage }),
        onlineEvents: null,
        visible: () => true,
        now: clock.now,
      }),
  });
}

function ServicesHarness(props: {
  person: TabPerson | null;
  demo: boolean;
  onServices: (services: PersonServices | null) => void;
}) {
  const { person, demo, onServices } = props;
  const [deps] = useState(() => ({
    api: fakeApi({ choices: async () => ROSTER }),
    usePerson: createPersonStore(null),
    router: createNavigation({
      routeId: "/",
      href: "/",
      search: {},
    }).navigation,
  }));
  const services = usePersonServices({
    person,
    demo,
    api: deps.api,
    usePerson: deps.usePerson,
    router: deps.router,
  });
  onServices(services);
  return null;
}

test("demo-appearance helpers validate, merge, clear, survive refusing storage and ref-count suspends idempotently", () => {
  const storage = new MemoryStorage();
  expect(readDemoAppearance(null)).toBeNull();
  expect(readDemoAppearance(storage)).toBeNull();

  writeDemoAppearance(storage, { theme: "light" });
  expect(readDemoAppearance(storage)).toEqual({ theme: "light" });

  writeDemoAppearance(storage, { palette: "clothbound" });
  expect(readDemoAppearance(storage)).toEqual({
    theme: "light",
    palette: "clothbound",
  });

  writeDemoAppearance(storage, { theme: "dark", palette: "not-a-palette" });
  expect(readDemoAppearance(storage)).toEqual({
    theme: "dark",
    palette: "clothbound",
  });

  storage.setItem(DEMO_APPEARANCE_KEY, "{not json");
  expect(readDemoAppearance(storage)).toBeNull();

  storage.setItem(
    DEMO_APPEARANCE_KEY,
    JSON.stringify({ theme: "neon", palette: "bogus" }),
  );
  expect(readDemoAppearance(storage)).toBeNull();

  writeDemoAppearance(storage, { theme: "system", palette: "studio" });
  clearDemoAppearance(storage);
  expect(readDemoAppearance(storage)).toBeNull();

  // Companion cleanup clears cloned opener keys, strips root boot attributes, and keeps unrelated keys.
  document.documentElement.setAttribute("data-theme", "dark");
  document.documentElement.setAttribute("data-palette", "nightfreq");
  storage.setItem(DEMO_APPEARANCE_KEY, JSON.stringify({ theme: "dark" }));
  storage.setItem(BOOT_KEY, JSON.stringify([["a", "data-theme", "dark"]]));
  storage.setItem("manent.demo.connection", "offline");
  storage.setItem("manent.demo.tour.active", '{"scenarioId":"a","step":0}');
  storage.setItem("manent.demo.collapsed", "1");
  storage.setItem("unrelated.key", "keep");
  clearCompanionTabState(storage);
  expect(document.documentElement.getAttribute("data-theme")).toBeNull();
  expect(document.documentElement.getAttribute("data-palette")).toBeNull();
  expect(storage.getItem(DEMO_APPEARANCE_KEY)).toBeNull();
  expect(storage.getItem(BOOT_KEY)).toBeNull();
  expect(storage.getItem("manent.demo.connection")).toBeNull();
  expect(storage.getItem("manent.demo.tour.active")).toBeNull();
  expect(storage.getItem("manent.demo.collapsed")).toBeNull();
  expect(storage.getItem("unrelated.key")).toBe("keep");

  // Storage failures never throw.
  expect(() =>
    writeDemoAppearance(new RefusingStorage(), { theme: "light" }),
  ).not.toThrow();
  expect(() =>
    writeDemoAppearance(new FullStorage(), { theme: "light" }),
  ).not.toThrow();
  expect(readDemoAppearance(new RefusingStorage())).toBeNull();
  expect(() => clearDemoAppearance(new RefusingStorage())).not.toThrow();
  expect(() => clearCompanionTabState(new RefusingStorage())).not.toThrow();

  // Nested ref-counted suspend with idempotent disposers.
  expect(isDemoAppearanceSuspended()).toBe(false);
  const end1 = beginDemoAppearanceSuspend();
  const end2 = beginDemoAppearanceSuspend();
  expect(isDemoAppearanceSuspended()).toBe(true);
  end1();
  end1(); // double-release must not underflow end2
  expect(isDemoAppearanceSuspended()).toBe(true);
  end2();
  expect(isDemoAppearanceSuspended()).toBe(false);
});

test("PreSignInThemeToggle pins chosen Light theme and survives signing in as Sam in demo mode", async () => {
  const clock = createClock(1_000);
  const stores = createMemoryStoreSpace();
  const network = createMemoryNetwork({ random: () => 0 });
  const tabStorage = new MemoryStorage();
  const environment = createSyncedEnvironment({
    clock,
    stores,
    network,
    tabStorage,
  });
  bindGuard(environment.guard);

  const rootRoute = createRootRoute();
  const chooseRouter = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/choose",
        component: () => (
          <ChooseScreen
            api={fakeApi({ choices: async () => ROSTER })}
            person={null}
            setPerson={() => {}}
            next="/"
          />
        ),
      }),
    ]),
    history: createMemoryHistory({ initialEntries: ["/choose"] }),
  });
  await chooseRouter.load();

  const { container, root } = mountNode();
  await act(async () => {
    root.render(
      <EnvironmentProvider environment={environment}>
        <QueryClientProvider
          client={
            new QueryClient({
              defaultOptions: { queries: { retry: false } },
            })
          }
        >
          <RouterProvider router={chooseRouter} />
        </QueryClientProvider>
      </EnvironmentProvider>,
    );
  });
  await act(() =>
    until(() => container.querySelectorAll("button.mn-choose-card").length > 0),
  );

  // Switch to Dark, then back to Light on /choose before sign-in.
  const darkInput = container.querySelector<HTMLInputElement>(
    'input[type="radio"][value="dark"]',
  )!;
  const lightInput = container.querySelector<HTMLInputElement>(
    'input[type="radio"][value="light"]',
  )!;
  act(() => darkInput.click());
  expect(readDemoAppearance(tabStorage)).toEqual({ theme: "dark" });
  act(() => lightInput.click());
  expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  expect(readDemoAppearance(tabStorage)).toEqual({ theme: "light" });

  // Sign in as Sam (Start live tour): theme stays Light before and after CRDT hydration.
  let samServices: PersonServices | null = null;
  await act(async () => {
    root.render(
      <EnvironmentProvider environment={environment}>
        <ServicesHarness
          person={{ token: "tok-sam", userId: "sam", name: "Sam Okafor" }}
          demo
          onServices={(s) => {
            samServices = s;
          }}
        />
      </EnvironmentProvider>,
    );
  });
  expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  expect(samServices!.settings.get("appearance.theme")).toBe("light");

  await act(async () => {
    await samServices!.ready;
  });
  expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  expect(samServices!.settings.get("appearance.theme")).toBe("light");
});

test("demo pin keeps theme and palette steady across sam -> dana -> priya -> ana and beats stale CRDT hydration", async () => {
  const clock = createClock(1_000);
  const stores = createMemoryStoreSpace();
  const network = createMemoryNetwork({ random: () => 0 });
  const tabStorage = new MemoryStorage();
  const environment = createSyncedEnvironment({
    clock,
    stores,
    network,
    tabStorage,
  });
  bindGuard(environment.guard);

  // Pre-seed Dana's personal CRDT with conflicting Dark + Night frequency so hydration would flip without the pin.
  const seedDanaEnv = createSyncedEnvironment({
    clock,
    stores,
    network,
    tabStorage: new MemoryStorage(),
  });
  const seedSync = await seedDanaEnv.startSync(
    { token: "tok-dana", userId: "dana", name: "Dana Reyes" },
    "seed-device",
  );
  const danaIndex = await seedSync.client.open(indexDocId("user", "dana"), {
    create: { kind: "index", home: "user", workspaceId: null },
  });
  const danaPrefs = jsonMap(danaIndex.doc(), "prefs");
  danaPrefs.set("appearance.theme|seed-device", {
    v: "dark",
    at: 500,
    on: "Other Mac",
    unset: false,
  });
  danaPrefs.set("appearance.palette|seed-device", {
    v: "nightfreq",
    at: 500,
    on: "Other Mac",
    unset: false,
  });
  await danaIndex.close();
  await seedSync.dispose();

  clock.advance(500); // now = 1_500

  let activeServices: PersonServices | null = null;
  const { root } = mountNode();
  const renderPerson = async (person: TabPerson, demo = true) => {
    await act(async () => {
      root.render(
        <EnvironmentProvider environment={environment}>
          <ServicesHarness
            person={person}
            demo={demo}
            onServices={(s) => {
              activeServices = s;
            }}
          />
        </EnvironmentProvider>,
      );
    });
  };

  // Start as Sam inside the live demo tour, pick Light + Clothbound locally.
  const epoch = showcaseActions.bumpEpoch();
  showcaseActions.enterChapter(0, "pages.intro", epoch);
  try {
    await renderPerson({ token: "tok-sam", userId: "sam", name: "Sam Okafor" });
    await act(async () => {
      await activeServices!.ready;
      activeServices!.settings.set("appearance.theme", "light");
      activeServices!.settings.set("appearance.palette", "clothbound");
    });
    expect(readDemoAppearance(tabStorage)).toEqual({
      theme: "light",
      palette: "clothbound",
    });
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(document.documentElement.getAttribute("data-palette")).toBe(
      "clothbound",
    );

    // Switch to Dana: must remain Light + Clothbound immediately and after Dana's Dark+Nightfreq CRDT hydrates.
    clock.advance(500);
    await renderPerson({
      token: "tok-dana",
      userId: "dana",
      name: "Dana Reyes",
    });
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(document.documentElement.getAttribute("data-palette")).toBe(
      "clothbound",
    );
    await act(async () => {
      await activeServices!.ready;
    });
    expect(activeServices!.settings.get("appearance.theme")).toBe("light");
    expect(activeServices!.settings.get("appearance.palette")).toBe(
      "clothbound",
    );
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(document.documentElement.getAttribute("data-palette")).toBe(
      "clothbound",
    );
    expect(readDemoAppearance(tabStorage)).toEqual({
      theme: "light",
      palette: "clothbound",
    });

    // Switch to Priya and Ana: theme and palette remain identical.
    for (const person of [
      { token: "tok-priya", userId: "priya", name: "Priya Nair" },
      { token: "tok-ana", userId: "ana", name: "Ana Costa" },
    ] satisfies TabPerson[]) {
      clock.advance(500);
      await renderPerson(person);
      expect(document.documentElement.getAttribute("data-theme")).toBe("light");
      expect(document.documentElement.getAttribute("data-palette")).toBe(
        "clothbound",
      );
      await act(async () => {
        await activeServices!.ready;
      });
      expect(activeServices!.settings.get("appearance.theme")).toBe("light");
      expect(activeServices!.settings.get("appearance.palette")).toBe(
        "clothbound",
      );
    }
  } finally {
    showcaseActions.reset();
  }

  // Also test pinning "system" + "studio" (matching unhydrated defaults) against a person whose CRDT holds Dark.
  clock.advance(500);
  await act(async () => {
    activeServices!.settings.set("appearance.theme", "system");
    activeServices!.settings.set("appearance.palette", "studio");
  });
  expect(readDemoAppearance(tabStorage)).toEqual({
    theme: "system",
    palette: "studio",
  });

  // Pre-seed Sam's store with Dark + Nightfreq before switching back to Sam.
  const darkSamSync = await seedDanaEnv.startSync(
    { token: "tok-sam", userId: "sam", name: "Sam Okafor" },
    "seed-device",
  );
  const samIndex = await darkSamSync.client.open(indexDocId("user", "sam"), {
    create: { kind: "index", home: "user", workspaceId: null },
  });
  const samPrefs = jsonMap(samIndex.doc(), "prefs");
  samPrefs.set("appearance.theme|seed-device", {
    v: "dark",
    at: clock.now(),
    on: "Other Mac",
    unset: false,
  });
  samPrefs.set("appearance.palette|seed-device", {
    v: "nightfreq",
    at: clock.now(),
    on: "Other Mac",
    unset: false,
  });
  await samIndex.close();
  await darkSamSync.dispose();

  clock.advance(500);
  await renderPerson({ token: "tok-sam", userId: "sam", name: "Sam Okafor" });
  await act(async () => {
    await activeServices!.ready;
  });
  expect(activeServices!.settings.get("appearance.theme")).toBe("system");
  expect(activeServices!.settings.get("appearance.palette")).toBe("studio");
  expect(document.documentElement.getAttribute("data-theme")).toBeNull();
  expect(document.documentElement.getAttribute("data-palette")).toBeNull();
});

test("async demo flag activation applies the tab pin without disposing services", async () => {
  const clock = createClock(1_000);
  const stores = createMemoryStoreSpace();
  const network = createMemoryNetwork({ random: () => 0 });
  const tabStorage = new MemoryStorage();
  writeDemoAppearance(tabStorage, { theme: "light", palette: "clothbound" });
  const environment = createSyncedEnvironment({
    clock,
    stores,
    network,
    tabStorage,
  });
  bindGuard(environment.guard);

  const sam: TabPerson = {
    token: "tok-sam",
    userId: "sam",
    name: "Sam Okafor",
  };
  let servicesAtFalse: PersonServices | null = null;
  let servicesAtTrue: PersonServices | null = null;
  const { root } = mountNode();

  await act(async () => {
    root.render(
      <EnvironmentProvider environment={environment}>
        <ServicesHarness
          person={sam}
          demo={false}
          onServices={(s) => {
            servicesAtFalse = s;
          }}
        />
      </EnvironmentProvider>,
    );
  });
  expect(servicesAtFalse).not.toBeNull();
  expect(servicesAtFalse!.settings.get("appearance.theme")).toBe("system");

  await act(async () => {
    root.render(
      <EnvironmentProvider environment={environment}>
        <ServicesHarness
          person={sam}
          demo
          onServices={(s) => {
            servicesAtTrue = s;
          }}
        />
      </EnvironmentProvider>,
    );
  });
  // Exact same PersonServices instance (never disposed on demo flip) with pin applied!
  expect(servicesAtTrue).toBe(servicesAtFalse);
  expect(servicesAtTrue!.settings.get("appearance.theme")).toBe("light");
  expect(servicesAtTrue!.settings.get("appearance.palette")).toBe("clothbound");
  expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  expect(document.documentElement.getAttribute("data-palette")).toBe(
    "clothbound",
  );
});

test("beginDemoAppearanceSuspend keeps Chapter 11 auditions from overwriting the pinned tab theme", async () => {
  const clock = createClock(1_000);
  const stores = createMemoryStoreSpace();
  const network = createMemoryNetwork({ random: () => 0 });
  const tabStorage = new MemoryStorage();
  writeDemoAppearance(tabStorage, { theme: "light", palette: "studio" });
  const environment = createSyncedEnvironment({
    clock,
    stores,
    network,
    tabStorage,
  });
  bindGuard(environment.guard);

  let activeServices: PersonServices | null = null;
  const { root } = mountNode();
  const renderPerson = async (person: TabPerson) => {
    await act(async () => {
      root.render(
        <EnvironmentProvider environment={environment}>
          <ServicesHarness
            person={person}
            demo
            onServices={(s) => {
              activeServices = s;
            }}
          />
        </EnvironmentProvider>,
      );
    });
  };

  await renderPerson({ token: "tok-dana", userId: "dana", name: "Dana Reyes" });
  await act(async () => {
    await activeServices!.ready;
  });
  expect(document.documentElement.getAttribute("data-theme")).toBe("light");

  // Ch. 11 automated audition wrapped in beginDemoAppearanceSuspend: DOM previews Dark + Night frequency, pin untouched.
  act(() => {
    const end = beginDemoAppearanceSuspend();
    try {
      activeServices!.settings.set("appearance.palette", "nightfreq");
      activeServices!.settings.set("appearance.theme", "dark");
    } finally {
      end();
    }
  });
  expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  expect(document.documentElement.getAttribute("data-palette")).toBe(
    "nightfreq",
  );
  expect(readDemoAppearance(tabStorage)).toEqual({
    theme: "light",
    palette: "studio",
  });

  // Switching to Sam restores the visitor's pinned Light + Studio theme.
  clock.advance(500);
  await renderPerson({ token: "tok-sam", userId: "sam", name: "Sam Okafor" });
  await act(async () => {
    await activeServices!.ready;
  });
  expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  expect(document.documentElement.getAttribute("data-palette")).toBeNull();
  expect(activeServices!.settings.get("appearance.theme")).toBe("light");
  expect(activeServices!.settings.get("appearance.palette")).toBe("studio");

  // Manual user change after suspend ends DOES update the pin.
  act(() => {
    activeServices!.settings.set("appearance.theme", "dark");
  });
  expect(readDemoAppearance(tabStorage)).toEqual({
    theme: "dark",
    palette: "studio",
  });
});

test("together-settings parity: Sam's second tab syncs Dark via CRDT while Dana's tab stays isolated", async () => {
  const clock = createClock(1_000);
  const network = createMemoryNetwork({ random: () => 0 });
  relayingServer(network);
  const sharedRandom = fixedRandom();
  const tab1Storage = new MemoryStorage();
  const tab2Storage = new MemoryStorage();
  const tab3Storage = new MemoryStorage();

  const env1 = createSyncedEnvironment({
    clock,
    stores: createMemoryStoreSpace(),
    network,
    tabStorage: tab1Storage,
    random: sharedRandom,
  });
  const env2 = createSyncedEnvironment({
    clock,
    stores: createMemoryStoreSpace(),
    network,
    tabStorage: tab2Storage,
    random: sharedRandom,
  });
  const env3 = createSyncedEnvironment({
    clock,
    stores: createMemoryStoreSpace(),
    network,
    tabStorage: tab3Storage,
    random: sharedRandom,
  });
  bindGuard(env1.guard);

  let sam1: PersonServices | null = null;
  let sam2: PersonServices | null = null;
  let dana3: PersonServices | null = null;
  const r1 = mountNode();
  const r2 = mountNode();
  const r3 = mountNode();

  await act(async () => {
    r1.root.render(
      <EnvironmentProvider environment={env1}>
        <ServicesHarness
          person={{ token: "tok-sam-1", userId: "sam", name: "Sam Okafor" }}
          demo
          onServices={(s) => {
            sam1 = s;
          }}
        />
      </EnvironmentProvider>,
    );
    r2.root.render(
      <EnvironmentProvider environment={env2}>
        <ServicesHarness
          person={{ token: "tok-sam-2", userId: "sam", name: "Sam Okafor" }}
          demo
          onServices={(s) => {
            sam2 = s;
          }}
        />
      </EnvironmentProvider>,
    );
    r3.root.render(
      <EnvironmentProvider environment={env3}>
        <ServicesHarness
          person={{ token: "tok-dana-3", userId: "dana", name: "Dana Reyes" }}
          demo
          onServices={(s) => {
            dana3 = s;
          }}
        />
      </EnvironmentProvider>,
    );
  });

  const tick = async (): Promise<void> => {
    clock.advance(50);
    await settle(network);
    await turn();
  };

  await act(async () => {
    await Promise.all([sam1!.ready, sam2!.ready, dana3!.ready]);
    await until(
      () =>
        sam1!.privateIndexSynced().get() && sam2!.privateIndexSynced().get(),
      tick,
    );
  });

  // Tab 1 (Sam) switches to Dark -> syncs to Tab 2 (Sam's other window), NOT Tab 3 (Dana).
  clock.advance(500);
  await act(async () => {
    sam1!.settings.set("appearance.theme", "dark");
    await until(() => sam2!.settings.get("appearance.theme") === "dark", tick);
  });

  // Outside the live tour without an explicit /choose pin, switching person shows each person's own theme.
  expect(sam1!.settings.get("appearance.theme")).toBe("dark");
  expect(readDemoAppearance(tab1Storage)).toBeNull();

  expect(sam2!.settings.get("appearance.theme")).toBe("dark");
  // Remote CRDT sync in Tab 2 must NOT fabricate a tab pin!
  expect(readDemoAppearance(tab2Storage)).toBeNull();

  expect(dana3!.settings.get("appearance.theme")).toBe("system");
  expect(readDemoAppearance(tab3Storage)).toBeNull();
});

test("command palette writes, settings reset, and remote CRDT updates while pinned keep the tab steady", async () => {
  const clock = createClock(1_000);
  const network = createMemoryNetwork({ random: () => 0 });
  const server = relayingServer(network);
  const sharedRandom = fixedRandom();
  const tab1Storage = new MemoryStorage();
  const tab2Storage = new MemoryStorage();

  const env1 = createSyncedEnvironment({
    clock,
    stores: createMemoryStoreSpace(),
    network,
    tabStorage: tab1Storage,
    random: sharedRandom,
  });
  const env2 = createSyncedEnvironment({
    clock,
    stores: createMemoryStoreSpace(),
    network,
    tabStorage: tab2Storage,
    random: sharedRandom,
  });
  bindGuard(env1.guard);

  let dana1: PersonServices | null = null;
  let dana2: PersonServices | null = null;
  const r1 = mountNode();
  const r2 = mountNode();

  await act(async () => {
    r1.root.render(
      <EnvironmentProvider environment={env1}>
        <ServicesHarness
          person={{ token: "tok-dana-1", userId: "dana", name: "Dana Reyes" }}
          demo
          onServices={(s) => {
            dana1 = s;
          }}
        />
      </EnvironmentProvider>,
    );
    r2.root.render(
      <EnvironmentProvider environment={env2}>
        <ServicesHarness
          person={{ token: "tok-dana-2", userId: "dana", name: "Dana Reyes" }}
          demo
          onServices={(s) => {
            dana2 = s;
          }}
        />
      </EnvironmentProvider>,
    );
  });
  const tick = async (): Promise<void> => {
    clock.advance(50);
    await settle(network);
    await turn();
  };

  await act(async () => {
    await Promise.all([dana1!.ready, dana2!.ready]);
    await until(
      () =>
        dana1!.privateIndexSynced().get() && dana2!.privateIndexSynced().get(),
      tick,
    );
  });

  // While the live tour is active, command palette theme commands write through personal bag and pin Tab 1 to Light.
  const epoch = showcaseActions.bumpEpoch();
  showcaseActions.enterChapter(0, "pages.intro", epoch);
  try {
    clock.advance(500);
    act(() => {
      const ran = dana1!.commands.run(
        "setting.appearance.theme.light",
        "palette",
      );
      expect(ran).toBe("ran");
    });
    expect(dana1!.settings.get("appearance.theme")).toBe("light");
    expect(readDemoAppearance(tab1Storage)).toEqual({ theme: "light" });

    // A remote CRDT update arriving from peer Tab 2 with Dark must NOT flip pinned Tab 1 or pollute Tab 1's pin.
    clock.advance(500);
    const relayedBefore = server.relayedUpdates();
    await act(async () => {
      dana2!.settings.set("appearance.theme", "dark");
      await until(() => server.relayedUpdates() > relayedBefore, tick);
      await tick();
    });
    expect(server.relayedUpdates()).toBeGreaterThan(relayedBefore);
    expect(readDemoAppearance(tab1Storage)).toEqual({ theme: "light" });
    expect(dana1!.settings.get("appearance.theme")).toBe("light");

    // Local settings.reset("appearance.theme") updates the tab pin back to "system".
    clock.advance(500);
    act(() => {
      dana1!.settings.reset("appearance.theme");
    });
    expect(dana1!.settings.get("appearance.theme")).toBe("system");
    expect(readDemoAppearance(tab1Storage)).toEqual({ theme: "system" });
  } finally {
    showcaseActions.reset();
  }
});

test("single remote CRDT batch carrying conflicting theme and palette never leaks remote palette into a partial theme pin", async () => {
  const clock = createClock(1_000);
  const network = createMemoryNetwork({ random: () => 0 });
  const server = relayingServer(network);
  const tabStorage = new MemoryStorage();
  // Partial pin: only theme is pinned (exact state after clicking Light on /choose).
  writeDemoAppearance(tabStorage, { theme: "light" });

  const env = createSyncedEnvironment({
    clock,
    stores: createMemoryStoreSpace(),
    network,
    tabStorage,
  });
  bindGuard(env.guard);

  let dana: PersonServices | null = null;
  const mounted = mountNode();
  await act(async () => {
    mounted.root.render(
      <EnvironmentProvider environment={env}>
        <ServicesHarness
          person={{ token: "tok-dana", userId: "dana", name: "Dana Reyes" }}
          demo
          onServices={(s) => {
            dana = s;
          }}
        />
      </EnvironmentProvider>,
    );
  });

  const tick = async (): Promise<void> => {
    clock.advance(50);
    await settle(network);
    await turn();
  };

  await act(async () => {
    await dana!.ready;
    await until(() => dana!.privateIndexSynced().get(), tick);
  });
  expect(dana!.settings.get("appearance.theme")).toBe("light");
  expect(readDemoAppearance(tabStorage)).toEqual({ theme: "light" });

  // Build ONE remote Yjs update carrying BOTH conflicting theme ("dark") and palette ("nightfreq")
  // so BagStore.changed delivers both keys in a single synchronous forEach batch.
  const peerDoc = createDoc({ clientId: 999 });
  const peerPrefs = jsonMap(peerDoc, "prefs");
  peerPrefs.set("appearance.theme|peer-device", {
    v: "dark",
    at: clock.now() + 10,
    on: "Other Mac",
    unset: false,
  });
  peerPrefs.set("appearance.palette|peer-device", {
    v: "nightfreq",
    at: clock.now() + 10,
    on: "Other Mac",
    unset: false,
  });
  const batchUpdate = peerDoc.encodeState();

  // Advance clock past peer entry's timestamp so Tab 1's re-assert wins LWW cleanly.
  clock.advance(100);
  const relayedBefore = server.relayedUpdates();
  await act(async () => {
    server.broadcastUpdate(indexDocId("user", "dana"), batchUpdate);
    await until(
      () => dana!.settings.get("appearance.palette") === "nightfreq",
      tick,
    );
  });

  expect(server.relayedUpdates()).toBeGreaterThan(relayedBefore);
  expect(dana!.settings.get("appearance.palette")).toBe("nightfreq");
  expect(dana!.settings.get("appearance.theme")).toBe("light");
  // Crucial regression check: the remote batch's palette MUST NOT leak into Tab 1's partial pin!
  expect(readDemoAppearance(tabStorage)).toEqual({ theme: "light" });

  // Also test the reverse partial pin ({ palette: "clothbound" } alone): because `appearance.palette`
  // precedes `appearance.theme` in key order, re-asserting palette first inside the same batch would
  // flip lastSettingsOrigin to "local" and leak the batch's theme ("dark") unless syncingPin gates it.
  clearDemoAppearance(tabStorage);
  writeDemoAppearance(tabStorage, { palette: "clothbound" });
  clock.advance(100);
  act(() => {
    dana!.settings.set("appearance.palette", "clothbound");
  });
  expect(readDemoAppearance(tabStorage)).toEqual({ palette: "clothbound" });

  const peerDoc2 = createDoc({ clientId: 1000 });
  const peerPrefs2 = jsonMap(peerDoc2, "prefs");
  peerPrefs2.set("appearance.palette|peer-device-2", {
    v: "viridian",
    at: clock.now() + 10,
    on: "Other Mac",
    unset: false,
  });
  peerPrefs2.set("appearance.theme|peer-device-2", {
    v: "dark",
    at: clock.now() + 10,
    on: "Other Mac",
    unset: false,
  });
  const batchUpdate2 = peerDoc2.encodeState();

  clock.advance(100);
  await act(async () => {
    server.broadcastUpdate(indexDocId("user", "dana"), batchUpdate2);
    await until(() => dana!.settings.get("appearance.theme") === "dark", tick);
  });
  expect(dana!.settings.get("appearance.palette")).toBe("clothbound");
  expect(dana!.settings.get("appearance.theme")).toBe("dark");
  expect(readDemoAppearance(tabStorage)).toEqual({ palette: "clothbound" });
});

test("SignedInThemeToggle writes the demo appearance pin and clearTourUiState clears it", async () => {
  const tabStorage = new MemoryStorage();
  const environment = testEnvironment({ tabStorage });
  bindGuard(environment.guard);
  const services = testServices({ userId: "dana", environment });
  const facts = createFactsStore({
    guard: environment.guard,
    frame: environment.frame,
  });

  const { container, root } = mountNode();
  await act(async () => {
    root.render(
      <EnvironmentProvider environment={environment}>
        <ServicesProvider services={services}>
          <FactsContext value={facts.selectors}>
            <ThemeToggle />
          </FactsContext>
        </ServicesProvider>
      </EnvironmentProvider>,
    );
  });

  const darkInput = container.querySelector<HTMLInputElement>(
    'input[type="radio"][value="dark"]',
  )!;
  act(() => darkInput.click());
  expect(services.settings.get("appearance.theme")).toBe("dark");
  expect(readDemoAppearance(tabStorage)).toEqual({ theme: "dark" });

  // Clean workspace teardown clears the browser tab's demo appearance pin.
  window.sessionStorage.setItem(
    DEMO_APPEARANCE_KEY,
    JSON.stringify({ theme: "dark" }),
  );
  act(() => clearTourUiState());
  expect(window.sessionStorage.getItem(DEMO_APPEARANCE_KEY)).toBeNull();

  services.dispose();
});

function SecondWindowProbe() {
  const blocked = useTourBlockedUrl();
  const sam = DEMO_PEOPLE.find((person) => person.userId === "sam")!;
  const { openSecondWindow } = useDemoWindowActions({
    currentUserId: "dana",
    companion: sam,
    companionTargetPath: "/s/doc-205",
    companionNeedsSharedScript: false,
  });
  return (
    <div>
      <button type="button" onClick={openSecondWindow}>
        Open
      </button>
      <output data-blocked={blocked ?? ""} />
    </div>
  );
}

test("openSecondWindow severs opener without passing noopener and still detects real pop-up blocks", async () => {
  const environment = testEnvironment();
  bindGuard(environment.guard);

  const rootRoute = createRootRoute({
    component: SecondWindowProbe,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({ getParentRoute: () => rootRoute, path: "/" }),
    ]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();

  const { container, root } = mountNode();
  await act(async () => {
    root.render(
      <EnvironmentProvider environment={environment}>
        <RouterProvider router={router} />
      </EnvironmentProvider>,
    );
  });

  const originalOpen = window.open;
  const openCalls: Array<{ url: string; target?: string; features?: string }> =
    [];
  try {
    // 1. Successful open: opener severed to null, zero false popupBlocked banner.
    const fakeChild: { opener: unknown } = { opener: window };
    window.open = ((url?: string | URL, target?: string, features?: string) => {
      openCalls.push({ url: String(url), target, features });
      return fakeChild as unknown as Window;
    }) as typeof window.open;

    const btn = container.querySelector<HTMLButtonElement>("button")!;
    act(() => btn.click());
    expect(openCalls).toEqual([
      {
        url: "/s/doc-205?person=sam&panels=closed",
        target: "_blank",
        features: undefined,
      },
    ]);
    expect(fakeChild.opener).toBeNull();
    expect(
      container.querySelector("output")?.getAttribute("data-blocked"),
    ).toBe("");

    // 2. Real pop-up block: returns null -> blocked URL recorded accurately.
    window.open = (() => null) as typeof window.open;
    act(() => btn.click());
    expect(
      container.querySelector("output")?.getAttribute("data-blocked"),
    ).toBe("/s/doc-205?person=sam&panels=closed");
  } finally {
    window.open = originalOpen;
  }
});

test("useRunTourScenario severs opener on extra companion windows and reports popup_blocked when blocked", async () => {
  const environment = testEnvironment();
  bindGuard(environment.guard);
  const services = testServices({
    userId: "sam",
    environment,
    api: fakeApi({ prepareTour: async () => ({ ok: true }) }),
  });
  const scenario = TOUR.scenarios.find((s) => s.id === "together-settings")!;
  expect(scenario.setup.extraWindows.length).toBeGreaterThan(0);

  let runScenario: ReturnType<typeof useRunTourScenario> | null = null;
  function TourRunnerProbe() {
    runScenario = useRunTourScenario({ openSidePanel: false });
    return null;
  }
  const rootRoute = createRootRoute({ component: TourRunnerProbe });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({ getParentRoute: () => rootRoute, path: "/" }),
      createRoute({ getParentRoute: () => rootRoute, path: "/s/$docId" }),
    ]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();

  const { root } = mountNode();
  await act(async () => {
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <EnvironmentProvider environment={environment}>
          <ServicesProvider services={services}>
            <RouterProvider router={router} />
          </ServicesProvider>
        </EnvironmentProvider>
      </QueryClientProvider>,
    );
  });

  const originalOpen = window.open;
  const children: Array<{ opener: unknown }> = [];
  const featuresSeen: Array<string | undefined> = [];
  try {
    window.open = ((
      _url?: string | URL,
      _target?: string,
      features?: string,
    ) => {
      featuresSeen.push(features);
      const child: { opener: unknown } = { opener: window };
      children.push(child);
      return child as unknown as Window;
    }) as typeof window.open;

    const okOutcome = await act(() => runScenario!(scenario));
    expect(okOutcome).toEqual({ ok: true });
    expect(children.length).toBe(scenario.setup.extraWindows.length);
    expect(children.every((child) => child.opener === null)).toBe(true);
    expect(featuresSeen.every((f) => f === undefined)).toBe(true);

    window.open = (() => null) as typeof window.open;
    const blockedOutcome = await act(() => runScenario!(scenario));
    expect(blockedOutcome).toEqual({ ok: false, reason: "popup_blocked" });
  } finally {
    window.open = originalOpen;
    services.dispose();
  }
});

test("companion router boot (?person=sam&panels=closed) wipes cloned opener sessionStorage while in-place switch preserves it", async () => {
  bindGuard(createGuard({ flavour: "test" }));
  const api = fakeApi({
    choices: async () => ROSTER,
    signIn: async (userId) => {
      const choice = ROSTER.find((c) => c.userId === userId)!;
      return {
        ok: true,
        person: { token: `tok-${userId}`, userId, name: choice.name },
      };
    },
  });

  // 1. Companion tab boots with cloned opener sessionStorage keys.
  window.sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ token: "tok-dana", userId: "dana", name: "Dana Reyes" }),
  );
  window.sessionStorage.setItem(
    DEMO_APPEARANCE_KEY,
    JSON.stringify({ theme: "dark", palette: "nightfreq" }),
  );
  window.sessionStorage.setItem(
    BOOT_KEY,
    JSON.stringify([["a", "data-theme", "dark"]]),
  );
  window.sessionStorage.setItem("manent.demo.connection", "offline");
  window.sessionStorage.setItem(
    "manent.demo.tour.active",
    JSON.stringify({ scenarioId: "together-settings", step: 0 }),
  );
  window.sessionStorage.setItem("manent.demo.collapsed", "1");

  const companionPerson = createPersonStore(window.sessionStorage);
  const companionRouter = createAppRouter({
    api,
    fetch,
    usePerson: companionPerson,
    desktop: false,
  });
  companionRouter.update({
    history: createMemoryHistory({
      initialEntries: ["/s/doc-205?person=sam&panels=closed"],
    }),
  });
  await companionRouter.load();

  expect(companionPerson.getState().person).toEqual({
    token: "tok-sam",
    userId: "sam",
    name: "Sam Okafor",
  });
  expect(companionRouter.state.location.href).toBe("/s/doc-205");
  expect(window.sessionStorage.getItem(DEMO_APPEARANCE_KEY)).toBeNull();
  expect(window.sessionStorage.getItem(BOOT_KEY)).toBeNull();
  expect(window.sessionStorage.getItem("manent.demo.connection")).toBeNull();
  expect(window.sessionStorage.getItem("manent.demo.tour.active")).toBeNull();
  expect(window.sessionStorage.getItem("manent.demo.collapsed")).toBeNull();

  // 2. In-place person switch (?person=priya WITHOUT panels=closed) preserves tab pin & connection.
  window.sessionStorage.setItem(
    DEMO_APPEARANCE_KEY,
    JSON.stringify({ theme: "light", palette: "clothbound" }),
  );
  window.sessionStorage.setItem("manent.demo.connection", "offline");

  const inPlaceRouter = createAppRouter({
    api,
    fetch,
    usePerson: companionPerson,
    desktop: false,
  });
  inPlaceRouter.update({
    history: createMemoryHistory({
      initialEntries: ["/s/doc-205?person=priya"],
    }),
  });
  await inPlaceRouter.load();

  expect(companionPerson.getState().person).toEqual({
    token: "tok-priya",
    userId: "priya",
    name: "Priya Nair",
  });
  expect(inPlaceRouter.state.location.href).toBe("/s/doc-205");
  expect(readDemoAppearance(window.sessionStorage)).toEqual({
    theme: "light",
    palette: "clothbound",
  });
  expect(window.sessionStorage.getItem("manent.demo.connection")).toBe(
    "offline",
  );
});

test("bindDemoAppearancePin handles deferred remote updates, local resets, suspends and disposal directly", async () => {
  const storage = new MemoryStorage();
  writeDemoAppearance(storage, { theme: "light" });
  const personal = createMemoryBag({ initial: {}, writable: () => true });
  const waiting: (() => void)[] = [];
  const settings = createSettingsStore({
    registry: SETTINGS,
    bags: {
      personal,
      device: createMemoryBag({ initial: {}, writable: () => true }),
      script: null,
      project: null,
    },
    beforeWrite: () => {},
    deferRemote: (apply) => waiting.push(apply),
    locked: () => false,
  });
  const ready = Promise.withResolvers<void>();
  const stop = bindDemoAppearancePin(
    { settings, ready: ready.promise },
    storage,
  );

  // Initial pin written immediately before hydration.
  expect(settings.get("appearance.theme")).toBe("light");
  expect(readDemoAppearance(storage)).toEqual({ theme: "light" });

  // Deferred remote batch carrying both theme and palette arrives while typing.
  personal.receive(
    { "appearance.theme": "dark", "appearance.palette": "nightfreq" },
    "u_peer",
  );
  expect(waiting).toHaveLength(1);
  waiting.shift()!();
  // Theme pin re-asserted; unpinned remote palette applied without leaking into the partial pin.
  expect(settings.get("appearance.theme")).toBe("light");
  expect(settings.get("appearance.palette")).toBe("nightfreq");
  expect(readDemoAppearance(storage)).toEqual({ theme: "light" });

  // Suspend hides automated auditions; local write afterwards updates the pin; reset pins default.
  const resume = beginDemoAppearanceSuspend();
  settings.set("appearance.theme", "dark");
  expect(readDemoAppearance(storage)).toEqual({ theme: "light" });
  resume();

  settings.set("appearance.palette", "clothbound");
  expect(readDemoAppearance(storage)).toEqual({
    theme: "light",
    palette: "clothbound",
  });
  settings.reset("appearance.theme");
  expect(readDemoAppearance(storage)).toEqual({
    theme: "system",
    palette: "clothbound",
  });

  // After disposal, settling `ready` or further local writes no longer touch storage.
  stop();
  settings.set("appearance.theme", "dark");
  ready.resolve();
  await Promise.resolve();
  expect(readDemoAppearance(storage)).toEqual({
    theme: "system",
    palette: "clothbound",
  });
});

test("clock-skewed remote CRDT entry beating held write on LaterMap attach never corrupts the tab pin", async () => {
  const clock = createClock(1_000);
  const stores = createMemoryStoreSpace();
  const network = createMemoryNetwork({ random: () => 0 });
  const tabStorage = new MemoryStorage();
  writeDemoAppearance(tabStorage, { theme: "light" });
  const environment = createSyncedEnvironment({
    clock,
    stores,
    network,
    tabStorage,
  });
  bindGuard(environment.guard);

  // Pre-seed Dana's personal CRDT with a future timestamp (clock skew ahead of this tab's clock).
  const seedEnv = createSyncedEnvironment({
    clock,
    stores,
    network,
    tabStorage: new MemoryStorage(),
  });
  const seedSync = await seedEnv.startSync(
    { token: "tok-dana", userId: "dana", name: "Dana Reyes" },
    "future-mac",
  );
  const danaIndex = await seedSync.client.open(indexDocId("user", "dana"), {
    create: { kind: "index", home: "user", workspaceId: null },
  });
  jsonMap(danaIndex.doc(), "prefs").set("appearance.theme|future-mac", {
    v: "dark",
    at: 10_000,
    on: "Future Mac",
    unset: false,
  });
  await danaIndex.close();
  await seedSync.dispose();

  let activeServices: PersonServices | null = null;
  const { root } = mountNode();
  await act(async () => {
    root.render(
      <EnvironmentProvider environment={environment}>
        <ServicesHarness
          person={{ token: "tok-dana", userId: "dana", name: "Dana Reyes" }}
          demo
          onServices={(s) => {
            activeServices = s;
          }}
        />
      </EnvironmentProvider>,
    );
  });
  await act(async () => {
    await activeServices!.ready;
  });
  expect(readDemoAppearance(tabStorage)).toEqual({ theme: "light" });
});

test("two tabs signed into the same demo persona with different language pins never ping-pong via CRDT", async () => {
  const clock = createClock(1_000);
  const network = createMemoryNetwork({ random: () => 0 });
  const server = relayingServer(network);
  const sharedRandom = fixedRandom();
  const tab1Storage = new MemoryStorage();
  const tab2Storage = new MemoryStorage();
  writeDemoAppearance(tab1Storage, { language: "ar" });
  writeDemoAppearance(tab2Storage, { language: "en" });

  const env1 = createSyncedEnvironment({
    clock,
    stores: createMemoryStoreSpace(),
    network,
    tabStorage: tab1Storage,
    random: sharedRandom,
  });
  const env2 = createSyncedEnvironment({
    clock,
    stores: createMemoryStoreSpace(),
    network,
    tabStorage: tab2Storage,
    random: sharedRandom,
  });
  bindGuard(env1.guard);

  let dana1: PersonServices | null = null;
  let dana2: PersonServices | null = null;
  const r1 = mountNode();
  const r2 = mountNode();

  await act(async () => {
    r1.root.render(
      <EnvironmentProvider environment={env1}>
        <ServicesHarness
          person={{ token: "tok-dana-1", userId: "dana", name: "Dana Reyes" }}
          demo
          onServices={(s) => {
            dana1 = s;
          }}
        />
      </EnvironmentProvider>,
    );
    r2.root.render(
      <EnvironmentProvider environment={env2}>
        <ServicesHarness
          person={{ token: "tok-dana-2", userId: "dana", name: "Dana Reyes" }}
          demo
          onServices={(s) => {
            dana2 = s;
          }}
        />
      </EnvironmentProvider>,
    );
  });

  const tick = async (): Promise<void> => {
    clock.advance(50);
    await settle(network);
    await turn();
  };

  await act(async () => {
    await Promise.all([dana1!.ready, dana2!.ready]);
    await until(
      () =>
        dana1!.privateIndexSynced().get() && dana2!.privateIndexSynced().get(),
      tick,
    );
  });

  // Tab 2 pushes a language change ("fr") locally; Tab 1 must ignore the remote CRDT update without bouncing back.
  clock.advance(500);
  const relayedBefore = server.relayedUpdates();
  await act(async () => {
    dana2!.settings.set("appearance.language", "fr");
    await tick();
    await tick();
    await tick();
  });

  // Strictly bounded (at most 1 relayed update from Tab 2, zero write-back oscillation from Tab 1).
  expect(server.relayedUpdates() - relayedBefore).toBeLessThanOrEqual(1);
  expect(readDemoAppearance(tab1Storage)).toEqual({ language: "ar" });
  expect(readDemoAppearance(tab2Storage)).toEqual({ language: "fr" });
});

test("remote CRDT appearance.calendar update never clobbers a pinned demo tab's i18n calendar while local writes and unpinned tabs still update", async () => {
  const clock = createClock(1_000);
  const network = createMemoryNetwork({ random: () => 0 });
  const server = relayingServer(network);
  const sharedRandom = fixedRandom();
  const tab1Storage = new MemoryStorage();
  const tab2Storage = new MemoryStorage();
  writeDemoAppearance(tab1Storage, { calendar: "persian" });

  const i18n1 = createWebI18nRuntime({
    languages: () => ["en-GB"],
    root: document.documentElement,
    tabStorage: tab1Storage,
    deviceStorage: new MemoryStorage(),
  });
  const i18n2 = createWebI18nRuntime({
    languages: () => ["en-GB"],
    root: document.documentElement,
    tabStorage: tab2Storage,
    deviceStorage: new MemoryStorage(),
  });
  const env1: Environment = {
    ...createSyncedEnvironment({
      clock,
      stores: createMemoryStoreSpace(),
      network,
      tabStorage: tab1Storage,
      random: sharedRandom,
    }),
    i18n: i18n1,
  };
  const env2: Environment = {
    ...createSyncedEnvironment({
      clock,
      stores: createMemoryStoreSpace(),
      network,
      tabStorage: tab2Storage,
      random: sharedRandom,
    }),
    i18n: i18n2,
  };
  bindGuard(env1.guard);

  let dana1: PersonServices | null = null;
  let dana2: PersonServices | null = null;
  const r1 = mountNode();
  const r2 = mountNode();

  await act(async () => {
    r1.root.render(
      <EnvironmentProvider environment={env1}>
        <ServicesHarness
          person={{ token: "tok-dana-1", userId: "dana", name: "Dana Reyes" }}
          demo
          onServices={(s) => {
            dana1 = s;
          }}
        />
      </EnvironmentProvider>,
    );
    r2.root.render(
      <EnvironmentProvider environment={env2}>
        <ServicesHarness
          person={{ token: "tok-dana-2", userId: "dana", name: "Dana Reyes" }}
          demo
          onServices={(s) => {
            dana2 = s;
          }}
        />
      </EnvironmentProvider>,
    );
  });

  const tick = async (): Promise<void> => {
    clock.advance(50);
    await settle(network);
    await turn();
  };

  await act(async () => {
    await Promise.all([dana1!.ready, dana2!.ready]);
    await until(
      () =>
        dana1!.privateIndexSynced().get() && dana2!.privateIndexSynced().get(),
      tick,
    );
  });

  // Tab 1's i18n is pinned to Solar Hijri ("persian").
  expect(env1.i18n?.store.getSnapshot().calendarPreference).toBe("persian");

  // A remote CRDT update with a future timestamp flips settings.get("appearance.calendar") remotely to "gregory".
  const peerDoc = createDoc({ clientId: 777 });
  jsonMap(peerDoc, "prefs").set("appearance.calendar|peer-device", {
    v: "gregory",
    at: clock.now() + 10_000,
    on: "Other Mac",
    unset: false,
  });
  const update = peerDoc.encodeState();

  await act(async () => {
    server.broadcastUpdate(indexDocId("user", "dana"), update);
    await until(
      () =>
        dana1!.settings.get("appearance.calendar") === "gregory" &&
        dana2!.settings.get("appearance.calendar") === "gregory",
      tick,
    );
  });

  // Pinned Tab 1 keeps its i18n calendar on "persian"; unpinned Tab 2 adopts the remote "gregory" update.
  expect(env1.i18n?.store.getSnapshot().calendarPreference).toBe("persian");
  expect(readDemoAppearance(tab1Storage)).toEqual({ calendar: "persian" });
  expect(env2.i18n?.store.getSnapshot().calendarPreference).toBe("gregory");

  // Local calendar change in Tab 1 still updates both i18n and the tab pin cleanly.
  clock.advance(20_000);
  act(() => {
    dana1!.settings.set("appearance.calendar", "islamic-umalqura");
  });
  expect(env1.i18n?.store.getSnapshot().calendarPreference).toBe(
    "islamic-umalqura",
  );
  expect(readDemoAppearance(tab1Storage)).toEqual({
    calendar: "islamic-umalqura",
  });
});
