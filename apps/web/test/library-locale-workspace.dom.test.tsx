import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import {
  DEMO_SHOWCASE_CHAPTERS,
  localeDocId,
  localeFolderId,
  localeProjectId,
} from "@manent/demo";
import { EMPTY_CORE_OVERLAY } from "@manent/i18n";
import type { LocaleId } from "@manent/i18n";
import type { WorkspaceRef } from "@manent/sync-protocol";
import { createValue, loadUiLocale } from "@manent/ui";
import {
  QueryClient,
  QueryClientProvider,
  notifyManager,
} from "@tanstack/react-query";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import type { AnyRouter } from "@tanstack/react-router";
import { StrictMode, act } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import type { Api } from "../src/api.ts";
import { createWebI18nRuntime } from "../src/boot/i18n-runtime.ts";
import { prepareChapterEntry } from "../src/demo/showcase/showcase-entry.ts";
import type { Navigation } from "../src/handlers/index.ts";
import { resolveChooseNext } from "../src/screens/choose/choose-next.ts";
import { CONTINUE_VIEW_ID } from "../src/screens/library/library-address.ts";
import { LibraryScreen } from "../src/screens/library/library-screen.tsx";
import { defaultWorkspaceForLocale } from "../src/screens/library/locale-studio-banner.tsx";
import { isLibraryViewId } from "../src/screens/library/view-ids.ts";
import {
  EnvironmentProvider,
  ServicesProvider,
} from "../src/services/context.tsx";
import type {
  ContinueItem,
  CreateResult,
  LibraryIndex,
  PersonServices,
  ProjectItem,
} from "../src/services/ports.ts";
import { createPersonServices } from "../src/services/services.ts";
import { createDeviceMemory } from "../src/services/sync/device-memory.ts";
import type { TabPerson } from "../src/session.ts";
import { AppShell } from "../src/shell/app-shell.tsx";
import { createShellDom } from "../src/shell/regions.tsx";
import { bindGuard } from "../src/state/guard.ts";
import { createPersonStore } from "../src/state/person.store.ts";
import {
  MemoryStorage,
  createClock,
  fakeApi,
  testEnvironment,
  testServices,
} from "./services.fixtures.ts";
import { turn, until } from "./sync.fixtures.ts";

withDom();
notifyManager.setScheduler(queueMicrotask);

const NOW = new Date(2026, 10, 18, 12, 0).getTime();
const DANA: TabPerson = {
  token: "tok-dana",
  userId: "dana",
  name: "Dana Reyes",
};
const ROOM: WorkspaceRef = {
  id: "medium",
  name: "Writers' room",
  seeding: null,
};
const AR_STUDIO: WorkspaceRef = {
  id: "demo-ws-ar",
  name: "استوديو الخليج",
  seeding: null,
};

const EN_PROJECT: ProjectItem = {
  projectId: "en-p1",
  title: "English Flash Trap",
  kind: "film",
  firstDocId: "5d2e7c1a-3b4f-4a6d-9e8c-1f2a3b4c5d6e",
  lastEdited: { byName: "Dana", at: NOW - 60_000 },
  place: { kind: "synced" },
};
const AR_PROJECT: ProjectItem = {
  projectId: "ar-p1",
  title: "رياح الخور",
  kind: "film",
  firstDocId: "8a9b0c1d-2e3f-4a5b-8c7d-6e5f4a3b2c1d",
  lastEdited: { byName: "Dana", at: NOW - 60_000 },
  place: { kind: "synced" },
};

let mounted: Root | null = null;
afterEach(() => {
  act(() => mounted?.unmount());
  mounted = null;
  document.documentElement.removeAttribute("lang");
  document.documentElement.removeAttribute("dir");
  document.body.replaceChildren();
});

