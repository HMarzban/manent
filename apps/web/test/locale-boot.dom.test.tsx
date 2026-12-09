import { withDom } from "@manent/testkit/dom";
import { act, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { afterEach, expect, test } from "bun:test";
import { jsonMap } from "@manent/crdt";
import { EMPTY_CORE_OVERLAY } from "@manent/i18n";
import type { LocaleId } from "@manent/i18n";
import { soloLeader } from "@manent/sync-client";
import {
  createMemoryNetwork,
  createMemoryStoreSpace,
} from "@manent/sync-client/testing";
import { indexDocId } from "@manent/sync-protocol";
import { createValue, useI18n } from "@manent/ui";
import type { BootWrite, LoadedLocaleBundle } from "@manent/ui";
import {
  BOOT_KEY,
  CALENDAR_KEY,
  LOCALE_KEY,
  readBootWrites,
  readDeviceCalendar,
  readDeviceLocale,
  readPendingTabLocale,
  writeBootCache,
  writeDeviceCalendar,
  writeDeviceLocale,
  writePendingTabLocale,
} from "../src/boot/boot-cache.ts";
import {
  clearCompanionTabState,
  readDemoAppearance,
  writeDemoAppearance,
} from "../src/boot/demo-appearance.ts";
import { createWebI18nRuntime } from "../src/boot/i18n-runtime.ts";
import type { WebI18nRuntime } from "../src/boot/i18n-runtime.ts";
import type { OfflineReadinessState } from "../src/boot/offline-warm.ts";
import {
  EnvironmentProvider,
  usePersonServices,
} from "../src/services/context.tsx";
import type { Environment, PersonServices } from "../src/services/ports.ts";
import { createPersonSync } from "../src/services/sync/create-sync.ts";
import { createDeviceMemory } from "../src/services/sync/device-memory.ts";
import type { TabPerson, TabStorage } from "../src/session.ts";
import { bindGuard, createGuard } from "../src/state/guard.ts";
import { createPersonStore } from "../src/state/person.store.ts";
import {
  MemoryStorage,
  V1,
  createClock,
  createNavigation,
  fakeApi,
  fixedRandom,
  testEnvironment,
} from "./services.fixtures.ts";
import { until } from "./sync.fixtures.ts";

withDom();
bindGuard(createGuard({ flavour: "test" }));

const flushMicrotasks = async (turns = 6): Promise<void> => {
  for (let i = 0; i < turns; i += 1) {
    await Promise.resolve();
  }
};

const roots: Root[] = [];
afterEach(() => {
  act(() => {
    for (const root of roots.splice(0)) root.unmount();
  });
  document.body.replaceChildren();
  document.documentElement.removeAttribute("lang");
  document.documentElement.removeAttribute("dir");
  for (const name of document.documentElement.getAttributeNames()) {
    if (name.startsWith("data-"))
      document.documentElement.removeAttribute(name);
  }
});

const render = (node: ReactNode): HTMLElement => {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => root.render(node));
  return host;
};

function I18nProbe(): ReactNode {
  const { locale, dir, preference, pendingLocale } = useI18n();
  return (
    <div data-probe="">
      {`${locale}|${dir}|${preference}|${pendingLocale ?? "none"}`}
    </div>
  );
}

function SignInHarness(props: {
  readonly person: TabPerson;
  readonly demo: boolean;
  readonly tab: TabStorage;
  readonly onServices: (services: PersonServices | null) => void;
}): ReactNode {
  const [deps] = useState(() => {
    const usePerson = createPersonStore(props.tab);
    usePerson.getState().setPerson(props.person);
    return {
      api: fakeApi(),
      usePerson,
      router: createNavigation({ routeId: "/", href: "/", search: {} })
        .navigation,
    };
  });
  const services = usePersonServices({
    person: props.person,
    demo: props.demo,
    api: deps.api,
    usePerson: deps.usePerson,
    router: deps.router,
  });
  props.onServices(services);
  return <I18nProbe />;
}

