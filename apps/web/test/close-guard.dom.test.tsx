import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import { scriptBody } from "@manent/crdt";
import {
  STORE_RETRY_MS,
  StoreError,
  createMemoryStore,
  soloLeader,
} from "@manent/sync-client";
import type { LocalStore } from "@manent/sync-client";
import { createMemoryNetwork } from "@manent/sync-client/testing";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { TimingProvider, loadUiLocale, resolveWordDomain } from "@manent/ui";
import { createFormatters, resolveLocale } from "@manent/i18n";
import { act } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import type { Navigation } from "../src/handlers/index.ts";
import type { Where } from "../src/platform.ts";
import { CloseBlocker } from "../src/router.tsx";
import { sendPath } from "../src/screens/send/form-ids.ts";
import {
  EnvironmentProvider,
  ServicesProvider,
} from "../src/services/context.tsx";
import { INITIAL_SHELL_STATE } from "../src/services/ports.ts";
import type { PersonServices } from "../src/services/ports.ts";
import { createPersonSync } from "../src/services/sync/create-sync.ts";
import type { PersonSync } from "../src/services/sync/create-sync.ts";
import { closeDialog } from "../src/services/sync/close-dialog.ts";
import { tabLocalSave } from "../src/services/sync/close-guard.ts";
import { CloseQuestion } from "../src/services/sync/close-question.tsx";
import { createDeviceMemory } from "../src/services/sync/device-memory.ts";
import { chooseUrl } from "../src/session.ts";
import { createShellDom } from "../src/shell/regions.tsx";
import { B1, action } from "./review.fixtures.ts";
import {
  MemoryStorage,
  V1,
  createClock,
  fixedRandom,
  testEnvironment,
  testServices,
} from "./services.fixtures.ts";
import { until } from "./sync.fixtures.ts";

withDom();

let mounted: Root | null = null;
afterEach(() => {
  act(() => mounted?.unmount());
  mounted = null;
  document.body.replaceChildren();
});

const FIREFOX: Where = {
  platform: "mac",
  shell: "web",
  browser: "Firefox",
  system: "macOS",
};

/** `store`, refusing every change while `refusing.now` is true. */
function refusing(
  store: LocalStore,
  refusal: { now: boolean; hold?: Promise<void> },
): LocalStore {
  return new Proxy(store, {
    get(target, key) {
      if (key === "append")
        return async (
          docId: string,
          entry: Parameters<LocalStore["append"]>[1],
        ) => {
          if (refusal.hold) await refusal.hold;
          if (refusal.now) throw new StoreError("quota");
          return target.append(docId, entry);
        };
      const value: unknown = Reflect.get(target, key);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

/** You's services from `startAt`, on a device whose store refuses changes while `refusing.now`, over `router`. */
function youOn(options: {
  startAt: number;
  router: Navigation;
  where?: Where;
}) {
  const clock = createClock(options.startAt);
  const storage = new MemoryStorage();
  const refusal = { now: false, hold: undefined as Promise<void> | undefined };
  let started: Promise<PersonSync> | null = null;
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    storage,
    dom: createShellDom(document),
    ...(options.where === undefined ? {} : { where: options.where }),
    startSync(person, deviceId) {
      started = createPersonSync({
        person,
        baseUrl: "http://manent.test",
        deviceId,
        build: "test",
        versions: V1,
        minServer: V1,
        ports: {
          transport: createMemoryNetwork({ random: () => 0 }).transport(null),
          store: refusing(createMemoryStore(person.userId), refusal),
          leader: soloLeader(deviceId),
          clock: { now: clock.now, schedule: clock.schedule },
          random: fixedRandom(),
          frames: { request: (fn) => clock.schedule(fn, 16) },
        },
        memory: createDeviceMemory({ local: storage, session: null }),
        onlineEvents: null,
        visible: () => true,
        now: clock.now,
      });
      return started;
    },
  });
  const services = testServices({
    userId: "you",
    environment,
    router: options.router,
  });
  return {
    clock,
    environment,
    services,
    refusal,
    /** One change of the person's to the script. */
    async change(docId: string): Promise<void> {
      await until(() => started !== null);
      const sync = await started;
      const handle = await sync?.client.open(docId);
      if (handle === undefined) throw new RangeError("no sync started");
      scriptBody(handle.doc()).write((writer) =>
        writer.insertBlocks(null, [action(B1, "Rain.")]),
      );
    },
  };
}

const screen = (name: string) => () => <h1>{name}</h1>;

/** A router over the Library, a script, its Send screen and the chooser; the script's route asks before it is left. */
function appRouter() {
  const rootRoute = createRootRoute({ component: () => <Outlet /> });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/",
        component: screen("Library"),
      }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/s/$docId",
        component: () => (
          <>
            <h1>Script</h1>
            <CloseBlocker />
            <CloseQuestion />
          </>
        ),
      }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/s/$docId/send/$form",
        component: screen("Send"),
      }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/choose",
        component: screen("Choose who you are"),
      }),
    ]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  const navigation: Navigation = {
    navigate(href) {
      void router.navigate({ href });
    },
    here: () => ({
      routeId: router.state.matches.at(-1)?.routeId ?? null,
      href: router.state.location.href,
      search: router.state.location.search,
    }),
  };
  return { router, navigation };
}