function stubLibrary(
  projectsByWs: Readonly<Record<string, readonly ProjectItem[]>>,
): LibraryIndex {
  const noContinue = createValue<readonly ContinueItem[]>([]);
  const noProjects = createValue<readonly ProjectItem[]>([]);
  const loadState = createValue<"cached" | "problem">("cached");
  const projects = new Map(
    Object.entries(projectsByWs).map(([id, items]) => [id, createValue(items)]),
  );
  return {
    continueList: () => noContinue,
    projects: (id) => projects.get(id) ?? noProjects,
    readProjects: async (id) => projects.get(id)?.get() ?? [],
    loadState: () => loadState,
    createProject: () => new Promise<CreateResult>(() => {}),
    importProject: () => new Promise<CreateResult>(() => {}),
    documentTitle: () => createValue(null),
    documentKind: () => createValue(null),
    docKindOf: () => createValue(null),
    documentLocation: () => null,
    documentProject: () => createValue(null),
    renameDocument: () => {},
    addCopy: () => new Promise<CreateResult>(() => {}),
  };
}

async function renderLocaleLibrary(options: {
  locale: LocaleId;
  initialEntry?: string;
  api: Api;
  person?: TabPerson;
  demo?: boolean;
  strictMode?: boolean;
  storage?: MemoryStorage;
  projectsByWs?: Readonly<Record<string, readonly ProjectItem[]>>;
}) {
  const person = options.person ?? DANA;
  const storage = options.storage ?? new MemoryStorage();
  const tabStorage = new MemoryStorage();
  const clock = createClock(NOW);
  const i18n = createWebI18nRuntime({
    languages: () => [options.locale],
    root: document.documentElement,
    tabStorage,
    deviceStorage: storage,
    loadLocale: async (loc) => ({
      ok: true,
      locale: loc,
      core: EMPTY_CORE_OVERLAY,
      ui: loc === "en" ? {} : await loadUiLocale(loc),
    }),
  });
  i18n.preloadInitial();
  await i18n.switchLocale(options.locale);

  const environment = testEnvironment({
    dom: createShellDom(document),
    now: clock.now,
    schedule: clock.schedule,
    frame: (fn) => {
      fn();
      return () => {};
    },
    storage,
    tabStorage,
    i18n,
  });
  bindGuard(environment.guard);
  let router: AnyRouter | null = null;
  const navigation: Navigation = {
    navigate(href) {
      void router?.navigate({ href });
    },
    here() {
      const state = router?.state;
      return {
        routeId: state?.matches.at(-1)?.routeId ?? null,
        href: state?.location.href ?? "/",
        search: state?.location.search ?? {},
      };
    },
  };
  const services: PersonServices = {
    ...createPersonServices({
      ...environment,
      person,
      demo: createValue(options.demo ?? true),
      api: options.api,
      usePerson: createPersonStore(null),
      router: navigation,
    }),
    library: stubLibrary(options.projectsByWs ?? {}),
  };

  const rootRoute = createRootRoute({
    component: () => (
      <ServicesProvider services={services}>
        <AppShell>
          <Outlet />
        </AppShell>
      </ServicesProvider>
    ),
  });
  const libraryRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    validateSearch: (search: Record<string, unknown>) => ({
      w: typeof search.w === "string" ? search.w : null,
      view: isLibraryViewId(search.view) ? search.view : CONTINUE_VIEW_ID,
      folder: typeof search.folder === "string" ? search.folder : null,
      q: typeof search.q === "string" ? search.q : null,
    }),
    component: () => <LibraryScreen api={services.api} person={person} />,
  });
  router = createRouter({
    routeTree: rootRoute.addChildren([libraryRoute]),
    history: createMemoryHistory({
      initialEntries: [options.initialEntry ?? "/"],
    }),
  });
  await router.load();

  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const tree = (
    <EnvironmentProvider environment={environment}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </EnvironmentProvider>
  );
  await act(async () => {
    mounted?.render(
      options.strictMode === true ? <StrictMode>{tree}</StrictMode> : tree,
    );
  });
  return { container, router, services, storage, queryClient, i18n };
}

