// Lazy staged seeding for non-English demo studios (ADR 0098): staged createSeedServer + atomic adoption,
// single-flight per-locale deduplication and stale staging cleanup on startup.
import {
  closeSync,
  existsSync,
  fsyncSync,
  openSync,
  readdirSync,
  renameSync,
  rmSync,
} from "node:fs";
import { mkdir, mkdtemp, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import {
  DEMO_LOCALE_IDS,
  LOCALE_DEMO_WORKSPACES,
  createRng,
  createSeedTime,
  isDemoLocaleId,
  loadLocaleSeedBundle,
  localeForDemoEntityId,
  localeForWorkspaceId,
  localeProjectId,
  localeWorkspaceId,
  localeWorkspaceMeta,
  seedLocaleBundle,
} from "@manent/demo";
import type {
  DemoLocaleId,
  LocaleSeedBundle,
  LocaleWorkspaceId,
} from "@manent/demo";
import type { DemoLocaleSeed, RenderPdf } from "@manent/server-core";
import {
  canAdoptSqliteHome,
  openSqliteStorage,
  parseHome,
  releaseEmptySqliteIndex,
} from "@manent/storage";
import type { Storage } from "@manent/storage";
import { indexDocId, projectHome, workspaceHome } from "@manent/sync-protocol";
import type { WorkspaceRef } from "@manent/sync-protocol";
import {
  filesOf,
  placeAs,
  retryTransientFs,
  retryTransientFsAsync,
} from "./adopt.ts";
import { createSeedDriver } from "./driver.ts";
import { createSeedServer } from "./server.ts";

const LOCALE_STAGING_PREFIX = "locale-";
const DRIVER_SEED_OFFSET = 1_000;

export interface LocaleSeederOptions {
  readonly dataDir: string;
  readonly storage: Storage;
  readonly renderPdf: RenderPdf;
  readonly seedAt: () => number;
  readonly onAdopted?: (workspaceId: LocaleWorkspaceId) => void;
  /** Optional bundle loader override for tests. */
  readonly loadBundle?: (locale: DemoLocaleId) => Promise<LocaleSeedBundle>;
  /** Optional post-commit staging cleanup override for tests. */
  readonly removeStaging?: (dir: string) => void | Promise<void>;
}

export interface LocaleSeeder extends DemoLocaleSeed {
  /** False for any reserved locale studio home until that studio has been genuinely adopted. */
  isHomeReady(home: string): boolean;
  /** Waits for seeding and post-commit staging cleanup before shutdown. */
  drain(): Promise<void>;
}

const LOCALE_WORKSPACE_INDEX_IDS: ReadonlyMap<string, DemoLocaleId> = new Map(
  DEMO_LOCALE_IDS.map((locale) => [
    indexDocId("workspace", localeWorkspaceId(locale)),
    locale,
  ]),
);

/** Returns the reserved non-English demo locale owning `home`, or null for any other home. */
function localeForReservedHome(home: string): DemoLocaleId | null {
  const parsed = parseHome(home);
  if (parsed === null || parsed.kind !== "project") return null;
  return (
    LOCALE_WORKSPACE_INDEX_IDS.get(parsed.id) ??
    localeForDemoEntityId(parsed.id)
  );
}

/** Removes any orphaned `<dataDir>/data/staging/locale-*` folders left by a prior crash without touching `heavy`. */
export async function sweepStaleLocaleStaging(dataDir: string): Promise<void> {
  const stagingRoot = join(dataDir, "data", "staging");
  if (!existsSync(stagingRoot)) return;
  const entries = await readdir(stagingRoot, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith(LOCALE_STAGING_PREFIX))
      continue;
    await rm(join(stagingRoot, entry.name), { recursive: true, force: true });
  }
}

