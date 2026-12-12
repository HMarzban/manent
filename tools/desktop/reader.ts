// Test the installed candidate twice, with its cloud unreachable and fresh browser state on both launches.
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { release, tmpdir } from "node:os";
import { join } from "node:path";
import {
  firstFrame,
  installOf,
  isRunning,
  launch,
  quit,
} from "./installed-app.ts";
import { observeNativeReader } from "./native-reader.ts";
import type { NativeReaderObservation } from "./native-reader.ts";
import { pageVersion } from "./node-client.ts";

export function checkReaderVersion(
  version: string,
  actual: string | null,
  phase: string,
): void {
  if (actual === version) return;
  const observed =
    actual !== null && /^\d+\.\d+\.\d+$/.test(actual)
      ? actual
      : "no valid version";
  throw new Error(
    `expected version ${version} during ${phase}, observed ${observed}`,
  );
}

async function checkReader(
  app: string,
  version: string,
): Promise<NativeReaderObservation | undefined> {
  const install = installOf(app);
  if (isRunning(install))
    throw new Error("close the installed app before the rehearsal");
  const dataDir = await mkdtemp(join(tmpdir(), "manent-reader-"));
  const offline = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch: () => new Response("", { status: 503 }),
  });
  let nativeReader: NativeReaderObservation | undefined;
  try {
    for (const phase of ["write", "read"]) {
      const { spawnedAt } = launch(app, dataDir, offline.url.origin);
      try {
        const node = await firstFrame(dataDir, spawnedAt);
        checkReaderVersion(version, await pageVersion(node), phase);
        if (phase === "write" && process.platform === "win32")
          nativeReader = await observeNativeReader(install, node);
        const check = Bun.spawn(
          [
            process.execPath,
            join(import.meta.dir, "../../e2e/offline/installed-reader.ts"),
            phase,
            dataDir,
          ],
          { stdout: "inherit", stderr: "inherit" },
        );
        if ((await check.exited) !== 0)
          throw new Error(`the offline reader check stopped during ${phase}`);
      } finally {
        await quit(install);
      }
    }
    return nativeReader;
  } finally {
    await offline.stop(true);
    await rm(dataDir, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 100,
    });
  }
}

if (import.meta.main) {
  const [app, version] = process.argv.slice(2);
  if (!app || !version)
    throw new RangeError("expected a launcher path and version");
  const nativeReader = await checkReader(app, version);
  const report = {
    version,
    platform: process.platform,
    system: release(),
    arch: process.arch,
    renderer: "Chromium on the installed local node",
    offlineRestart: true,
    readerCopies: ["default", "named", "omitted"],
    ...(nativeReader === undefined ? {} : { nativeReader }),
  };
  await mkdir("results", { recursive: true });
  await writeFile(
    join("results", `desktop-reader-${process.platform}.json`),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(JSON.stringify(report));
}
