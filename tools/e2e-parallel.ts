// Runs E2E browsers or single-engine shards concurrently, building the web app once and isolating each worker's port, web folder and Playwright output folder.
import { mkdtempSync, rmSync } from "node:fs";
import { cp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const E2E_ENGINES = ["chromium", "firefox", "webkit"] as const;
export type E2eEngine = (typeof E2E_ENGINES)[number];

const DEFAULT_BASE_PORT = 4800;
const PORT_STRIDE = 10;

export interface EnginePlan {
  engine: E2eEngine;
  port: number;
  webDir: string;
  outputDir: string;
  args: string[];
}

export interface ShardPlan {
  label: string;
  engine: E2eEngine;
  shard: number;
  totalShards: number;
  port: number;
  webDir: string;
  outputDir: string;
  args: string[];
}

export interface ParallelE2eCli {
  engine: E2eEngine | null;
  shards: number;
  extraArgs: string[];
}

const isEngine = (value: string): value is E2eEngine =>
  E2E_ENGINES.some((engine) => engine === value);

function parsePositiveInt(raw: string, flag: string): number {
  if (!/^\d+$/.test(raw))
    throw new RangeError(`${flag} must be a positive integer, not "${raw}"`);
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed < 1)
    throw new RangeError(`${flag} must be a positive integer, not "${raw}"`);
  return parsed;
}

/** Parses `--engine` and `--shards` options while forwarding all remaining Playwright arguments verbatim. */
export function parseE2eParallelArgs(argv: readonly string[]): ParallelE2eCli {
  let engine: E2eEngine | null = null;
  let shards: number | null = null;
  const extraArgs: string[] = [];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg === "--") {
      extraArgs.push(...argv.slice(i + 1));
      break;
    }
    if (arg === "--engine" || arg.startsWith("--engine=")) {
      const value =
        arg === "--engine" ? argv[++i] : arg.slice("--engine=".length);
      if (value === undefined || !isEngine(value))
        throw new RangeError(
          `--engine must be one of ${E2E_ENGINES.join(", ")}, not "${value ?? ""}"`,
        );
      engine = value;
      continue;
    }
    if (arg === "--shards" || arg.startsWith("--shards=")) {
      const value =
        arg === "--shards" ? argv[++i] : arg.slice("--shards=".length);
      if (value === undefined)
        throw new RangeError("--shards must be a positive integer");
      shards = parsePositiveInt(value, "--shards");
      continue;
    }
    extraArgs.push(arg);
  }

  if (shards !== null && engine === null)
    throw new RangeError(
      `--shards requires --engine=<${E2E_ENGINES.join("|")}>`,
    );

  return { engine, shards: shards ?? 1, extraArgs };
}

/** Builds per-engine port, build folder, output folder and Playwright argument lists. */
export function planE2eRuns(options: {
  basePort: number;
  webDirs: Readonly<Record<E2eEngine, string>>;
  extraArgs?: readonly string[];
}): EnginePlan[] {
  const extra = options.extraArgs ?? [];
  return E2E_ENGINES.map((engine, index) => {
    const outputDir = `test-results-${engine}`;
    return {
      engine,
      port: options.basePort + index * PORT_STRIDE,
      webDir: options.webDirs[engine],
      outputDir,
      args: [
        "run",
        "--filter",
        "@manent/e2e",
        "test",
        `--project=${engine}`,
        `--output=${outputDir}`,
        ...extra,
      ],
    };
  });
}

/** Builds single-engine N-shard port, isolated web folder, output folder and Playwright argument lists. */
export function planShardedE2eRuns(options: {
  engine: E2eEngine;
  shards: number;
  basePort: number;
  webDirs: readonly string[];
  extraArgs?: readonly string[];
}): ShardPlan[] {
  if (!Number.isSafeInteger(options.shards) || options.shards < 1)
    throw new RangeError(
      `shards must be a positive integer, not ${options.shards}`,
    );
  if (options.webDirs.length !== options.shards)
    throw new RangeError(
      `expected ${options.shards} webDirs, received ${options.webDirs.length}`,
    );
  const extra = options.extraArgs ?? [];
  return Array.from({ length: options.shards }, (_, index) => {
    const shard = index + 1;
    const outputDir =
      options.shards === 1
        ? `test-results-${options.engine}`
        : `test-results-${options.engine}-shard-${shard}`;
    const shardArgs =
      options.shards > 1 ? [`--shard=${shard}/${options.shards}`] : [];
    return {
      label:
        options.shards === 1
          ? options.engine
          : `${options.engine}#${shard}/${options.shards}`,
      engine: options.engine,
      shard,
      totalShards: options.shards,
      port: options.basePort + index * PORT_STRIDE,
      webDir: options.webDirs[index]!,
      outputDir,
      args: [
        "run",
        "--filter",
        "@manent/e2e",
        "test",
        `--project=${options.engine}`,
        `--output=${outputDir}`,
        ...shardArgs,
        ...extra,
      ],
    };
  });
}

