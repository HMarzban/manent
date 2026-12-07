import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import { EMPTY_CORE_OVERLAY } from "@manent/i18n";
import type { LocaleId } from "@manent/i18n";
import type { SignInChoice } from "@manent/sync-protocol";
import type { LoadedLocaleBundle } from "@manent/ui";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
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
import type { Api } from "../src/api.ts";
import {
  LOCALE_KEY,
  LOCALE_PENDING_KEY,
  readBootWrites,
} from "../src/boot/boot-cache.ts";
import { createWebI18nRuntime } from "../src/boot/i18n-runtime.ts";
import { resetBrowserInstallStore } from "../src/pwa/install.ts";
import { ChooseScreen } from "../src/screens/choose.tsx";
import { ReaderChooser } from "../src/screens/reader/reader-chooser.tsx";
import { EnvironmentProvider } from "../src/services/context.tsx";
import {
  MemoryStorage,
  fakeApi,
  testEnvironment,
} from "./services.fixtures.ts";
import { until } from "./sync.fixtures.ts";

withDom();

let mounted: Root | null = null;
afterEach(() => {
  act(() => mounted?.unmount());
  mounted = null;
  resetBrowserInstallStore();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("lang");
  document.documentElement.removeAttribute("dir");
  document.body.replaceChildren();
});

const ROSTER: readonly SignInChoice[] = [
  {
    userId: "dana",
    name: "Dana Reyes",
    title: "Showrunner, workspace owner",
    registered: true,
  },
  {
    userId: "priya",
    name: "Priya Nair",
    title: "Script coordinator, editor with production permissions",
    registered: true,
  },
];

async function renderChooseWithI18n(options: {
  api: Api;
  storage?: Storage;
  tabStorage?: Storage;
  loadLocale?: (locale: LocaleId) => Promise<LoadedLocaleBundle>;
}) {
  const storage = options.storage ?? new MemoryStorage();
  const tabStorage = options.tabStorage ?? new MemoryStorage();
  const switched: LocaleId[] = [];
  const i18n = createWebI18nRuntime({
    languages: () => ["en-GB"],
    root: document.documentElement,
    tabStorage,
    deviceStorage: storage,
    loadLocale:
      options.loadLocale ??
      (async (locale: LocaleId) => {
        switched.push(locale);
        return { ok: true, locale, core: EMPTY_CORE_OVERLAY, ui: {} };
      }),
  });
  i18n.preloadInitial();
  const environment = testEnvironment({ storage, tabStorage, i18n });

  const rootRoute = createRootRoute();
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/choose",
        component: () => (
          <ChooseScreen
            api={options.api}
            person={null}
            setPerson={() => {}}
            next="/"
            compact={false}
          />
        ),
      }),
    ]),
    history: createMemoryHistory({ initialEntries: ["/choose"] }),
  });
  await router.load();
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  await act(async () => {
    mounted?.render(
      <EnvironmentProvider environment={environment}>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </EnvironmentProvider>,
    );
  });
  return { container, storage, tabStorage, switched, i18n };
}

test("ChooseScreen renders LanguageToggle as a native select with autonyms and zero buttons before Dana Reyes", async () => {
  const api = fakeApi({
    choices: async () => ROSTER,
  });
  const { container } = await renderChooseWithI18n({ api });
  await act(() =>
    until(() => container.textContent?.includes("Dana Reyes") ?? false),
  );

  const select = container.querySelector<HTMLSelectElement>(
    ".mn-choose-lang select",
  );
  expect(select).not.toBeNull();

  const optionTuples = [...(select?.options ?? [])].map((o) => [
    o.value,
    o.getAttribute("lang"),
    o.textContent,
  ]);
  expect(optionTuples).toEqual([
    ["system", null, "System (now English)"],
    ["en", "en-GB", "English"],
    ["ar", "ar", "العربية"],
    ["fr", "fr", "Français"],
    ["es", "es", "Español"],
    ["fa", "fa-IR", "فارسی"],
  ]);

  // First <button> on the page remains Dana Reyes (preserves showcase-rail.dom.test.tsx:464)
  const buttons = [...container.querySelectorAll("button")];
  expect(buttons.findIndex((b) => b.textContent?.includes("Dana Reyes"))).toBe(
    0,
  );
});

