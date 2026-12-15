import { withDom } from "@manent/testkit/dom";
import { TOUR, isShown } from "@manent/demo";
import { EMPTY_CORE_OVERLAY } from "@manent/i18n";
import { afterEach, expect, test } from "bun:test";
import type { LocalStore } from "@manent/sync-client";
import { createFaultyStoreSpace } from "@manent/sync-client/testing";
import { LIBRARY_WORDS, createValue, loadUiLocale } from "@manent/ui";
import type { PaletteFilter } from "@manent/ui";
import { indexDocId } from "@manent/sync-protocol";
import type { WorkspaceRef } from "@manent/sync-protocol";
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
import { act } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import type { Api, MeResult } from "../src/api.ts";
import { createWebI18nRuntime } from "../src/boot/i18n-runtime.ts";
import type { WebI18nRuntime } from "../src/boot/i18n-runtime.ts";
import type { Navigation } from "../src/handlers/index.ts";
import { LibraryScreen } from "../src/screens/library/library-screen.tsx";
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
  ProjectKind,
} from "../src/services/ports.ts";
import { createDeviceMemory } from "../src/services/sync/device-memory.ts";
import { createPersonServices } from "../src/services/services.ts";
import type { TabPerson } from "../src/session.ts";
import { AppShell } from "../src/shell/app-shell.tsx";
import { createShellDom } from "../src/shell/regions.tsx";
import { dialogActions } from "../src/state/dialog.store.ts";
import { bindGuard } from "../src/state/guard.ts";
import { paletteActions } from "../src/state/palette.store.ts";
import { panelsActions, usePanel } from "../src/state/panels.store.ts";
import { createPersonStore } from "../src/state/person.store.ts";
import {
  MemoryStorage,
  createClock,
  fakeApi,
  testEnvironment,
} from "./services.fixtures.ts";
import { turn } from "./sync.fixtures.ts";

withDom();

// the query client tells components of an answer at once, so that act() sees it
notifyManager.setScheduler(queueMicrotask);

// a Wednesday, local time
const NOW = new Date(2026, 10, 18, 12, 0).getTime();
const MINUTE_MS = 60_000;
const NIGHT_DOC = "5d2e7c1a-3b4f-4a6d-9e8c-1f2a3b4c5d6e";
const GAME_DOC = "8a9b0c1d-2e3f-4a5b-8c7d-6e5f4a3b2c1d";
const NEW_DOC = "0b1c2d3e-4f5a-4b6c-9d8e-7f6a5b4c3d2e";
const LIBRARY_PROBLEM =
  "Couldn't load the list. Showing what is on this device.";

const DANA: TabPerson = {
  token: "dana-token",
  userId: "dana",
  name: "Dana Reyes",
};
const YOU: TabPerson = { token: null, userId: "you", name: "You" };

const ROOM: WorkspaceRef = {
  id: "medium",
  name: "Writers' room",
  seeding: null,
};
const STUDIOS: WorkspaceRef = {
  id: "heavy",
  name: "Lanternfield Studios",
  seeding: { done: 12, total: 40, failed: false },
};

const LONG_NIGHT: ProjectItem = {
  projectId: "night",
  title: "The Long Night",
  kind: "film",
  firstDocId: NIGHT_DOC,
  lastEdited: { byName: "Priya", at: NOW - 14 * MINUTE_MS },
  place: { kind: "synced" },
};
const GAME_SAMPLES: ProjectItem = {
  projectId: "game",
  title: "Game samples",
  kind: "game",
  firstDocId: GAME_DOC,
  // Monday, two days before
  lastEdited: { byName: "Dana", at: new Date(2026, 10, 16, 10, 0).getTime() },
  place: { kind: "not_on_device" },
};
const NIGHT_SCRIPT: ContinueItem = {
  docId: NIGHT_DOC,
  title: "The Long Night",
  projectTitle: "The Long Night",
  kind: "film",
  place: { kind: "synced" },
};

