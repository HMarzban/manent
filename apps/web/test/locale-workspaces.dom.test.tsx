import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, spyOn, test } from "bun:test";
import { localeProjectId } from "@manent/demo";
import { EMPTY_CORE_OVERLAY } from "@manent/i18n";
import type { LocaleId } from "@manent/i18n";
import type { WorkspaceRef } from "@manent/sync-protocol";
import {
  CommandsProvider,
  I18nProvider,
  SettingsProvider,
  TimingProvider,
  createValue,
  loadUiLocale,
} from "@manent/ui";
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
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { createWebI18nRuntime } from "../src/boot/i18n-runtime.ts";
import { useProjectWorkspace } from "../src/screens/library/series/use-series-places.ts";
import { WorkspaceSettingsScreen } from "../src/screens/workspace-settings/workspace-settings-screen.tsx";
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
import { createDeviceMemory } from "../src/services/sync/device-memory.ts";
import {
  useListedWorkspaces,
  useWorkspaces,
} from "../src/services/use-workspaces.ts";
import { writePerson } from "../src/session.ts";
import { bindGuard, createGuard } from "../src/state/guard.ts";
import {
  MemoryStorage,
  fakeApi,
  testEnvironment,
  testServices,
} from "./services.fixtures.ts";
import { turn, until } from "./sync.fixtures.ts";

withDom();
notifyManager.setScheduler(queueMicrotask);
bindGuard(createGuard({ flavour: "test" }));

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
const FA_STUDIO: WorkspaceRef = {
  id: "demo-ws-fa",
  name: "استودیو نگارش",
  seeding: null,
};

let mounted: Root | null = null;
afterEach(() => {
  act(() => mounted?.unmount());
  mounted = null;
  window.localStorage.clear();
  document.documentElement.removeAttribute("lang");
  document.documentElement.removeAttribute("dir");
  document.body.replaceChildren();
});

async function createI18n(locale: LocaleId) {
  const i18n = createWebI18nRuntime({
    languages: () => [locale],
    root: document.documentElement,
    tabStorage: new MemoryStorage(),
    deviceStorage: new MemoryStorage(),
    loadLocale: async (loc) => ({
      ok: true,
      locale: loc,
      core: EMPTY_CORE_OVERLAY,
      ui: loc === "en" ? {} : await loadUiLocale(loc),
    }),
  });
  i18n.preloadInitial();
  await i18n.switchLocale(locale);
  return i18n;
}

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

