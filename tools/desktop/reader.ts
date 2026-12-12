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
import { pageVersion } from "./node-client.ts";

async function checkReader(app: string, version: string): Promise<void> {
  const install = installOf(app);
  if (isRunning(install))
    throw new Error("close the installed app before the rehearsal");
  const dataDir = await mkdtemp(join(tmpdir(), "manent-reader-"));
  const offline = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch: () => new Response("", { status: 503 }),
  });
  try {
    for (const phase of ["write", "read"]) {
      const { spawnedAt } = launch(app, dataDir, offline.url.origin);
      try {
        const node = await firstFrame(dataDir, spawnedAt);
        if ((await pageVersion(node)) !== version)
          throw new Error(`expected version ${version} during ${phase}`);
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
  await checkReader(app, version);
  const report = {
    version,
    platform: process.platform,
    system: release(),
    arch: process.arch,
    renderer: "Chromium on the installed local node",
    offlineRestart: true,
    readerCopies: ["default", "named", "omitted"],
  };
  await mkdir("results", { recursive: true });
  await writeFile(
    join("results", `desktop-reader-${process.platform}.json`),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(JSON.stringify(report));
}
