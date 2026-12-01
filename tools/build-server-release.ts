// Compiles the six release server binaries and archives the web app concurrently.
import { existsSync, mkdirSync } from "node:fs";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";

export const SERVER_RELEASE_TARGETS = [
  "bun-darwin-arm64",
  "bun-darwin-x64",
  "bun-linux-x64",
  "bun-linux-arm64",
  "bun-windows-x64",
  "bun-windows-arm64",
] as const;

export type ServerReleaseTarget = (typeof SERVER_RELEASE_TARGETS)[number];

/** Returns the `bun build --compile` command for one server release target. */
export function serverCompileArgs(
  target: ServerReleaseTarget,
  outDir: string,
): string[] {
  return [
    "build",
    "--compile",
    "--minify",
    "--bytecode",
    "--format=esm",
    "--no-compile-autoload-dotenv",
    "--no-compile-autoload-bunfig",
    `--target=${target}`,
    "apps/server/src/main.ts",
    "apps/server/src/checkpoint-worker.ts",
    "--outfile",
    join(outDir, `manent-${target.slice("bun-".length)}`),
  ];
}

/** Resolves the release output directory relative to `cwd`, preserving absolute paths. */
export function resolveReleaseOutDir(cwd: string, outDir: string): string {
  return resolve(cwd, outDir);
}

/** Resolves an optional `MANENT_PREBUILT_WEB_DIR` override relative to `cwd`, or null when unset. */
export function resolvePrebuiltWebDir(
  env: Readonly<Record<string, string | undefined>>,
  cwd: string,
): string | null {
  const raw = env.MANENT_PREBUILT_WEB_DIR?.trim();
  return raw ? resolve(cwd, raw) : null;
}

async function runChecked(
  cmd: string[],
  label: string,
  cwd: string,
): Promise<void> {
  const proc = Bun.spawn(cmd, {
    cwd,
    stdout: "inherit",
    stderr: "inherit",
  });
  const code = await proc.exited;
  if (code !== 0) throw new Error(`${label} exited with code ${code}`);
}

async function tarStagedDist(
  sourceDir: string,
  archive: string,
): Promise<void> {
  const stage = await mkdtemp(join(tmpdir(), "manent-web-archive-"));
  try {
    await cp(sourceDir, join(stage, "apps", "web", "dist"), {
      recursive: true,
    });
    await runChecked(
      ["tar", "-czf", "manent-web.tar.gz", "apps/web/dist"],
      "web-archive",
      stage,
    );
    await cp(join(stage, "manent-web.tar.gz"), archive);
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

async function tarDefaultDist(
  cwd: string,
  archive: string,
  relArchive: string,
): Promise<void> {
  // Use a relative tar path when safe so MSYS/GNU tar on Windows never treats `D:\...` as a remote host.
  if (!relArchive.includes(":") && !relArchive.startsWith("/")) {
    await runChecked(
      ["tar", "-czf", relArchive, "apps/web/dist"],
      "web-archive",
      cwd,
    );
    return;
  }
  await tarStagedDist(join(cwd, "apps/web/dist"), archive);
}

/** Archives the web bundle as `manent-web.tar.gz` under `outDir`, reusing `MANENT_PREBUILT_WEB_DIR` when set. */
export async function archiveWebBundle(
  outDir: string,
  cwd: string,
  env: Readonly<Record<string, string | undefined>> = process.env,
): Promise<void> {
  const prebuilt = resolvePrebuiltWebDir(env, cwd);
  if (prebuilt !== null && !existsSync(join(prebuilt, "index.html")))
    throw new RangeError(
      `MANENT_PREBUILT_WEB_DIR (${prebuilt}) is missing index.html`,
    );
  const resolvedOutDir = resolveReleaseOutDir(cwd, outDir);
  mkdirSync(resolvedOutDir, { recursive: true });
  const defaultDist = resolve(cwd, "apps/web/dist");
  const archive = resolve(resolvedOutDir, "manent-web.tar.gz");
  const relArchive = relative(cwd, archive).replaceAll("\\", "/");
  if (prebuilt === null) {
    await runChecked([process.execPath, "apps/web/build.ts"], "web", cwd);
    await tarDefaultDist(cwd, archive, relArchive);
    return;
  }
  if (prebuilt === defaultDist) {
    await tarDefaultDist(cwd, archive, relArchive);
    return;
  }
  await tarStagedDist(prebuilt, archive);
}

async function buildRelease(outDir: string, cwd: string): Promise<void> {
  mkdirSync(resolveReleaseOutDir(cwd, outDir), { recursive: true });
  await Promise.all([
    ...SERVER_RELEASE_TARGETS.map((target) =>
      runChecked(
        [process.execPath, ...serverCompileArgs(target, outDir)],
        target,
        cwd,
      ),
    ),
    archiveWebBundle(outDir, cwd),
  ]);
}

if (import.meta.main) {
  const outDir = process.argv[2] ?? "server";
  await buildRelease(outDir, process.cwd());
}