/** An index holding what each workspace is seeded with; `createProject` waits until `finish` is called. */
function seededIndex(seed: {
  projects?: Readonly<Record<string, readonly ProjectItem[]>>;
  continueList?: Readonly<Record<string, readonly ContinueItem[]>>;
  loadState?: "cached" | "problem";
}): LibraryIndex & { created: [string, ProjectKind][]; finish(): void } {
  const projects = new Map(
    Object.entries(seed.projects ?? {}).map(([id, items]) => [
      id,
      createValue(items),
    ]),
  );
  const continueLists = new Map(
    Object.entries(seed.continueList ?? {}).map(([id, items]) => [
      id,
      createValue(items),
    ]),
  );
  const none = createValue<readonly never[]>([]);
  const loadState = createValue(seed.loadState ?? "cached");
  const created: [string, ProjectKind][] = [];
  let finish: (() => void) | null = null;
  return {
    created,
    finish: () => finish?.(),
    continueList: (id) => continueLists.get(id) ?? none,
    projects: (id) => projects.get(id) ?? none,
    readProjects: async (id) => projects.get(id)?.get() ?? [],
    loadState: () => loadState,
    createProject(id, kind) {
      created.push([id, kind]);
      return new Promise<CreateResult>((resolve) => {
        finish = () => resolve({ projectId: "new", docId: NEW_DOC });
      });
    },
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

/** A query client set as the app's: a failed query is not retried. */
const appClient = (): QueryClient =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

let mounted: Root | null = null;
afterEach(() => {
  act(() => mounted?.unmount());
  mounted = null;
  act(() => {
    panelsActions.close("side");
    dialogActions.close();
    paletteActions.close();
  });
});

/** The Library at `path`, as `person`, in the shell, with `library` as the person's index. */
async function renderLibrary(options: {
  person: TabPerson;
  library: LibraryIndex;
  api?: Api;
  path?: string;
  demo?: boolean;
  i18n?: WebI18nRuntime;
  session?: ReturnType<typeof createPersonStore>;
  /** The browser's store of each person, kept from one drawing to the next; a store of its own unless given. */
  stores?: { store(userId: string): LocalStore };
  client?: QueryClient;
  storage?: Storage;
}): Promise<{ router: AnyRouter; services: PersonServices }> {
  const { person } = options;
  const api = options.api ?? fakeApi();
  const clock = createClock(NOW);
  const environment = testEnvironment(
    {
      dom: createShellDom(document),
      ...(options.i18n ? { i18n: options.i18n } : {}),
      now: clock.now,
      schedule: clock.schedule,
      storage: options.storage ?? new MemoryStorage(),
    },
    options.stores,
  );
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
  // Command handlers and the rendered Library must see the same index and API.
  const services = createPersonServices({
    ...environment,
    person,
    demo: createValue(options.demo ?? false),
    api,
    usePerson: options.session ?? createPersonStore(null),
    router: navigation,
  });
  services.library = options.library;
  const rootRoute = createRootRoute({
    component: () => (
      <ServicesProvider services={services}>
        <AppShell>
          <Outlet />
        </AppShell>
      </ServicesProvider>
    ),
  });
  const routeTree = rootRoute.addChildren([
    createRoute({
      getParentRoute: () => rootRoute,
      path: "/",
      validateSearch: (search: Record<string, unknown>) => ({
        w: typeof search.w === "string" ? search.w : null,
      }),
      component: () => <LibraryScreen api={services.api} person={person} />,
    }),
    createRoute({
      getParentRoute: () => rootRoute,
      path: "/s/$docId",
      component: () => <h1 tabIndex={-1}>Document</h1>,
    }),
  ]);
  router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [options.path ?? "/"] }),
  });
  await router.load();
  const container = document.createElement("div");
  document.body.replaceChildren(container);
  mounted = createRoot(container);
  const client = options.client ?? appClient();
  await act(async () =>
    mounted?.render(
      <QueryClientProvider client={client}>
        <EnvironmentProvider environment={environment}>
          <RouterProvider router={router} />
        </EnvironmentProvider>
      </QueryClientProvider>,
    ),
  );
  // the server's answer about the person's workspaces
  await act(async () => {});
  return { router, services };
}

const region = (name: string): HTMLElement => {
  const found = [...document.querySelectorAll("section")].find(
    (s) => s.getAttribute("aria-label") === name,
  );
  if (found === undefined) throw new Error(`no region ${name}`);
  return found;
};

const buttonNames = (root: ParentNode): string[] =>
  [...root.querySelectorAll("button")].map((b) => b.textContent ?? "");

/** The words a row shows, part by part, in the order they are drawn. */
const rowWords = (row: Element): string[] =>
  [row, ...row.querySelectorAll("*")]
    .filter((e) => e.children.length === 0 && e.textContent !== "")
    .map((e) => e.textContent ?? "");

const rowsOf = (root: ParentNode): HTMLElement[] => [
  ...root.querySelectorAll<HTMLElement>(".mn-row"),
];

const meWith = (workspaces: readonly WorkspaceRef[]): Api =>
  fakeApi({
    me: async () => ({
      ok: true,
      me: { userId: "dana", name: "Dana Reyes", workspaces },
    }),
  });

