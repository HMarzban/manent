import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import { COMMANDS } from "@manent/commands";
import {
  EMPTY_CORE_OVERLAY,
  createI18nStore,
  resolveLocale,
} from "@manent/i18n";
import type { LocalePreference } from "@manent/i18n";
import { SECTION_IDS, SETTINGS } from "@manent/settings";
import { I18nProvider, PREFERENCES_WORDS } from "@manent/ui";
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
import { PreferencesScreen } from "../src/screens/preferences/preferences-screen.tsx";
import { searchPreferences } from "../src/screens/preferences/search-index.ts";
import {
  EnvironmentProvider,
  ServicesProvider,
} from "../src/services/context.tsx";
import { AppShell, ScreenArea } from "../src/shell/app-shell.tsx";
import { createShellDom } from "../src/shell/regions.tsx";
import { bindGuard } from "../src/state/guard.ts";
import {
  createNavigation,
  testEnvironment,
  testServices,
} from "./services.fixtures.ts";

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
  pendingLocale?: "ar" | "fr" | "es" | null;
}) {
  const pref = options?.initialLocale ?? "en";
  const resolved = resolveLocale(pref, ["en-GB"]);
  const i18nStore = createI18nStore({
    preference: pref,
    resolved,
    overlay: EMPTY_CORE_OVERLAY,
  });
  if (options?.pendingLocale !== undefined) {
    i18nStore.setPendingLocale(options.pendingLocale);
  }
  const switched: LocalePreference[] = [];
  const switchLocale = async (next: LocalePreference): Promise<boolean> => {
    switched.push(next);
    const nextResolved = resolveLocale(next, ["en-GB"]);
    i18nStore.applyLocale(next, nextResolved, EMPTY_CORE_OVERLAY);
    return true;
  };

  const dom = createShellDom(document);
  const environment = testEnvironment({ dom });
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
      <I18nProvider store={i18nStore} switchLocale={switchLocale}>
        <EnvironmentProvider environment={environment}>
          <ServicesProvider services={services}>
            <RouterProvider router={router} />
          </ServicesProvider>
        </EnvironmentProvider>
      </I18nProvider>,
    );
  });
  return {
    container,
    services,
    i18nStore,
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
