// Lazy dynamic-import loader and cached document lookup for non-English demo studio bundles.
import { DEMO_LOCALE_IDS, localeDocId } from "./meta.ts";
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

let docIndexPromise: Promise<ReadonlyMap<string, LocaleSeedDocMatch>> | null =
  null;

function localeDocIndex(): Promise<ReadonlyMap<string, LocaleSeedDocMatch>> {
  docIndexPromise ??= Promise.all(
    DEMO_LOCALE_IDS.map((locale) => loadLocaleSeedBundle(locale)),
  ).then((bundles) => {
    const index = new Map<string, LocaleSeedDocMatch>();
    for (const bundle of bundles) {
      for (const project of bundle.projects) {
        for (const doc of project.docs) {
          const id = localeDocId(bundle.locale, project.slug, doc.suffix);
          index.set(id, { locale: bundle.locale, bundle, project, doc });
        }
      }
    }
    return index;
  });
  return docIndexPromise;
}

/** Finds the locale seed bundle, project and document owning `docId`; null for non-locale documents. */
export async function findLocaleSeedDoc(
  docId: string,
): Promise<LocaleSeedDocMatch | null> {
  return (await localeDocIndex()).get(docId) ?? null;
}
