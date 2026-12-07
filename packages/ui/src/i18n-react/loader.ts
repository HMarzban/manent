// On-demand UI locale chunk loader and bounded non-crashing cold-boot loader (`loadLocaleSafe`).
import { EMPTY_CORE_OVERLAY, loadCoreLocale } from "@manent/i18n";
import type { CoreLocaleOverlay, LocaleId } from "@manent/i18n";
import { EMPTY_UI_CATALOG } from "./catalog.ts";
import type { UiLocaleCatalog } from "./catalog.ts";

export interface LoadLocaleSafeOptions {
  /** Maximum milliseconds to wait before falling back to eager English on cold boot (defaults to 4,000 ms). */
  readonly timeoutMs?: number;
  /** Optional custom loaders for deterministic unit testing. */
  readonly loadCore?: (locale: LocaleId) => Promise<CoreLocaleOverlay>;
  readonly loadUi?: (locale: LocaleId) => Promise<UiLocaleCatalog>;
}

export type LoadedLocaleBundle =
  | {
      readonly ok: true;
      readonly locale: LocaleId;
      readonly core: CoreLocaleOverlay;
      readonly ui: UiLocaleCatalog;
    }
  | {
      readonly ok: false;
      readonly locale: LocaleId;
      readonly reason: "timeout" | "unavailable";
      readonly cause: unknown;
    };

const DEFAULT_TIMEOUT_MS = 4_000;

const UI_LOADERS: Readonly<
  Record<Exclude<LocaleId, "en">, () => Promise<{ UI_LOCALE: UiLocaleCatalog }>>
> = Object.freeze({
  ar: () => import("../locales/ar/index.ts"),
  fr: () => import("../locales/fr/index.ts"),
  es: () => import("../locales/es/index.ts"),
  fa: () => import("../locales/fa/index.ts"),
});

/** Loads the on-demand non-English UI catalog chunk for `locale`, returning `EMPTY_UI_CATALOG` immediately for `"en"`. */
export async function loadUiLocale(locale: LocaleId): Promise<UiLocaleCatalog> {
  if (locale === "en") return EMPTY_UI_CATALOG;
  const loaded = await UI_LOADERS[locale]();
  return loaded.UI_LOCALE;
}

/**
 * Loads both `@manent/i18n` core and `@manent/ui` catalog chunks for `locale` with a bounded timeout.
 * Never throws; returns `{ ok: false }` on network/offline failure or timeout so cold boot never white-screens.
 */
export async function loadLocaleSafe(
  locale: LocaleId,
  options: LoadLocaleSafeOptions = {},
): Promise<LoadedLocaleBundle> {
  if (locale === "en") {
    return {
      ok: true,
      locale: "en",
      core: EMPTY_CORE_OVERLAY,
      ui: EMPTY_UI_CATALOG,
    };
  }
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const fetchCore = options.loadCore ?? loadCoreLocale;
  const fetchUi = options.loadUi ?? loadUiLocale;

  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<LoadedLocaleBundle>((resolve) => {
    timer = setTimeout(() => {
      resolve({
        ok: false,
        locale,
        reason: "timeout",
        cause: new Error(`Locale load timed out after ${timeoutMs}ms`),
      });
    }, timeoutMs);
  });

  const loadPromise: Promise<LoadedLocaleBundle> = Promise.all([
    fetchCore(locale),
    fetchUi(locale),
  ]).then(
    ([core, ui]): LoadedLocaleBundle => ({ ok: true, locale, core, ui }),
    (cause: unknown): LoadedLocaleBundle => ({
      ok: false,
      locale,
      reason: "unavailable",
      cause,
    }),
  );

  try {
    return await Promise.race([loadPromise, timeoutPromise]);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}
