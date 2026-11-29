// The demo's data/seed.json: written last, once the seed command has seeded the data folder whole;
// kept while the build seeds the same content, replaced by a reset.
import { cp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { SEED_CAPABILITIES, buildSeed } from "@manent/demo";
import type { SeedManifest, SkippedAction } from "@manent/demo";

export interface SeedFile {
  /** A new random UUID on every seeding, so that a client can tell one seed from the next. */
  seedId: string;
  fingerprint: string;
  manifest: SeedManifest;
  /** The moment the data was seeded at, epoch ms. */
  seedAt: number;
  /** What this build's server could not do, and so left out. */
  skipped: SkippedAction[];
}

/** A seed that did not finish: `reason` is one clause; the message is the sentence the terminal shows. */
export class SeedCommandError extends Error {
  readonly reason: string;

  constructor(reason: string) {
    super(
      `Couldn't create the demo data: ${reason}. Run make reset to try again.`,
    );
    this.name = "SeedCommandError";
    this.reason = reason;
  }
}

const ROOT = join(import.meta.dir, "..", "..");
/** A foreground seed still running this long is killed and counts as failed. */
const SEED_CHILD_TIMEOUT_MS = 240_000;
const TIMED_OUT = "the server did not answer in time";
const UNEXPECTED = "something unexpected stopped it";

const isFields = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isSkipped = (value: unknown): value is SkippedAction =>
  isFields(value) &&
  typeof value.step === "string" &&
  SEED_CAPABILITIES.some((c) => c === value.capability) &&
  typeof value.what === "string";

/** SHA-256 of the manifest's JSON, in hex. */
export function seedFingerprint(manifest: SeedManifest): string {
  return new Bun.CryptoHasher("sha256")
    .update(JSON.stringify(manifest))
    .digest("hex");
}

/** The seed command's one line: what it seeded, or the reason it gives for failing; a reason of its own for anything else. */
function readAnswer(
  stdout: string,
): { seedAt: number; skipped: SkippedAction[] } | { failed: string } {
  let answer: unknown;
  try {
    answer = JSON.parse(stdout.trimEnd().split("\n").at(-1) ?? "");
  } catch {
    // a child that printed no answer stopped before it could give one
    return { failed: UNEXPECTED };
  }
  if (!isFields(answer)) return { failed: UNEXPECTED };
  if (typeof answer.failed === "string") return { failed: answer.failed };
  const { seedAt, skipped } = answer;
  if (!Number.isSafeInteger(seedAt) || !Array.isArray(skipped))
    return { failed: UNEXPECTED };
  return skipped.every(isSkipped)
    ? { seedAt: Number(seedAt), skipped }
    : { failed: UNEXPECTED };
}

/**
 * Runs the foreground seed into `<dataDir>/data` as a child process, at `seedAt` or, when null, at
 * the moment it starts; SeedCommandError when it does not finish.
 */
export async function runSeedChild(
  dataDir: string,
  seedAt: number | null,
): Promise<{ seedAt: number; skipped: SkippedAction[] }> {
  const at = seedAt === null ? [] : ["--seed-at", String(seedAt)];
  const child = Bun.spawn(
    [
      process.execPath,
      "apps/server/src/main.ts",
      "seed",
      "--phase",
      "foreground",
      "--data-dir",
      resolve(dataDir),
      ...at,
    ],
    { cwd: ROOT, stdin: "ignore", stdout: "pipe", stderr: "ignore" },
  );
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    child.kill("SIGKILL");
  }, SEED_CHILD_TIMEOUT_MS);
  const stdout = await new Response(child.stdout).text();
  const code = await child.exited;
  clearTimeout(timer);
  if (timedOut) throw new SeedCommandError(TIMED_OUT);
  const answer = readAnswer(stdout);
  if ("failed" in answer) throw new SeedCommandError(answer.failed);
  if (code !== 0) throw new SeedCommandError(UNEXPECTED);
  return answer;
}

/** Writes seed.json beside itself, then renames it into place, so it exists only for a whole seed. */
async function writeSeedFile(dataDir: string, file: SeedFile): Promise<void> {
  const path = join(dataDir, "data", "seed.json");
  const temporary = `${path}.${crypto.randomUUID()}.tmp`;
  await writeFile(temporary, JSON.stringify(file, null, 2) + "\n");
  await rename(temporary, path);
}

/** The background seed's staging claim, under `<dataDir>/data`. */
const STAGING_RUN = (dataDir: string): string =>
  join(dataDir, "data", "staging", "heavy", "run.json");
const REVOKED_RUN = JSON.stringify({
  pid: 0,
  startedAt: 0,
  beatAt: 0,
  progress: null,
  failed: "stopped",
  owner: null,
});
/** Same heartbeat ceiling as the server's staging adoption; older records are never waited on. */
const STAGING_BEAT_LIMIT_MS = 300_000;
const REVOKE_WAIT_MS = 10_000;
const REVOKE_POLL_MS = 50;

function isProcessAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM: it exists, run by another user; ESRCH: it has exited
    return isFields(error) && error.code === "EPERM";
  }
}

async function readStagingClaim(
  runPath: string,
): Promise<{ pid: number; beatAt: number; failed: string | null } | null> {
  let text: string;
  try {
    text = await readFile(runPath, "utf8");
  } catch {
    return null;
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isFields(value)) return null;
  const { pid, beatAt, failed } = value;
  if (
    !Number.isSafeInteger(pid) ||
    Number(pid) <= 0 ||
    !Number.isSafeInteger(beatAt) ||
    Number(beatAt) < 0 ||
    (failed !== null && typeof failed !== "string")
  )
    return null;
  return { pid: Number(pid), beatAt: Number(beatAt), failed };
}