test("useWorkspaces defaults locale from useI18n().locale and preserves explicit locale overrides", async () => {
  const requestedLocales: Array<string | null | undefined> = [];
  const api = fakeApi({
    me: async (opts) => {
      requestedLocales.push(opts?.locale);
      const workspaces =
        opts?.locale === "ar"
          ? [AR_STUDIO, ROOM]
          : opts?.locale === "fa"
            ? [FA_STUDIO, ROOM]
            : [ROOM];
      return {
        ok: true,
        me: { userId: "dana", name: "Dana Reyes", workspaces },
      };
    },
  });

  // Seed locale-scoped DeviceMemory in window.localStorage to verify default remembered read too
  createDeviceMemory({
    local: window.localStorage,
    session: null,
  }).setWorkspaces("dana", [AR_STUDIO, ROOM], "ar");

  const i18n = await createI18n("ar");
  const seen: {
    defaultIds: readonly string[] | null;
    overrideFaIds: readonly string[] | null;
    overrideEnIds: readonly string[] | null;
  } = { defaultIds: null, overrideFaIds: null, overrideEnIds: null };

  let listed: string[] = [];
  function Probe(): ReactNode {
    const def = useWorkspaces(api, "dana", true);
    listed = useListedWorkspaces("dana", true).map((w) => w.id);
    const fa = useWorkspaces(api, "dana", true, { locale: "fa" });
    const en = useWorkspaces(api, "dana", true, { locale: null });
    seen.defaultIds = def.data?.map((w) => w.id) ?? null;
    seen.overrideFaIds = fa.data?.map((w) => w.id) ?? null;
    seen.overrideEnIds = en.data?.map((w) => w.id) ?? null;
    return null;
  }

  const queries = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const host = document.createElement("div");
  document.body.append(host);
  mounted = createRoot(host);
  await act(async () => {
    mounted!.render(
      <I18nProvider store={i18n.store} uiCatalog={i18n.uiCatalog.get()}>
        <QueryClientProvider client={queries}>
          <Probe />
        </QueryClientProvider>
      </I18nProvider>,
    );
  });

  // Initial remembered cache for active "ar" locale is available immediately
  expect(seen.defaultIds).toEqual(["demo-ws-ar", "medium"]);

  await until(
    () =>
      seen.overrideFaIds !== null &&
      seen.overrideEnIds !== null &&
      requestedLocales.length >= 3,
    () => act(turn),
  );
  expect(requestedLocales).toContain("ar");
  expect(requestedLocales).toContain("fa");
  expect(requestedLocales).toContain(undefined);
  expect(seen.defaultIds).toEqual(["demo-ws-ar", "medium"]);
  expect(seen.overrideFaIds).toEqual(["demo-ws-fa", "medium"]);
  expect(seen.overrideEnIds).toEqual(["medium"]);
  expect(listed).toEqual(["demo-ws-ar", "medium"]);
  await act(async () => {
    queries.setQueryData(["me", "dana", "fa"], []);
  });
  expect(listed).toEqual(["demo-ws-ar", "medium"]);
  await act(async () => {
    queries.setQueryData(["me", "dana", "ar"], [AR_STUDIO]);
  });
  expect(listed).toEqual(["demo-ws-ar"]);

  // Outside <I18nProvider>, useWorkspaces falls back safely to canonical English
  act(() => mounted?.unmount());
  mounted = null;
  document.body.replaceChildren();
  const bareLocales: Array<string | null | undefined> = [];
  const bareState: { ids: readonly string[] | null } = { ids: null };
  const bareApi = fakeApi({
    me: async (opts) => {
      bareLocales.push(opts?.locale);
      return {
        ok: true,
        me: { userId: "dana", name: "Dana Reyes", workspaces: [ROOM] },
      };
    },
  });
  function BareProbe(): ReactNode {
    bareState.ids =
      useWorkspaces(bareApi, "dana", true).data?.map((w) => w.id) ?? null;
    return null;
  }
  const bareHost = document.createElement("div");
  document.body.append(bareHost);
  mounted = createRoot(bareHost);
  await act(async () => {
    mounted!.render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <BareProbe />
      </QueryClientProvider>,
    );
  });
  await until(
    () => bareState.ids !== null,
    () => act(turn),
  );
  expect(bareLocales).toEqual([undefined]);
  expect(bareState.ids).toEqual(["medium"]);
});