async function seedPersistedLanguage(
  stores: ReturnType<typeof createMemoryStoreSpace>,
  userId: string,
  language: "ar" | "fr" | "es",
): Promise<void> {
  const clock = createClock(1_700_000_000_000);
  const network = createMemoryNetwork({ random: () => 0 });
  const seedSync = await createPersonSync({
    person: { userId, name: userId, token: null },
    baseUrl: "http://manent.test",
    deviceId: "seed-device",
    build: "test",
    versions: V1,
    minServer: V1,
    ports: {
      transport: network.transport(userId),
      store: stores.store(userId),
      leader: soloLeader("seed-device"),
      clock: { now: clock.now, schedule: clock.schedule },
      random: fixedRandom(),
      frames: { request: (fn) => clock.schedule(fn, 16) },
    },
    memory: createDeviceMemory({
      local: new MemoryStorage(),
      session: new MemoryStorage(),
    }),
    onlineEvents: null,
    visible: () => true,
    now: clock.now,
  });
  const handle = await seedSync.client.open(indexDocId("user", userId), {
    create: { kind: "index", home: "user", workspaceId: null },
  });
  jsonMap(handle.doc(), "prefs").set("appearance.language|seed-device", {
    v: language,
    at: 500,
    on: "Studio Mac",
    unset: false,
  });
  await flushMicrotasks(6);
  seedSync.dispose();
}

function buildSyncedEnv(options: {
  readonly tab: MemoryStorage;
  readonly local: MemoryStorage;
  readonly i18n: WebI18nRuntime;
  readonly stores: ReturnType<typeof createMemoryStoreSpace>;
  readonly syncGate?: Promise<void>;
  readonly firstPaintLog?: (readonly BootWrite[])[];
}): Environment {
  const clock = createClock(1_700_000_000_100);
  const network = createMemoryNetwork({ random: () => 0 });
  const random = fixedRandom();
  return testEnvironment({
    tabStorage: options.tab,
    storage: options.local,
    i18n: options.i18n,
    desktop:
      options.firstPaintLog === undefined
        ? null
        : {
            platform: "mac",
            version: "0.0.0",
            channel: "stable",
            dataDir: "/tmp",
            send: () => {},
            firstPaint: (writes) => options.firstPaintLog?.push(writes),
            onMessage: () => () => {},
            openInBrowser: () => {},
            openFiles: () => {},
            storage: () => Promise.resolve(null),
            setConnection: () => Promise.resolve(),
          },
    startSync: async (person, deviceId) => {
      if (options.syncGate !== undefined) await options.syncGate;
      return createPersonSync({
        person,
        baseUrl: "http://manent.test",
        deviceId,
        build: "test",
        versions: V1,
        minServer: V1,
        ports: {
          transport: network.transport(person.userId),
          store: options.stores.store(person.userId),
          leader: soloLeader(deviceId),
          clock: { now: clock.now, schedule: clock.schedule },
          random,
          frames: { request: (fn) => clock.schedule(fn, 16) },
        },
        memory: createDeviceMemory({
          local: options.local,
          session: options.tab,
        }),
        onlineEvents: null,
        visible: () => true,
        now: clock.now,
      });
    },
  });
}

test("English cold boot is synchronous while non-English offline/timeout miss falls back to en-GB without erasing manent.boot and auto-retries on online", async () => {
  const tab = new MemoryStorage();
  const device = new MemoryStorage();

  const enRuntime = createWebI18nRuntime({
    languages: () => ["en-GB"],
    root: document.documentElement,
    tabStorage: tab,
    deviceStorage: device,
  });
  expect(enRuntime.preloadInitial()).toBeUndefined();
  expect([
    document.documentElement.getAttribute("lang"),
    document.documentElement.getAttribute("dir"),
    enRuntime.store.getSnapshot().resolved.id,
  ]).toEqual(["en-GB", "ltr", "en"]);

  writeBootCache(
    tab,
    [
      ["a", "data-theme", "dark"],
      ["a", "lang", "ar"],
      ["a", "dir", "rtl"],
    ],
    device,
  );
  writeDeviceLocale("ar", device);
  document.documentElement.setAttribute("lang", "ar");
  document.documentElement.setAttribute("dir", "rtl");

  let shouldFail = true;
  let updateChecks = 0;
  const loadedCalls: LocaleId[] = [];
  const fakeLoader = async (locale: LocaleId): Promise<LoadedLocaleBundle> => {
    loadedCalls.push(locale);
    if (shouldFail) {
      return {
        ok: false,
        locale,
        reason: "unavailable",
        cause: new Error("offline"),
      };
    }
    return { ok: true, locale, core: EMPTY_CORE_OVERLAY, ui: {} };
  };

  const arRuntime = createWebI18nRuntime({
    languages: () => ["en-GB"],
    root: document.documentElement,
    tabStorage: tab,
    deviceStorage: device,
    timeoutMs: 50,
    loadLocale: fakeLoader,
    onChunkUnavailable: () => {
      updateChecks += 1;
    },
  });

  const preload = arRuntime.preloadInitial();
  expect(preload).toBeInstanceOf(Promise);
  await preload;

  expect([
    document.documentElement.getAttribute("lang"),
    document.documentElement.getAttribute("dir"),
    arRuntime.store.getSnapshot().resolved.id,
    arRuntime.store.getSnapshot().pendingLocale,
    arRuntime.shouldPreserveBootLocale(),
    updateChecks,
  ]).toEqual(["en-GB", "ltr", "en", "ar", true, 1]);
  expect(readBootWrites(tab, device)).toEqual([
    ["a", "data-theme", "dark"],
    ["a", "lang", "ar"],
    ["a", "dir", "rtl"],
  ]);

  const readiness = createValue<OfflineReadinessState>({
    status: "warming",
    cached: 1,
    total: 4,
  });
  const stop = arRuntime.attachLifecycle({
    offlineReadiness: {
      subscribe: readiness.subscribe,
      get: readiness.get,
      warmNow: () => {},
    },
    hasServices: () => false,
  });
  shouldFail = false;
  window.dispatchEvent(new Event("online"));
  await flushMicrotasks();

  expect([
    document.documentElement.getAttribute("lang"),
    document.documentElement.getAttribute("dir"),
    arRuntime.store.getSnapshot().resolved.id,
    arRuntime.store.getSnapshot().pendingLocale,
    loadedCalls,
  ]).toEqual(["ar", "rtl", "ar", null, ["ar", "ar"]]);
  stop();
});