async function writeRevokedClaim(runPath: string): Promise<void> {
  const temporary = `${runPath}.${crypto.randomUUID()}.tmp`;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    try {
      await writeFile(temporary, REVOKED_RUN);
      await rename(temporary, runPath);
      return;
    } catch (error) {
      await rm(temporary, { force: true }).catch(() => {});
      if (isMissing(error)) return;
      if (attempt === 9) return;
      await Bun.sleep(25);
    }
  }
}

/**
 * Revokes any live background staging seed's claim without signalling its pid: the seed's watch
 * checks `run.json` every 100 ms and exits itself once its pid is no longer named there, releasing
 * open SQLite handles before `rm(data)` runs (critical on Windows).
 */
async function revokeStagingSeed(dataDir: string): Promise<void> {
  const runPath = STAGING_RUN(dataDir);
  const claim = await readStagingClaim(runPath);
  if (claim === null) return;
  await writeRevokedClaim(runPath);
  const now = Date.now();
  const active =
    claim.failed === null &&
    claim.pid !== process.pid &&
    claim.beatAt <= now &&
    now - claim.beatAt < STAGING_BEAT_LIMIT_MS;
  if (!active) return;
  const deadline = now + REVOKE_WAIT_MS;
  while (Date.now() < deadline && isProcessAlive(claim.pid)) {
    const current = await readStagingClaim(runPath);
    if (current !== null && current.pid === claim.pid)
      await writeRevokedClaim(runPath);
    await Bun.sleep(REVOKE_POLL_MS);
  }
}

const FAST_RESET_SNAPSHOT = ".seed-snapshot";

const isFastResetEnabled = (): boolean =>
  process.env["MANENT_DEMO_FAST_RESET"] === "1";

async function saveFastSnapshot(dataDir: string): Promise<void> {
  if (!isFastResetEnabled()) return;
  const data = join(dataDir, "data");
  const snapshot = join(dataDir, FAST_RESET_SNAPSHOT);
  await rm(snapshot, {
    recursive: true,
    force: true,
    maxRetries: 10,
    retryDelay: 100,
  });
  await cp(data, snapshot, { recursive: true });
}

async function restoreFastSnapshot(
  dataDir: string,
  manifest: SeedManifest,
): Promise<SeedFile | null> {
  if (!isFastResetEnabled()) return null;
  const snapshot = join(dataDir, FAST_RESET_SNAPSHOT);
  let text: string;
  try {
    text = await readFile(join(snapshot, "seed.json"), "utf8");
  } catch {
    return null;
  }
  let stored: unknown;
  try {
    stored = JSON.parse(text);
  } catch {
    return null;
  }
  const fingerprint = seedFingerprint(manifest);
  if (
    !isFields(stored) ||
    stored.fingerprint !== fingerprint ||
    !Array.isArray(stored.skipped) ||
    !stored.skipped.every(isSkipped)
  )
    return null;
  await revokeStagingSeed(dataDir);
  const data = join(dataDir, "data");
  await rm(data, {
    recursive: true,
    force: true,
    maxRetries: 20,
    retryDelay: 100,
  });
  await cp(snapshot, data, { recursive: true });
  const file: SeedFile = {
    seedId: crypto.randomUUID(),
    fingerprint,
    manifest,
    seedAt: Date.now(),
    skipped: stored.skipped,
  };
  await writeSeedFile(dataDir, file);
  return file;
}

/** Deletes `<dataDir>/data`, whatever a stopped seed left there, and seeds it again; on failure nothing is left. */
async function seedAgain(
  dataDir: string,
  manifest: SeedManifest,
): Promise<SeedFile> {
  await revokeStagingSeed(dataDir);
  const data = join(dataDir, "data");
  await rm(data, {
    recursive: true,
    force: true,
    maxRetries: 20,
    retryDelay: 100,
  });
  try {
    const { seedAt, skipped } = await runSeedChild(dataDir, null);
    const file: SeedFile = {
      seedId: crypto.randomUUID(),
      fingerprint: seedFingerprint(manifest),
      manifest,
      seedAt,
      skipped,
    };
    await writeSeedFile(dataDir, file);
    await saveFastSnapshot(dataDir);
    return file;
  } catch (error) {
    await rm(data, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 100,
    });
    throw error;
  }
}

/** The fingerprint stored in seed.json; null when the file cannot be parsed or holds none. Throws when there is no file. */
async function readStoredFingerprint(path: string): Promise<string | null> {
  const text = await readFile(path, "utf8");
  let stored: unknown;
  try {
    stored = JSON.parse(text);
  } catch {
    // a truncated or garbled file is stale, which the caller resets
    return null;
  }
  if (!isFields(stored)) return null;
  return typeof stored.fingerprint === "string" ? stored.fingerprint : null;
}

function isMissing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

/**
 * Seeds `dataDir` when it has no seed; "stale" when its seed was built otherwise, which is left
 * for the caller to reset. A complete seed is kept whatever its age. SeedCommandError when the
 * seed does not finish.
 */
export async function ensureSeed(
  dataDir: string,
): Promise<"created" | "present" | "stale"> {
  const manifest = await buildSeed();
  let stored: string | null;
  try {
    stored = await readStoredFingerprint(join(dataDir, "data", "seed.json"));
  } catch (error) {
    if (!isMissing(error)) throw error;
    await seedAgain(dataDir, manifest);
    return "created";
  }
  return stored === seedFingerprint(manifest) ? "present" : "stale";
}

/** Deletes `<dataDir>/data` and seeds it again, with a new seed id. SeedCommandError when the seed does not finish. */
export async function resetSeed(dataDir: string): Promise<SeedFile> {
  const manifest = await buildSeed();
  const restored = await restoreFastSnapshot(dataDir, manifest);
  if (restored !== null) return restored;
  return seedAgain(dataDir, manifest);
}