const openMenu = async (trigger: HTMLElement): Promise<HTMLElement[]> => {
  await act(async () => trigger.click());
  return [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
};

/** The workspace switcher control in the header row. */
const switcherButton = (): HTMLElement => {
  const found = document.querySelector<HTMLElement>(
    '[data-region="title_bar"] button[aria-haspopup="menu"]',
  );
  if (found === null) throw new Error("no header button");
  return found;
};

const ATELIER: WorkspaceRef = {
  id: "demo-ws-fr",
  name: "Atelier Scénario",
  seeding: null,
};

async function frenchLibrary(
  path = "/",
  readOnly = false,
  opening = false,
  empty = false,
  delayRole?: Promise<void>,
) {
  const i18n = createWebI18nRuntime({
    languages: () => ["fr"],
    root: document.documentElement,
    tabStorage: new MemoryStorage(),
    deviceStorage: new MemoryStorage(),
    loadLocale: async (locale) => ({
      ok: true,
      locale,
      core: EMPTY_CORE_OVERLAY,
      ui: locale === "en" ? {} : await loadUiLocale(locale),
    }),
  });
  i18n.preloadInitial();
  await i18n.switchLocale("fr");
  const library = seededIndex({
    projects: empty
      ? {}
      : { [ATELIER.id]: [LONG_NIGHT], medium: [GAME_SAMPLES] },
  });
  const session = createPersonStore(null);
  session.getState().setPerson(DANA);
  let resolve!: (answer: MeResult) => void;
  const delayed = new Promise<MeResult>((done) => {
    resolve = done;
  });
  let hold = opening;
  let extra = 0;
  const api = fakeApi({
    role: async () => {
      await delayRole;
      return readOnly ? "view" : "edit";
    },
    async me() {
      if (hold) {
        extra++;
        return delayed;
      }
      // A studio being seeded means that the workspace list is not cached.
      return {
        ok: true,
        me: {
          userId: DANA.userId,
          name: DANA.name,
          workspaces: [ATELIER, ROOM, STUDIOS],
        },
      };
    },
  });
  const { router, services } = await renderLibrary({
    person: DANA,
    library,
    path,
    api,
    i18n,
    session,
  });
  await act(async () => {
    await services.ready;
  });
  const button = document.querySelector<HTMLButtonElement>(
    '[data-region="title_bar"] button[data-tour="library.newScript"]',
  )!;
  if (!empty)
    expect(button.textContent).toBe(
      services.commands.state("library.newScript").label,
    );
  hold = true;
  return {
    i18n,
    session,
    router,
    library,
    button,
    extra: () => extra,
    press: () => act(async () => button.click()),
    release: (userId = DANA.userId) =>
      act(async () => {
        resolve({ ok: true, me: { userId, name: userId, workspaces: [ROOM] } });
      }),
    finish: () => act(async () => library.finish()),
  };
}

test("New script uses the displayed studio while the next workspace response is held", async () => {
  const f = await frenchLibrary();
  expect(switcherButton().textContent).toBe(ATELIER.name);
  await f.press();
  const before = f.library.created.slice();
  await f.release();
  await f.finish();
  expect([before, f.extra()]).toEqual([[[ATELIER.id, "film"]], 0]);
  expect(f.router.state.location.pathname).toBe(`/s/${NEW_DOC}`);
});

test("New script stays in the displayed French studio when a later list contains only the English room", async () => {
  const f = await frenchLibrary();
  expect(switcherButton().textContent).toBe(ATELIER.name);
  await f.press();
  await f.release();
  await f.finish();
  expect(f.library.created).toEqual([[ATELIER.id, "film"]]);
  expect(f.router.state.location.pathname).toBe(`/s/${NEW_DOC}`);
});

test("New script respects an explicit workspace in the Library address", async () => {
  const f = await frenchLibrary("/?w=medium");
  expect(switcherButton().textContent).toBe(ROOM.name);
  await f.press();
  await f.release();
  await f.finish();
  expect([f.library.created, f.extra()]).toEqual([[[ROOM.id, "film"]], 0]);
  expect(f.router.state.location.pathname).toBe(`/s/${NEW_DOC}`);
});

test("New script remains disabled for a read-only studio", async () => {
  const f = await frenchLibrary("/", true);
  expect(f.button.getAttribute("aria-disabled")).toBe("true");
  await f.press();
  await f.release();
  expect(f.library.created).toEqual([]);
});

test("New script does not reopen the editor over a later navigation", async () => {
  const f = await frenchLibrary("/?w=medium");
  await f.press();
  expect(f.library.created).toEqual([[ROOM.id, "film"]]);
  await act(async () => {
    await f.router.navigate({ href: `/s/${GAME_DOC}` });
  });
  await f.finish();
  expect(f.router.state.location.pathname).toBe(`/s/${GAME_DOC}`);
});

test("New script does not pull the next person into the previous person's editor", async () => {
  const f = await frenchLibrary("/?w=medium");
  await f.press();
  expect(f.library.created).toEqual([[ROOM.id, "film"]]);
  act(() =>
    f.session
      .getState()
      .setPerson({ userId: "sam", name: "Sam", token: "other" }),
  );
  await f.finish();
  expect(f.router.state.location.pathname).toBe("/");
});

test("New script in Private never writes to the displayed shared workspace", async () => {
  const f = await frenchLibrary("/?view=private");
  await f.press();
  await f.release();
  await act(turn);
  expect(f.library.created).toEqual([]);
  expect(f.router.state.location.pathname).toMatch(/^\/s\//);
});

test("New script accepts a panels-only replacement within the same Library", async () => {
  const f = await frenchLibrary("/?panels=closed");
  await f.press();
  await act(async () => {
    await f.router.navigate({ href: "/", replace: true });
  });
  await f.release();
  await f.finish();
  expect(f.router.state.location.pathname).toBe(`/s/${NEW_DOC}`);
});

test("New script does not navigate across a workspace or Private switch", async () => {
  const f = await frenchLibrary("/?w=medium");
  await f.press();
  await act(async () => {
    await f.router.navigate({ href: "/?view=private" });
  });
  await f.finish();
  expect(f.router.state.location.pathname).toBe("/");
  expect(f.router.state.location.search.view).toBe("private");
});

test("New script cannot use another person's first list on a fresh mount", async () => {
  const f = await frenchLibrary("/", false, true);
  await f.press();
  await f.release("sam");
  expect(f.library.created).toEqual([]);
});

test("New script still works from a fresh default Library awaiting its first list", async () => {
  const f = await frenchLibrary("/", false, true);
  await f.press();
  expect(f.library.created).toEqual([]);
  await f.release();
  expect(f.library.created).toEqual([[ROOM.id, "film"]]);
  await f.finish();
  expect(f.router.state.location.pathname).toBe(`/s/${NEW_DOC}`);
});

test("New script cannot use an initial list after its Library unmounts", async () => {
  const f = await frenchLibrary("/", false, true);
  await f.press();
  act(() => mounted?.unmount());
  mounted = null;
  await f.release();
  expect(f.library.created).toEqual([]);
});

test("New script in an empty studio still opens the first film", async () => {
  const f = await frenchLibrary("/", false, false, true);
  expect(switcherButton().textContent).toBe(ATELIER.name);
  const button = document.querySelector<HTMLButtonElement>(
    'button[data-tour="library.newScript"]',
  )!;
  await act(async () => button.click());
  await f.release();
  await f.finish();
  expect(f.library.created).toEqual([[ATELIER.id, "film"]]);
  expect(f.router.state.location.pathname).toBe(`/s/${NEW_DOC}`);
});

test("New script cannot bypass a read-only role by pressing before the first list", async () => {
  const f = await frenchLibrary("/", true, true);
  await f.press();
  await f.release();
  expect(f.library.created).toEqual([]);
  expect(f.button.getAttribute("aria-disabled")).toBe("true");
});

test("New script cannot use a delayed first list after a session refresh", async () => {
  const f = await frenchLibrary("/", false, true);
  await f.press();
  act(() => f.session.getState().setPerson({ ...DANA, token: "replacement" }));
  await f.release();
  expect(f.library.created).toEqual([]);
});

test("New script cannot use a delayed first list after a workspace switch", async () => {
  const f = await frenchLibrary("/", false, true);
  await f.press();
  await act(async () => {
    await f.router.navigate({ href: "/?w=medium" });
  });
  await f.release();
  expect(f.library.created).toEqual([]);
});

test("New script keeps a pending navigation across a rename in the same session", async () => {
  const f = await frenchLibrary("/?w=medium");
  await f.press();
  act(() => f.session.getState().setPerson({ ...DANA, name: "Renamed" }));
  await f.finish();
  expect(f.router.state.location.pathname).toBe(`/s/${NEW_DOC}`);
});

test("New script keeps a cached shared workspace offline, even if its role lookup cannot answer", async () => {
  const storage = new MemoryStorage();
  createDeviceMemory({ local: storage, session: null }).setWorkspaces("dana", [
    ROOM,
  ]);
  const library = seededIndex({ projects: { medium: [LONG_NIGHT] } });
  const api = fakeApi({
    me: async () => ({ ok: false, reason: "unreachable" }),
  });
  await renderLibrary({ person: DANA, storage, library, api });
  await pressHeader();
  expect(library.created).toEqual([[ROOM.id, "film"]]);
  await act(async () => library.finish());
});

test("New script refuses a fresh answer for another person even with an old workspace list", async () => {
  const storage = new MemoryStorage();
  createDeviceMemory({ local: storage, session: null }).setWorkspaces("dana", [
    ROOM,
  ]);
  const library = seededIndex({ projects: { medium: [LONG_NIGHT] } });
  const api = fakeApi({
    me: async () => ({
      ok: true,
      me: { userId: "sam", name: "Sam", workspaces: [ROOM] },
    }),
  });
  await renderLibrary({ person: DANA, storage, library, api });
  await pressHeader();
  expect(library.created).toEqual([]);
});

for (const answer of [null, "view", "owner", "edit"] as const) {
  test(`New script in an unlisted workspace waits for the current role (${answer})`, async () => {
    const client = appClient();
    const index = indexDocId("workspace", "removed");
    client.setQueryData(["role", "dana", index], "edit");
    let finish!: () => void;
    const held = new Promise<void>((done) => {
      finish = done;
    });
    let asked = 0;
    const api = {
      ...meWith([ROOM]),
      async role(id: string) {
        if (id === index) {
          asked++;
          await held;
          return answer;
        }
        return null;
      },
    };
    const library = seededIndex({ projects: { removed: [LONG_NIGHT] } });
    await renderLibrary({
      person: DANA,
      library,
      path: "/?w=removed",
      api,
      client,
    });
    await pressHeader();
    const before = library.created.slice();
    await act(async () => finish());
    expect(asked).toBe(1);
    expect(before).toEqual([]);
    expect(library.created).toEqual(
      answer === "edit" || answer === "owner" ? [["removed", "film"]] : [],
    );
    await act(async () => library.finish());
  });
}

test("New script does not reuse the previous visit’s permission for an unlisted workspace", async () => {
  let granted = true;
  let asked = 0;
  const index = indexDocId("workspace", "removed");
  const api = {
    ...meWith([ROOM]),
    async role(id: string) {
      if (id !== index) return null;
      asked++;
      return granted ? ("edit" as const) : null;
    },
  };
  const library = seededIndex({
    projects: { medium: [LONG_NIGHT], removed: [LONG_NIGHT] },
  });
  const { router } = await renderLibrary({
    person: DANA,
    path: "/?w=removed",
    library,
    api,
  });
  expect(asked).toBe(1);
  granted = false;
  await act(async () => {
    await router.navigate({ href: "/?w=medium" });
  });
  await act(async () => {
    await router.navigate({ href: "/?w=removed" });
  });
  await pressHeader();
  expect(library.created).toEqual([]);
  expect(asked).toBe(2);
});

test("New script ignores an unlisted permission that arrived after leaving and returning", async () => {
  const index = indexDocId("workspace", "removed");
  let first!: () => void, second!: () => void;
  const old = new Promise<void>((done) => {
    first = done;
  });
  const fresh = new Promise<void>((done) => {
    second = done;
  });
  let asked = 0;
  const library = seededIndex({
    projects: { removed: [LONG_NIGHT], medium: [GAME_SAMPLES] },
  });
  const api = {
    ...meWith([ROOM]),
    async role(id: string) {
      if (id !== index) return null;
      if (++asked === 1) {
        await old;
        return "edit" as const;
      }
      await fresh;
      return null;
    },
  };
  const { router } = await renderLibrary({
    person: DANA,
    path: "/?w=removed",
    library,
    api,
  });
  expect(asked).toBe(1);
  await act(async () => {
    await router.navigate({ href: "/?w=medium" });
  });
  await act(async () => {
    await router.navigate({ href: "/?w=removed" });
  });
  await pressHeader();
  await act(async () => first());
  const before = library.created.slice();
  await act(async () => second());
  expect({ asked, before, created: library.created }).toEqual({
    asked: 2,
    before: [],
    created: [],
  });
  expect(
    document
      .querySelector(
        '[data-region="title_bar"] button[data-tour="library.newScript"]',
      )!
      .getAttribute("aria-disabled"),
  ).toBe("true");
});

async function pressHeader() {
  const button = document.querySelector<HTMLButtonElement>(
    '[data-region="title_bar"] button[data-tour="library.newScript"]',
  )!;
  expect(button.textContent).toBe("New script");
  await act(async () => button.click());
}

test("New script on a cold offline personal desk remembers an empty workspace list", async () => {
  const person = { ...YOU, token: "saved" };
  const storage = new MemoryStorage();
  createDeviceMemory({ local: storage, session: null }).setWorkspaces(
    person.userId,
    [],
  );
  const library = seededIndex({ projects: { you: [LONG_NIGHT] } });
  const api = fakeApi({
    me: async () => ({ ok: false, reason: "unreachable" }),
  });
  const { router } = await renderLibrary({ person, library, storage, api });
  await pressHeader();
  await act(async () => library.finish());
  expect(library.created).toEqual([["you", "film"]]);
  expect(router.state.location.pathname).toBe(`/s/${NEW_DOC}`);
});

test("New script cannot infer an unlisted personal desk from an unknown or foreign answer", async () => {
  const person = { ...YOU, token: "saved" };
  const storage = new MemoryStorage();
  createDeviceMemory({ local: storage, session: null }).setWorkspaces(
    person.userId,
    [],
  );
  const library = seededIndex({ projects: { you: [LONG_NIGHT] } });
  await renderLibrary({ person, library, storage, api: meWith([ROOM]) });
  await pressHeader();
  expect(library.created).toEqual([]);
});

test("New script cannot revive a removed workspace with no role", async () => {
  const library = seededIndex({ projects: { removed: [LONG_NIGHT] } });
  await renderLibrary({
    person: DANA,
    library,
    path: "/?w=removed",
    api: meWith([ROOM]),
  });
  await pressHeader();
  expect(library.created).toEqual([]);
});

test("New script does not follow a locale switch while the displayed studio role is pending", async () => {
  let finish!: () => void;
  const role = new Promise<void>((done) => {
    finish = done;
  });
  const f = await frenchLibrary("/", false, false, false, role);
  expect(switcherButton().textContent).toBe(ATELIER.name);
  await f.press();
  await act(async () => {
    await f.i18n.switchLocale("en");
  });
  await f.release();
  expect(switcherButton().textContent).toBe(ROOM.name);
  await act(async () => finish());
  expect(f.library.created).toEqual([]);
});

test("New script started in one script does not replace a different script at the same route pattern", async () => {
  const library = seededIndex({});
  let answer!: (result: MeResult) => void;
  const reply = new Promise<MeResult>((done) => {
    answer = done;
  });
  const api = fakeApi({ me: () => reply });
  const { router, services } = await renderLibrary({
    person: DANA,
    library,
    path: `/s/${GAME_DOC}`,
    api,
  });
  await act(async () => {
    expect(services.commands.run("library.newScript", "control")).toBe("ran");
  });
  await act(async () => {
    await router.navigate({ href: `/s/${NIGHT_DOC}` });
  });
  await act(async () => {
    answer({
      ok: true,
      me: { userId: "dana", name: DANA.name, workspaces: [ROOM] },
    });
  });
  await act(async () => library.finish());
  expect(router.state.location.pathname).toBe(`/s/${NIGHT_DOC}`);
  expect(library.created).toEqual([]);
});

test("a workspace awaiting its first list keeps the header actions and avoids an empty announcement", async () => {
  const state = createValue<"opening" | "cached">("opening");
  const projects = createValue<readonly ProjectItem[]>([]);
  await renderLibrary({
    person: DANA,
    api: meWith([ROOM]),
    library: {
      ...seededIndex({}),
      projects: () => projects,
      loadState: () => state,
    },
  });
  const header = document.querySelector('[data-region="title_bar"]')!;
  const actions = Array.from(header.querySelectorAll("button")).filter((b) =>
    ["Import…", "New script", "New project"].includes(b.textContent ?? ""),
  );
  expect(actions.map((b) => b.textContent)).toEqual([
    "Import…",
    "New script",
    "New project",
  ]);
  expect(document.body.textContent).not.toContain("No scripts yet");
  const project = actions[2]!;
  project.focus();
  await act(async () => {
    projects.set([LONG_NIGHT]);
    state.set("cached");
  });
  expect(document.activeElement).toBe(project);
  expect(rowsOf(region("Projects")).map(rowWords)).toEqual([
    ["The Long Night", "Film", "Priya, 14 min ago", "Synced"],
  ]);
});

// The shell starts loading the palette on mount. Keep its lazy render in the same
// act as the command, even when the module is still in flight.
async function openPalette(filter: PaletteFilter): Promise<void> {
  await act(async () => {
    paletteActions.open(filter);
    await import("../src/shell/shell-palette.tsx");
  });
}

const paletteChoices = () =>
  Array.from(
    document.querySelectorAll('[role="option"]'),
    (row) => row.textContent,
  );

test("Open beside picks up a list that arrives after the chooser opens without moving focus", async () => {
  const projects = createValue<readonly ProjectItem[]>([]);
  const client = appClient();
  const script = createValue("script" as const);
  const empty = seededIndex({});
  await renderLibrary({
    person: DANA,
    client,
    path: "/s/" + NEW_DOC,
    library: {
      ...empty,
      projects: (ws) => (ws === ROOM.id ? projects : empty.projects(ws)),
      docKindOf: () => script,
    },
  });
  await openPalette("beside");
  const field = document.querySelector('[role="combobox"]');
  expect(field).not.toBeNull();
  expect(paletteChoices()).toEqual([]);
  await act(async () => {
    client.setQueryData(["me", DANA.userId], [ROOM]);
  });
  await act(async () => projects.set([LONG_NIGHT]));
  expect(paletteChoices()).toEqual(["The Long Night"]);
  expect(document.activeElement).toBe(field);
  await act(async () => {
    client.setQueryData(["me", DANA.userId], []);
  });
  expect(paletteChoices()).toEqual([]);
  await act(async () => {
    client.setQueryData(["me", DANA.userId], [ROOM]);
  });
  expect(paletteChoices()).toEqual(["The Long Night"]);
  await act(async () => projects.set([]));
  expect(paletteChoices()).toEqual([]);
});

test("an empty workspace teaches by doing", async () => {
  await renderLibrary({ person: YOU, library: seededIndex({}) });
  const projects = region("Projects");
  expect(projects.textContent).toContain("No scripts yet");
  expect(buttonNames(projects)).toEqual([
    "Import…",
    "New script",
    "New project",
  ]);
  expect(
    buttonNames(document).filter((name) =>
      buttonNames(projects).includes(name),
    ),
  ).toEqual(["Import…", "New script", "New project"]);
  const heading = document.querySelector("h1");
  expect([heading?.textContent, document.activeElement]).toEqual([
    "Library",
    heading,
  ]);
  expect(document.title).toBe("Library — You — Manent demo");
});

test("Continue comes first, then the projects with their kind, last edit and place", async () => {
  const library = seededIndex({
    projects: { medium: [LONG_NIGHT, GAME_SAMPLES] },
    continueList: { medium: [NIGHT_SCRIPT] },
  });
  const { router } = await renderLibrary({
    person: DANA,
    library,
    api: meWith([ROOM]),
  });
  const header = document.querySelector('[data-region="title_bar"]')!;
  expect(
    buttonNames(header).filter((name) =>
      ["Import…", "New script", "New project"].includes(name),
    ),
  ).toEqual(["Import…", "New script", "New project"]);
  const continueList = region("Continue");
  const projects = region("Projects");
  expect(
    continueList.compareDocumentPosition(projects) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(rowsOf(continueList).map(rowWords)).toEqual([
    ["The Long Night", "Film", "Synced"],
  ]);
  const [night, game] = rowsOf(projects);
  const head = projects.querySelector<HTMLElement>(".mn-table-head");
  expect([...(head?.children ?? [])].map((el) => el.textContent)).toEqual([
    LIBRARY_WORDS.projectsHeading,
    LIBRARY_WORDS.kindColumn,
    LIBRARY_WORDS.lastEditedColumn,
    LIBRARY_WORDS.statusColumn,
    "",
  ]);
  expect(head?.lastElementChild?.classList.contains("w-6")).toBe(true);
  expect(projects.querySelector('[class*="span:last-child"]')).toBeNull();
  expect([night, game].map((row) => (row ? rowWords(row) : []))).toEqual([
    ["The Long Night", "Film", "Priya, 14 min ago", "Synced"],
    ["Game samples", "Game", "Dana, Mon", "Not on this device"],
  ]);
  expect(game?.getAttribute("aria-disabled")).toBe("true");
  expect([night?.tabIndex, game?.tabIndex]).toEqual([0, -1]);
  await act(async () => game?.click());
  expect(router.state.location.pathname).toBe("/");
  const statusBar = document.querySelector('[data-region="status_bar"]');
  expect(statusBar?.textContent).toContain(
    "1 of 2 projects are on this device",
  );
  await act(async () => night?.click());
  expect(router.state.location.pathname).toBe(`/s/${NIGHT_DOC}`);
});

test("the switcher lists the person's workspaces and says which is getting ready", async () => {
  const library = seededIndex({
    projects: { medium: [LONG_NIGHT, GAME_SAMPLES] },
    continueList: { medium: [NIGHT_SCRIPT] },
  });
  const { router } = await renderLibrary({
    person: DANA,
    library,
    api: meWith([ROOM, STUDIOS]),
  });
  expect(switcherButton().textContent).toContain("Writers' room");
  const items = await openMenu(switcherButton());
  expect(
    items.map((item) => [rowWords(item), item.getAttribute("aria-current")]),
  ).toEqual([
    [["Writers' room", "2 projects · The Long Night"], "true"],
    [["Lanternfield Studios", "getting ready, 12 of 40 projects"], null],
    [["Workspace settings"], null],
  ]);
  await act(async () => items[1]?.click());
  expect([
    router.state.location.pathname,
    router.state.location.search,
  ]).toEqual(["/", { w: "heavy" }]);
  // a workspace getting ready says so in place of its lists, never that it is empty
  const lines = [...document.querySelectorAll("p")].map((p) => p.textContent);
  expect(lines).toContain(
    "Lanternfield Studios is getting ready, 12 of 40 projects.",
  );
  expect(lines).not.toContain("No scripts yet");
});

test("a person with no session has one workspace, on this device only, and can sign in from it", async () => {
  const signIns: string[] = [];
  const api = fakeApi({
    signIn: async (userId) => {
      signIns.push(userId);
      return { ok: false, reason: "unreachable" };
    },
  });
  await renderLibrary({ person: YOU, library: seededIndex({}), api });
  expect(switcherButton().textContent).toContain("Your desk");
  const items = await openMenu(switcherButton());
  expect(items.map(rowWords)).toEqual([
    ["Your desk", "Only in this browser"],
    ["Sign in to sync"],
  ]);
  await act(async () => items[1]?.click());
  expect(signIns).toEqual(["you"]);
});

const cardButtons = (): HTMLButtonElement[] => [
  ...document.querySelectorAll<HTMLButtonElement>(
    '[data-slot="popover-content"] button',
  ),
];

/** The New project cards, each by its accessible name and description. */
const cards = (): { name: string; description: string }[] =>
  cardButtons().map((card) => ({
    name:
      document.getElementById(card.getAttribute("aria-labelledby") ?? "")
        ?.textContent ?? "",
    description:
      document.getElementById(card.getAttribute("aria-describedby") ?? "")
        ?.textContent ?? "",
  }));

/** `key` pressed where focus is. */
const press = (key: string): void =>
  act(() => {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true }),
    );
  });

