import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import { COMMANDS } from "@manent/commands";
import {
  EMPTY_CORE_OVERLAY,
  resolveCalendar,
  resolveLocale,
} from "@manent/i18n";
import type { CalendarPreference, LocalePreference } from "@manent/i18n";
import { SECTION_IDS, SETTINGS } from "@manent/settings";
import { PREFERENCES_WORDS } from "@manent/ui";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { act } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { createWebI18nRuntime } from "../src/boot/i18n-runtime.ts";
import { PreferencesScreen } from "../src/screens/preferences/preferences-screen.tsx";
import { searchPreferences } from "../src/screens/preferences/search-index.ts";
import {
  EnvironmentProvider,
  ServicesProvider,
  usePersonServices,
} from "../src/services/context.tsx";
import { AppShell, ScreenArea } from "../src/shell/app-shell.tsx";
import { createShellDom } from "../src/shell/regions.tsx";
import { bindGuard } from "../src/state/guard.ts";
import { createPersonStore } from "../src/state/person.store.ts";
import {
  MemoryStorage,
  createNavigation,
  fakeApi,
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
  document.documentElement.removeAttribute("lang");
  document.documentElement.removeAttribute("dir");
});

async function renderLanguagePreferences(options?: {
  initialLocale?: LocalePreference;
  initialCalendar?: CalendarPreference;
  pendingLocale?: "ar" | "fr" | "es" | "fa" | null;
}) {
  const pref = options?.initialLocale ?? "en";
  const switched: LocalePreference[] = [];
  const i18n = createWebI18nRuntime({
    languages: () => ["en-GB"],
    root: document.documentElement,
    tabStorage: null,
    deviceStorage: null,
    loadLocale: async (locale) => {
      switched.push(locale);
      return { ok: true, locale, core: EMPTY_CORE_OVERLAY, ui: {} };
    },
  });
  i18n.store.applyLocale(
    pref,
    resolveLocale(pref, ["en-GB"]),
    EMPTY_CORE_OVERLAY,
  );
  if (options?.initialCalendar !== undefined) {
    i18n.setCalendarPreference(options.initialCalendar, {
      persistDevice: false,
    });
  }
  if (options?.pendingLocale !== undefined) {
    i18n.store.setPendingLocale(options.pendingLocale);
  }

  const dom = createShellDom(document);
  const environment = testEnvironment({ dom, i18n });
  bindGuard(environment.guard);
  const href = "/preferences/language?from=%2F";
  const services = testServices({
    userId: "dana",
    environment,
    router: createNavigation({
      routeId: "/preferences/$pane",
      href,
      search: { from: "/" },
    }).navigation,
  });

  const rootRoute = createRootRoute({
    component: () => (
      <AppShell>
        <ScreenArea>
          <Outlet />
        </ScreenArea>
      </AppShell>
    ),
  });
  const homeRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => <h1 tabIndex={-1}>Library</h1>,
  });
  const prefsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/preferences/$pane",
    validateSearch: (search: Record<string, unknown>): { from: string } => ({
      from: typeof search.from === "string" ? search.from : "/",
    }),
    component: PreferencesScreen,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([homeRoute, prefsRoute]),
    history: createMemoryHistory({
      initialEntries: [href],
    }),
  });
  await router.load();
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);
  await act(async () => {
    mounted?.render(
      <EnvironmentProvider environment={environment}>
        <ServicesProvider services={services}>
          <RouterProvider router={router} />
        </ServicesProvider>
      </EnvironmentProvider>,
    );
  });
  return {
    container,
    services,
    i18n,
    i18nStore: i18n.store,
    switched,
    cleanup: () => {
      services.dispose();
    },
  };
}