test("resolveChooseNext and defaultWorkspaceForLocale enforce locale studio routing and preserve deep links", () => {
  const faInkDocId = localeDocId("fa", "fanus-e-anzali", "script");
  const faSeriesProjId = localeProjectId("fa", "kuche-badgirha");
  const faBooksFolderId = localeFolderId("fa", "books");

  expect(resolveChooseNext("/?w=medium&folder=f1", "ar")).toBe("/");
  expect(resolveChooseNext("/?w=demo-ws-ar&folder=f1", "en")).toBe("/");
  expect(resolveChooseNext("/?w=demo-ws-ar", "ar")).toBe("/?w=demo-ws-ar");
  expect(resolveChooseNext("/?w=heavy", "en")).toBe("/?w=heavy");
  expect(resolveChooseNext("/s/doc-205", "ar")).toBe("/s/doc-205");

  // Cross-locale demo documents, projects, folders, workspace settings and stale folder/search queries reset to "/"
  expect(resolveChooseNext(`/s/${faInkDocId}`, "es")).toBe("/");
  expect(resolveChooseNext(`/s/${faInkDocId}/history`, "es")).toBe("/");
  expect(resolveChooseNext(`/s/${faInkDocId}`, "fa")).toBe(`/s/${faInkDocId}`);
  expect(resolveChooseNext(`/p/${faSeriesProjId}/board`, "es")).toBe("/");
  expect(resolveChooseNext(`/p/${faSeriesProjId}/settings`, "es")).toBe("/");
  expect(resolveChooseNext("/w/demo-ws-fa/settings/people", "es")).toBe("/");
  expect(
    resolveChooseNext(
      `/?w=demo-ws-fa&view=folder&folder=${faBooksFolderId}`,
      "es",
    ),
  ).toBe("/");
  expect(
    resolveChooseNext(`/?view=folder&folder=${faBooksFolderId}`, "es"),
  ).toBe("/");
  expect(
    resolveChooseNext("/?w=demo-ws-fa&q=%D9%81%D8%A7%D9%86%D9%88%D8%B3", "es"),
  ).toBe("/");
  // Explicit locale switch resets custom/user-created docs too, while preserving external /join and /r share links
  expect(
    resolveChooseNext("/s/custom-doc-in-fa", "es", { localeChanged: true }),
  ).toBe("/");
  expect(
    resolveChooseNext("/join/invite-tok", "es", { localeChanged: true }),
  ).toBe("/join/invite-tok");
  expect(resolveChooseNext("/r/share-tok", "es", { localeChanged: true })).toBe(
    "/r/share-tok",
  );

  expect(defaultWorkspaceForLocale([ROOM, AR_STUDIO], "ar", "dana")).toBe(
    "demo-ws-ar",
  );
  expect(defaultWorkspaceForLocale([AR_STUDIO, ROOM], "en", "dana")).toBe(
    "medium",
  );
});

test("DeviceMemory scopes remembered workspaces per non-English locale while preserving English key", () => {
  const local = new MemoryStorage();
  const memory = createDeviceMemory({ local, session: null });
  memory.setWorkspaces("dana", [ROOM]);
  memory.setWorkspaces("dana", [AR_STUDIO, ROOM], "ar");

  expect(local.getItem("manent.sync.workspaces.dana")).not.toBeNull();
  expect(local.getItem("manent.sync.workspaces.dana.ar")).not.toBeNull();
  expect(memory.workspaces("dana")).toEqual([ROOM]);
  expect(memory.workspaces("dana", "en")).toEqual([ROOM]);
  expect(memory.workspaces("dana", "ar")).toEqual([AR_STUDIO, ROOM]);
  expect(memory.workspaces("dana", "fa")).toBeNull();
});