const openNewProject = async (): Promise<void> => {
  const trigger = [...document.querySelectorAll("button")].find(
    (b) => b.textContent === "New project",
  );
  await act(async () => trigger?.click());
};

test("New project offers one card per kind, each named by its kind and described by its line", async () => {
  await renderLibrary({ person: YOU, library: seededIndex({}) });
  await openNewProject();
  expect(cards().map((c) => [c.name, c.description])).toEqual([
    ["Film", "One script and its outline"],
    ["Series", "Seasons and episodes"],
    ["Show", "A rundown for each show day"],
    ["News", "A rundown for each newscast"],
    ["Podcast", "Episodes with running times"],
    ["Book", "One manuscript with chapters"],
    ["Game", "Game Script and Ink"],
    ["Stage play", "A script for the stage and its outline"],
  ]);
  const all = cardButtons();
  expect(document.activeElement).toBe(all[0] ?? null);
  press("ArrowRight");
  press("ArrowDown");
  expect(document.activeElement).toBe(all[5] ?? null);
  press("ArrowLeft");
  press("ArrowUp");
  expect(document.activeElement).toBe(all[0] ?? null);
});

test("New project keeps RTL navigation within each row as the picker narrows", async () => {
  await renderLibrary({ person: YOU, library: seededIndex({}) });
  await openNewProject();
  const all = cardButtons();
  const grid = all[0]!.parentElement!;
  grid.dir = "rtl";
  grid.style.gridTemplateColumns = "150px 150px";
  press("ArrowLeft");
  press("ArrowLeft");
  expect(all.indexOf(document.activeElement as HTMLButtonElement)).toBe(1);
  press("ArrowDown");
  expect(all.indexOf(document.activeElement as HTMLButtonElement)).toBe(3);
  grid.style.gridTemplateColumns = "210px";
  press("ArrowRight");
  press("ArrowDown");
  expect(all.indexOf(document.activeElement as HTMLButtonElement)).toBe(4);
  expect(grid.parentElement!.classList.contains("overflow-y-auto")).toBe(true);
  expect(all.every((card) => card.classList.contains("min-w-0"))).toBe(true);
});

