// Pure metadata and deterministic ID helpers for the four lazily seeded non-English demo studios.
import { CAPABILITIES, seedDocId } from "@manent/sync-protocol";
import type {
  DemoLocaleId,
  LocaleMemberRole,
  LocaleMemberUserId,
  LocaleWorkspaceId,
  LocaleWorkspaceMeta,
} from "./types.ts";

export const DEMO_LOCALE_IDS: readonly DemoLocaleId[] = Object.freeze([
  "ar",
  "fa",
  "fr",
  "es",
] as const);

export const LOCALE_WORKSPACE_IDS: readonly LocaleWorkspaceId[] = Object.freeze(
  ["demo-ws-ar", "demo-ws-fa", "demo-ws-fr", "demo-ws-es"] as const,
);

const STUDIO_MEMBERS: readonly LocaleMemberUserId[] = Object.freeze([
  "dana",
  "sam",
  "priya",
  "leo",
  "ana",
] as const);

/** Identical five-persona capability matrix to `medium` (`Writers' room`); `you` is never a member. */
const STUDIO_MEMBER_ROLES: readonly LocaleMemberRole[] = Object.freeze([
  Object.freeze({
    userId: "dana",
    role: "owner",
    capabilities: Object.freeze([...CAPABILITIES]),
  }),
  Object.freeze({
    userId: "sam",
    role: "edit",
    capabilities: Object.freeze([] as const),
  }),
  Object.freeze({
    userId: "priya",
    role: "edit",
    capabilities: Object.freeze([
      "issue_revisions",
      "lock_page_numbers",
    ] as const),
  }),
  Object.freeze({
    userId: "leo",
    role: "comment",
    capabilities: Object.freeze([] as const),
  }),
  Object.freeze({
    userId: "ana",
    role: "edit",
    capabilities: Object.freeze(["send_to_prompter", "edit_rundowns"] as const),
  }),
]);

export const LOCALE_DEMO_WORKSPACES: readonly LocaleWorkspaceMeta[] =
  Object.freeze([
    Object.freeze({
      id: "demo-ws-ar",
      locale: "ar",
      name: "استوديو الخليج",
      subtitle: "سينما ومسلسل وأخبار وكتاب ومسرح",
      autonym: "العربية",
      dir: "rtl",
      defaultPaper: "a4",
      prngSeed: 4748,
      ownerUserId: "dana",
      memberUserIds: STUDIO_MEMBERS,
      memberRoles: STUDIO_MEMBER_ROLES,
    }),
    Object.freeze({
      id: "demo-ws-fa",
      locale: "fa",
      name: "استودیو نگارش",
      subtitle: "فیلمنامه، سریال، خبر، کتاب و داستان تعاملی",
      autonym: "فارسی",
      dir: "rtl",
      defaultPaper: "a4",
      prngSeed: 4749,
      ownerUserId: "dana",
      memberUserIds: STUDIO_MEMBERS,
      memberRoles: STUDIO_MEMBER_ROLES,
    }),
    Object.freeze({
      id: "demo-ws-fr",
      locale: "fr",
      name: "Atelier Scénario",
      subtitle: "Cinéma, série, journal, livre et théâtre",
      autonym: "Français",
      dir: "ltr",
      defaultPaper: "a4",
      prngSeed: 4750,
      ownerUserId: "dana",
      memberUserIds: STUDIO_MEMBERS,
      memberRoles: STUDIO_MEMBER_ROLES,
    }),
    Object.freeze({
      id: "demo-ws-es",
      locale: "es",
      name: "Estudio Guion",
      subtitle: "Cine, serie, informativo, libro e historia interactiva",
      autonym: "Español",
      dir: "ltr",
      defaultPaper: "a4",
      prngSeed: 4751,
      ownerUserId: "dana",
      memberUserIds: STUDIO_MEMBERS,
      memberRoles: STUDIO_MEMBER_ROLES,
    }),
  ]);

const BY_LOCALE: Readonly<Record<DemoLocaleId, LocaleWorkspaceMeta>> =
  Object.freeze({
    ar: LOCALE_DEMO_WORKSPACES[0]!,
    fa: LOCALE_DEMO_WORKSPACES[1]!,
    fr: LOCALE_DEMO_WORKSPACES[2]!,
    es: LOCALE_DEMO_WORKSPACES[3]!,
  });

const BY_WORKSPACE_ID: ReadonlyMap<string, LocaleWorkspaceMeta> = new Map(
  LOCALE_DEMO_WORKSPACES.map((meta) => [meta.id, meta]),
);

/** True when `value` is one of the four lazily seeded non-English demo locale ids. */
export function isDemoLocaleId(value: unknown): value is DemoLocaleId {
  return (
    typeof value === "string" &&
    DEMO_LOCALE_IDS.some((locale) => locale === value)
  );
}

/** Deterministic workspace id (`demo-ws-<locale>`) for `locale`. */
export function localeWorkspaceId(locale: DemoLocaleId): LocaleWorkspaceId {
  return BY_LOCALE[locale].id;
}

/** True when `value` is one of the four locale demo workspace ids (`demo-ws-{ar,fa,fr,es}`). */
export function isLocaleWorkspaceId(
  value: unknown,
): value is LocaleWorkspaceId {
  return typeof value === "string" && BY_WORKSPACE_ID.has(value);
}