test("WorkspaceSettingsScreen opens demo-ws-ar settings under English UI without redirecting and names the studio in People and Notifications", async () => {
  const meLocales: Array<string | null | undefined> = [];
  const environment = testEnvironment({
    tabStorage: new MemoryStorage(),
    i18n: await createI18n("en"),
  });
  writePerson(environment.tabStorage, {
    userId: "dana",
    name: "Dana Reyes",
    token: "tok-dana",
  });
  const api = fakeApi({
    me: async (opts) => {
      meLocales.push(opts?.locale);
      return {
        ok: true,
        me: {
          userId: "dana",
          name: "Dana Reyes",
          workspaces: opts?.locale === "ar" ? [AR_STUDIO, ROOM] : [ROOM],
        },
      };
    },
  });
  const services = testServices({ userId: "dana", environment, api });
  const fetchSpy = spyOn(globalThis, "fetch").mockImplementation(
    Object.assign(
      async (input: string | URL | Request) => {
        const url = input instanceof Request ? input.url : String(input);
        if (url.includes("/notifications")) {
          return Response.json({ adapters: [] });
        }
        return Response.json({
          people: [{ userId: "dana", name: "Dana Reyes", role: "owner" }],
        });
      },
      { preconnect: () => {} },
    ),
  );

  try {
    const queries = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const rootRoute = createRootRoute();
    const homeRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: "/",
      component: () => <div data-home="">Library Home</div>,
    });
    const wsSettingsRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: "/w/$workspaceId/settings/$group",
      component: function RenderSettings() {
        const { workspaceId, group } = wsSettingsRoute.useParams();
        return (
          <WorkspaceSettingsScreen workspaceId={workspaceId} group={group} />
        );
      },
    });
    const router = createRouter({
      routeTree: rootRoute.addChildren([homeRoute, wsSettingsRoute]),
      history: createMemoryHistory({
        initialEntries: ["/w/demo-ws-ar/settings/people"],
      }),
    });
    await router.load();

    const host = document.createElement("div");
    document.body.append(host);
    mounted = createRoot(host);
    const timing = { now: environment.now, schedule: environment.schedule };
    await act(async () => {
      mounted!.render(
        <EnvironmentProvider environment={environment}>
          <I18nProvider
            store={environment.i18n!.store}
            uiCatalog={environment.i18n!.uiCatalog.get()}
          >
            <ServicesProvider services={services}>
              <TimingProvider timing={timing}>
                <SettingsProvider store={services.settings}>
                  <CommandsProvider
                    service={services.commands}
                    resolved={services.resolved}
                    platform="mac"
                  >
                    <QueryClientProvider client={queries}>
                      <RouterProvider router={router} />
                    </QueryClientProvider>
                  </CommandsProvider>
                </SettingsProvider>
              </TimingProvider>
            </ServicesProvider>
          </I18nProvider>
        </EnvironmentProvider>,
      );
    });

    await until(
      () => host.textContent?.includes("استوديو الخليج") ?? false,
      () => act(turn),
    );
    expect(router.state.location.pathname).toBe(
      "/w/demo-ws-ar/settings/people",
    );
    expect(host.querySelector("[data-home]")).toBeNull();
    expect(meLocales.every((loc) => loc === "ar")).toBe(true);
    // PeopleGroup scope copy must display the studio's localised name, not raw "demo-ws-ar"
    expect(host.textContent).not.toContain("demo-ws-ar");
    expect(host.textContent).toContain("استوديو الخليج");

    // Switch to Notifications tab and verify studio name resolves there too without dropping locale
    await act(async () => {
      await router.navigate({ href: "/w/demo-ws-ar/settings/notifications" });
    });
    await until(
      () =>
        host.textContent?.includes("Notifications") === true &&
        host.textContent?.includes("استوديو الخليج") === true,
      () => act(turn),
    );
    expect(router.state.location.pathname).toBe(
      "/w/demo-ws-ar/settings/notifications",
    );
    expect(host.textContent).not.toContain("demo-ws-ar");
    expect(meLocales.every((loc) => loc === "ar")).toBe(true);

    // Navigating to a workspace the person does not belong to still redirects cleanly to "/"
    await act(async () => {
      await router.navigate({ href: "/w/unauthorised-ws/settings/people" });
    });
    await until(
      () => router.state.location.pathname === "/",
      () => act(turn),
    );
    expect(router.state.location.pathname).toBe("/");
  } finally {
    fetchSpy.mockRestore();
  }
});

function makeSeriesItem(projectId: string): ProjectItem {
  return {
    projectId,
    title: "Series",
    kind: "series",
    firstDocId: "doc-1",
    lastEdited: { byName: "Dana", at: 0 },
    place: { kind: "synced" },
  };
}