test("Library auto-seeds missing locale studio while holding skeleton (zero English flash) and opens demo-ws-ar", async () => {
  let seeded = false;
  const seedCalls: string[] = [];
  const seedGate = Promise.withResolvers<void>();
  const api = fakeApi({
    me: async () => ({
      ok: true,
      me: {
        userId: "dana",
        name: "Dana Reyes",
        workspaces: seeded ? [AR_STUDIO, ROOM] : [ROOM],
      },
    }),
    ensureDemoLocaleSeed: async (locale) => {
      seedCalls.push(locale);
      await seedGate.promise;
      seeded = true;
      return { ok: true, workspaceId: "demo-ws-ar", ready: true };
    },
  });

  const { container, services } = await renderLocaleLibrary({
    locale: "ar",
    initialEntry: "/?view=projects",
    api,
    projectsByWs: {
      medium: [EN_PROJECT],
      "demo-ws-ar": [AR_PROJECT],
    },
  });

  await act(() => until(() => seedCalls.length === 1));
  // While seeding, English workspace projects MUST NOT flash!
  expect(container.textContent).not.toContain("English Flash Trap");
  expect(container.textContent).toContain("استوديو الخليج");

  seedGate.resolve();
  await act(() =>
    until(() => container.textContent?.includes("رياح الخور") ?? false),
  );
  expect(seedCalls).toEqual(["ar"]);
  expect(
    container.querySelector('[data-tour="workspace_switcher"]')?.textContent,
  ).toContain("استوديو الخليج");
  services.dispose();
});

test("Explicit ?w=medium wins in Arabic locale, renders calm Open Studio banner, and groups WorkspaceSwitcher", async () => {
  const api = fakeApi({
    me: async () => ({
      ok: true,
      me: {
        userId: "dana",
        name: "Dana Reyes",
        workspaces: [ROOM, AR_STUDIO],
      },
    }),
  });

  const { container, router, services } = await renderLocaleLibrary({
    locale: "ar",
    initialEntry: "/?w=medium",
    api,
  });

  await act(() =>
    until(
      () => container.querySelector("[data-locale-studio-banner]") !== null,
    ),
  );
  const switcher = container.querySelector<HTMLButtonElement>(
    '[data-tour="workspace_switcher"]',
  )!;
  expect(switcher.textContent).toContain("Writers' room");

  // Open switcher and verify active-language studio (استوديو الخليج) is grouped first with divider before Other workspaces.
  await act(async () => switcher.click());
  await act(() =>
    until(() => document.querySelector("[data-other-workspaces]") !== null),
  );
  const menuItems = [
    ...document.querySelectorAll<HTMLElement>('[role="menuitem"]'),
  ];
  expect(menuItems[0]?.textContent).toContain("استوديو الخليج");
  expect(menuItems[1]?.textContent).toContain("Writers' room");
  expect(menuItems[1]?.textContent).toContain("English");
  await act(async () => switcher.click());

  // Clicking the calm banner's Open Studio button jumps cleanly to /?w=demo-ws-ar.
  const openBtn = container.querySelector<HTMLButtonElement>(
    "[data-locale-studio-banner] button",
  )!;
  expect(openBtn.textContent).toContain("استوديو الخليج");
  await act(async () => {
    openBtn.click();
    await until(
      () =>
        (router.state.location.search as Record<string, unknown>).w ===
        "demo-ws-ar",
    );
  });
  expect((router.state.location.search as Record<string, unknown>).w).toBe(
    "demo-ws-ar",
  );
  services.dispose();
});

test("Live Tour Chapter 02 resolves '/' to '/?w=medium' so Organise a whole studio stays on English Writers' room", async () => {
  const chapter2 = DEMO_SHOWCASE_CHAPTERS.find(
    (c) => c.id === "showcase-organise-studio",
  )!;
  const navigated: string[] = [];
  const environment = testEnvironment();
  const services = testServices({
    userId: "dana",
    environment,
    api: fakeApi({
      me: async () => ({
        ok: true,
        me: { userId: "dana", name: "Dana Reyes", workspaces: [ROOM] },
      }),
    }),
  });
  environment.personServices.set(services);
  const ac = new AbortController();
  const res = await prepareChapterEntry({
    chapter: chapter2,
    epoch: 1,
    signal: ac.signal,
    isStale: () => false,
    getHost: () => ({
      environment,
      queryClient: new QueryClient(),
      initialServices: services,
      connection: null,
      control: null,
      announcer: { announce: () => {} },
      navigateHref: async (href) => {
        navigated.push(href);
      },
      getPointer: () => null,
      closePopovers: () => {},
    }),
    initialServices: services,
    lastRequestedUserId: null,
    pendingFlushDocs: new Set(),
    userOverrides: new Set(),
    onRouteTarget: () => {},
    onCleanup: () => {},
    onSetIdaCapturer: () => {},
  });
  expect(res).toEqual({ useFallback: false });
  expect(navigated).toEqual(["/?w=medium"]);
  services.dispose();
});

