// The staging directory of a background seed: the record of the seed writing it, and its move into the live data
// directory, in an order a crash cannot break.
import {
  existsSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  ORIGIN_LOAD,
  createDoc,
  jsonMap,
  loadDoc,
  updateMeta,
} from "@manent/crdt";
import { openSqliteStorage, parseHome } from "@manent/storage";
import type { Home, Storage } from "@manent/storage";
import { indexDocId } from "@manent/sync-protocol";
import { probeSeedCapabilities } from "./capabilities.ts";
import { createSeedDriver } from "./driver.ts";
import type { LiveTarget } from "./driver.ts";
import { isFields } from "./link.ts";
import { SEED_ORIGIN } from "./server.ts";

/** The empty file the seed writes once the staging seed is whole: adoption may start, and start again. */
export const STAGING_DONE = "done";
/** The seed's record, rewritten whole as it goes. */
export const STAGING_RUN = "run.json";

/** What a background seed records in its staging folder, so that a server started after it can follow it. */
export interface SeedRun {
  /** Which seed wrote it, with `startedAt`; never signalled, as another process may hold it since. */
  pid: number;
  startedAt: number;
  /** When it last rewrote its record, which it does every second it is free to while it runs. */
  beatAt: number;
  /** Projects written, of how many; null until the first is. */
  progress: { done: number; total: number } | null;
  /** The clause its failure is told with; null while it runs. */
  failed: string | null;
  /**
   * The process whose exit ends the seed: the demo's supervisor, which may stop and start the server
   * that started it, so that the server it starts next follows the seed; otherwise that server, which
   * no other server follows. Null for a seed started by hand.
   */
  owner: number | null;
}

const isCount = (value: unknown): value is number =>
  Number.isSafeInteger(value) && Number(value) >= 0;

const TRANSIENT_FS_CODES = new Set(["EPERM", "EACCES", "EBUSY"]);

interface RetryOptions {
  maxAttempts?: number;
  delayMs?: number;
}

function retryDelay(error: unknown, attempt: number, options?: RetryOptions) {
  if (
    attempt >= (options?.maxAttempts ?? 8) ||
    !isFields(error) ||
    typeof error.code !== "string" ||
    !TRANSIENT_FS_CODES.has(error.code)
  )
    throw error;
  return options?.delayMs ?? 15;
}

/** Retries brief Windows NTFS sharing violations while propagating other errors immediately. */
export function retryTransientFs<T>(work: () => T, options?: RetryOptions): T {
  for (let attempt = 1; ; attempt++) {
    try {
      return work();
    } catch (error) {
      const delayMs = retryDelay(error, attempt, options);
      if (delayMs > 0) Bun.sleepSync(delayMs);
    }
  }
}

/** Outside a transaction, leave the server free to answer while a lock clears. */
export async function retryTransientFsAsync(
  work: () => void | Promise<void>,
): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await work();
    } catch (error) {
      await Bun.sleep(retryDelay(error, attempt));
    }
  }
}

/** The record in `stagingDir`; null when there is none or it is not one. */
export function readSeedRun(stagingDir: string): SeedRun | null {
  let value: unknown;
  try {
    value = JSON.parse(
      retryTransientFs(() =>
        readFileSync(join(stagingDir, STAGING_RUN), "utf8"),
      ),
    );
  } catch {
    // no seed has started writing here yet; the record is only ever replaced whole
    return null;
  }
  if (!isFields(value)) return null;
  const { pid, startedAt, beatAt, progress, failed, owner } = value;
  if (!isCount(pid) || !isCount(startedAt) || !isCount(beatAt)) return null;
  if (failed !== null && typeof failed !== "string") return null;
  if (owner !== null && !isCount(owner)) return null;
  const run = { pid, startedAt, beatAt, failed, owner };
  if (progress === null) return { ...run, progress };
  if (!isFields(progress)) return null;
  const { done, total } = progress;
  return isCount(done) && isCount(total)
    ? { ...run, progress: { done, total } }
    : null;
}

/** Replaces the record in `stagingDir` whole, using a process-scoped temp path and retrying transient Windows locks. */
export function writeSeedRun(stagingDir: string, run: SeedRun): void {
  const path = join(stagingDir, STAGING_RUN);
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(run));
  try {
    retryTransientFs(() => renameSync(tmp, path));
  } catch (error) {
    rmSync(tmp, { force: true });
    throw error;
  }
}

