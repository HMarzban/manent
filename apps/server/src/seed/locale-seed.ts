// Lazy staged seeding for non-English demo studios (ADR 0098): staged createSeedServer + atomic adoption,
// single-flight per-locale deduplication and stale staging cleanup on startup.
import { randomUUID } from "node:crypto";
import { existsSync, renameSync, rmSync } from "node:fs";
import { mkdir, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import {
  DEMO_LOCALE_IDS,
  LOCALE_DEMO_WORKSPACES,
  createRng,
  createSeedTime,
  isDemoLocaleId,
  loadLocaleSeedBundle,
  localeForDemoEntityId,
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
import { openSqliteStorage, parseHome } from "@manent/storage";
import type { Storage } from "@manent/storage";
import { indexDocId, projectHome, workspaceHome } from "@manent/sync-protocol";
import type { WorkspaceRef } from "@manent/sync-protocol";
import { filesOf, placeAs, retryTransientFs } from "./adopt.ts";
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
  /** Awaits all active in-flight locale seed operations without rejecting, for graceful shutdown. */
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

const isWalSidecar = (name: string): boolean =>
  name.endsWith("-wal") || name.endsWith("-shm");

/**
 * Moves a staged locale studio into `<dataDir>/data` and registers its directory entries in one live transaction,
 * placing the workspace index last as the atomic visibility marker. Never touches `user:*` files.
 */
export function adoptLocaleStaging(options: {
  live: Storage;
  stagingDir: string;
  liveDataDir: string;
  workspaceId: LocaleWorkspaceId;
  homes: ReadonlySet<string>;
}): void {
  const { live, stagingDir, liveDataDir, workspaceId, homes } = options;
  for (const home of homes) {
    const names = filesOf(home);
    // Unlink stale live WAL/SHM residuals first so re-adoption never replays an older WAL onto a newly renamed DB.
    for (const name of names) {
      if (!isWalSidecar(name)) continue;
      const stale = join(liveDataDir, name);
      if (existsSync(stale))
        retryTransientFs(() => rmSync(stale, { force: true }));
    }
    for (const name of names) {
      const from = join(stagingDir, name);
      if (existsSync(from))
        retryTransientFs(() => renameSync(from, join(liveDataDir, name)));
    }
  }
  const staged = openSqliteStorage({ dir: stagingDir, now: () => 0 });
  const wsIndexId = indexDocId("workspace", workspaceId);
  try {
    live.transaction(() => {
      for (const key of homes) {
        const home = parseHome(key);
        if (home === null) continue;
        for (const docId of staged.directory.documentsIn(home)) {
          if (docId === wsIndexId) continue;
          for (const existing of live.directory.rolesOf(docId))
            live.directory.removeRole(docId, existing.userId);
          placeAs(staged, live, docId, home);
        }
      }
      for (const row of staged.trash.listByWorkspace(wsIndexId))
        live.trash.put(row);
      const indexPlace = staged.directory.placeOf(wsIndexId);
      if (indexPlace !== null) {
        for (const existing of live.directory.rolesOf(wsIndexId))
          live.directory.removeRole(wsIndexId, existing.userId);
        placeAs(staged, live, wsIndexId, indexPlace.home);
      }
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
    ((dir: string) => rmSync(dir, { recursive: true, force: true }));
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

  async function runStageAndAdopt(locale: DemoLocaleId): Promise<{
    ref: WorkspaceRef;
    adopted: boolean;
    stagingDir: string | null;
  }> {
    if (isAdopted(locale))
      return {
        ref: localeWorkspaceRef(locale),
        adopted: false,
        stagingDir: null,
      };
    const meta = localeWorkspaceMeta(locale);
    const bundle = await loadBundle(locale);
    const liveDataDir = join(dataDir, "data");
    const stagingDir = join(
      liveDataDir,
      "staging",
      `${LOCALE_STAGING_PREFIX}${locale}-${randomUUID()}`,
    );
    await mkdir(stagingDir, { recursive: true });
    let seedServer: Awaited<ReturnType<typeof createSeedServer>> | null = null;
    try {
      const now = seedAt();
      seedServer = await createSeedServer({
        dataDir: stagingDir,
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
      return { ref: localeWorkspaceRef(locale), adopted: true, stagingDir };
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
            const { ref, adopted, stagingDir } = await runStageAndAdopt(locale);
            if (inFlight.get(locale) === run) inFlight.delete(locale);
            try {
              if (adopted) onAdopted?.(localeWorkspaceId(locale));
            } finally {
              if (stagingDir !== null) {
                await Promise.resolve()
                  .then(() => retryTransientFs(() => removeStaging(stagingDir)))
                  .catch(() => {});
              }
            }
            return ref;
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