test("Library holds skeleton without flashing English or re-seeding when stale pre-seed cache lacks demo-ws-ar while live /api/me resolves", async () => {
  const storage = new MemoryStorage();
  createDeviceMemory({ local: storage, session: null }).setWorkspaces(
    "dana",
    [ROOM],
    "ar",
  );
  const meGate = Promise.withResolvers<void>();
  const seedCalls: string[] = [];
  const api = fakeApi({
    me: async () => {
      await meGate.promise;
      return {
        ok: true,
        me: {
          userId: "dana",
          name: "Dana Reyes",
          workspaces: [AR_STUDIO, ROOM],
        },
      };
    },
    ensureDemoLocaleSeed: async (locale) => {
      seedCalls.push(locale);
      return { ok: true, workspaceId: "demo-ws-ar", ready: true };
    },
  });

  const { container, services } = await renderLocaleLibrary({
    locale: "ar",
    api,
    storage,
    projectsByWs: {
      medium: [EN_PROJECT],
      "demo-ws-ar": [AR_PROJECT],
    },
  });

  expect(container.textContent).not.toContain("English Flash Trap");
  expect(seedCalls).toEqual([]);

  meGate.resolve();
  await act(() =>
    until(() => container.textContent?.includes("رياح الخور") ?? false),
  );
  expect(seedCalls).toEqual([]);
  expect(
    container.querySelector('[data-tour="workspace_switcher"]')?.textContent,
  ).toContain("استوديو الخليج");
  services.dispose();
});

test("Explicit cross-locale ?w=demo-ws-fa in Spanish UI keeps WorkspaceSwitcher visible beside LocaleStudioBanner", async () => {
  const api = fakeApi({
    me: async () => ({
      ok: true,
      me: {
        userId: "dana",
        name: "Dana Reyes",
        workspaces: [ROOM],
      },
    }),
  });

  const { container, services } = await renderLocaleLibrary({
    locale: "es",
    initialEntry: "/?w=demo-ws-fa",
    api,
  });

  await act(() =>
    until(
      () => container.querySelector("[data-locale-studio-banner]") !== null,
    ),
  );
  expect(
    container.querySelector('[data-tour="workspace_switcher"]')?.textContent,
  ).toContain("استودیو نگارش");
  expect(
    container.querySelector("[data-locale-studio-banner]")?.textContent,
  ).toContain("Estudio Guion");
  services.dispose();
});