/** Returns the demo locale owned by `workspaceId`, or null for English/custom workspaces. */
export function localeForWorkspaceId(workspaceId: string): DemoLocaleId | null {
  return BY_WORKSPACE_ID.get(workspaceId)?.locale ?? null;
}

/** Frozen studio metadata for `locale`. */
export function localeWorkspaceMeta(locale: DemoLocaleId): LocaleWorkspaceMeta {
  return BY_LOCALE[locale];
}

/** Deterministic project key `<workspaceId>/<projectSlug>` (e.g. `"demo-ws-ar/rimal-al-khor"`). */
export function localeProjectKey(
  locale: DemoLocaleId,
  projectSlug: string,
): string {
  return `${localeWorkspaceId(locale)}/${projectSlug}`;
}

/** Deterministic version-8 UUID for a locale project (`seedDocId("project:<key>")`). */
export function localeProjectId(
  locale: DemoLocaleId,
  projectSlug: string,
): string {
  return seedDocId(`project:${localeProjectKey(locale, projectSlug)}`);
}

/** Deterministic document key `<workspaceId>/<projectSlug>/<docSuffix>`. */
export function localeDocKey(
  locale: DemoLocaleId,
  projectSlug: string,
  docSuffix: string,
): string {
  return `${localeProjectKey(locale, projectSlug)}/${docSuffix}`;
}

/** Deterministic version-8 UUID for a locale document (`seedDocId("<docKey>")`). */
export function localeDocId(
  locale: DemoLocaleId,
  projectSlug: string,
  docSuffix: string,
): string {
  return seedDocId(localeDocKey(locale, projectSlug, docSuffix));
}

/** Deterministic version-8 UUID for a locale workspace folder (`seedDocId("folder:<ws>/<slug>")`). */
export function localeFolderId(
  locale: DemoLocaleId,
  folderSlug: string,
): string {
  return seedDocId(`folder:${localeWorkspaceId(locale)}/${folderSlug}`);
}

interface LocaleEntityManifest {
  readonly folders: readonly string[];
  readonly projects: readonly (readonly [string, readonly string[]])[];
}

// Compact slug index for O(1) reverse lookup of seeded non-English entity IDs without importing prose bundles.
const LOCALE_ENTITY_MANIFEST: Readonly<
  Record<DemoLocaleId, LocaleEntityManifest>
> = Object.freeze({
  ar: {
    folders: [
      "scripted",
      "scripted/cinema-series",
      "scripted/books-stage",
      "broadcast",
    ],
    projects: [
      ["rimal-al-khor", ["script"]],
      ["sahil-al-doha", ["101", "102-outline"]],
      [
        "nashrat-al-khaleej",
        ["stories/01", "stories/02", "stories/03", "rundowns/day"],
      ],
      ["daftar-al-lulu", ["manuscript"]],
      ["qahwa-ala-al-corniche", ["script"]],
    ],
  },
  fa: {
    folders: [
      "cinema-and-series",
      "cinema-and-series/film",
      "cinema-and-series/series",
      "broadcast",
      "books",
    ],
    projects: [
      ["istgah-e-baran", ["script"]],
      ["kuche-badgirha", ["101", "102-outline"]],
      ["khabar-21", ["rundowns/day", "stories/01", "stories/02", "stories/03"]],
      ["joghrafiya-ye-sokut", ["manuscript"]],
      ["fanus-e-anzali", ["script"]],
    ],
  },
  fr: {
    folders: ["fiction", "cinema-et-serie", "livre-et-theatre", "antenne"],
    projects: [
      ["dernier-train-lyon", ["script"]],
      ["phares-saint-malo", ["101", "102-outline"]],
      [
        "journal-20h",
        ["rundowns/day", "stories/01", "stories/02", "stories/03"],
      ],
      ["carnets-de-la-loire", ["manuscript"]],
      ["loge-du-souffleur", ["script"]],
    ],
  },
  es: {
    folders: [
      "ficcion",
      "ficcion/cine-y-series",
      "ficcion/editorial",
      "informativos",
    ],
    projects: [
      ["niebla-en-el-mirador", ["script"]],
      ["estacion-sur", ["101", "102-outline"]],
      [
        "informativo-nocturno",
        ["rundowns/day", "stories/01", "stories/02", "stories/03"],
      ],
      ["cuaderno-cordillera", ["manuscript"]],
      ["faro-punta-bruma", ["script"]],
    ],
  },
});

let entityLocaleIndex: ReadonlyMap<string, DemoLocaleId> | null = null;

function buildEntityLocaleIndex(): ReadonlyMap<string, DemoLocaleId> {
  const index = new Map<string, DemoLocaleId>();
  for (const locale of DEMO_LOCALE_IDS) {
    const manifest = LOCALE_ENTITY_MANIFEST[locale];
    for (const folderSlug of manifest.folders) {
      index.set(localeFolderId(locale, folderSlug), locale);
    }
    for (const [projectSlug, suffixes] of manifest.projects) {
      index.set(localeProjectId(locale, projectSlug), locale);
      for (const suffix of suffixes) {
        index.set(localeDocId(locale, projectSlug, suffix), locale);
      }
    }
  }
  return index;
}

/** Returns the owning non-English demo locale for a seeded doc, project or folder id, or null otherwise. */
export function localeForDemoEntityId(entityId: string): DemoLocaleId | null {
  entityLocaleIndex ??= buildEntityLocaleIndex();
  return entityLocaleIndex.get(entityId) ?? null;
}