test("offlineReadiness ready retries pendingLocale when window stays online", async () => {
  const tab = new MemoryStorage();
  const device = new MemoryStorage();
  writeDeviceLocale("fr", device);

  let failFirst = true;
  const runtime = createWebI18nRuntime({
    languages: () => ["en-GB"],
    root: document.documentElement,
    tabStorage: tab,
    deviceStorage: device,
    loadLocale: async (locale) => {
      if (failFirst) {
        failFirst = false;
        return {
          ok: false,
          locale,
          reason: "timeout",
          cause: new Error("timeout"),
        };
      }
      return { ok: true, locale, core: EMPTY_CORE_OVERLAY, ui: {} };
    },
  });
  await runtime.preloadInitial();
  expect(runtime.store.getSnapshot().pendingLocale).toBe("fr");

  const readiness = createValue<OfflineReadinessState>({
    status: "warming",
    cached: 1,
    total: 4,
  });
  const stop = runtime.attachLifecycle({
    offlineReadiness: {
      subscribe: readiness.subscribe,
      get: readiness.get,
      warmNow: () => {},
    },
    hasServices: () => false,
  });
  readiness.set({ status: "ready", cached: 4, total: 4 });
  await flushMicrotasks();

  expect([
    runtime.store.getSnapshot().resolved.id,
    runtime.store.getSnapshot().pendingLocale,
    document.documentElement.getAttribute("lang"),
  ]).toEqual(["fr", null, "fr"]);
  stop();
});

test("storage events sync an anonymous / About window live without affecting a signed-in tab", async () => {
  const tab = new MemoryStorage();
  const device = new MemoryStorage();
  let signedIn = false;

  const runtime = createWebI18nRuntime({
    languages: () => ["en-GB"],
    root: document.documentElement,
    tabStorage: tab,
    deviceStorage: device,
    loadLocale: async (locale) => ({
      ok: true,
      locale,
      core: EMPTY_CORE_OVERLAY,
      ui: {},
    }),
  });
  runtime.preloadInitial();
  const stop = runtime.attachLifecycle({ hasServices: () => signedIn });

  writeDeviceLocale("ar", device);
  window.dispatchEvent(new StorageEvent("storage", { key: LOCALE_KEY }));
  await flushMicrotasks();
  expect([
    runtime.store.getSnapshot().resolved.id,
    document.documentElement.getAttribute("dir"),
  ]).toEqual(["ar", "rtl"]);

  signedIn = true;
  writeDeviceLocale("es", device);
  window.dispatchEvent(new StorageEvent("storage", { key: LOCALE_KEY }));
  await flushMicrotasks();
  expect(runtime.store.getSnapshot().resolved.id).toBe("ar");

  stop();
});

