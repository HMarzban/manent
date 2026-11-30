import { afterAll, expect, test } from "bun:test";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { createTempTrees } from "@manent/testkit";
import {
  SERVER_RELEASE_TARGETS,
  archiveWebBundle,
  resolvePrebuiltWebDir,
  serverCompileArgs,
} from "../build-server-release.ts";
import { prebuiltSource, stageSeed, stageWeb } from "../desktop/build.ts";
import { E2E_ENGINES, planE2eRuns } from "../e2e-parallel.ts";

const trees = createTempTrees("manent-parallel-runners-");
afterAll(() => trees.removeAll());

test("planE2eRuns assigns distinct ports, web build dirs and project flags per engine", () => {
  const plans = planE2eRuns({
    basePort: 4800,
    webDirs: {
      chromium: "/tmp/c",
      firefox: "/tmp/f",
      webkit: "/tmp/w",
    },
    extraArgs: ["smoke"],
  });
  expect(E2E_ENGINES).toEqual(["chromium", "firefox", "webkit"]);
  expect(plans).toEqual([
    {
      engine: "chromium",
      port: 4800,
      webDir: "/tmp/c",
      args: [
        "run",
        "--filter",
        "@manent/e2e",
        "test",
        "--project",
        "chromium",
        "smoke",
      ],
    },
    {
      engine: "firefox",
      port: 4810,
      webDir: "/tmp/f",
      args: [
        "run",
        "--filter",
        "@manent/e2e",
        "test",
        "--project",
        "firefox",
        "smoke",
      ],
    },
    {
      engine: "webkit",
      port: 4820,
      webDir: "/tmp/w",
      args: [
        "run",
        "--filter",
        "@manent/e2e",
        "test",
        "--project",
        "webkit",
        "smoke",
      ],
    },
  ]);
});

test("serverCompileArgs targets all six release platforms with deterministic outfiles", () => {
  expect(SERVER_RELEASE_TARGETS).toEqual([
    "bun-darwin-arm64",
    "bun-darwin-x64",
    "bun-linux-x64",
    "bun-linux-arm64",
    "bun-windows-x64",
    "bun-windows-arm64",
  ]);
  expect(serverCompileArgs("bun-linux-arm64", "server")).toEqual([
    "build",
    "--compile",
    "--minify",
    "--bytecode",
    "--format=esm",
    "--no-compile-autoload-dotenv",
    "--no-compile-autoload-bunfig",
    "--target=bun-linux-arm64",
    "apps/server/src/main.ts",
    "apps/server/src/checkpoint-worker.ts",
    "--outfile",
    join("server", "manent-linux-arm64"),
  ]);
});

test("archiveWebBundle reuses MANENT_PREBUILT_WEB_DIR with canonical apps/web/dist tar layout", async () => {
  const root = await trees.tree({
    "prebuilt/index.html": "<!doctype html><title>ok</title>",
    "prebuilt/chunk.js": "console.log(1);",
  });
  const outDir = join(root, "out");
  mkdirSync(outDir, { recursive: true });
  expect(resolvePrebuiltWebDir({}, root)).toBeNull();
  expect(
    resolvePrebuiltWebDir({ MANENT_PREBUILT_WEB_DIR: "prebuilt" }, root),
  ).toBe(resolve(root, "prebuilt"));

  await archiveWebBundle("out", root, { MANENT_PREBUILT_WEB_DIR: "prebuilt" });
  const list = Bun.spawnSync([
    "tar",
    "-tzf",
    join(outDir, "manent-web.tar.gz"),
  ]);
  expect(list.exitCode).toBe(0);
  const entries = list.stdout.toString().trim().split(/\r?\n/).toSorted();
  expect(entries).toContain("apps/web/dist/index.html");
  expect(entries).toContain("apps/web/dist/chunk.js");

  await expect(
    archiveWebBundle("out", root, { MANENT_PREBUILT_WEB_DIR: "missing" }),
  ).rejects.toThrow("is missing index.html");
});

test("desktop staging reuses MANENT_PREBUILT_WEB_DIR and MANENT_PREBUILT_SEED_DIR without rebuilding", async () => {
  const root = await trees.tree({
    "web-src/index.html": "<!doctype html>",
    "web-src/third-party-notices.txt": "notices",
    "seed-src/data/seed.json": '{"seedId":"abc"}',
  });
  const webDest = join(root, "stage/web");
  const seedDest = join(root, "stage/seed");

  expect(prebuiltSource({}, "MANENT_PREBUILT_WEB_DIR", root)).toBeNull();
  expect(
    prebuiltSource(
      { MANENT_PREBUILT_WEB_DIR: "web-src" },
      "MANENT_PREBUILT_WEB_DIR",
      root,
    ),
  ).toBe(resolve(root, "web-src"));

  await Promise.all([
    stageWeb(webDest, root, { MANENT_PREBUILT_WEB_DIR: "web-src" }),
    stageSeed(seedDest, root, { MANENT_PREBUILT_SEED_DIR: "seed-src" }),
  ]);
  expect(await Bun.file(join(webDest, "index.html")).text()).toBe(
    "<!doctype html>",
  );
  expect(await Bun.file(join(webDest, "third-party-notices.txt")).text()).toBe(
    "notices",
  );
  expect(await Bun.file(join(seedDest, "data/seed.json")).text()).toBe(
    '{"seedId":"abc"}',
  );

  await expect(
    stageWeb(webDest, root, { MANENT_PREBUILT_WEB_DIR: "seed-src" }),
  ).rejects.toThrow("is missing index.html");
  await expect(
    stageSeed(seedDest, root, { MANENT_PREBUILT_SEED_DIR: "web-src" }),
  ).rejects.toThrow("is missing data/seed.json");
});
