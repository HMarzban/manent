import { withDom } from "@manent/testkit/dom";
import { soloLeader } from "@manent/sync-client";
import type { DocHandle, SyncClient } from "@manent/sync-client";
import {
  createMemoryNetwork,
  createMemoryStoreSpace,
} from "@manent/sync-client/testing";
import { indexDocId } from "@manent/sync-protocol";
import type { SignInChoice } from "@manent/sync-protocol";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory } from "@tanstack/react-router";
import { afterEach, beforeAll, expect, spyOn, test } from "bun:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { createApi } from "../src/api.ts";
import type { Api } from "../src/api.ts";
import { createAppRouter } from "../src/router.tsx";
import { preloadLibraryScreens } from "../src/routes/library.ts";
import { EnvironmentProvider } from "../src/services/context.tsx";
import { createPersonSync } from "../src/services/sync/create-sync.ts";
import type { PersonSync } from "../src/services/sync/create-sync.ts";
import { createDeviceMemory } from "../src/services/sync/device-memory.ts";
import type { TabPerson } from "../src/session.ts";
import { bindGuard, createGuard } from "../src/state/guard.ts";
import { createPersonStore } from "../src/state/person.store.ts";
import { showcaseActions } from "../src/state/showcase.store.ts";
import { tourActions } from "../src/state/tour.store.ts";
import {
  MemoryStorage,
  V1,
  createClock,
  fakeApi,
  fixedRandom,
  testEnvironment,
} from "./services.fixtures.ts";
import { until } from "./sync.fixtures.ts";

withDom();
bindGuard(createGuard({ flavour: "test" }));

const ROSTER: readonly SignInChoice[] = [
  { userId: "dana", name: "Dana Reyes", title: "Showrunner", registered: true },
  { userId: "sam", name: "Sam Okafor", title: "Writer", registered: true },
  { userId: "priya", name: "Priya Nair", title: "Lead", registered: true },
];
const DOC_DANA = "01a1e81d-c6f2-7301-a0f6-000000000001";
const DOC_SAM = "01a1e81d-c6f2-7301-a0f6-000000000002";
const DANA: TabPerson = {
  token: "tok-dana",
  userId: "dana",
  name: "Dana Reyes",
};
const wsDoc = (userId: string): string =>
  indexDocId("workspace", `ws-${userId}`);

const mountedRoots: Root[] = [];
async function renderApp(
  environment: ReturnType<typeof testEnvironment>,
  router: ReturnType<typeof createAppRouter>,
) {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  mountedRoots.push(root);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  await act(async () => {
    root.render(
      <EnvironmentProvider environment={environment}>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </EnvironmentProvider>,
    );
  });
  return { container, root, queryClient };
}

const demobarActiveH = (container: HTMLElement): string =>
  container
    .querySelector<HTMLElement>(".mn-wco")
    ?.style.getPropertyValue("--demobar-active-h") ?? "";

beforeAll(async () => {
  const router = createAppRouter({
    api: fakeApi(),
    fetch: globalThis.fetch,
    usePerson: createPersonStore(null),
  });
  const preloads: Promise<unknown>[] = [
    preloadLibraryScreens(),
    import("../src/services/sync/close-question.tsx"),
  ];
  for (const id of ["/s/$docId", "/s/$docId/present", "/s/$docId/prompter"]) {
    const comp: unknown = Reflect.get(
      Object(router.routesById[id as keyof typeof router.routesById]?.options),
      "component",
    );
    const preload: unknown =
      typeof comp === "function" || (typeof comp === "object" && comp !== null)
        ? Reflect.get(comp, "preload")
        : null;
    if (typeof preload === "function")
      preloads.push(Promise.resolve(Reflect.apply(preload, comp, [])));
  }
  await Promise.all(preloads);
}, 30_000);

const waitOpen = (
  opens: readonly { readonly userId: string; readonly docId: string }[],
  userId: string,
  docId: string,
  tick: () => Promise<void>,
): Promise<void> =>
  act(() =>
    until(
      () => opens.some((o) => o.userId === userId && o.docId === docId),
      tick,
    ),
  );

