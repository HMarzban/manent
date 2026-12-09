// Lazy dynamic-import loader and cached per-locale document lookup for non-English demo studio bundles.
import { localeDocId, localeForDemoEntityId } from "./meta.ts";
import type {
  DemoLocaleId,
  LocaleDocSpec,
  LocaleProjectSpec,
  LocaleSeedBundle,
} from "./types.ts";

export interface LocaleSeedDocMatch {
  readonly locale: DemoLocaleId;
  readonly bundle: LocaleSeedBundle;
  readonly project: LocaleProjectSpec;
  readonly doc: LocaleDocSpec;
}

export type LocaleBundleLoader = (
  locale: DemoLocaleId,
) => Promise<LocaleSeedBundle>;

async function importLocaleSeedBundle(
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

/** Builds a lazy per-locale bundle & document-index cache that evicts rejected promises on failure. */
export function createLocaleBundleRegistry(
  load: LocaleBundleLoader = importLocaleSeedBundle,
) {
  const bundlePromises = new Map<DemoLocaleId, Promise<LocaleSeedBundle>>();
  const docIndexPromises = new Map<
    DemoLocaleId,
    Promise<ReadonlyMap<string, LocaleSeedDocMatch>>
  >();

  function loadBundle(locale: DemoLocaleId): Promise<LocaleSeedBundle> {
    const cached = bundlePromises.get(locale);
    if (cached !== undefined) return cached;
    const pending = Promise.resolve()
      .then(() => load(locale))
      .catch((error: unknown) => {
        if (bundlePromises.get(locale) === pending) {
          bundlePromises.delete(locale);
        }
        throw error;
      });
    bundlePromises.set(locale, pending);
    return pending;
  }

  function docIndexFor(
    locale: DemoLocaleId,
  ): Promise<ReadonlyMap<string, LocaleSeedDocMatch>> {
    const cached = docIndexPromises.get(locale);
    if (cached !== undefined) return cached;
    const pending = loadBundle(locale).then(
      (bundle) => {
        const index = new Map<string, LocaleSeedDocMatch>();
        for (const project of bundle.projects) {
          for (const doc of project.docs) {
            const id = localeDocId(bundle.locale, project.slug, doc.suffix);
            index.set(id, { locale: bundle.locale, bundle, project, doc });
          }
        }
        return index;
      },
      (error: unknown) => {
        if (docIndexPromises.get(locale) === pending) {
          docIndexPromises.delete(locale);
        }
        throw error;
      },
    );
    docIndexPromises.set(locale, pending);
    return pending;
  }

  return {
    loadLocaleSeedBundle: loadBundle,
    async findLocaleSeedDoc(docId: string): Promise<LocaleSeedDocMatch | null> {
      const locale = localeForDemoEntityId(docId);
      if (locale === null) return null;
      return (await docIndexFor(locale)).get(docId) ?? null;
    },
  };
}

const defaultRegistry = createLocaleBundleRegistry();

/** Loads the declarative seed bundle for `locale` on demand, caching resolved bundles and evicting rejections. */
export function loadLocaleSeedBundle(
  locale: DemoLocaleId,
): Promise<LocaleSeedBundle> {
  return defaultRegistry.loadLocaleSeedBundle(locale);
}

/** Finds the locale seed bundle, project and document owning `docId`; null for non-locale documents. */
export function findLocaleSeedDoc(
  docId: string,
): Promise<LocaleSeedDocMatch | null> {
  return defaultRegistry.findLocaleSeedDoc(docId);
}
