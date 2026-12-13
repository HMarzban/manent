// The installed demo's own server: the web server's entry run as a child process on a free loopback port.
import {
  cp,
  mkdtemp,
  readFile,
  rename,
  rm,
  rmdir,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { CONTROL_FILE } from "@manent/storage";

/** Each start takes a newly chosen free port. */
const CLOUD_START_ATTEMPTS = 3;
const HEALTH_POLL_MS = 100;
const CLOUD_START_LIMIT_MS = 30_000;
/** A packaged seed older than this is seeded again at first launch: its day would be days ago. */
const PACKAGED_SEED_MAX_AGE_MS = 21_600_000;
/** A seed still running this long is killed and counts as failed. */
const SEED_CHILD_TIMEOUT_MS = 120_000;
const TIMED_OUT = "the server did not answer in time";
const UNEXPECTED = "something unexpected stopped it";

export interface CloudProcess {
  /** `http://127.0.0.1:<port>`. */
  readonly url: string;
  /** Asks the server to finish its writes and exit, and resolves when it has. */
  stop(): Promise<void>;
}

/** `--no-orphans` ends the server with the app, however the app ends. */
export function cloudCommand(execPath: string, entry: string): string[] {
  return [execPath, "--no-orphans", entry];
}

interface EmbeddedCloudOptions {
  execPath: string;
  entry: string;
  dataDir: string;
  webDir: string;
  seedDir: string;
  /** A port free a moment ago; another process may take it before the server binds it. */
  freePort(): Promise<number>;
  fetch: typeof fetch;
  /** The clock a packaged seed's age is read with; absent, the system's. */
  now?: () => number;
}

/** The app's environment without its `MANENT_*` keys: the embedded cloud is configured by its four alone. */
function systemEnv(): Record<string, string | undefined> {
  return Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith("MANENT_")),
  );
}

type Attempt =
  { type: "ready"; cloud: CloudProcess } | { type: "exited"; code: number };

/** True when `/health` answers; false while nothing answers yet or `signal` aborts. */
async function answersHealth(
  url: string,
  fetcher: typeof fetch,
  signal: AbortSignal,
): Promise<boolean> {
  try {
    return (await fetcher(`${url}/health`, { signal })).ok;
  } catch {
    // refused or aborted: the server is not listening yet, or has exited
    return false;
  }
}

/** One child on one port: ready when `/health` answers, exited when it ends first. Throws at `deadlineAt`. */
async function attempt(
  options: EmbeddedCloudOptions,
  deadlineAt: number,
): Promise<Attempt> {
  const port = await options.freePort();
  const url = `http://127.0.0.1:${port}`;
  const child = Bun.spawn(cloudCommand(options.execPath, options.entry), {
    env: {
      ...systemEnv(),
      MANENT_DEMO: "1",
      MANENT_PORT: String(port),
      MANENT_DATA_DIR: options.dataDir,
      MANENT_WEB_DIR: options.webDir,
    },
    stdio: ["ignore", "ignore", "ignore"],
  });
  const stop = async (): Promise<void> => {
    child.kill("SIGTERM");
    await child.exited;
  };
  const exited = child.exited.then((code): Attempt => ({
    type: "exited",
    code,
  }));
  while (Date.now() < deadlineAt) {
    const polling = new AbortController();
    const signal = AbortSignal.any([
      polling.signal,
      AbortSignal.timeout(deadlineAt - Date.now()),
    ]);
    const answered = answersHealth(url, options.fetch, signal).then(
      (ok): Attempt | null =>
        ok ? { type: "ready", cloud: { url, stop } } : null,
    );
    const outcome = await Promise.race([exited, answered]);
    polling.abort();
    if (outcome !== null) return outcome;
    await Bun.sleep(HEALTH_POLL_MS);
  }
  await stop();
  throw new Error(
    `the embedded cloud did not answer within ${CLOUD_START_LIMIT_MS} ms`,
  );
}

const isFields = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** The seed.json of a seed folder; null when there is none or it is not an object. */
async function readSeedFile(
  dir: string,
): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = JSON.parse(
      await readFile(join(dir, "data", "seed.json"), "utf8"),
    );
    return isFields(parsed) ? parsed : null;
  } catch {
    // no packaged seed.json, or a garbled one: there is no age to read
    return null;
  }
}