test("choosing a kind creates the project and opens its first document", async () => {
  const library = seededIndex({});
  const { router } = await renderLibrary({
    person: DANA,
    library,
    api: meWith([ROOM]),
  });
  await openNewProject();
  const book = cardButtons()[5];
  const width = book?.className;
  await act(async () => book?.click());
  expect(library.created).toEqual([["medium", "book"]]);
  expect([book?.disabled, book?.className]).toEqual([true, width]);
  expect(router.state.location.pathname).toBe("/");
  await act(async () => library.finish());
  expect(router.state.location.pathname).toBe(`/s/${NEW_DOC}`);
});

test("a list that cannot be loaded says so and shows what is on this device", async () => {
  const cases: { api: Api; loadState: "cached" | "problem" }[] = [
    { api: meWith([ROOM]), loadState: "problem" },
    {
      api: fakeApi({ me: async () => ({ ok: false, reason: "unreachable" }) }),
      loadState: "cached",
    },
  ];
  for (const { api, loadState } of cases) {
    const library = seededIndex({
      projects: { medium: [LONG_NIGHT], dana: [LONG_NIGHT] },
      loadState,
    });
    await renderLibrary({ person: DANA, library, api, path: "/?w=medium" });
    const problem = [...document.querySelectorAll("p")].find(
      (p) => p.textContent === LIBRARY_PROBLEM,
    );
    const projects = region("Projects");
    expect([
      problem?.textContent,
      Boolean(
        problem &&
        problem.compareDocumentPosition(projects) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ),
      rowsOf(projects).map(rowWords),
    ]).toEqual([
      LIBRARY_PROBLEM,
      true,
      [["The Long Night", "Film", "Priya, 14 min ago", "Synced"]],
    ]);
    act(() => mounted?.unmount());
    mounted = null;
  }
});

