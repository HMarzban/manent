// Lazy dynamic-import loader for non-English demo studio bundles so cold boot stays English-only.
import type { DemoLocaleId, LocaleSeedBundle } from "./types.ts";

/** Loads the declarative seed bundle for `locale` on demand. */
export async function loadLocaleSeedBundle(
  locale: DemoLocaleId,
): Promise<LocaleSeedBundle> {
  switch (locale) {
    case "ar":
      return (await import("./ar/index.ts")).LOCALE_SEED_BUNDLE;
    case "fa":
      return (await import("./fa/index.ts")).LOCALE_SEED_BUNDLE;
    case "fr":
      return (await import("./fr/index.ts")).LOCALE_SEED_BUNDLE;
    case "es":
      return (await import("./es/index.ts")).LOCALE_SEED_BUNDLE;
    default: {
      const unreachable: never = locale;
      throw new RangeError(`unknown demo locale ${String(unreachable)}`);
    }
  }
}
