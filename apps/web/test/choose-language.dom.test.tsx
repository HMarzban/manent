import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import { localeDocId } from "@manent/demo";
import { EMPTY_CORE_OVERLAY } from "@manent/i18n";
import type { LocaleId } from "@manent/i18n";
import type { SignInChoice } from "@manent/sync-protocol";
import { loadUiLocale } from "@manent/ui";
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
  writeBootCache,
} from "../src/boot/boot-cache.ts";
import { readDemoAppearance } from "../src/boot/demo-appearance.ts";
import { createWebI18nRuntime } from "../src/boot/i18n-runtime.ts";
import { resetBrowserInstallStore } from "../src/pwa/install.ts";
import { ChooseScreen } from "../src/screens/choose.tsx";
import { ReaderChooser } from "../src/screens/reader/reader-chooser.tsx";
import { EnvironmentProvider } from "../src/services/context.tsx";
import type { TabPerson } from "../src/session.ts";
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
  {
    userId: "you",
    name: "You",
    title: "New person with an empty workspace",
    registered: false,
  },
];

async function renderChooseWithI18n(options: {
  api: Api;
  storage?: Storage;
  tabStorage?: Storage;
  person?: TabPerson | null;
  initialLocale?: LocaleId;
  next?: string;
  desktop?: boolean;
  onPerson?: (person: TabPerson) => void;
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
        const ui = locale === "en" ? {} : await loadUiLocale(locale);
        return { ok: true, locale, core: EMPTY_CORE_OVERLAY, ui };
      }),
  });
  i18n.preloadInitial();
  if (options.initialLocale !== undefined && options.initialLocale !== "en") {
    await i18n.switchLocale(options.initialLocale);
  }
  const baseEnv = testEnvironment({ storage, tabStorage, i18n });
  const environment =
    options.desktop === true
      ? {
          ...baseEnv,
          where: { ...baseEnv.where, shell: "desktop" as const },
        }
      : baseEnv;

  const rootRoute = createRootRoute();
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/",
        component: () => <div data-landed="library" />,
      }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/s/$docId",
        component: () => <div data-landed="document" />,
      }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/choose",
        component: () => (
          <ChooseScreen
            api={options.api}
            person={options.person ?? null}
            setPerson={options.onPerson ?? (() => {})}
            next={options.next ?? "/"}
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
  return { container, storage, tabStorage, switched, i18n, router };
}

test("ChooseScreen renders 2-step LanguageStrip radio pills with native autonyms, 0 KB RTL guard and the local desk before the first persona", async () => {
  const api = fakeApi({
    choices: async () => ROSTER,
  });
  const { container } = await renderChooseWithI18n({ api });
  await act(() =>
    until(() => container.textContent?.includes("Dana Reyes") ?? false),
  );

  // Masthead no longer duplicates a native <select> switcher on full ChooseScreen.
  expect(container.querySelector(".mn-choose-lang select")).toBeNull();

  const labels = [
    ...container.querySelectorAll<HTMLLabelElement>(
      ".mn-choose-lang-strip label.mn-choose-lang-opt",
    ),
  ];
  expect(
    labels.map((label) => {
      const input = label.querySelector<HTMLInputElement>(
        'input[type="radio"]',
      );
      return [
        input?.value,
        label.getAttribute("lang"),
        label.getAttribute("dir"),
        label.getAttribute("data-script"),
        label.textContent,
      ];
    }),
  ).toEqual([
    ["en", "en-GB", "ltr", null, "English"],
    ["ar", "ar", "rtl", "rtl", "العربية"],
    ["fa", "fa-IR", "rtl", "rtl", "فارسی"],
    ["fr", "fr", "ltr", null, "Français"],
    ["es", "es", "ltr", null, "Español"],
  ]);

  expect(container.querySelector("[data-studio-badge]")?.textContent).toBe(
    "Writers' room · 46 projects",
  );

  // With no tour persona the local desk leads directly to the roster.
  const buttons = [...container.querySelectorAll("button")];
  expect(buttons[0]?.classList.contains("mn-choose-clean-cta")).toBe(true);
  expect(buttons.findIndex((b) => b.textContent?.includes("Dana Reyes"))).toBe(
    1,
  );
});