afterEach(() => {
  while (mountedRoots.length > 0) act(() => mountedRoots.pop()!.unmount());
  showcaseActions.reset();
  tourActions.suppress();
  window.localStorage.clear();
  window.sessionStorage.clear();
  document.documentElement.style.removeProperty("--demobar-active-h");
  document.body.replaceChildren();
});

function wrapTarget<T extends object>(
  target: T,
  overrides: Partial<Record<PropertyKey, unknown>>,
): T {
  return new Proxy(target, {
    get(obj, prop, receiver) {
      if (Object.hasOwn(overrides, prop)) return overrides[prop];
      const value: unknown = Reflect.get(obj, prop, receiver);
      return typeof value === "function" ? value.bind(obj) : value;
    },
  });
}

function recordingEnvironment(tabStorage: Storage = new MemoryStorage()) {
  const clock = createClock(1_000);
  const stores = createMemoryStoreSpace();
  const network = createMemoryNetwork({ random: () => 0 });
  const local = new MemoryStorage();
  const opens: { readonly userId: string; readonly docId: string }[] = [];
  const tick = async (): Promise<void> => {
    clock.advance(50);
    await new Promise((resolve) => setTimeout(resolve, 4));
  };
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    storage: local,
    tabStorage,
    startSync: async (person, deviceId): Promise<PersonSync> => {
      const sync = await createPersonSync({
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
          random: fixedRandom(),
          frames: { request: (fn) => clock.schedule(fn, 16) },
        },
        memory: createDeviceMemory({ local, session: tabStorage }),
        onlineEvents: null,
        visible: () => true,
        now: clock.now,
      });
      const wrappedClient: SyncClient = wrapTarget(sync.client, {
        open: (
          docId: string,
          opts?: Parameters<SyncClient["open"]>[1],
        ): Promise<DocHandle> => {
          opens.push({ userId: person.userId, docId });
          return sync.client.open(docId, opts);
        },
        view: (docId: string) => {
          opens.push({ userId: person.userId, docId });
          return sync.client.view(docId);
        },
      });
      return wrapTarget(sync, { client: wrappedClient });
    },
  });
  return { environment, opens, tick };
}

function tokenCheckedFetch(options?: {
  gateSignIn?: () => Promise<void>;
  gateMe?: (token: string | null) => Promise<void>;
  seedingUser?: string;
  poll?: (token: string | null, docId: string) => Response;
  onDescribe?: (token: string | null, docId: string) => void;
}) {
  const meTokens: (string | null)[] = [];
  const fakeFetch = (async (
    input: Parameters<typeof fetch>[0],
    init?: RequestInit,
  ): Promise<Response> => {
    const url = typeof input === "string" ? input : String(input);
    const auth = new Headers(init?.headers).get("Authorization");
    const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
    const method = (init?.method ?? "GET").toUpperCase();
    if (url === "/api/sign-in" && method === "GET")
      return Response.json({ choices: ROSTER });
    if (url === "/api/sign-in" && method === "POST") {
      await options?.gateSignIn?.();
      const { userId } = JSON.parse(String(init?.body ?? "{}")) as {
        userId?: string;
      };
      const match = ROSTER.find((c) => c.userId === userId);
      if (match === undefined)
        return Response.json({ error: "unknown_user" }, { status: 404 });
      return Response.json({
        token: `tok-${match.userId}`,
        user: { userId: match.userId, name: match.name },
      });
    }
    if (url === "/api/me") {
      meTokens.push(token);
      await options?.gateMe?.(token);
      const userId = token?.startsWith("tok-") ? token.slice(4) : null;
      const match = ROSTER.find((c) => c.userId === userId);
      if (match === undefined)
        return Response.json({ error: "unauthenticated" }, { status: 401 });
      const seeding =
        options?.seedingUser === match.userId
          ? { done: 1, total: 2, failed: false }
          : null;
      const workspaces = [
        { id: `ws-${match.userId}`, name: match.name, role: "edit", seeding },
      ];
      return Response.json(
        { userId: match.userId, name: match.name, workspaces },
        { headers: { "X-Manent-Build-Id": "build-42" } },
      );
    }
    if (url === "/api/demo")
      return Response.json({ demo: true, seedId: "seed-1", control: null });
    if (url === "/api/demo/writers/running" && options?.poll)
      return options.poll(token, JSON.parse(String(init?.body)).docId);
    if (url === "/api/docs/describe") {
      options?.onDescribe?.(token, JSON.parse(String(init?.body)).docId);
      return Response.json({ role: "edit" });
    }
    return new Response(null, { status: 404 });
  }) as typeof fetch;
  return { fetch: fakeFetch, meTokens };
}