test("DemoAppearancePin carries language and clearCompanionTabState clears pending tab locale", () => {
  const tab = new MemoryStorage();
  writeDemoAppearance(tab, { theme: "dark", language: "ar" });
  writePendingTabLocale(tab, "fr");
  expect(readDemoAppearance(tab)).toEqual({ theme: "dark", language: "ar" });
  expect(readPendingTabLocale(tab)).toBe("fr");

  clearCompanionTabState(tab);
  expect([readDemoAppearance(tab), readPendingTabLocale(tab)]).toEqual([
    null,
    null,
  ]);
});

test("LaterMap sign-in hold preserves boot locale until services.ready, then synced own beats pending tab pick", async () => {
  const tab = new MemoryStorage();
  const local = new MemoryStorage();
  const stores = createMemoryStoreSpace();
  await seedPersistedLanguage(stores, "alice", "es");

  writePendingTabLocale(tab, "fr");
  writeBootCache(
    tab,
    [
      ["a", "data-theme", "dark"],
      ["a", "lang", "fr"],
      ["a", "dir", "ltr"],
    ],
    local,
  );

  let releaseSync!: () => void;
  const syncGate = new Promise<void>((resolve) => {
    releaseSync = resolve;
  });
  const firstPaintLog: (readonly BootWrite[])[] = [];
  const i18n = createWebI18nRuntime({
    languages: () => ["en-GB"],
    root: document.documentElement,
    tabStorage: tab,
    deviceStorage: local,
    loadLocale: async (locale) => ({
      ok: true,
      locale,
      core: EMPTY_CORE_OVERLAY,
      ui: {},
    }),
  });
  await i18n.preloadInitial();
  const env = buildSyncedEnv({
    tab,
    local,
    i18n,
    stores,
    syncGate,
    firstPaintLog,
  });

  let latest: PersonServices | null = null;
  const host = render(
    <EnvironmentProvider environment={env}>
      <SignInHarness
        person={{ userId: "alice", name: "Alice", token: null }}
        demo={false}
        tab={tab}
        onServices={(s) => {
          latest = s;
        }}
      />
    </EnvironmentProvider>,
  );

  // Before services.ready settles: locale is HELD on "fr" and manent.boot keeps ["a", "lang", "fr"]
  expect(host.querySelector("[data-probe]")?.textContent).toBe(
    "fr|ltr|fr|none",
  );
  expect(
    readBootWrites(tab, local).some(
      ([, name, value]) => name === "lang" && value === "fr",
    ),
  ).toBe(true);
  expect(firstPaintLog.length).toBeGreaterThan(0);

  await act(async () => {
    releaseSync();
    await latest?.ready;
    await until(() => i18n.store.getSnapshot().resolved.id === "es");
  });

  expect(host.querySelector("[data-probe]")?.textContent).toBe(
    "es|ltr|es|none",
  );
  expect(readPendingTabLocale(tab)).toBeNull();
  expect(readDeviceLocale(local)).toBe("es");
  expect(document.documentElement.getAttribute("lang")).toBe("es");
  expect(BOOT_KEY).toBe("manent.boot");
});

test("LaterMap sign-in adopts manent.locale.pending when synced preference is still default and clears pending", async () => {
  const tab = new MemoryStorage();
  const local = new MemoryStorage();
  const stores = createMemoryStoreSpace();
  writePendingTabLocale(tab, "ar");

  const i18n = createWebI18nRuntime({
    languages: () => ["en-GB"],
    root: document.documentElement,
    tabStorage: tab,
    deviceStorage: local,
    loadLocale: async (locale) => ({
      ok: true,
      locale,
      core: EMPTY_CORE_OVERLAY,
      ui: {},
    }),
  });
  i18n.preloadInitial();
  const env = buildSyncedEnv({ tab, local, i18n, stores });

  let latest: PersonServices | null = null;
  const host = render(
    <EnvironmentProvider environment={env}>
      <SignInHarness
        person={{ userId: "omar", name: "Omar", token: null }}
        demo={false}
        tab={tab}
        onServices={(s) => {
          latest = s;
        }}
      />
    </EnvironmentProvider>,
  );

  await act(async () => {
    await latest?.ready;
    await until(() => i18n.store.getSnapshot().resolved.id === "ar");
  });

  expect(host.querySelector("[data-probe]")?.textContent).toBe(
    "ar|rtl|ar|none",
  );
  expect(readPendingTabLocale(tab)).toBeNull();
  expect(env.personServices.get()?.settings.get("appearance.language")).toBe(
    "ar",
  );
  expect(document.documentElement.getAttribute("dir")).toBe("rtl");
});