test("6th Language pane renders Language tab, native autonym options, Gregorian preview and 3-layer notes", async () => {
  expect(SECTION_IDS).toEqual([
    "writing",
    "appearance",
    "language",
    "keyboard",
    "account",
    "device",
  ]);
  const { container, i18nStore, cleanup } = await renderLanguagePreferences();
  try {
    const tabLabels = [
      ...container.querySelectorAll<HTMLElement>('[role="tab"]'),
    ].map((tab) => tab.textContent?.trim());
    expect(tabLabels).toEqual([
      "Writing",
      "Appearance",
      "Language",
      "Keyboard",
      "Account",
      "This browser",
    ]);

    const heading = container.querySelector(
      "section[aria-labelledby] h2",
    )?.textContent;
    expect(heading).toBe("Language");

    // 3-layer separation note and regional preview are visible
    const text = container.textContent ?? "";
    expect(text).toContain(PREFERENCES_WORDS.languageLine);
    expect(text).toContain(PREFERENCES_WORDS.languagePreviewHeading);
    expect(text).toContain(PREFERENCES_WORDS.languageScriptNote);
    expect(text).toContain(PREFERENCES_WORDS.languageSpellingNote);
    expect(text).toContain("12,345");
    expect(text).toContain("85%");

    // Switching the i18n store to Arabic updates the regional format preview to GCC Gregorian Western digits
    await act(async () => {
      i18nStore.applyLocale(
        "ar",
        resolveLocale("ar", ["ar-SA"]),
        EMPTY_CORE_OVERLAY,
      );
    });
    const preview =
      container.querySelector("[data-language-preview]")?.textContent ?? "";
    expect(preview).toContain("نوفمبر");
    expect(preview).toContain("2026");
    expect(preview).toContain("12,345");
    expect(preview.replace(/\u200e/g, "")).toContain("85%");
  } finally {
    cleanup();
  }
});

test("Language pane surfaces offline pendingLocale status notice when a language download waits for a connection", async () => {
  const { container, cleanup } = await renderLanguagePreferences({
    initialLocale: "en",
    pendingLocale: "ar",
  });
  try {
    const text = container.textContent ?? "";
    expect(text).toContain("Connect once to load العربية.");
  } finally {
    cleanup();
  }
});

test("searchPreferences matches Arabic autonyms, folded diacritics and non-English terms via normalizeSearchText", () => {
  const arOverlay = {
    ...EMPTY_CORE_OVERLAY,
    settings: {
      "appearance.language": {
        label: "لغة الواجهة",
        description: "تغيير لغة القوائم وعناصر التحكم والتواريخ.",
        keywords: ["اللغة", "العربية"],
      },
    },
  };
  const queries = [
    "language",
    "العربية",
    "العربيه",
    "اللغه",
    "francais",
    "français",
    "espanol",
    "español",
  ];
  for (const query of queries) {
    const hits = searchPreferences(query, {
      registry: SETTINGS,
      commands: COMMANDS,
      overlay: arOverlay,
    });
    expect(hits.preferences.includes("appearance.language")).toBe(true);
  }
});

test("app.preferencesLanguage command handler navigates to /preferences/language preserving from", () => {
  const { navigation, visited } = createNavigation({
    routeId: "/",
    href: "/",
    search: {},
  });
  const environment = testEnvironment();
  const services = testServices({
    userId: "dana",
    environment,
    router: navigation,
  });
  try {
    expect(services.commands.run("app.preferencesLanguage", "palette")).toBe(
      "ran",
    );
    expect(visited).toEqual(["/preferences/language?from=%2F"]);
  } finally {
    services.dispose();
  }
});

test("Language pane Calendar selector switches Gregorian/Solar Hijri/Lunar Hijri, gates lunar note, and respects Persian digit bidi", async () => {
  const { container, i18n, i18nStore, cleanup } =
    await renderLanguagePreferences({
      initialLocale: "fa",
    });
  try {
    // Under Persian auto -> Solar Hijri: live preview renders Aban 1405, lunar note is ABSENT, percent omits dir="ltr", time keeps dir="ltr"
    expect(resolveCalendar("auto", "fa")).toBe("persian");
    const initialPreview = container.querySelector<HTMLElement>(
      "[data-language-preview]",
    )!;
    expect(initialPreview.textContent).toContain("۱۴۰۵");
    expect(initialPreview.textContent).toContain("۸۵٪");
    expect(container.querySelector("[data-calendar-lunar-note]")).toBeNull();
    const previewSpans = [...initialPreview.querySelectorAll("span")];
    const percentSpan = previewSpans.find((s) =>
      (s.textContent ?? "").includes("۸۵"),
    );
    const timeSpan = previewSpans.find((s) =>
      (s.textContent ?? "").includes(":"),
    );
    expect(percentSpan?.getAttribute("dir")).toBeNull();
    expect(timeSpan?.getAttribute("dir")).toBe("ltr");

    // Switching calendar to Lunar Hijri updates preview and shows conditional lunar note
    await act(async () => {
      i18n.setCalendarPreference("islamic-umalqura", { persistDevice: false });
    });
    const lunarNote = container.querySelector("[data-calendar-lunar-note]");
    expect(lunarNote).not.toBeNull();
    expect(lunarNote?.textContent).toBe(PREFERENCES_WORDS.calendarLunarNote);
    expect(
      container.querySelector("[data-language-preview]")?.textContent,
    ).toContain("۱۴۴۸");

    // Switching calendar to Gregorian hides lunar note and renders Gregorian year 2026 in Persian digits
    await act(async () => {
      i18n.setCalendarPreference("gregory", { persistDevice: false });
    });
    expect(container.querySelector("[data-calendar-lunar-note]")).toBeNull();
    expect(
      container.querySelector("[data-language-preview]")?.textContent,
    ).toContain("۲۰۲۶");
    expect(i18nStore.getSnapshot().calendar).toBe("gregory");
  } finally {
    cleanup();
  }
});