async function mountRouter(
  entry: string,
  options?: {
    tabStorage?: Storage;
    person?: TabPerson | null;
    api?: Api;
    fetchOpts?: Parameters<typeof tokenCheckedFetch>[0];
    onPersonChange?: (userId: string | null) => void;
  },
) {
  const checked = tokenCheckedFetch(options?.fetchOpts);
  const buildIds: string[] = [];
  const usePerson = createPersonStore(options?.tabStorage ?? null);
  if (options?.person !== null)
    usePerson.getState().setPerson(options?.person ?? DANA);
  const unsub = options?.onPersonChange
    ? usePerson.subscribe((s) =>
        options.onPersonChange?.(s.person?.userId ?? null),
      )
    : undefined;
  const api =
    options?.api ??
    createApi({
      fetch: checked.fetch,
      getToken: () => usePerson.getState().person?.token ?? null,
      onBuildId: (id) => buildIds.push(id),
    });
  const router = createAppRouter({ api, fetch: checked.fetch, usePerson });
  router.update({ history: createMemoryHistory({ initialEntries: [entry] }) });
  await router.load();
  return {
    api,
    buildIds,
    meTokens: checked.meTokens,
    router,
    unsub,
    usePerson,
  };
}

test("cross-route ?person= switches off / and /s/:docId commit atomically without cross-person opens", async () => {
  const { environment, opens, tick } = recordingEnvironment();
  bindGuard(environment.guard);
  const { meTokens, router, usePerson } = await mountRouter("/");
  await renderApp(environment, router);
  await waitOpen(opens, "dana", wsDoc("dana"), tick);

  opens.length = 0;
  await act(() => router.navigate({ href: `/s/${DOC_SAM}?person=sam` }));
  await waitOpen(opens, "sam", DOC_SAM, tick);
  expect([
    router.state.location.href,
    usePerson.getState().person?.userId,
  ]).toEqual([`/s/${DOC_SAM}`, "sam"]);
  expect(
    opens.filter(
      (o) =>
        (o.userId === "dana" &&
          (o.docId === DOC_SAM || o.docId === wsDoc("sam"))) ||
        (o.userId === "sam" && o.docId === wsDoc("dana")),
    ),
  ).toEqual([]);

  opens.length = 0;
  await act(() => router.navigate({ href: `/s/${DOC_DANA}?person=dana` }));
  await waitOpen(opens, "dana", DOC_DANA, tick);
  expect([
    router.state.location.href,
    usePerson.getState().person?.userId,
  ]).toEqual([`/s/${DOC_DANA}`, "dana"]);
  expect(
    opens.filter(
      (o) =>
        (o.userId === "sam" && o.docId === DOC_DANA) ||
        (o.userId === "dana" && o.docId === DOC_SAM),
    ),
  ).toEqual([]);

  opens.length = 0;
  meTokens.length = 0;
  await act(() => router.navigate({ href: "/?person=priya" }));
  await waitOpen(opens, "priya", wsDoc("priya"), tick);
  expect([
    router.state.location.href,
    usePerson.getState().person?.userId,
  ]).toEqual(["/", "priya"]);
  expect(meTokens).toContain("tok-priya");
  expect(meTokens).not.toContain("tok-dana");
  expect(
    opens.filter(
      (o) =>
        (o.userId === "priya" && o.docId === DOC_DANA) ||
        (o.userId === "dana" && o.docId === wsDoc("priya")),
    ),
  ).toEqual([]);
}, 15_000);