/** True while the process `pid` exists, whoever runs it. */
export function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM: it exists, run by another user; ESRCH: it has exited
    return isFields(error) && error.code === "EPERM";
  }
}

/**
 * A record not rewritten for this long is a seed that has stopped, however it ended. The seed
 * beats every second, but building a project can hold it for most of a minute.
 */
export const BEAT_LIMIT_MS = 300_000;

/**
 * True while the seed the record names may still run at `now`: it has not failed, has rewritten its
 * record lately, and its process id has not exited. The id alone never proves the seed runs, since
 * another process may hold it since; a beat after `now` (a clock set back) is not a recent one.
 */
export function isSeedRunning(run: SeedRun, now: number): boolean {
  const since = now - run.beatAt;
  return (
    run.failed === null &&
    since >= 0 &&
    since < BEAT_LIMIT_MS &&
    isAlive(run.pid)
  );
}

interface AdoptOptions {
  live: Storage;
  stagingDir: string;
  dataDir: string;
  homes: ReadonlySet<string>;
}

/** A home's file and its checkpoints, beside the SQLite files that may still hold their tail. */
export const filesOf = (home: string): string[] => {
  const base = home.replace(":", "-");
  return [".sqlite", ".checkpoints.sqlite"].flatMap((end) =>
    ["", "-wal", "-shm"].map((side) => `${base}${end}${side}`),
  );
};

/** `docId` placed in `live` as `staged` placed it, with each role and non-own grant source `live` lacks. */
export function placeAs(
  staged: Pick<Storage, "directory" | "shareLinks">,
  live: Pick<Storage, "directory" | "shareLinks">,
  docId: string,
  home: Home,
): void {
  const place = staged.directory.placeOf(docId);
  if (place === null) return;
  const roles = staged.directory.rolesOf(docId);
  const grants = new Map(
    staged.shareLinks
      .grantsOf(docId)
      .map(({ userId, source }) => [userId, source]),
  );
  const owner = roles.find((r) => r.role === "owner")?.userId ?? "";
  live.directory.place(docId, home, place.kind, owner);
  for (const { userId, role, capabilities } of roles) {
    if (live.directory.roleOf(docId, userId) !== null) continue;
    live.directory.setRole(docId, userId, role, capabilities);
    const source = grants.get(userId);
    if (source !== undefined && source !== "own")
      live.shareLinks.grant(docId, userId, role, source);
  }
}

/** Reads Dana's seeded favourites from `staged` before staging is removed; null when empty or absent. */
function readStagedFavourites(
  staged: Storage,
  docId: string,
  home: Home,
): Readonly<Record<string, unknown>> | null {
  const { log, checkpoints } = staged.open(home);
  const row = log.get(docId);
  if (row === null) return null;
  const checkpoint = checkpoints.newest(docId, row.generation);
  const doc = checkpoint === null ? createDoc() : loadDoc(checkpoint.state);
  try {
    const from = checkpoint?.seq ?? 0;
    for (const { update } of log.tail(docId, row.generation, from, {
      quarantine: false,
    }).rows)
      doc.applyUpdate(update, ORIGIN_LOAD);
    const entries = jsonMap(doc, "favourites").entries();
    return Object.keys(entries).length === 0 ? null : entries;
  } finally {
    doc.destroy();
  }
}

/** Merges missing seeded favourites into Dana's live private index so open tabs receive them without clobbering edits. */
export async function mergeDanaFavourites(
  target: LiveTarget,
  entries: Readonly<Record<string, unknown>>,
): Promise<void> {
  await probeSeedCapabilities(target, SEED_ORIGIN);
  const driver = createSeedDriver({ target, random: Math.random });
  const session = await driver.open("dana", indexDocId("user", "dana"));
  try {
    await session.change((doc) => {
      const favourites = jsonMap(doc, "favourites");
      for (const [id, value] of Object.entries(entries))
        if (favourites.get(id) === null) favourites.set(id, value);
    });
  } finally {
    await session.close();
  }
}