test("Auto-ensure survives StrictMode and mid-seed /api/me refetches, and settles cleanly if post-seed refetch still omits the studio", async () => {
  // 1. StrictMode + mid-seed window-focus /api/me refetch must NOT cancel refetchQueries or deadlock preparingStudio
  {
    let seeded = false;
    const seedGate = Promise.withResolvers<void>();
    let seedCalls = 0;
    const api = fakeApi({
      me: async () => ({
        ok: true,
        me: {
          userId: "dana",
          name: "Dana Reyes",
          workspaces: seeded ? [AR_STUDIO, ROOM] : [ROOM],
        },
      }),
      ensureDemoLocaleSeed: async () => {
        seedCalls += 1;
        await seedGate.promise;
        seeded = true;
        return { ok: true, workspaceId: "demo-ws-ar", ready: true };
      },
    });
    const { container, services, queryClient } = await renderLocaleLibrary({
      locale: "ar",
      initialEntry: "/?view=projects",
      api,
      strictMode: true,
      projectsByWs: {
        medium: [EN_PROJECT],
        "demo-ws-ar": [AR_PROJECT],
      },
    });
    await until(
      () => seedCalls === 1,
      () => act(turn),
    );
    // Trigger a mid-seed /api/me refetch (e.g. window focus) while ensureDemoLocaleSeed is in flight
    await act(async () => {
      await queryClient.refetchQueries({ queryKey: ["me", "dana"] });
    });
    expect(container.textContent).not.toContain("English Flash Trap");

    seedGate.resolve();
    await until(
      () => container.textContent?.includes("رياح الخور") ?? false,
      () => act(turn),
    );
    expect(seedCalls).toBe(1);
    expect(
      container.querySelector('[data-tour="workspace_switcher"]')?.textContent,
    ).toContain("استوديو الخليج");
    services.dispose();
  }

  // 2. If post-seed refetch fails or still omits expectedLocaleWs, auto-ensure settles and falls back cleanly instead of deadlocking
  act(() => mounted?.unmount());
  mounted = null;
  document.body.replaceChildren();
  {
    let meCalls = 0;
    const api = fakeApi({
      me: async () => {
        meCalls += 1;
        if (meCalls > 1) return { ok: false, reason: "unreachable" };
        return {
          ok: true,
          me: { userId: "dana", name: "Dana Reyes", workspaces: [ROOM] },
        };
      },
      ensureDemoLocaleSeed: async () => ({
        ok: true,
        workspaceId: "demo-ws-ar",
        ready: true,
      }),
    });
    const { container, services } = await renderLocaleLibrary({
      locale: "ar",
      initialEntry: "/?view=projects",
      api,
      projectsByWs: { medium: [EN_PROJECT] },
    });
    await until(
      () =>
        container
          .querySelector('[data-tour="workspace_switcher"]')
          ?.textContent?.includes("Writers' room") ?? false,
      () => act(turn),
    );
    expect(container.textContent).toContain("English Flash Trap");
    services.dispose();
  }
});