/** The seed command's answer line: what it seeded at, or the reason it stopped. */
function readSeedAnswer(stdout: string): Record<string, unknown> {
  try {
    const answer: unknown = JSON.parse(
      stdout.trimEnd().split("\n").at(-1) ?? "",
    );
    return isFields(answer) ? answer : { failed: UNEXPECTED };
  } catch {
    // a child that printed no answer stopped before it could give one
    return { failed: UNEXPECTED };
  }
}

/** Populate the private staging folder with current demo dates and a new seed identity. */
async function seedAgain(
  options: EmbeddedCloudOptions,
  packaged: Record<string, unknown>,
): Promise<void> {
  const data = join(options.dataDir, "data");
  const child = Bun.spawn(
    [
      ...cloudCommand(options.execPath, options.entry),
      "seed",
      "--phase",
      "foreground",
      "--data-dir",
      options.dataDir,
    ],
    { env: systemEnv(), stdin: "ignore", stdout: "pipe", stderr: "ignore" },
  );
  const timer = setTimeout(() => child.kill("SIGKILL"), SEED_CHILD_TIMEOUT_MS);
  const stdout = await new Response(child.stdout).text();
  const code = await child.exited;
  clearTimeout(timer);
  const answer =
    child.signalCode === "SIGKILL"
      ? { failed: TIMED_OUT }
      : readSeedAnswer(stdout);
  if (
    code !== 0 ||
    typeof answer.failed === "string" ||
    !Number.isSafeInteger(answer.seedAt)
  ) {
    const reason =
      typeof answer.failed === "string" ? answer.failed : UNEXPECTED;
    throw new Error(
      `Couldn't create the demo data: ${reason}. Run make reset to try again.`,
    );
  }
  const seed = {
    ...packaged,
    seedId: crypto.randomUUID(),
    seedAt: answer.seedAt,
    skipped: Array.isArray(answer.skipped) ? answer.skipped : [],
  };
  const path = join(data, "seed.json");
  await writeFile(`${path}.tmp`, JSON.stringify(seed, null, 2) + "\n");
  await rename(`${path}.tmp`, path);
}

/**
 * Prepare either kind of seed beside the destination. Only staging folders
 * are disposable. A concurrent non-empty destination prevents the rename.
 */
async function firstSeed(options: EmbeddedCloudOptions): Promise<void> {
  try {
    await rmdir(options.dataDir);
  } catch (cause) {
    if (!isFields(cause) || cause.code !== "ENOENT")
      throw new Error("Cannot replace existing desktop data", { cause });
  }
  const packaged = await readSeedFile(options.seedDir);
  const seedAt = packaged?.seedAt;
  const now = options.now ?? Date.now;
  const old =
    typeof seedAt === "number" && now() - seedAt > PACKAGED_SEED_MAX_AGE_MS;
  // Collect the fixed-name scratch folder left by older installations.
  await rm(`${options.dataDir}.partial`, { recursive: true, force: true });
  const partial = await mkdtemp(`${options.dataDir}.partial-`);
  try {
    if (old && packaged !== null)
      await seedAgain({ ...options, dataDir: partial }, packaged);
    else await cp(options.seedDir, partial, { recursive: true });
    await rename(partial, options.dataDir);
  } catch (cause) {
    await rm(partial, { recursive: true, force: true });
    throw cause;
  }
}

/**
 * Reopen the existing cloud even if its demo marker is missing. Only an empty
 * destination may receive a packaged or freshly prepared seed. Resolve on
 * health, retrying an early child exit on another port up to three times.
 */
export async function startEmbeddedCloud(
  options: EmbeddedCloudOptions,
): Promise<CloudProcess> {
  const data = join(options.dataDir, "data");
  if (
    !(await Bun.file(join(data, "seed.json")).exists()) &&
    !(await Bun.file(join(data, CONTROL_FILE)).exists())
  )
    await firstSeed(options);
  const deadlineAt = Date.now() + CLOUD_START_LIMIT_MS;
  let code = 0;
  for (let tried = 0; tried < CLOUD_START_ATTEMPTS; tried += 1) {
    const outcome = await attempt(options, deadlineAt);
    if (outcome.type === "ready") return outcome.cloud;
    code = outcome.code;
  }
  throw new Error(
    `the embedded cloud exited with code ${code} before it answered, ${CLOUD_START_ATTEMPTS} times`,
  );
}