/** Appends missing staged favourites directly to Dana's live private index when resuming offline before server listen. */
function applyStagedFavouritesToStorage(
  live: Storage,
  entries: Readonly<Record<string, unknown>>,
): void {
  const danaIndex = indexDocId("user", "dana");
  const danaHome: Home = { kind: "user", id: "dana" };
  if (live.directory.placeOf(danaIndex) === null) return;
  const file = live.open(danaHome);
  const row = file.log.get(danaIndex);
  if (row === null) return;
  const checkpoint = file.checkpoints.newest(danaIndex, row.generation);
  const doc = checkpoint === null ? createDoc() : loadDoc(checkpoint.state);
  try {
    const from = checkpoint?.seq ?? 0;
    for (const { update } of file.log.tail(danaIndex, row.generation, from, {
      quarantine: false,
    }).rows)
      doc.applyUpdate(update, ORIGIN_LOAD);
    const made: Uint8Array[] = [];
    const stop = doc.subscribe((update) => made.push(update));
    try {
      const favourites = jsonMap(doc, "favourites");
      for (const [id, value] of Object.entries(entries))
        if (favourites.get(id) === null) favourites.set(id, value);
    } finally {
      stop();
    }
    if (made.length === 0) return;
    file.transaction(() => {
      for (const update of made) {
        file.log.append({
          docId: danaIndex,
          generation: row.generation,
          update,
          userId: "dana",
          origin: "system",
          clocks: updateMeta(update).map(({ clientId, toClock }) => ({
            clientId,
            clock: toClock,
          })),
        });
      }
    });
  } finally {
    doc.destroy();
  }
}

/**
 * Moves a whole staging seed into the live data: (1) each home's files renamed into `dataDir`,
 * replacing any of the same name; (2) every document but the index placed, with its roles; (3)
 * last, the index, whose place is the mark that adoption is complete; (4) the staging removed.
 * Run again from (1) after a crash, it ends the same. Returns Dana's staged favourites when live
 * already held her private index so the caller can merge them live.
 */
export async function adoptStaging(
  options: AdoptOptions,
): Promise<Readonly<Record<string, unknown>> | null> {
  const { live, stagingDir, dataDir, homes } = options;
  const danaIndex = indexDocId("user", "dana");
  const danaHome: Home = { kind: "user", id: "dana" };
  const adoptDana =
    live.directory.placeOf(danaIndex) === null &&
    live.directory.documentsIn(danaHome).length === 0;
  for (const home of adoptDana ? [...homes, "user:dana"] : homes)
    for (const name of filesOf(home))
      if (existsSync(join(stagingDir, name)))
        await rename(join(stagingDir, name), join(dataDir, name));
  const staged = openSqliteStorage({ dir: stagingDir, now: () => 0 });
  const index = indexDocId("workspace", "heavy");
  let stagedFavourites: Readonly<Record<string, unknown>> | null = null;
  try {
    live.transaction(() => {
      for (const key of homes) {
        const home = parseHome(key);
        if (home === null) continue;
        for (const docId of staged.directory.documentsIn(home))
          if (docId !== index) placeAs(staged, live, docId, home);
      }
      if (adoptDana && staged.directory.placeOf(danaIndex) !== null)
        placeAs(staged, live, danaIndex, danaHome);
      else if (!adoptDana && staged.directory.placeOf(danaIndex) !== null)
        stagedFavourites = readStagedFavourites(staged, danaIndex, danaHome);
      for (const row of staged.trash.listByWorkspace(index))
        live.trash.put(row);
      const indexPlace = staged.directory.placeOf(index);
      if (indexPlace !== null) placeAs(staged, live, index, indexPlace.home);
    });
  } finally {
    staged.close();
  }
  await rm(stagingDir, { recursive: true, force: true });
  return stagedFavourites;
}

/**
 * The start-up rule for a staging directory a stopped server left: a whole seed is adopted, from
 * its first step again; a seed still running is left to run, for the server to follow; anything
 * else is removed with the staging folder.
 */
export async function resumeStaging(
  options: AdoptOptions,
): Promise<"adopted" | "running" | "cleared"> {
  const { stagingDir } = options;
  if (existsSync(join(stagingDir, STAGING_DONE))) {
    const stagedFavourites = await adoptStaging(options);
    if (stagedFavourites !== null)
      applyStagedFavouritesToStorage(options.live, stagedFavourites);
    return "adopted";
  }
  const run = readSeedRun(stagingDir);
  if (run !== null && isSeedRunning(run, Date.now())) return "running";
  await rm(dirname(stagingDir), { recursive: true, force: true });
  return "cleared";
}