test("useShownWorkspace recovers cleanly from an ar -> en -> ar mid-flight locale switch without deadlocking", async () => {
  let seeded = false;
  let seedAttempts = 0;
  const firstSeedGate = Promise.withResolvers<void>();
  const api = fakeApi({
    me: async (opts) => ({
      ok: true,
      me: {
        userId: "dana",
        name: "Dana Reyes",
        workspaces:
          opts?.locale === "ar" && seeded ? [AR_STUDIO, ROOM] : [ROOM],
      },
    }),
    ensureDemoLocaleSeed: async () => {
      seedAttempts += 1;
      if (seedAttempts === 1) {
        await firstSeedGate.promise;
        return { ok: false, reason: "unreachable" };
      }
      seeded = true;
      return { ok: true, workspaceId: "demo-ws-ar", ready: true };
    },
  });

  const { container, services, i18n } = await renderLocaleLibrary({
    locale: "ar",
    initialEntry: "/?view=projects",
    api,
    projectsByWs: {
      medium: [EN_PROJECT],
      "demo-ws-ar": [AR_PROJECT],
    },
  });

  // 1. First visit to Arabic starts seeding and holds skeleton
  await until(
    () => seedAttempts === 1,
    () => act(turn),
  );
  expect(container.textContent).toContain("استوديو الخليج");

  // 2. Mid-flight switch ar -> en while first seed is still pending
  await act(async () => {
    await i18n.switchLocale("en");
  });
  await until(
    () => container.textContent?.includes("English Flash Trap") ?? false,
    () => act(turn),
  );

  // 3. First seed settles unsuccessfully while the user is on English
  firstSeedGate.resolve();
  await act(turn);
  await act(turn);

  // 4. Switch back en -> ar: must retry cleanly instead of deadlocking on "Preparing <Studio>..."
  await act(async () => {
    await i18n.switchLocale("ar");
  });
  await until(
    () => container.textContent?.includes("رياح الخور") ?? false,
    () => act(turn),
  );
  expect(seedAttempts).toBe(2);
  expect(
    container.querySelector('[data-tour="workspace_switcher"]')?.textContent,
  ).toContain("استوديو الخليج");
  services.dispose();

  // Also verify ar -> en -> ar while the first seed is STILL in flight: finishes once without duplicate seed calls
  act(() => mounted?.unmount());
  mounted = null;
  document.body.replaceChildren();
  {
    let inflightSeeded = false;
    let inflightAttempts = 0;
    const inflightGate = Promise.withResolvers<void>();
    const inflightApi = fakeApi({
      me: async (opts) => ({
        ok: true,
        me: {
          userId: "dana",
          name: "Dana Reyes",
          workspaces:
            opts?.locale === "ar" && inflightSeeded
              ? [AR_STUDIO, ROOM]
              : [ROOM],
        },
      }),
      ensureDemoLocaleSeed: async () => {
        inflightAttempts += 1;
        await inflightGate.promise;
        inflightSeeded = true;
        return { ok: true, workspaceId: "demo-ws-ar", ready: true };
      },
    });
    const rendered = await renderLocaleLibrary({
      locale: "ar",
      initialEntry: "/?view=projects",
      api: inflightApi,
      projectsByWs: {
        medium: [EN_PROJECT],
        "demo-ws-ar": [AR_PROJECT],
      },
    });
    await until(
      () => inflightAttempts === 1,
      () => act(turn),
    );
    await act(async () => {
      await rendered.i18n.switchLocale("en");
    });
    await until(
      () =>
        rendered.container.textContent?.includes("English Flash Trap") ?? false,
      () => act(turn),
    );
    await act(async () => {
      await rendered.i18n.switchLocale("ar");
    });
    inflightGate.resolve();
    await until(
      () => rendered.container.textContent?.includes("رياح الخور") ?? false,
      () => act(turn),
    );
    expect(inflightAttempts).toBe(1);
    expect(
      rendered.container.querySelector('[data-tour="workspace_switcher"]')
        ?.textContent,
    ).toContain("استوديو الخليج");
    rendered.services.dispose();
  }
});