test("a pending script must not open or poll before its person commits", async () => {
  const { environment, opens, tick } = recordingEnvironment(
    window.sessionStorage,
  );
  bindGuard(environment.guard);
  const polls: [string | null, string][] = [];
  const wrongPerson: (string | null)[] = [];
  const describe = spyOn(globalThis, "fetch").mockImplementation(
    tokenCheckedFetch().fetch,
  );
  const described = () =>
    describe.mock.calls.flatMap(([input, init]) => {
      if (!String(input).endsWith("/api/docs/describe")) return [];
      const docId: unknown = JSON.parse(String(init?.body)).docId;
      return docId === DOC_SAM
        ? [[new Headers(init?.headers).get("Authorization"), docId]]
        : [];
    });
  try {
    const { router, usePerson } = await mountRouter("/", {
      tabStorage: window.sessionStorage,
      fetchOpts: {
        onDescribe(token, docId) {
          if (docId === DOC_SAM && token !== "tok-sam") wrongPerson.push(token);
        },
        poll(token, docId) {
          polls.push([token, docId]);
          return Response.json({
            asked: 0,
            count: 0,
            names: [],
            endsAt: null,
            placement: null,
          });
        },
      },
    });
    await renderApp(environment, router);
    await waitOpen(opens, "dana", wsDoc("dana"), tick);
    // A slow route publishes the destination's match before onBeforeRouteMount.
    const gate = Promise.withResolvers<void>();
    const route = router.routesById["/s/$docId"];
    if (!route) throw new Error("missing document route");
    route.update({ loader: () => gate.promise });
    let navigation!: Promise<void>;
    try {
      await act(async () => {
        navigation = router.navigate({ href: `/s/${DOC_SAM}?person=sam` });
        await until(
          () => router.state.matches.at(-1)?.status === "pending",
          tick,
        );
      });
      await act(tick);
      expect(usePerson.getState().person?.userId).toBe("dana");
      expect(described()).toEqual([]);
      expect(environment.shellState.get().docId).toBeNull();
      expect(opens.filter((o) => o.docId === DOC_SAM)).toEqual([]);
      expect(polls).toEqual([]);
    } finally {
      await act(async () => {
        gate.resolve();
        await navigation;
      });
    }
    await waitOpen(opens, "sam", DOC_SAM, tick);
    await act(() =>
      until(() => polls.length > 0 && described().length > 0, tick),
    );
    expect(environment.shellState.get().docId).toBe(DOC_SAM);
    expect(polls).toEqual([["tok-sam", DOC_SAM]]);
    expect(described()).toEqual([["Bearer tok-sam", DOC_SAM]]);
    expect(wrongPerson).toEqual([]);
  } finally {
    describe.mockRestore();
  }
});