test("Calendar preference persists via CALENDAR_KEY, syncs across anonymous storage events, and DemoAppearancePin carries calendar", async () => {
  const tab = new MemoryStorage();
  const device = new MemoryStorage();

  writeDeviceCalendar("persian", device);
  expect(readDeviceCalendar(device)).toBe("persian");

  const runtime = createWebI18nRuntime({
    languages: () => ["en-GB"],
    root: document.documentElement,
    tabStorage: tab,
    deviceStorage: device,
    loadLocale: async (locale) => ({
      ok: true,
      locale,
      core: EMPTY_CORE_OVERLAY,
      ui: {},
    }),
  });
  runtime.preloadInitial();
  expect(runtime.store.getSnapshot().calendarPreference).toBe("persian");
  expect(runtime.store.getSnapshot().calendar).toBe("persian");

  const stop = runtime.attachLifecycle({ hasServices: () => false });
  writeDeviceCalendar("islamic-umalqura", device);
  window.dispatchEvent(new StorageEvent("storage", { key: CALENDAR_KEY }));
  await flushMicrotasks();
  expect(runtime.store.getSnapshot().calendarPreference).toBe(
    "islamic-umalqura",
  );
  expect(runtime.store.getSnapshot().calendar).toBe("islamic-umalqura");

  runtime.setCalendarPreference("auto");
  expect(readDeviceCalendar(device)).toBe("auto");
  expect(runtime.store.getSnapshot().calendar).toBe("gregory");
  stop();

  writeDemoAppearance(tab, {
    theme: "dark",
    language: "fa",
    calendar: "persian",
  });
  expect(readDemoAppearance(tab)).toEqual({
    theme: "dark",
    language: "fa",
    calendar: "persian",
  });
});

test("mid-session offline switch retries pending explicit locale and system preference on online reconnect, and clears on new explicit switch", async () => {
  const tab = new MemoryStorage();
  const device = new MemoryStorage();
  let browserLanguages: readonly string[] = ["fa-IR"];
  let failLocales = new Set<LocaleId>(["fa"]);
  const loadedCalls: LocaleId[] = [];

  const runtime = createWebI18nRuntime({
    languages: () => browserLanguages,
    root: document.documentElement,
    tabStorage: tab,
    deviceStorage: device,
    loadLocale: async (locale) => {
      loadedCalls.push(locale);
      if (failLocales.has(locale)) {
        return {
          ok: false,
          locale,
          reason: "unavailable",
          cause: new Error("offline"),
        };
      }
      return { ok: true, locale, core: EMPTY_CORE_OVERLAY, ui: {} };
    },
  });

  // Start explicitly in English (mid-session mountedOnce = true).
  expect(await runtime.switchLocale("en")).toBe(true);
  expect([
    runtime.store.getSnapshot().preference,
    runtime.store.getSnapshot().resolved.id,
    document.documentElement.getAttribute("lang"),
  ]).toEqual(["en", "en", "en-GB"]);

  const stop = runtime.attachLifecycle({ hasServices: () => false });
  try {
    // 1. Mid-session offline switch to explicit "fa": stays on "en" with pendingLocale "fa".
    expect(await runtime.switchLocale("fa")).toBe(false);
    expect([
      runtime.store.getSnapshot().preference,
      runtime.store.getSnapshot().resolved.id,
      runtime.store.getSnapshot().pendingLocale,
    ]).toEqual(["en", "en", "fa"]);

    // Coming online must retry "fa" (not stale snap.preference "en").
    failLocales = new Set();
    window.dispatchEvent(new Event("online"));
    await flushMicrotasks();
    expect([
      runtime.store.getSnapshot().preference,
      runtime.store.getSnapshot().resolved.id,
      runtime.store.getSnapshot().pendingLocale,
      document.documentElement.getAttribute("lang"),
      document.documentElement.getAttribute("dir"),
      loadedCalls,
    ]).toEqual(["fa", "fa", null, "fa-IR", "rtl", ["fa", "fa"]]);

    // 2. Switch back to explicit "en", then offline switch to "system" (resolving to "fa-IR").
    expect(await runtime.switchLocale("en")).toBe(true);
    failLocales = new Set(["fa"]);
    expect(await runtime.switchLocale("system")).toBe(false);
    expect([
      runtime.store.getSnapshot().preference,
      runtime.store.getSnapshot().resolved.id,
      runtime.store.getSnapshot().pendingLocale,
    ]).toEqual(["en", "en", "fa"]);

    // Online reconnect must retry "system" preference so snap.preference becomes "system" (resolved "fa").
    failLocales = new Set();
    window.dispatchEvent(new Event("online"));
    await flushMicrotasks();
    expect([
      runtime.store.getSnapshot().preference,
      runtime.store.getSnapshot().resolved.id,
      runtime.store.getSnapshot().pendingLocale,
      document.documentElement.getAttribute("lang"),
      document.documentElement.getAttribute("dir"),
    ]).toEqual(["system", "fa", null, "fa-IR", "rtl"]);

    // 3. New explicit switch before reconnect clears pendingPreference and pendingLocale.
    browserLanguages = ["en-GB"];
    expect(await runtime.switchLocale("en")).toBe(true);
    failLocales = new Set(["ar"]);
    expect(await runtime.switchLocale("ar")).toBe(false);
    expect(runtime.store.getSnapshot().pendingLocale).toBe("ar");

    // Explicitly switch to cached "fr" while offline: clears pending "ar".
    expect(await runtime.switchLocale("fr")).toBe(true);
    failLocales = new Set();
    window.dispatchEvent(new Event("online"));
    await flushMicrotasks();
    expect([
      runtime.store.getSnapshot().preference,
      runtime.store.getSnapshot().resolved.id,
      runtime.store.getSnapshot().pendingLocale,
    ]).toEqual(["fr", "fr", null]);
  } finally {
    stop();
  }
});