test("LocaleStudioBanner hides for non-members like you and never navigates on failed or null-workspaceId seed responses", async () => {
  // (a) Hidden for Clean Workspace / non-member `you` even when demo mode is active
  {
    const YOU: TabPerson = { token: "tok-you", userId: "you", name: "You" };
    const YOU_DESK: WorkspaceRef = {
      id: "you",
      name: "Your desk",
      seeding: null,
    };
    const seedCalls: string[] = [];
    const api = fakeApi({
      me: async () => ({
        ok: true,
        me: { userId: "you", name: "You", workspaces: [YOU_DESK] },
      }),
      ensureDemoLocaleSeed: async (loc) => {
        seedCalls.push(loc);
        return { ok: true, workspaceId: null, ready: true };
      },
    });
    const { container, services } = await renderLocaleLibrary({
      locale: "ar",
      initialEntry: "/?w=you",
      person: YOU,
      demo: true,
      api,
    });
    await until(
      () =>
        container
          .querySelector('[data-tour="workspace_switcher"]')
          ?.textContent?.includes("Your desk") ?? false,
      () => act(turn),
    );
    expect(container.querySelector("[data-locale-studio-banner]")).toBeNull();
    expect(seedCalls).toEqual([]);
    services.dispose();
  }

  // (b) Failed, null-workspaceId, or rejected seed must NOT navigate away from /?w=medium
  const failures: Array<
    () => Promise<
      | { readonly ok: false; readonly reason: "unavailable" }
      | { readonly ok: true; readonly workspaceId: null; readonly ready: true }
    >
  > = [
    async () => ({ ok: false, reason: "unavailable" }),
    async () => ({ ok: true, workspaceId: null, ready: true }),
    async () => {
      throw new Error("network dropped");
    },
  ];
  for (const runSeed of failures) {
    act(() => mounted?.unmount());
    mounted = null;
    document.body.replaceChildren();

    const seedCalls: string[] = [];
    const api = fakeApi({
      me: async () => ({
        ok: true,
        me: { userId: "dana", name: "Dana Reyes", workspaces: [ROOM] },
      }),
      ensureDemoLocaleSeed: async (loc) => {
        seedCalls.push(loc);
        return runSeed();
      },
    });
    const { container, router, services } = await renderLocaleLibrary({
      locale: "ar",
      initialEntry: "/?w=medium",
      api,
    });
    await until(
      () => container.querySelector("[data-locale-studio-banner]") !== null,
      () => act(turn),
    );
    const openBtn = container.querySelector<HTMLButtonElement>(
      "[data-locale-studio-banner] button",
    )!;
    await act(async () => {
      openBtn.click();
      await turn();
      await turn();
    });
    expect(seedCalls).toEqual(["ar"]);
    expect((router.state.location.search as Record<string, unknown>).w).toBe(
      "medium",
    );
    expect(openBtn.disabled).toBe(false);
    services.dispose();
  }

  // (c) Successful seed with workspaceId navigates cleanly to /?w=demo-ws-ar
  act(() => mounted?.unmount());
  mounted = null;
  document.body.replaceChildren();
  {
    let seeded = false;
    const seedCalls: string[] = [];
    const api = fakeApi({
      me: async (opts) => ({
        ok: true,
        me: {
          userId: "dana",
          name: "Dana Reyes",
          workspaces:
            opts?.locale === "ar" && seeded ? [AR_STUDIO, ROOM] : [ROOM],
        },
      }),
      ensureDemoLocaleSeed: async (loc) => {
        seedCalls.push(loc);
        seeded = true;
        return { ok: true, workspaceId: "demo-ws-ar", ready: true };
      },
    });
    const { container, router, services } = await renderLocaleLibrary({
      locale: "ar",
      initialEntry: "/?w=medium",
      api,
    });
    await until(
      () => container.querySelector("[data-locale-studio-banner]") !== null,
      () => act(turn),
    );
    const openBtn = container.querySelector<HTMLButtonElement>(
      "[data-locale-studio-banner] button",
    )!;
    await act(async () => {
      openBtn.click();
      await until(
        () =>
          (router.state.location.search as Record<string, unknown>).w ===
          "demo-ws-ar",
      );
    });
    expect(seedCalls).toEqual(["ar"]);
    expect((router.state.location.search as Record<string, unknown>).w).toBe(
      "demo-ws-ar",
    );
    services.dispose();
  }
});

test("the Library opens a newly seeded studio while an older listing is pending", async () => {
  const reading = Promise.withResolvers<void>();
  const seeding = Promise.withResolvers<void>();
  let seeded = false;
  let reads = 0;
  const api = fakeApi({
    me: async () => {
      const workspaces = seeded
        ? [AR_STUDIO, ROOM]
        : [{ ...ROOM, seeding: { done: 1, total: 2, failed: false } }];
      if (++reads === 2) await reading.promise;
      return {
        ok: true,
        me: { userId: "dana", name: "Dana Reyes", workspaces },
      };
    },
    ensureDemoLocaleSeed: async () => {
      await seeding.promise;
      seeded = true;
      return { ok: true, workspaceId: AR_STUDIO.id, ready: true };
    },
  });
  const { container, services } = await renderLocaleLibrary({
    locale: "ar",
    api,
    projectsByWs: { [AR_STUDIO.id]: [AR_PROJECT] },
  });
  const background = services.api.me({ locale: "ar" });
  expect(reads).toBe(2);
  await act(async () => {
    seeding.resolve();
    await turn();
    reading.resolve();
    await background;
    await turn();
  });
  expect(
    container.querySelector('[data-tour="workspace_switcher"]')?.textContent,
  ).toContain(AR_STUDIO.name);
  expect(container.textContent).toContain(AR_PROJECT.title);
  services.dispose();
});