test("ChooseScreen hides LanguageStrip while choices are still loading", async () => {
  const api = fakeApi({
    choices: () => new Promise(() => {}),
  });
  const { container } = await renderChooseWithI18n({ api });
  expect(container.querySelector(".mn-choose-lang-strip")).toBeNull();
});

test("LanguageStrip switches root lang/dir, live RTL folio, studio badge, clean spotlight and desktop pillars without clobbering on ThemeToggle", async () => {
  const api = fakeApi({
    choices: async () => ROSTER,
  });
  const { container, storage, tabStorage, switched } =
    await renderChooseWithI18n({ api, desktop: true });
  await act(() =>
    until(() => container.textContent?.includes("Dana Reyes") ?? false),
  );

  const arRadio = container.querySelector<HTMLInputElement>(
    '.mn-choose-lang-strip input[value="ar"]',
  )!;
  await act(async () => {
    arRadio.click();
    await until(() => document.documentElement.getAttribute("lang") === "ar");
  });

  expect(switched).toEqual(["ar"]);
  expect(document.documentElement.getAttribute("lang")).toBe("ar");
  expect(document.documentElement.getAttribute("dir")).toBe("rtl");
  expect(storage.getItem(LOCALE_KEY)).toBe("ar");
  expect(tabStorage.getItem(LOCALE_PENDING_KEY)).toBe("ar");
  expect(readDemoAppearance(tabStorage)).toEqual({ language: "ar" });

  // Studio badge, RTL miniature sheet and desktop pillars update immediately in Arabic
  expect(container.querySelector("[data-studio-badge]")?.textContent).toBe(
    "\u2068استوديو الخليج\u2069 · 5 مشاريع",
  );
  const sheet = container.querySelector(".mn-choose-sheet");
  expect(sheet?.getAttribute("dir")).toBe("rtl");
  expect(sheet?.getAttribute("lang")).toBe("ar");
  expect(container.querySelector(".mn-choose-folio")?.textContent).toContain(
    "استوديو الخليج",
  );
  expect(container.textContent).toContain("عندما يكون الخادم متصلاً");

  // Hovering Start in a clean workspace renders localized Arabic clean spotlight (never hardcoded English)
  const cleanBtn = [...container.querySelectorAll("button")].find((b) =>
    b.textContent?.includes("مساحة عمل نظيفة"),
  );
  expect(cleanBtn).toBeDefined();
  await act(async () => {
    cleanBtn?.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    cleanBtn?.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
  });
  expect(container.querySelector(".mn-choose-folio")?.textContent).toContain(
    "مكتبك · مساحة عمل نظيفة",
  );
  expect(
    container.querySelector(".mn-choose-folio")?.textContent,
  ).not.toContain("No Demo bar");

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

test("Choosing a persona after picking Arabic sends locale to signIn, pins tab language and strips stale EN ?w=", async () => {
  const signInCalls: Array<{ userId: string; locale?: string }> = [];
  const chosen: TabPerson[] = [];
  const api = fakeApi({
    choices: async () => ROSTER,
    signIn: async (userId, locale) => {
      signInCalls.push({ userId, locale });
      return {
        ok: true,
        person: { token: "tok-dana", userId, name: "Dana Reyes" },
      };
    },
  });
  const { container, tabStorage, router } = await renderChooseWithI18n({
    api,
    next: "/?w=medium&folder=f-1",
    onPerson: (p) => chosen.push(p),
  });
  await act(() =>
    until(() => container.textContent?.includes("Dana Reyes") ?? false),
  );

  const arRadio = container.querySelector<HTMLInputElement>(
    '.mn-choose-lang-strip input[value="ar"]',
  )!;
  await act(async () => {
    arRadio.click();
    await until(() => document.documentElement.getAttribute("lang") === "ar");
  });

  const danaButton = container.querySelector<HTMLButtonElement>(
    "button.mn-choose-card",
  )!;
  await act(async () => {
    danaButton.click();
    await until(() => chosen.length === 1);
  });

  expect(signInCalls).toEqual([{ userId: "dana", locale: "ar" }]);
  expect(readDemoAppearance(tabStorage)).toEqual({ language: "ar" });
  expect(router.state.location.href).toBe("/");
});

test("Switching from Farsi to Spanish on ChooseScreen from an open Farsi Ink doc lands on Spanish Library for both persona click and Back link", async () => {
  const faInkDocId = localeDocId("fa", "fanus-e-anzali", "script");
  const priya: TabPerson = {
    token: "tok-priya-fa",
    userId: "priya",
    name: "Priya Nair",
  };
  const signInCalls: Array<{ userId: string; locale?: string }> = [];
  const chosen: TabPerson[] = [];
  const api = fakeApi({
    choices: async () => ROSTER,
    signIn: async (userId, locale) => {
      signInCalls.push({ userId, locale });
      return {
        ok: true,
        person: {
          token: `tok-${userId}-${locale ?? "en"}`,
          userId,
          name: "Priya Nair",
        },
      };
    },
  });

  // 1. Clicking Priya after switching fa -> es routes to "/" instead of returning to /s/<fa-ink-doc-id>
  {
    const { container, router } = await renderChooseWithI18n({
      api,
      person: priya,
      initialLocale: "fa",
      next: `/s/${faInkDocId}`,
      onPerson: (p) => chosen.push(p),
    });
    await act(() =>
      until(() => container.textContent?.includes("Priya Nair") ?? false),
    );
    const esRadio = container.querySelector<HTMLInputElement>(
      '.mn-choose-lang-strip input[value="es"]',
    )!;
    await act(async () => {
      esRadio.click();
      await until(() => document.documentElement.getAttribute("lang") === "es");
    });
    const priyaBtn = [...container.querySelectorAll("button")].find((b) =>
      b.textContent?.includes("Priya Nair"),
    )!;
    await act(async () => {
      priyaBtn.click();
      await until(() => chosen.length === 1);
    });
    expect(signInCalls).toEqual([{ userId: "priya", locale: "es" }]);
    expect(router.state.location.href).toBe("/");
  }

  // 2. Clicking Back ("Volver") after switching fa -> es ALSO routes to "/" instead of /s/<fa-ink-doc-id>
  act(() => mounted?.unmount());
  mounted = null;
  document.body.replaceChildren();
  {
    const { container, router } = await renderChooseWithI18n({
      api,
      person: priya,
      initialLocale: "fa",
      next: `/s/${faInkDocId}`,
    });
    await act(() =>
      until(() => container.textContent?.includes("Priya Nair") ?? false),
    );
    const esRadio = container.querySelector<HTMLInputElement>(
      '.mn-choose-lang-strip input[value="es"]',
    )!;
    await act(async () => {
      esRadio.click();
      await until(() => document.documentElement.getAttribute("lang") === "es");
    });
    const backLink = container.querySelector<HTMLAnchorElement>("a[href]")!;
    expect(backLink.getAttribute("href")).toBe("/");
    await act(async () => {
      backLink.click();
      await until(() => router.state.location.href === "/");
    });
    expect(router.state.location.href).toBe("/");
  }

  // 3. While Spanish chunk is still loading, Back is disabled and cannot navigate to stale /s/<fa-ink-doc-id>
  act(() => mounted?.unmount());
  mounted = null;
  document.body.replaceChildren();
  {
    const esGate = Promise.withResolvers<LoadedLocaleBundle>();
    const { container, router } = await renderChooseWithI18n({
      api,
      person: priya,
      initialLocale: "fa",
      next: `/s/${faInkDocId}`,
      loadLocale: async (loc) => {
        if (loc === "es") return esGate.promise;
        return {
          ok: true,
          locale: loc,
          core: EMPTY_CORE_OVERLAY,
          ui: loc === "en" ? {} : await loadUiLocale(loc),
        };
      },
    });
    await act(() =>
      until(() => container.textContent?.includes("Priya Nair") ?? false),
    );
    const esRadio = container.querySelector<HTMLInputElement>(
      '.mn-choose-lang-strip input[value="es"]',
    )!;
    await act(async () => {
      esRadio.click();
    });
    const backAnchor =
      container.querySelector<HTMLAnchorElement>(".mn-choose-shell a")!;
    expect(backAnchor.getAttribute("aria-disabled")).toBe("true");
    await act(async () => {
      backAnchor.click();
    });
    expect(router.state.location.pathname).toBe("/choose");

    esGate.resolve({
      ok: true,
      locale: "es",
      core: EMPTY_CORE_OVERLAY,
      ui: await loadUiLocale("es"),
    });
    await act(() =>
      until(() => document.documentElement.getAttribute("lang") === "es"),
    );
    const enabledBack = container.querySelector<HTMLAnchorElement>("a[href]")!;
    expect(enabledBack.getAttribute("aria-disabled")).toBeNull();
    expect(enabledBack.getAttribute("href")).toBe("/");
  }
});

test("Pre-sign-in LanguageStrip never leaves html[dir=rtl] set or writes pin when chunk load fails offline", async () => {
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

  const arRadio = container.querySelector<HTMLInputElement>(
    '.mn-choose-lang-strip input[value="ar"]',
  )!;
  await act(async () => {
    arRadio.click();
    await Promise.resolve();
  });

  expect(document.documentElement.getAttribute("lang")).toBe("en-GB");
  expect(document.documentElement.getAttribute("dir")).toBe("ltr");
  expect(i18n.store.getSnapshot().pendingLocale).toBe("ar");
  expect(storage.getItem(LOCALE_KEY)).toBeNull();
  expect(tabStorage.getItem(LOCALE_PENDING_KEY)).toBeNull();
  expect(readDemoAppearance(tabStorage)).toBeNull();
});

test("ReaderChooser keeps compact LanguageToggle in its header bar beside optional Cancel", async () => {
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

test("LanguageStrip names its radiogroup via aria-labelledby, mirrors ArrowLeft/ArrowRight in RTL, and syncs .mn-choose-stack dir", async () => {
  const api = fakeApi({ choices: async () => ROSTER });
  const { container } = await renderChooseWithI18n({ api });
  await act(() =>
    until(() => container.textContent?.includes("Dana Reyes") ?? false),
  );

  const group = container.querySelector<HTMLDivElement>(
    '.mn-choose-lang-strip[role="radiogroup"]',
  )!;
  const labelId = group.getAttribute("aria-labelledby");
  expect(labelId).toBeTruthy();
  expect(
    container.querySelector(`#${CSS.escape(labelId!)}`)?.textContent,
  ).toContain("Language");

  // LTR: ArrowRight advances from en (index 0) -> ar (index 1)
  await act(async () => {
    group.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
    await until(() => document.documentElement.getAttribute("lang") === "ar");
  });
  expect(document.documentElement.getAttribute("dir")).toBe("rtl");
  expect(container.querySelector(".mn-choose-stack")?.getAttribute("dir")).toBe(
    "rtl",
  );

  // RTL: ArrowLeft moves visually left (DOM +1) from ar (index 1) -> fa (index 2)
  await act(async () => {
    group.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }),
    );
    await until(
      () => document.documentElement.getAttribute("lang") === "fa-IR",
    );
  });
  expect(document.documentElement.getAttribute("dir")).toBe("rtl");
  expect(container.querySelector(".mn-choose-stack")?.getAttribute("dir")).toBe(
    "rtl",
  );
  expect(
    container.querySelector(".mn-choose-spec-strip")?.textContent,
  ).toContain("۲۴ پوسته");

  // RTL: ArrowRight moves visually right (DOM -1) from fa (index 2) -> ar (index 1)
  await act(async () => {
    group.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
    await until(() => document.documentElement.getAttribute("lang") === "ar");
  });
});

test("LanguageStrip disables fieldset, radiogroup and inputs during active sign-in and ignores clicks and arrow keys", async () => {
  const signInGate =
    Promise.withResolvers<Awaited<ReturnType<Api["signIn"]>>>();
  let signInStarted = false;
  const api = fakeApi({
    choices: async () => ROSTER,
    signIn: () => {
      signInStarted = true;
      return signInGate.promise;
    },
  });
  const { container, switched } = await renderChooseWithI18n({ api });
  await act(() =>
    until(() => container.textContent?.includes("Dana Reyes") ?? false),
  );

  const danaButton = container.querySelector<HTMLButtonElement>(
    "button.mn-choose-card",
  )!;
  await act(async () => {
    danaButton.click();
    await until(() => signInStarted && danaButton.disabled);
  });

  const fieldset = container.querySelector<HTMLFieldSetElement>(
    "fieldset:has(.mn-choose-lang-strip)",
  )!;
  const group = container.querySelector<HTMLDivElement>(
    '.mn-choose-lang-strip[role="radiogroup"]',
  )!;
  const radios = [
    ...group.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
  ];
  expect(fieldset.disabled).toBe(true);
  expect(group.getAttribute("aria-disabled")).toBe("true");
  expect(radios.every((input) => input.disabled)).toBe(true);

  const arLabel = group.querySelector<HTMLLabelElement>(
    'label.mn-choose-lang-opt:has(input[value="ar"])',
  )!;
  const clickEvent = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
  });
  await act(async () => {
    arLabel.dispatchEvent(clickEvent);
    group.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
    await Promise.resolve();
  });
  expect(clickEvent.defaultPrevented).toBe(true);
  expect(switched).toEqual([]);
  expect(document.documentElement.getAttribute("lang")).toBe("en-GB");

  signInGate.resolve({
    ok: true,
    person: { token: "tok-dana", userId: "dana", name: "Dana Reyes" },
  });
  await act(async () => {
    await Promise.resolve();
  });
});