test("a late writers poll cannot pair Sam's script with Dana's Library or a replacement session", async () => {
  const { environment, opens, tick } = recordingEnvironment();
  bindGuard(environment.guard);
  const polls: [string | null, string][] = [];
  const { router, usePerson } = await mountRouter(`/s/${DOC_SAM}?person=sam`, {
    fetchOpts: {
      poll(token, docId) {
        polls.push([token, docId]);
        if (token !== "tok-sam" || docId !== DOC_SAM)
          return Response.json({ error: "forbidden" }, { status: 403 });
        return Response.json({
          asked: 1,
          count: 1,
          names: ["Sam"],
          endsAt: null,
          placement: "own_scenes",
        });
      },
    },
  });
  await renderApp(environment, router);
  await waitOpen(opens, "sam", DOC_SAM, tick);
  const sam = environment.personServices.get()!;
  expect((await sam.api.runningWriters(DOC_SAM)).count).toBe(1);
  await act(() => router.navigate({ href: "/?w=medium&person=dana" }));
  const dana = environment.personServices.get()!;
  expect([dana.userId, environment.shellState.get().docId]).toEqual([
    "dana",
    null,
  ]);
  polls.length = 0;
  // The old observer and the new observer can both hold the previous route's document.
  expect((await sam.api.runningWriters(DOC_SAM)).count).toBe(0);
  expect((await dana.api.runningWriters(DOC_SAM)).count).toBe(0);
  // The previous service must never look up a role with the next person's credentials.
  expect(await sam.api.role("late-sam-document")).toBeNull();
  expect(await dana.api.role(DOC_DANA)).toBe("edit");
  expect(polls).toEqual([]);
  await act(() => router.navigate({ href: `/s/${DOC_DANA}` }));
  // A refusal for the actual document still reaches the caller.
  await expect(dana.api.runningWriters(DOC_DANA)).rejects.toThrow(
    "answered 403",
  );
  expect(polls.at(-1)).toEqual(["tok-dana", DOC_DANA]);
  await act(() => usePerson.getState().setPerson({ ...DANA, token: "new" }));
  expect(environment.personServices.get()).not.toBe(dana);
  polls.length = 0;
  expect((await dana.api.runningWriters(DOC_DANA)).count).toBe(0);
  expect(polls).toEqual([]);
});

test("outgoing screen api.me() keeps outgoing token while staged, and superseding a post-redirect load with a non-/choose route never commits staged person", async () => {
  const { environment, opens, tick } = recordingEnvironment();
  bindGuard(environment.guard);
  const priyaMeStarted = Promise.withResolvers<void>();
  const priyaMeGate = Promise.withResolvers<void>();
  const { api, buildIds, meTokens, router, usePerson } = await mountRouter(
    "/",
    {
      fetchOpts: {
        seedingUser: "dana",
        gateMe: async (token) => {
          if (token === "tok-priya") {
            priyaMeStarted.resolve();
            await priyaMeGate.promise;
          }
        },
      },
    },
  );
  const { queryClient } = await renderApp(environment, router);
  await waitOpen(opens, "dana", wsDoc("dana"), tick);

  meTokens.length = 0;
  buildIds.length = 0;
  let supersededNav!: Promise<void>;
  await act(async () => {
    supersededNav = router
      .navigate({ href: "/p/proj-1/board?person=priya" })
      .catch(() => {});
    await priyaMeStarted.promise;
  });

  await act(() => queryClient.refetchQueries({ queryKey: ["me", "dana"] }));
  expect(queryClient.getQueryState(["me", "dana"])?.status).toBe("success");
  expect(meTokens).toEqual(["tok-priya", "tok-dana"]);
  expect(await api.me({ token: null })).toEqual({
    ok: false,
    reason: "unauthenticated",
  });
  expect(meTokens).toEqual(["tok-priya", "tok-dana"]);

  await act(async () => {
    await router.navigate({ href: `/s/${DOC_DANA}` });
    priyaMeGate.resolve();
    await supersededNav;
  });
  expect([
    router.state.location.pathname,
    usePerson.getState().person?.userId,
  ]).toEqual([`/s/${DOC_DANA}`, "dana"]);
  expect(buildIds).toContain("build-42");
});