test("when the server cannot be reached, the Library keeps the workspaces it last heard of and says so", async () => {
  const answers: MeResult[] = [
    {
      ok: true,
      me: { userId: "dana", name: "Dana Reyes", workspaces: [ROOM] },
    },
    { ok: false, reason: "unreachable" },
  ];
  const api = fakeApi({
    me: async () => answers.shift() ?? { ok: false, reason: "unreachable" },
  });
  const client = appClient();
  const library = seededIndex({ projects: { medium: [LONG_NIGHT] } });
  await renderLibrary({ person: DANA, library, api, client });
  act(() => mounted?.unmount());
  await renderLibrary({ person: DANA, library, api, client });
  const problem = [...document.querySelectorAll("p")].find(
    (p) => p.textContent === LIBRARY_PROBLEM,
  );
  expect([
    answers.length,
    problem?.textContent,
    switcherButton().textContent,
    rowsOf(region("Projects")).map(rowWords),
  ]).toEqual([
    0,
    LIBRARY_PROBLEM,
    "Writers' room",
    [["The Long Night", "Film", "Priya, 14 min ago", "Synced"]],
  ]);
});

/** The side panel's tab, as the Library leaves it. */
function SideTabProbe(props: { seen: (tab: string | null) => void }) {
  props.seen(usePanel("side").tab);
  return null;
}

