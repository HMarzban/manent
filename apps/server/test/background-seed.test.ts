import { afterAll, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { STAGING_DONE, readSeedRun, writeSeedRun } from "../src/seed/adopt.ts";
import { stagingDirOf, startBackgroundSeed } from "../src/seed/background.ts";

const COMMAND_URL = pathToFileURL(
  join(import.meta.dir, "..", "src", "seed", "command.ts"),
).href;

const dirs: string[] = [];
afterAll(async () => {
  await Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true })));
});

test("stopping a seed this server did not start never signals the process its record names", async () => {
  const dataDir = await mkdtemp(join(tmpdir(), "manent-background-seed-"));
  dirs.push(dataDir);
  const other = Bun.spawn(["sleep", "30"]);
  const stagingDir = stagingDirOf(dataDir);
  await mkdir(stagingDir, { recursive: true });
  const now = Date.now();
  // a process that never ends, under a beat a second from lapsing, so that the stop's wait ends
  writeSeedRun(stagingDir, {
    pid: other.pid,
    startedAt: now,
    beatAt: now - 299_000,
    progress: { done: 3, total: 40 },
    failed: null,
    owner: process.pid,
  });
  const heard: number[][] = [];
  const seed = startBackgroundSeed({
    command: ["false"],
    dataDir,
    seedAt: now,
    owner: process.pid,
    onProgress: (done, total) => heard.push([done, total]),
    onDone: async () => {},
    onFailed: () => {},
  });
  await seed.stop();
  other.kill("SIGTERM");
  await other.exited;
  expect({
    heard,
    signal: other.signalCode,
    staging: await readdir(dirname(stagingDir)),
  }).toEqual({ heard: [[3, 40]], signal: "SIGTERM", staging: [] });
});

test("real background seed child finishes in a spaced data dir and reports progress and completion", async () => {
  const root = await mkdtemp(join(tmpdir(), "manent bg seed "));
  dirs.push(root);
  const dataDir = join(root, "demo data");
  const stepsFile = join(root, "tiny-steps.ts");
  const entryFile = join(root, "seed-entry.ts");
  await writeFile(
    stepsFile,
    `export const SEED_STEPS = [{ id: "tiny", workspace: "heavy", background: true, async run(ctx) { ctx.report(1, 1); return []; } }];\n`,
  );
  await writeFile(
    entryFile,
    `import { runSeedCommand } from ${JSON.stringify(COMMAND_URL)};
process.exit(await runSeedCommand([...process.argv.slice(2), "--steps", ${JSON.stringify(stepsFile)}]));
`,
  );
  const logs: string[] = [];
  const settled = Promise.withResolvers<
    | {
        outcome: "done";
        recordedProgress: { done: number; total: number } | null;
        hasDoneMarker: boolean;
      }
    | { outcome: string }
  >();
  const seed = startBackgroundSeed({
    command: [process.execPath, entryFile],
    dataDir,
    seedAt: Date.now(),
    owner: process.pid,
    onProgress: () => {},
    onDone: async () => {
      const staging = stagingDirOf(dataDir);
      settled.resolve({
        outcome: "done",
        recordedProgress: readSeedRun(staging)?.progress ?? null,
        hasDoneMarker: existsSync(join(staging, STAGING_DONE)),
      });
    },
    onFailed: (reason) => settled.resolve({ outcome: reason }),
    onLog: (line) => logs.push(line),
  });
  const result = await Promise.race([
    settled.promise,
    Bun.sleep(15_000).then(() => ({ outcome: "timed_out" })),
  ]);
  await seed.stop();
  expect({ ...result, logs }).toEqual({
    outcome: "done",
    logs: [],
    recordedProgress: { done: 1, total: 1 },
    hasDoneMarker: true,
  });
});

test("a failing background seed child surfaces its stderr detail via onLog while keeping onFailed clean", async () => {
  const root = await mkdtemp(join(tmpdir(), "manent bg fail "));
  dirs.push(root);
  const dataDir = join(root, "demo data");
  const crashEntry = join(root, "crash-entry.ts");
  await writeFile(
    crashEntry,
    `console.error("BOOM_DIAGNOSTIC_STACK_42");\nprocess.exit(1);\n`,
  );
  const logs: string[] = [];
  const failed = Promise.withResolvers<string>();
  const seed = startBackgroundSeed({
    command: [process.execPath, crashEntry],
    dataDir,
    seedAt: Date.now(),
    owner: process.pid,
    onProgress: () => {},
    onDone: async () => {},
    onFailed: (reason) => failed.resolve(reason),
    onLog: (line) => logs.push(line),
  });
  const reason = await Promise.race([
    failed.promise,
    Bun.sleep(10_000).then(() => "timed_out"),
  ]);
  await seed.stop();
  expect(reason).toBe("something unexpected stopped it");
  expect(logs.join("\n")).toContain("BOOM_DIAGNOSTIC_STACK_42");
});