test("ChooseScreen hides LanguageToggle while choices are still loading", async () => {
  const api = fakeApi({
    choices: () => new Promise(() => {}),
  });
  const { container } = await renderChooseWithI18n({ api });
  expect(container.querySelector(".mn-choose-lang")).toBeNull();
});

test("Pre-sign-in LanguageToggle switches root lang/dir, persists locale keys and ThemeToggle never clobbers lang/dir", async () => {
  const api = fakeApi({
    choices: async () => ROSTER,
  });
  const { container, storage, tabStorage, switched } =
    await renderChooseWithI18n({ api });
  await act(() =>
    until(() => container.textContent?.includes("Dana Reyes") ?? false),
  );

  const select = container.querySelector<HTMLSelectElement>(
    ".mn-choose-lang select",
  )!;
  await act(async () => {
    select.value = "ar";
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });

  expect(switched).toEqual(["ar"]);
  expect(document.documentElement.getAttribute("lang")).toBe("ar");
  expect(document.documentElement.getAttribute("dir")).toBe("rtl");
  expect(storage.getItem(LOCALE_KEY)).toBe("ar");
  expect(tabStorage.getItem(LOCALE_PENDING_KEY)).toBe("ar");

  const bootAfterLang = new Map(
    readBootWrites(tabStorage, storage).map(([, name, val]) => [name, val]),
  );
  expect(bootAfterLang.get("lang")).toBe("ar");
  expect(bootAfterLang.get("dir")).toBe("rtl");

  // Toggle theme Dark via PreSignInThemeToggle — must keep lang="ar" and dir="rtl" in manent.boot!
  const darkRadio = container.querySelector<HTMLInputElement>(
    '.mn-choose-theme input[value="dark"]',
  );
  expect(darkRadio).not.toBeNull();
  await act(async () => {
    darkRadio?.click();
  });
  const bootAfterTheme = new Map(
    readBootWrites(tabStorage, storage).map(([, name, val]) => [name, val]),
  );
  expect(bootAfterTheme.get("data-theme")).toBe("dark");
  expect(bootAfterTheme.get("lang")).toBe("ar");
  expect(bootAfterTheme.get("dir")).toBe("rtl");
});

test("Pre-sign-in LanguageToggle never leaves html[dir=rtl] set when chunk load fails offline", async () => {
  const api = fakeApi({
    choices: async () => ROSTER,
  });
  const { container, storage, tabStorage, i18n } = await renderChooseWithI18n({
    api,
    loadLocale: async (locale) => ({
      ok: false,
      locale,
      reason: "unavailable",
      cause: new Error("offline"),
    }),
  });
  await act(() =>
    until(() => container.textContent?.includes("Dana Reyes") ?? false),
  );

  const select = container.querySelector<HTMLSelectElement>(
    ".mn-choose-lang select",
  )!;
  await act(async () => {
    select.value = "ar";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await Promise.resolve();
  });

  expect(document.documentElement.getAttribute("lang")).toBe("en-GB");
  expect(document.documentElement.getAttribute("dir")).toBe("ltr");
  expect(i18n.store.getSnapshot().pendingLocale).toBe("ar");
  expect(storage.getItem(LOCALE_KEY)).toBeNull();
  expect(tabStorage.getItem(LOCALE_PENDING_KEY)).toBeNull();
});

test("ReaderChooser mounts LanguageToggle in its header bar beside optional Cancel", async () => {
  const api = fakeApi({
    choices: async () => ROSTER,
  });
  const environment = testEnvironment();
  const rootRoute = createRootRoute();
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/r/test",
        component: () => (
          <ReaderChooser
            api={api}
            person={null}
            setPerson={() => {}}
            next="/r/test"
            commentTitle="Pilot"
            onCancel={() => {}}
          />
        ),
      }),
    ]),
    history: createMemoryHistory({ initialEntries: ["/r/test"] }),
  });
  await router.load();
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  await act(async () => {
    mounted?.render(
      <EnvironmentProvider environment={environment}>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </EnvironmentProvider>,
    );
  });
  expect(container.querySelector(".mn-choose-lang select")).not.toBeNull();
  expect(container.textContent).toContain("Cancel");
});