test("in demo mode the Tour opens the first time a person reaches the Library, and only then", async () => {
  const stores = createFaultyStoreSpace();
  const draw = () =>
    renderLibrary({
      person: YOU,
      library: seededIndex({}),
      demo: true,
      stores,
    });
  let tab: string | null = null;
  const probe = document.createElement("div");
  const probeRoot = createRoot(probe);
  /** The side panel's tab once the person's flags have been read and looked at. */
  const tabOnceRead = async (services: PersonServices) => {
    await act(async () => {
      await services.ready;
      await turn();
    });
    act(() => probeRoot.render(<SideTabProbe seen={(t) => (tab = t)} />));
    return tab;
  };
  const first = await tabOnceRead((await draw()).services);
  act(() => panelsActions.close("side"));
  act(() => mounted?.unmount());
  const second = await tabOnceRead((await draw()).services);
  // a Tour that lists no scenario is not opened on its own
  const opened = TOUR.scenarios.some(isShown) ? "tour" : null;
  expect([first, second]).toEqual([opened, null]);
  act(() => probeRoot.unmount());
});

/** The tag of what holds focus, and its name. */
const focused = (): string[] => {
  const element = document.activeElement;
  return [
    element?.tagName ?? "",
    element?.getAttribute("aria-label") ?? element?.textContent ?? "",
  ];
};