test("PreSignInThemeToggle preserves saved boot lang and dir when offline cold-boot fallback is active", async () => {
  const storage = new MemoryStorage();
  const tabStorage = new MemoryStorage();
  writeBootCache(
    tabStorage,
    [
      ["a", "lang", "ar"],
      ["a", "dir", "rtl"],
    ],
    storage,
  );
  const api = fakeApi({ choices: async () => ROSTER });
  const i18n = createWebI18nRuntime({
    languages: () => ["en-GB"],
    root: document.documentElement,
    tabStorage,
    deviceStorage: storage,
    loadLocale: async (locale) => ({
      ok: false,
      locale,
      reason: "unavailable",
      cause: new Error("offline"),
    }),
  });
  await i18n.preloadInitial();
  expect(i18n.shouldPreserveBootLocale()).toBe(true);
  expect(document.documentElement.getAttribute("lang")).toBe("en-GB");
  expect(document.documentElement.getAttribute("dir")).toBe("ltr");

  const environment = testEnvironment({ storage, tabStorage, i18n });
  const rootRoute = createRootRoute();
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/choose",
        component: () => (
          <ChooseScreen
            api={api}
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
  await act(() =>
    until(() => container.textContent?.includes("Dana Reyes") ?? false),
  );

  const darkRadio = container.querySelector<HTMLInputElement>(
    '.mn-choose-theme input[value="dark"]',
  )!;
  await act(async () => {
    darkRadio.click();
  });

  const bootAfter = new Map(
    readBootWrites(tabStorage, storage).map(([, name, val]) => [name, val]),
  );
  expect(bootAfter.get("data-theme")).toBe("dark");
  expect(bootAfter.get("lang")).toBe("ar");
  expect(bootAfter.get("dir")).toBe("rtl");
});