function flush(path: string, directory = false): void {
  const fd = openSync(path, directory ? "r" : "r+");
  try {
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}

/** Check the whole set before touching a destination. Only an empty workspace index
 * from before reserved homes were guarded may already have a directory entry. */
function checkLocaleFiles(options: LocaleStaging, staged: Storage) {
  const { live, stagingDir, liveDataDir, workspaceId, homes } = options;
  const locale = localeForWorkspaceId(workspaceId);
  const index = indexDocId("workspace", workspaceId);
  const entries = new Map(
    readdirSync(stagingDir, { withFileTypes: true }).map((entry) => [
      entry.name,
      entry,
    ]),
  );
  const databases: string[] = [];
  const stale: string[] = [];
  if (!homes.has(workspaceHome(workspaceId)))
    throw new RangeError("missing workspace home");
  for (const key of homes) {
    const home = parseHome(key);
    if (
      home?.kind !== "project" ||
      locale === null ||
      localeForReservedHome(key) !== locale
    )
      throw new RangeError("unrelated locale home");
    if (live.directory.documentsIn(home).some((id) => id !== index))
      throw new RangeError("locale home already in use");
    for (const docId of staged.directory.documentsIn(home)) {
      if (live.directory.tombstoneOf(docId) !== null)
        throw new RangeError("deleted locale document");
      const existing = live.directory.placeOf(docId);
      if (
        existing !== null &&
        (docId !== index ||
          existing.kind !== "index" ||
          existing.home.kind !== "project" ||
          existing.home.id !== index)
      )
        throw new RangeError("locale document already in use");
    }
    for (const name of filesOf(key)) {
      if (!name.endsWith(".sqlite")) {
        stale.push(name);
        continue;
      }
      stale.push(`${name}-journal`);
      const entry = entries.get(name);
      if (!entry && name.endsWith(".checkpoints.sqlite")) stale.push(name);
      else if (!entry?.isFile())
        throw new RangeError("missing staged database");
      else databases.push(name);
    }
  }
  if (stale.some((name) => entries.has(name)))
    throw new RangeError("staged database still has a journal");
  for (const key of homes) {
    if (!canAdoptSqliteHome(live, liveDataDir, parseHome(key)!))
      throw new RangeError("existing locale data");
  }
  return { databases, stale };
}

function moveLocaleFiles(options: LocaleStaging, staged: Storage): void {
  const { liveDataDir, stagingDir } = options;
  const { databases, stale } = checkLocaleFiles(options, staged);
  for (const name of stale) {
    const path = join(liveDataDir, name);
    if (existsSync(path)) retryTransientFs(() => rmSync(path, { force: true }));
  }
  // Scratch commits skip disk flushes. Flush the closed files and their new names
  // before the live directory transaction can make the studio visible.
  for (const name of databases) {
    const path = join(liveDataDir, name);
    retryTransientFs(() => renameSync(join(stagingDir, name), path));
    retryTransientFs(() => flush(path));
  }
  if (process.platform !== "win32") flush(liveDataDir, true);
}

interface LocaleStaging {
  live: Storage;
  stagingDir: string;
  liveDataDir: string;
  workspaceId: LocaleWorkspaceId;
  homes: ReadonlySet<string>;
}

/**
 * Moves a staged locale studio into `<dataDir>/data` and registers its directory entries in one live transaction,
 * placing the workspace index last as the atomic visibility marker. Never touches `user:*` files.
 */
export function adoptLocaleStaging(options: LocaleStaging): void {
  const { live, stagingDir, workspaceId, homes } = options;
  const staged = openSqliteStorage({ dir: stagingDir, now: () => 0 });
  const wsIndexId = indexDocId("workspace", workspaceId);
  try {
    const indexPlace = staged.directory.placeOf(wsIndexId);
    if (
      indexPlace?.kind !== "index" ||
      indexPlace.home.kind !== "project" ||
      indexPlace.home.id !== wsIndexId
    )
      throw new RangeError("missing staged workspace index");
    if (live.directory.placeOf(wsIndexId) !== null) {
      checkLocaleFiles(options, staged);
      releaseEmptySqliteIndex(live, indexPlace.home);
    }
    live.transaction(() => {
      if (live.directory.placeOf(wsIndexId) !== null)
        throw new RangeError("workspace index already in use");
      moveLocaleFiles(options, staged);
      for (const key of homes) {
        const home = parseHome(key);
        if (home === null) continue;
        for (const docId of staged.directory.documentsIn(home)) {
          if (docId === wsIndexId) continue;
          placeAs(staged, live, docId, home);
        }
      }
      for (const row of staged.trash.listByWorkspace(wsIndexId))
        live.trash.put(row);
      for (const existing of live.directory.rolesOf(wsIndexId))
        live.directory.removeRole(wsIndexId, existing.userId);
      placeAs(staged, live, wsIndexId, indexPlace.home);
    });
  } finally {
    staged.close();
  }
}

/** The seed's clock at `at`, in this machine's local timezone offset at that moment. */
export const seedTimeAt = (at: number) =>
  createSeedTime({
    seedAt: at,
    zoneOffsetMs: -new Date(at).getTimezoneOffset() * 60_000,
  });

const isLocaleMember = (locale: DemoLocaleId, userId: string): boolean =>
  localeWorkspaceMeta(locale).memberUserIds.some((id) => id === userId);

const localeWorkspaceRef = (locale: DemoLocaleId): WorkspaceRef => {
  const meta = localeWorkspaceMeta(locale);
  return { id: meta.id, name: meta.name, seeding: null };
};

/** Lazy staged seeder for `demo-ws-{ar,fa,fr,es}` with O(1) ready checks and per-locale in-flight dedupe. */
export function createLocaleSeeder(options: LocaleSeederOptions): LocaleSeeder {
  const { dataDir, storage, renderPdf, seedAt, onAdopted } = options;
  const loadBundle = options.loadBundle ?? loadLocaleSeedBundle;
  const removeStaging =
    options.removeStaging ??
    ((dir: string) => rm(dir, { recursive: true, force: true }));
  const inFlight = new Map<DemoLocaleId, Promise<WorkspaceRef>>();
  const activeRuns = new Set<Promise<unknown>>();

  const isAdopted = (locale: DemoLocaleId): boolean => {
    const meta = localeWorkspaceMeta(locale);
    const wsIndexId = indexDocId("workspace", meta.id);
    const place = storage.directory.placeOf(wsIndexId);
    if (
      place === null ||
      place.kind !== "index" ||
      place.home.kind !== "project" ||
      place.home.id !== wsIndexId
    )
      return false;
    if (storage.directory.tombstoneOf(wsIndexId) !== null) return false;
    const roles = storage.directory.rolesOf(wsIndexId);
    const holders = new Set(roles.map((r) => r.userId));
    return (
      meta.memberUserIds.every((id) => holders.has(id)) &&
      roles.some((r) => r.role === "owner")
    );
  };

  const isSeeded = (locale: DemoLocaleId): boolean =>
    !inFlight.has(locale) && isAdopted(locale);

  /** The newly adopted studio's private staging directory, or null if already live. */
  async function runStageAndAdopt(
    locale: DemoLocaleId,
  ): Promise<string | null> {
    if (isAdopted(locale)) return null;
    const meta = localeWorkspaceMeta(locale);
    const bundle = await loadBundle(locale);
    const liveDataDir = join(dataDir, "data");
    const stagingRoot = join(liveDataDir, "staging");
    await mkdir(stagingRoot, { recursive: true });
    const stagingDir = await mkdtemp(
      join(stagingRoot, `${LOCALE_STAGING_PREFIX}${locale}-`),
    );
    let seedServer: Awaited<ReturnType<typeof createSeedServer>> | null = null;
    try {
      const now = seedAt();
      seedServer = await createSeedServer({
        dataDir: stagingDir,
        scratch: true,
        seedAt: now,
        rng: createRng(meta.prngSeed),
        renderPdf,
      });
      const driver = createSeedDriver({
        target: seedServer,
        random: createRng(meta.prngSeed + DRIVER_SEED_OFFSET).next,
      });
      await seedLocaleBundle(driver, bundle, { time: seedTimeAt(now) });
      await driver.writeEdits();
      await seedServer.close();
      seedServer = null;
      const homes = new Set<string>([
        workspaceHome(meta.id),
        ...bundle.projects.map((p) =>
          projectHome(localeProjectId(locale, p.slug)),
        ),
      ]);
      adoptLocaleStaging({
        live: storage,
        stagingDir,
        liveDataDir,
        workspaceId: meta.id,
        homes,
      });
      return stagingDir;
    } catch (error) {
      if (seedServer !== null) {
        await seedServer.close().catch(() => {});
      }
      await rm(stagingDir, { recursive: true, force: true }).catch(() => {});
      throw error;
    }
  }

  return {
    async ensure(locale, userId) {
      if (!isDemoLocaleId(locale) || !isLocaleMember(locale, userId))
        return null;
      if (isSeeded(locale)) return localeWorkspaceRef(locale);
      let pending = inFlight.get(locale);
      if (pending === undefined) {
        let run: Promise<WorkspaceRef> | null = null;
        run = (async (): Promise<WorkspaceRef> => {
          try {
            const stagingDir = await runStageAndAdopt(locale);
            if (inFlight.get(locale) === run) inFlight.delete(locale);
            if (stagingDir !== null) {
              try {
                onAdopted?.(localeWorkspaceId(locale));
              } finally {
                // The studio is durable. Only shutdown needs to wait for removal
                // of this run's private directory. Startup sweeps any leftovers.
                const cleanup = retryTransientFsAsync(() =>
                  removeStaging(stagingDir),
                )
                  .catch(() => {})
                  .finally(() => activeRuns.delete(cleanup));
                activeRuns.add(cleanup);
              }
            }
            return localeWorkspaceRef(locale);
          } finally {
            if (inFlight.get(locale) === run) inFlight.delete(locale);
            if (run !== null) activeRuns.delete(run);
          }
        })();
        inFlight.set(locale, run);
        activeRuns.add(run);
        pending = run;
      }
      return pending;
    },
    async drain() {
      while (activeRuns.size > 0) await Promise.allSettled(activeRuns);
    },
    isHomeReady(home) {
      const locale = localeForReservedHome(home);
      return locale === null || isSeeded(locale);
    },
    workspaceOf(userId, locale) {
      if (!isDemoLocaleId(locale) || !isLocaleMember(locale, userId))
        return null;
      return isSeeded(locale) ? localeWorkspaceRef(locale) : null;
    },
    seededWorkspaceIds(userId) {
      return LOCALE_DEMO_WORKSPACES.filter(
        (ws) =>
          ws.memberUserIds.some((id) => id === userId) && isSeeded(ws.locale),
      ).map((ws) => ws.id);
    },
  };
}