test("the Library drawn while the palette is open leaves focus in the palette's field, and takes it once the palette closes", async () => {
  const { router } = await renderLibrary({
    person: YOU,
    library: seededIndex({}),
    path: `/s/${NIGHT_DOC}`,
  });
  await openPalette("all");
  expect(focused()).toEqual(["INPUT", "Commands"]);
  await act(async () => router.navigate({ to: "/" }));
  expect(focused()).toEqual(["INPUT", "Commands"]);
  // sent to the window, where the shell hears it: happy-dom has no input event, so React would read the removed field
  act(() => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  });
  expect(focused()).toEqual(["H1", "Library"]);
});

test("PROJECT_VIEWS projects render outside VirtualRows rather than clamped inside a one-row list", async () => {
  const HARBOUR_SERIES: ProjectItem = {
    projectId: "harbour",
    title: "The Harbour",
    kind: "series",
    firstDocId: GAME_DOC,
    lastEdited: { byName: "Priya", at: NOW - 5 * MINUTE_MS },
    place: { kind: "synced" },
  };
  await renderLibrary({
    person: YOU,
    library: seededIndex({ projects: { you: [HARBOUR_SERIES, LONG_NIGHT] } }),
  });
  const section = document.querySelector(
    `section[aria-label="${LIBRARY_WORDS.projectsRegion}"]`,
  );
  const list = section?.querySelector('[role="list"]') ?? null;
  expect(list?.textContent ?? "").toContain("The Long Night");
  expect(list?.textContent ?? "").not.toContain("The Harbour");
  expect(section?.textContent ?? "").toContain("The Harbour");
});

test("cold offline launch falls back to DeviceMemory.workspaces so WorkspaceSwitcher stays visible", async () => {
  const storage = new MemoryStorage();
  createDeviceMemory({ local: storage, session: null }).setWorkspaces("dana", [
    ROOM,
  ]);
  const api = fakeApi({
    me: async () => ({ ok: false, reason: "unreachable" }),
  });
  const library = seededIndex({ projects: { medium: [LONG_NIGHT] } });
  await renderLibrary({ person: DANA, library, api, storage });
  const problem = [...document.querySelectorAll("p")].find(
    (p) => p.textContent === LIBRARY_PROBLEM,
  );
  expect([
    problem?.textContent,
    switcherButton().textContent,
    rowsOf(region("Projects")).map(rowWords),
  ]).toEqual([
    LIBRARY_PROBLEM,
    "Writers' room",
    [["The Long Night", "Film", "Priya, 14 min ago", "Synced"]],
  ]);
});

test("a newly listed film cannot take over another project's or script's controls", async () => {
  const projects = createValue<readonly ProjectItem[]>([LONG_NIGHT]);
  const recent = createValue<readonly ContinueItem[]>([NIGHT_SCRIPT]);
  await renderLibrary({
    person: DANA,
    library: {
      ...seededIndex({}),
      projects: () => projects,
      continueList: () => recent,
    },
    api: meWith([ROOM]),
  });
  const first = (name: string) =>
    rowsOf(region(name)).find((row) =>
      row.textContent?.includes(LONG_NIGHT.title),
    )!;
  const project = first("Projects");
  const script = first("Continue");
  expect([project.isConnected, script.isConnected]).toEqual([true, true]);
  act(() => {
    projects.set([
      {
        ...LONG_NIGHT,
        projectId: "new",
        title: "A new film",
        firstDocId: NEW_DOC,
      },
      LONG_NIGHT,
    ]);
    recent.set([
      {
        ...NIGHT_SCRIPT,
        docId: NEW_DOC,
        title: "A new film",
        projectTitle: "A new film",
      },
      NIGHT_SCRIPT,
    ]);
  });
  expect([first("Projects") === project, first("Continue") === script]).toEqual(
    [true, true],
  );
});