test("LanguagePane switches locale with a single i18n.switchLocale call under signed-in usePersonServices", async () => {
  let switchCalls = 0;
  let loadCalls = 0;
  const tabStorage = new MemoryStorage();
  const baseI18n = createWebI18nRuntime({
    languages: () => ["en-GB"],
    root: document.documentElement,
    tabStorage,
    deviceStorage: null,
    loadLocale: async (locale) => {
      loadCalls += 1;
      return { ok: true, locale, core: EMPTY_CORE_OVERLAY, ui: {} };
    },
  });
  baseI18n.preloadInitial();
  const i18n = {
    ...baseI18n,
    switchLocale: (
      pref: LocalePreference,
      opts?: Parameters<typeof baseI18n.switchLocale>[1],
    ) => {
      switchCalls += 1;
      return baseI18n.switchLocale(pref, opts);
    },
  };
  const dom = createShellDom(document);
  const environment = testEnvironment({ dom, i18n, tabStorage });
  bindGuard(environment.guard);
  const href = "/preferences/language?from=%2F";
  const nav = createNavigation({
    routeId: "/preferences/$pane",
    href,
    search: { from: "/" },
  }).navigation;
  const usePerson = createPersonStore(tabStorage);
  const person = { token: "tok-dana", userId: "dana", name: "Dana Reyes" };
  usePerson.getState().setPerson(person);
  const api = fakeApi();

  const rootRoute = createRootRoute({
    component: () => (
      <AppShell>
        <ScreenArea>
          <Outlet />
        </ScreenArea>
      </AppShell>
    ),
  });
  const prefsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/preferences/$pane",
    validateSearch: (search: Record<string, unknown>): { from: string } => ({
      from: typeof search.from === "string" ? search.from : "/",
    }),
    component: PreferencesScreen,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([prefsRoute]),
    history: createMemoryHistory({ initialEntries: [href] }),
  });
  await router.load();

  function SignedInHarness() {
    const services = usePersonServices({
      person,
      demo: false,
      api,
      usePerson,
      router: nav,
    });
    if (services === null) return null;
    return (
      <ServicesProvider services={services}>
        <RouterProvider router={router} />
      </ServicesProvider>
    );
  }

  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);
  await act(async () => {
    mounted?.render(
      <EnvironmentProvider environment={environment}>
        <SignedInHarness />
      </EnvironmentProvider>,
    );
  });
  await act(() => until(() => environment.personServices.get() !== null));
  await act(async () => {
    await environment.personServices.get()!.ready;
  });
  switchCalls = 0;
  loadCalls = 0;

  const langTrigger = container.querySelector<HTMLElement>(
    'main [role="combobox"]',
  )!;
  await act(async () => {
    langTrigger.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  const arOption = [
    ...document.querySelectorAll<HTMLElement>('[role="option"]'),
  ].find((el) => el.textContent?.trim() === "العربية")!;
  expect(arOption).toBeDefined();
  await act(async () => {
    arOption.click();
    await until(() => document.documentElement.getAttribute("lang") === "ar");
  });

  expect(switchCalls).toBe(1);
  expect(loadCalls).toBe(1);
});