test("switching from a demo persona to Clean Workspace (you) preserves active tab language instead of reverting to system/EN", async () => {
  const tab = new MemoryStorage();
  const local = new MemoryStorage();
  const stores = createMemoryStoreSpace();
  writeDemoAppearance(tab, { language: "fa" });

  const i18n = createWebI18nRuntime({
    languages: () => ["en-GB"],
    root: document.documentElement,
    tabStorage: tab,
    deviceStorage: local,
    loadLocale: async (locale) => ({
      ok: true,
      locale,
      core: EMPTY_CORE_OVERLAY,
      ui: {},
    }),
  });
  i18n.preloadInitial();
  const env = buildSyncedEnv({ tab, local, i18n, stores });

  let latest: PersonServices | null = null;
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);

  // 1. Start signed in as demo persona Dana in Persian (tab demo pin cleared pending tab locale).
  await act(async () => {
    root.render(
      <EnvironmentProvider environment={env}>
        <SignInHarness
          person={{ token: "tok-dana", userId: "dana", name: "Dana Reyes" }}
          demo
          tab={tab}
          onServices={(s) => {
            latest = s;
          }}
        />
      </EnvironmentProvider>,
    );
  });
  await act(async () => {
    await latest?.ready;
    await until(() => i18n.store.getSnapshot().resolved.id === "fa");
  });
  expect(host.querySelector("[data-probe]")?.textContent).toBe(
    "fa|rtl|fa|none",
  );
  expect(readPendingTabLocale(tab)).toBeNull();

  // 2. Switch to Clean Workspace ("you", demo=false, demo pin cleared by enterCleanWorkspace).
  tab.removeItem("manent.demo.appearance");
  await act(async () => {
    root.render(
      <EnvironmentProvider environment={env}>
        <SignInHarness
          person={{ token: null, userId: "you", name: "You" }}
          demo={false}
          tab={tab}
          onServices={(s) => {
            latest = s;
          }}
        />
      </EnvironmentProvider>,
    );
  });
  await act(async () => {
    await latest?.ready;
    await flushMicrotasks(8);
  });

  expect(host.querySelector("[data-probe]")?.textContent).toBe(
    "fa|rtl|fa|none",
  );
  expect(env.personServices.get()?.settings.get("appearance.language")).toBe(
    "fa",
  );
  expect(document.documentElement.getAttribute("lang")).toBe("fa-IR");
  expect(document.documentElement.getAttribute("dir")).toBe("rtl");

  // 3. Switching to a different fresh non-you account without own/pending still falls back to "system".
  await act(async () => {
    root.render(
      <EnvironmentProvider environment={env}>
        <SignInHarness
          person={{ token: "tok-bob", userId: "bob", name: "Bob" }}
          demo={false}
          tab={tab}
          onServices={(s) => {
            latest = s;
          }}
        />
      </EnvironmentProvider>,
    );
  });
  await act(async () => {
    await latest?.ready;
    await until(() => i18n.store.getSnapshot().resolved.id === "en");
  });
  expect(host.querySelector("[data-probe]")?.textContent).toBe(
    "en|ltr|system|none",
  );
});