test("same-route, aborted, unauthenticated and child-redirect ?person= transitions obey atomic staging", async () => {
  const signInGate = Promise.withResolvers<void>();
  let blockSignIn = false;
  const first = await mountRouter(`/s/${DOC_SAM}`, {
    fetchOpts: {
      gateSignIn: async () => {
        if (blockSignIn) await signInGate.promise;
      },
    },
  });
  await first.router.navigate({ href: `/s/${DOC_SAM}?person=sam` });
  expect([
    first.router.state.location.href,
    first.usePerson.getState().person?.userId,
  ]).toEqual([`/s/${DOC_SAM}`, "sam"]);

  blockSignIn = true;
  const abortedNav = first.router
    .navigate({ href: `/s/${DOC_DANA}?person=priya` })
    .catch(() => {});
  await first.router.navigate({ href: "/choose" });
  signInGate.resolve();
  await abortedNav;
  expect([
    first.router.state.location.pathname,
    first.usePerson.getState().person?.userId,
  ]).toEqual(["/choose", "sam"]);

  // Unauthenticated `api.me()` mock on `/?person=sam` redirects to `/choose` without committing `sam`.
  const seenMeTokens: (string | null | undefined)[] = [];
  const seenUsers: (string | null)[] = [];
  const second = await mountRouter("/?person=sam", {
    person: null,
    onPersonChange: (userId) => seenUsers.push(userId),
    api: fakeApi({
      choices: async () => ROSTER,
      signIn: async (userId) => ({
        ok: true,
        person: { token: `tok-${userId}`, userId, name: "Sam Okafor" },
      }),
      me: async (opts) => {
        seenMeTokens.push(opts?.token);
        return { ok: false, reason: "unauthenticated" };
      },
    }),
  });
  expect(seenMeTokens).toEqual(["tok-sam"]);
  expect(second.router.state.location.href).toBe("/choose?next=%2F");
  expect(second.usePerson.getState().person).toBeNull();
  expect(seenUsers).not.toContain("sam");

  await second.router.navigate({ href: "/preferences?person=sam" });
  expect([
    second.router.state.location.pathname,
    second.usePerson.getState().person?.userId,
  ]).toEqual(["/preferences/writing", "sam"]);
  second.unsub?.();
});

test("AppShell publishes --demobar-active-h on its grid container for PrompterMode without touching html style or showcase.store", async () => {
  const environment = testEnvironment();
  bindGuard(environment.guard);
  const { router } = await mountRouter(`/s/${DOC_SAM}/prompter`, {
    person: { token: "tok-ana", userId: "ana", name: "Ana Costa" },
    api: fakeApi({
      demo: async () => ({ demo: true, seedId: "seed-1", control: null }),
    }),
  });
  const { container, root } = await renderApp(environment, router);
  await act(() =>
    until(
      () => container.querySelector("[data-tour='prompter:window']") !== null,
    ),
  );
  expect(document.documentElement.getAttribute("style")).toBeNull();
  expect(demobarActiveH(container)).toBe("0px");
  const win = container.querySelector<HTMLElement>(
    "[data-tour='prompter:window']",
  )!;
  expect([win.style.marginTop, win.style.height]).toEqual([
    "var(--demobar-active-h, 0px)",
    "calc(100dvh - var(--demobar-active-h, 0px))",
  ]);
  act(() => {
    const epoch = showcaseActions.bumpEpoch();
    showcaseActions.enterChapter(7, "broadcast.prompter", epoch);
  });
  expect(demobarActiveH(container)).toBe("var(--demobar-h)");
  expect(document.documentElement.getAttribute("style")).toBeNull();
  await act(() =>
    router.navigate({ href: `/s/${DOC_SAM}/prompter?panels=closed` }),
  );
  expect(demobarActiveH(container)).toBe("0px");
  act(() => root.unmount());
  mountedRoots.pop();
});
test("a pending Send route keeps the committed script", async () => {
  const { environment, opens, tick } = recordingEnvironment();
  bindGuard(environment.guard);
  const { router } = await mountRouter(`/s/${DOC_DANA}`);
  await renderApp(environment, router);
  await waitOpen(opens, "dana", DOC_DANA, tick);
  const route = router.routesById["/s/$docId/send/$form"];
  if (!route) throw new Error("missing send route");
  const gate = Promise.withResolvers<void>();
  route.update({ loader: () => gate.promise });
  let navigation!: Promise<void>;
  try {
    await act(async () => {
      navigation = router.navigate({ href: `/s/${DOC_DANA}/send/export` });
      await until(
        () => router.state.matches.at(-1)?.status === "pending",
        tick,
      );
    });
    expect(environment.shellState.get().docId).toBe(DOC_DANA);
  } finally {
    await act(async () => {
      const back = router.navigate({ href: `/s/${DOC_DANA}` });
      gate.resolve();
      await Promise.all([navigation, back]);
    });
  }
  expect(environment.shellState.get().docId).toBe(DOC_DANA);
});
