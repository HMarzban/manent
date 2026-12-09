// The single bridge through which product screens read demo-specific people, locale studios and tour metadata.
import {
  DEMO_PEOPLE,
  TOUR,
  demoPersonName,
  isDemoLocaleId,
  isShown,
  loadLocaleSeedBundle,
  localeForDemoEntityId,
  localeForWorkspaceId,
  localeWorkspaceId,
  localeWorkspaceMeta,
} from "@manent/demo";
import type {
  DemoLocaleId,
  DemoPerson,
  LocaleFolioPersonaSpec,
  LocaleFolioRundownRow,
  LocaleFolioSpec,
  LocaleWorkspaceId,
  LocaleWorkspaceMeta,
} from "@manent/demo";

export { demoPersonName };
export type {
  DemoLocaleId,
  LocaleFolioPersonaSpec,
  LocaleFolioRundownRow,
  LocaleFolioSpec,
  LocaleWorkspaceId,
  LocaleWorkspaceMeta,
};

const DEMO_PEOPLE_LIST: readonly {
  readonly userId: string;
  readonly name: string;
}[] = Object.freeze(DEMO_PEOPLE.map(({ userId, name }) => ({ userId, name })));

const folioCache = new Map<DemoLocaleId, Promise<LocaleFolioSpec | null>>();

/** The matching demo person entry for `userId`, or null for any other user. */
export function demoPerson(userId: string): DemoPerson | null {
  return DEMO_PEOPLE.find((person) => person.userId === userId) ?? null;
}

/** Readonly list of demo people (userId and name) for fallback writer directories. */
export function demoPeopleList(): readonly {
  readonly userId: string;
  readonly name: string;
}[] {
  return DEMO_PEOPLE_LIST;
}

/** Whether at least one Tour scenario is visible in this build. */
export function hasVisibleTourScenarios(): boolean {
  return TOUR.scenarios.some(isShown);
}

/** Canonical lazy demo workspace id for a non-English locale, or null for English / unknown locales. */
export function demoWorkspaceIdForLocale(
  locale: string,
): LocaleWorkspaceId | null {
  return isDemoLocaleId(locale) ? localeWorkspaceId(locale) : null;
}

/** The non-English demo locale owning `workspaceId`, or null for English / non-locale workspaces. */
export function localeForDemoWorkspace(
  workspaceId: string,
): DemoLocaleId | null {
  return localeForWorkspaceId(workspaceId);
}

/** The non-English demo locale owning a seeded doc, project or folder id, or null otherwise. */
export function localeForDemoEntity(entityId: string): DemoLocaleId | null {
  return localeForDemoEntityId(entityId);
}

/** Static metadata for a non-English demo locale workspace, or null for English / unknown locales. */
export function demoWorkspaceMetaForLocale(
  locale: string,
): LocaleWorkspaceMeta | null {
  return isDemoLocaleId(locale) ? localeWorkspaceMeta(locale) : null;
}

/** Lazily loads the native folio preview spec for a non-English demo locale; null for English or on refusal. */
export function loadDemoLocaleFolio(
  locale: string,
): Promise<LocaleFolioSpec | null> {
  if (!isDemoLocaleId(locale)) return Promise.resolve(null);
  const existing = folioCache.get(locale);
  if (existing !== undefined) return existing;
  const pending = loadLocaleSeedBundle(locale)
    .then((bundle) => bundle.folio)
    .catch(() => {
      if (folioCache.get(locale) === pending) folioCache.delete(locale);
      return null;
    });
  folioCache.set(locale, pending);
  return pending;
}

/** The person label for window titles: demo display name, else real `personName` when distinct from `userId`. */
export function personTitleName(
  userId: string,
  personName?: string | null,
): string | null {
  return (
    demoPerson(userId)?.name ??
    (personName && personName !== userId ? personName : null)
  );
}