async function mount(
  router: ReturnType<typeof appRouter>["router"],
  you: ReturnType<typeof youOn>,
): Promise<void> {
  await router.load();
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);
  await act(async () =>
    mounted?.render(
      <EnvironmentProvider environment={you.environment}>
        <ServicesProvider services={you.services}>
          {/* the shell gives every surface its timing */}
          <TimingProvider
            timing={{ now: you.clock.now, schedule: you.clock.schedule }}
          >
            <RouterProvider router={router} />
          </TimingProvider>
        </ServicesProvider>
      </EnvironmentProvider>,
    ),
  );
}

/** Starts a navigation and never waits for it: a blocker may hold it for good. */
async function go(
  router: ReturnType<typeof appRouter>["router"],
  href: string,
): Promise<void> {
  await act(async () => {
    void router.navigate({ href });
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

const dialog = (): Element | null =>
  document.querySelector("[role='alertdialog']");

async function press(name: string): Promise<void> {
  const button = [...(dialog()?.querySelectorAll("button") ?? [])].find(
    (b) => b.textContent === name,
  );
  if (button === undefined) throw new RangeError(`no button ${name}`);
  await act(async () => {
    button.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

const at = (router: ReturnType<typeof appRouter>["router"]): string =>
  router.state.location.pathname;

/** The question shown now: its title, body, focused button and buttons, or null. */
function question(): {
  title: string | null;
  body: string | null;
  focused: string | null;
  buttons: (string | null)[];
} | null {
  const shown = dialog();
  if (shown === null) return null;
  return {
    title: shown.querySelector("h2")?.textContent ?? null,
    body: shown.querySelector("p")?.textContent ?? null,
    focused: document.activeElement?.textContent ?? null,
    buttons: [...shown.querySelectorAll("button")].map((b) => b.textContent),
  };
}

test("closing a script waits for the write and follows a refusal through retry", async () => {
  const { navigation } = appRouter();
  const you = youOn({ startAt: 1000, router: navigation });
  const { services, refusal } = you;
  const { documents, closing } = services;
  const held = Promise.withResolvers<void>();
  try {
    const { docId } = await services.library.createProject("you", "film");
    documents.open(docId);
    await until(() => closing.localSave.get() === "ok");
    refusal.hold = held.promise;
    await you.change(docId);
    expect(closing.localSave.get()).toBe("saving");
    documents.close(docId);
    expect(closing.localSave.get()).toBe("saving");
    refusal.now = true;
    held.resolve();
    await until(() => closing.localSave.get() === "failing");
    refusal.now = false;
    you.clock.advance(STORE_RETRY_MS);
    await until(() => closing.localSave.get() === "ok");
    expect(closing.guard.failing()).toBeNull();
  } finally {
    held.resolve();
    services.dispose();
  }
});

test("the tab follows both people's writes across a service switch", async () => {
  const { navigation } = appRouter();
  const you = youOn({ startAt: 1000, router: navigation });
  const next = youOn({ startAt: 2000, router: navigation });
  const people = you.environment.personServices;
  const tab = tabLocalSave(people);
  const { services, refusal } = you;
  const { documents, closing } = services;
  people.set(services);
  const { docId } = await services.library.createProject("you", "film");
  documents.open(docId);
  await until(() => closing.localSave.get() === "ok");
  const other = await next.services.library.createProject("you", "film");
  next.services.documents.open(other.docId);
  await until(() => next.services.closing.localSave.get() === "ok");
  const held = Promise.withResolvers<void>();
  refusal.hold = held.promise;
  await you.change(docId);
  people.set(null);
  services.dispose();
  expect(closing.localSave.get()).toBe("saving");
  expect(tab.get()).toBe("saving");
  people.set(next.services);
  expect(tab.get()).toBe("saving");
  const second = Promise.withResolvers<void>();
  next.refusal.hold = second.promise;
  await next.change(other.docId);
  held.resolve();
  await until(() => closing.localSave.get() === "ok");
  expect(tab.get()).toBe("saving");
  second.resolve();
  await until(() => tab.get() === "ok");
  next.services.dispose();
});

test("a write refused after disposal keeps the outgoing script until the retry succeeds", async () => {
  const { navigation } = appRouter();
  const you = youOn({ startAt: 1000, router: navigation });
  const { services, refusal, environment } = you;
  environment.personServices.set(services);
  const tab = tabLocalSave(environment.personServices);
  const { docId } = await services.library.createProject("you", "film");
  services.documents.open(docId);
  await until(() => tab.get() === "ok");
  const held = Promise.withResolvers<void>();
  refusal.hold = held.promise;
  await you.change(docId);
  environment.personServices.set(null);
  services.dispose();
  refusal.now = true;
  held.resolve();
  await until(() => tab.get() !== "saving");
  expect(tab.get()).toBe("failing");
  const warning = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(warning);
  expect(warning.defaultPrevented).toBe(true);
  refusal.now = false;
  you.clock.advance(STORE_RETRY_MS);
  await until(() => tab.get() === "ok");
  const after = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(after);
  expect(after.defaultPrevented).toBe(false);
});

test("a person switch waits for local writes and offers recovery if one is refused", async () => {
  const { router, navigation } = appRouter();
  const you = youOn({ startAt: 1000, router: navigation });
  const { services, refusal } = you;
  const held = Promise.withResolvers<void>();
  try {
    const { docId } = await services.library.createProject("you", "film");
    await mount(router, you);
    const script = `/s/${docId}`;
    await go(router, script);
    services.documents.open(docId);
    await until(() => services.closing.localSave.get() === "ok");
    refusal.hold = held.promise;
    await you.change(docId);
    await go(router, chooseUrl(script));
    expect(at(router)).toBe(script);
    refusal.now = true;
    held.resolve();
    await act(() => until(() => question() !== null));
    expect(question()?.title).toBe("Export a copy before closing?");
    await press("Cancel");
    expect(at(router)).toBe(script);
    expect(services.closing.localSave.get()).toBe("failing");
    await go(router, chooseUrl(script));
    await press("Close without exporting");
    expect(at(router)).toBe("/choose");
    services.documents.close(docId);
    expect(services.closing.localSave.get()).toBe("ok");
  } finally {
    held.resolve();
    services.dispose();
  }
});

test("a stalled write declines the switch without waiting for the network", async () => {
  const { navigation } = appRouter();
  const you = youOn({ startAt: 1000, router: navigation });
  const { services, refusal } = you;
  const held = Promise.withResolvers<void>();
  try {
    const { docId } = await services.library.createProject("you", "film");
    services.documents.open(docId);
    await until(() => services.closing.localSave.get() === "ok");
    refusal.hold = held.promise;
    await you.change(docId);
    const decision = services.closing.guard.ask();
    you.clock.advance(STORE_RETRY_MS);
    expect(await decision).toBe("stay");
    const retry = services.closing.guard.ask();
    held.resolve();
    expect(await retry).toBe("leave");
  } finally {
    held.resolve();
    services.dispose();
  }
});

test("the reload decision includes the local writes of every open script even while offline", async () => {
  const { navigation } = appRouter();
  const you = youOn({ startAt: 1000, router: navigation });
  const { services } = you;
  const { documents, closing } = services;
  try {
    const first = await services.library.createProject("you", "film");
    you.clock.advance(1); // the test device draws the same UUID bytes at each time
    const second = await services.library.createProject("you", "film");
    expect(second.docId).not.toBe(first.docId);
    expect(closing.localSave.get()).toBe("ok");
    const one = documents.open(first.docId);
    expect(closing.localSave.get()).toBe("saving");
    await until(() => one.status.get().device === "ok");
    expect(closing.localSave.get()).toBe("ok");
    const two = documents.open(second.docId);
    expect(closing.localSave.get()).toBe("saving");
    await until(() => two.status.get().device === "ok");
    const changes: string[] = [];
    const stop = closing.localSave.subscribe((state) => changes.push(state));
    you.refusal.now = true;
    await you.change(second.docId);
    await until(() => two.status.get().device === "failing");
    expect(changes).toEqual(["saving", "failing"]);
    documents.close(first.docId);
    expect(closing.localSave.get()).toBe("failing");
    you.refusal.now = false;
    you.clock.advance(STORE_RETRY_MS);
    await until(() => two.status.get().device === "ok");
    expect(closing.localSave.get()).toBe("ok");
    stop();
    documents.close(second.docId);
    expect(closing.localSave.get()).toBe("ok");
  } finally {
    services.dispose();
  }
});

test("leaving a script the device cannot save asks first, and the browser asks when the tab closes", async () => {
  const { router, navigation } = appRouter();
  const you = youOn({
    startAt: new Date(2026, 10, 17, 14, 9, 30).getTime(),
    router: navigation,
  });
  const { services } = you;
  const { docId } = await services.library.createProject("you", "film");
  await mount(router, you);
  await go(router, `/s/${docId}`);
  services.documents.open(docId);
  you.environment.shellState.set({
    ...INITIAL_SHELL_STATE,
    screen: "document",
    docId,
  });
  you.clock.advance(30_000);
  you.refusal.now = true;
  await you.change(docId);
  await act(() => until(() => services.closing.guard.failing() !== null));

  await go(router, "/");
  await act(() => until(() => question() !== null));
  expect(question()).toEqual({
    title: "Export a copy before closing?",
    body: "Manent can't save on this device, so changes since 14:10 are only in this window.",
    focused: "Cancel",
    buttons: ["Cancel", "Close without exporting", "Export a copy"],
  });
  await press("Cancel");
  expect([at(router), question()]).toEqual([`/s/${docId}`, null]);

  // Export a copy goes to this script's own Send screen, which is never asked about
  await go(router, "/");
  await press("Export a copy");
  expect([at(router), question()]).toEqual([sendPath(docId, "export"), null]);

  await go(router, `/s/${docId}`);
  await go(router, chooseUrl(`/s/${docId}`));
  expect(question()?.title).toBe("Export a copy before closing?");
  await press("Close without exporting");
  expect([at(router), question()]).toEqual(["/choose", null]);

  await go(router, `/s/${docId}`);
  const closing = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(closing);
  expect(closing.defaultPrevented).toBe(true);

  you.refusal.now = false;
  await act(async () => you.clock.advance(STORE_RETRY_MS));
  await act(() => until(() => services.closing.guard.failing() === null));
  await go(router, "/");
  const closingAgain = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(closingAgain);
  expect([at(router), question(), closingAgain.defaultPrevented]).toEqual([
    "/",
    null,
    false,
  ]);
  services.dispose();
});

/** The times the page asked the browser to keep its data, for You making two changes in `where`. */
async function persistenceAsked(where: Where | undefined): Promise<number> {
  let asked = 0;
  Object.defineProperty(navigator, "storage", {
    configurable: true,
    value: {
      persisted: async () => false,
      persist: async () => {
        asked += 1;
        return true;
      },
    },
  });
  const { navigation } = appRouter();
  const you = youOn({ startAt: 0, router: navigation, where });
  const services: PersonServices = you.services;
  const { docId } = await services.library.createProject("you", "film");
  services.documents.open(docId);
  await you.change(docId);
  await you.change(docId);
  for (let i = 0; i < 50; i++) await new Promise((r) => setTimeout(r, 0));
  const message = services.messages.current();
  services.dispose();
  expect(message).toBeNull();
  return asked;
}

test("persistent storage is asked for once, quietly, and never in Firefox", async () => {
  expect({
    chrome: await persistenceAsked(undefined),
    firefox: await persistenceAsked(FIREFOX),
  }).toEqual({ chrome: 1, firefox: 0 });
});

test("closeDialog renders active locale words and localised time instead of English fallback", async () => {
  const catalog = await loadUiLocale("fa");
  const faClose = resolveWordDomain(catalog, "close");
  const formatters = createFormatters(
    resolveLocale("fa", ["fa-IR"]),
    "persian",
  );
  const since = new Date(2026, 10, 17, 14, 10, 0).getTime();
  const dialogProps = closeDialog(since, { catalog, formatters });
  expect({
    title: dialogProps.title,
    body: dialogProps.body,
    action: dialogProps.action,
    alternative: dialogProps.alternative?.label,
  }).toEqual({
    title: faClose.title,
    body: faClose.body(formatters.formatTime(since)),
    action: faClose.exportCopy,
    alternative: faClose.closeWithout,
  });
});
