// Lazy staged seeding for non-English demo studios (ADR 0098): staged createSeedServer + atomic adoption,
// single-flight per-locale deduplication and stale staging cleanup on startup.
import { randomUUID } from "node:crypto";
import { existsSync, renameSync } from "node:fs";
import { mkdir, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import {
  LOCALE_DEMO_WORKSPACES,
  createRng,
  createSeedTime,
  isDemoLocaleId,
  loadLocaleSeedBundle,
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
import type { DocDirectory, Home, Storage } from "@manent/storage";
import { indexDocId, projectHome, workspaceHome } from "@manent/sync-protocol";
import type { WorkspaceRef } from "@manent/sync-protocol";
import { retryTransientFs } from "./adopt.ts";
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
}

/** A home's SQLite files (main log + checkpoints, plus WAL/SHM tails). */
const filesOf = (home: string): string[] => {
  const base = home.replace(":", "-");
  return [".sqlite", ".checkpoints.sqlite"].flatMap((end) =>
    ["", "-wal", "-shm"].map((side) => `${base}${end}${side}`),
  );
};

function placeAs(
  staged: DocDirectory,
  live: DocDirectory,
  docId: string,
  home: Home,
): void {
  const place = staged.placeOf(docId);
  if (place === null) return;
  const roles = staged.rolesOf(docId);
  const owner = roles.find((r) => r.role === "owner")?.userId ?? "";
  live.place(docId, home, place.kind, owner);
  for (const { userId, role, capabilities } of roles)
    if (live.roleOf(docId, userId) === null)
      live.setRole(docId, userId, role, capabilities);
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

/**
 * Moves a staged locale studio into `<dataDir>/data` and registers its directory entries in one live transaction,
 * placing the workspace index last as the atomic visibility marker. Never touches `user:*` files.
 */
async function adoptLocaleStaging(options: {
  live: Storage;
  stagingDir: string;
  liveDataDir: string;
  workspaceId: LocaleWorkspaceId;
  homes: ReadonlySet<string>;
}): Promise<void> {
  const { live, stagingDir, liveDataDir, workspaceId, homes } = options;
  for (const home of homes) {
    for (const name of filesOf(home)) {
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
        for (const docId of staged.directory.documentsIn(home))
          if (docId !== wsIndexId)
            placeAs(staged.directory, live.directory, docId, home);
      }
      for (const row of staged.trash.listByWorkspace(wsIndexId))
        live.trash.put(row);
      const indexPlace = staged.directory.placeOf(wsIndexId);
      if (indexPlace !== null)
        placeAs(staged.directory, live.directory, wsIndexId, indexPlace.home);
    });
  } finally {
    staged.close();
  }
  await rm(stagingDir, { recursive: true, force: true });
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
export function createLocaleSeeder(
  options: LocaleSeederOptions,
): DemoLocaleSeed {
  const { dataDir, storage, renderPdf, seedAt, onAdopted } = options;
  const loadBundle = options.loadBundle ?? loadLocaleSeedBundle;
  const inFlight = new Map<DemoLocaleId, Promise<WorkspaceRef>>();

  const isSeeded = (locale: DemoLocaleId): boolean =>
    storage.directory.placeOf(
      indexDocId("workspace", localeWorkspaceId(locale)),
    ) !== null;

  async function runStageAndAdopt(locale: DemoLocaleId): Promise<WorkspaceRef> {
    if (isSeeded(locale)) return localeWorkspaceRef(locale);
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
      await adoptLocaleStaging({
        live: storage,
        stagingDir,
        liveDataDir,
        workspaceId: meta.id,
        homes,
      });
      onAdopted?.(meta.id);
      return localeWorkspaceRef(locale);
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
        pending = runStageAndAdopt(locale).finally(() => {
          inFlight.delete(locale);
        });
        inFlight.set(locale, pending);
      }
      return pending;
    },
    workspaceOf(userId, locale) {
      if (!isDemoLocaleId(locale) || !isLocaleMember(locale, userId))
        return null;
      return isSeeded(locale) ? localeWorkspaceRef(locale) : null;
    },
    seededWorkspaceIds(userId) {
      return LOCALE_DEMO_WORKSPACES.filter(
        (ws) =>
          ws.memberUserIds.some((id) => id === userId) &&
          storage.directory.placeOf(indexDocId("workspace", ws.id)) !== null,
      ).map((ws) => ws.id);
    },
  };
}