test("useProjectWorkspace resolves direct /series/:id links for non-EN demo studios via locale-scoped cache and API", async () => {
  const customArProjectId = "custom-ar-series-1";
  const seededFaProjectId = localeProjectId("fa", "kuche-badgirha");

  const runCase = async (options: {
    uiLocale: LocaleId;
    projectId: string;
    expectedWorkspaceId: string;
    projectsByWs: Readonly<Record<string, readonly ProjectItem[]>>;
    seedCacheLocale?: LocaleId;
    seedCacheList?: readonly WorkspaceRef[];
    meOffline?: boolean;
    meWorkspacesByLocale: Readonly<Record<string, readonly WorkspaceRef[]>>;
  }) => {
    const storage = new MemoryStorage();
    if (
      options.seedCacheLocale !== undefined &&
      options.seedCacheList !== undefined
    ) {
      createDeviceMemory({ local: storage, session: null }).setWorkspaces(
        "dana",
        options.seedCacheList,
        options.seedCacheLocale,
      );
    }
    const i18n = await createI18n(options.uiLocale);
    const environment = testEnvironment({
      storage,
      tabStorage: new MemoryStorage(),
      i18n,
    });
    writePerson(environment.tabStorage, {
      userId: "dana",
      name: "Dana Reyes",
      token: "tok-dana",
    });
    const meLocales: Array<string | null | undefined> = [];
    const api = fakeApi({
      me: async (opts) => {
        meLocales.push(opts?.locale);
        if (options.meOffline === true) {
          return { ok: false, reason: "unreachable" };
        }
        const key = opts?.locale ?? "en";
        return {
          ok: true,
          me: {
            userId: "dana",
            name: "Dana Reyes",
            workspaces: options.meWorkspacesByLocale[key] ?? [ROOM],
          },
        };
      },
    });
    const services: PersonServices = {
      ...testServices({ userId: "dana", environment, api }),
      library: stubLibrary(options.projectsByWs),
    };

    const result: { resolved: string | null } = { resolved: null };
    function SeriesProbe(): ReactNode {
      result.resolved = useProjectWorkspace(options.projectId);
      return <div data-resolved={result.resolved ?? ""} />;
    }

    const rootRoute = createRootRoute();
    const seriesRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: "/series/$projectId",
      component: SeriesProbe,
    });
    const router = createRouter({
      routeTree: rootRoute.addChildren([seriesRoute]),
      history: createMemoryHistory({
        initialEntries: [`/series/${options.projectId}`],
      }),
    });
    await router.load();

    const queries = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const host = document.createElement("div");
    document.body.append(host);
    mounted = createRoot(host);
    await act(async () => {
      mounted!.render(
        <EnvironmentProvider environment={environment}>
          <I18nProvider store={i18n.store} uiCatalog={i18n.uiCatalog.get()}>
            <ServicesProvider services={services}>
              <QueryClientProvider client={queries}>
                <RouterProvider router={router} />
              </QueryClientProvider>
            </ServicesProvider>
          </I18nProvider>
        </EnvironmentProvider>,
      );
    });
    await until(
      () => result.resolved === options.expectedWorkspaceId,
      () => act(turn),
    );
    expect(result.resolved).toBe(options.expectedWorkspaceId);
    act(() => mounted?.unmount());
    mounted = null;
    document.body.replaceChildren();
    return { meLocales };
  };

  // 1. Custom series in demo-ws-ar under active Arabic UI resolves from locale-scoped cache even when /api/me is offline
  const arOfflineRes = await runCase({
    uiLocale: "ar",
    projectId: customArProjectId,
    expectedWorkspaceId: "demo-ws-ar",
    projectsByWs: { "demo-ws-ar": [makeSeriesItem(customArProjectId)] },
    seedCacheLocale: "ar",
    seedCacheList: [AR_STUDIO, ROOM],
    meOffline: true,
    meWorkspacesByLocale: {},
  });
  expect(arOfflineRes.meLocales).toEqual(["ar"]);

  // 2. Seeded Persian series opened via direct /series/:id link while UI is English
  const faRes = await runCase({
    uiLocale: "en",
    projectId: seededFaProjectId,
    expectedWorkspaceId: "demo-ws-fa",
    projectsByWs: { "demo-ws-fa": [makeSeriesItem(seededFaProjectId)] },
    meWorkspacesByLocale: { fa: [FA_STUDIO, ROOM], en: [ROOM] },
  });
  expect(faRes.meLocales).toEqual(["fa"]);
});