async function pipePrefixed(
  stream: ReadableStream<Uint8Array>,
  prefix: string,
  write: (chunk: string) => void,
): Promise<void> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffered = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffered += decoder.decode(value, { stream: true });
      const lines = buffered.split("\n");
      buffered = lines.pop() ?? "";
      for (const line of lines) write(`${prefix}${line}\n`);
    }
    const tail = buffered + decoder.decode();
    if (tail !== "") write(`${prefix}${tail}\n`);
  } finally {
    reader.releaseLock();
  }
}

async function buildSharedWeb(webDir: string): Promise<void> {
  const proc = Bun.spawn([process.execPath, "apps/web/build.ts"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      MANENT_FLAVOUR: "test",
      MANENT_WEB_DIR: webDir,
    },
    stdout: "inherit",
    stderr: "inherit",
  });
  const code = await proc.exited;
  if (code !== 0) throw new Error(`apps/web/build.ts exited with code ${code}`);
}

interface WorkerRun {
  label: string;
  port: number;
  webDir: string;
  args: string[];
}

async function runAll(argv: readonly string[]): Promise<number> {
  const cli = parseE2eParallelArgs(argv);
  const parsedPort = Number(process.env.MANENT_E2E_PORT);
  const basePort =
    Number.isInteger(parsedPort) && parsedPort > 0
      ? parsedPort
      : DEFAULT_BASE_PORT;

  const baseWebDir = mkdtempSync(join(tmpdir(), "manent-e2e-web-base-"));
  const tempDirs: string[] = [baseWebDir];

  let runs: WorkerRun[];
  if (cli.engine !== null) {
    const webDirs = Array.from({ length: cli.shards }, (_, index) => {
      const dir = mkdtempSync(
        join(tmpdir(), `manent-e2e-${cli.engine}-shard-${index + 1}-`),
      );
      tempDirs.push(dir);
      return dir;
    });
    runs = planShardedE2eRuns({
      engine: cli.engine,
      shards: cli.shards,
      basePort,
      webDirs,
      extraArgs: cli.extraArgs,
    });
  } else {
    const dirs = {
      chromium: mkdtempSync(join(tmpdir(), "manent-e2e-chromium-")),
      firefox: mkdtempSync(join(tmpdir(), "manent-e2e-firefox-")),
      webkit: mkdtempSync(join(tmpdir(), "manent-e2e-webkit-")),
    } satisfies Record<E2eEngine, string>;
    tempDirs.push(...Object.values(dirs));
    runs = planE2eRuns({
      basePort,
      webDirs: dirs,
      extraArgs: cli.extraArgs,
    }).map((plan) => ({
      label: plan.engine,
      port: plan.port,
      webDir: plan.webDir,
      args: plan.args,
    }));
  }

  try {
    await buildSharedWeb(baseWebDir);
    await Promise.all(
      runs.map((plan) => cp(baseWebDir, plan.webDir, { recursive: true })),
    );
    const results = await Promise.all(
      runs.map(async (plan) => {
        const prefix = `[${plan.label}] `;
        const proc = Bun.spawn([process.execPath, ...plan.args], {
          cwd: process.cwd(),
          env: {
            ...process.env,
            MANENT_FLAVOUR: "test",
            MANENT_DEMO_SKIP_INSTALL: "1",
            MANENT_DEMO_SKIP_BUILD: "1",
            MANENT_SKIP_BACKGROUND_SEED: "1",
            MANENT_E2E_PORT: String(plan.port),
            MANENT_WEB_DIR: plan.webDir,
          },
          stdout: "pipe",
          stderr: "pipe",
        });
        await Promise.all([
          pipePrefixed(proc.stdout, prefix, (s) => process.stdout.write(s)),
          pipePrefixed(proc.stderr, prefix, (s) => process.stderr.write(s)),
        ]);
        const code = await proc.exited;
        return { label: plan.label, code };
      }),
    );
    const nonZero = results.filter((r) => r.code !== 0);
    if (nonZero.length > 0) {
      for (const r of nonZero)
        console.error(`${r.label} exited with code ${r.code}`);
      return nonZero[0]!.code;
    }
    return 0;
  } finally {
    for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  process.exit(await runAll(process.argv.slice(2)));
}
