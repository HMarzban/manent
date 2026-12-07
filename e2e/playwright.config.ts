// End-to-end tests in three browsers, and the Tour's in Chromium, against one demo started on ports of its own.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TOUR } from "@manent/demo";
import { defineConfig } from "@playwright/test";
import { E2E_CONTROL_PORT, E2E_PORT } from "./support/ports.ts";
import { tourProjects } from "./support/tour.ts";

// only the scenarios the Tour shows: a hidden or waiting scenario's file is never matched
const TOUR_FILES = tourProjects(TOUR);
// the Tour's own files run only in its Chromium projects
const ENGINE_IGNORE = ["e2e/tour/**", "e2e/demo/**"];
// CI runs fresh-clone-demo.e2e.ts in its own parallel job beside sharded Tour runs
const TOUR_DEMO_FILES =
  process.env.MANENT_TOUR_EXCLUDE_FRESH_CLONE === "1"
    ? ["e2e/demo/reset-forgets.e2e.ts"]
    : ["e2e/demo/*.e2e.ts"];

const FLAGS_WITH_VALUE = new Set([
  "-c",
  "--config",
  "--project",
  "-g",
  "--grep",
  "--grep-invert",
  "--reporter",
  "--output",
  "--shard",
  "--workers",
  "-j",
  "--timeout",
  "--global-timeout",
  "--retries",
  "--repeat-each",
  "--max-failures",
  "--trace",
  "--ui-host",
  "--ui-port",
]);

/** True when Playwright was invoked with explicit file arg(s) targeting only fresh-clone-demo. */
function isFreshCloneOnlyInvocation(argv: readonly string[]): boolean {
  const testIndex = argv.indexOf("test");
  if (testIndex === -1) return false;
  const targets: string[] = [];
  for (let i = testIndex + 1; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg === "--") break;
    if (FLAGS_WITH_VALUE.has(arg)) {
      i += 1;
      continue;
    }
    if (arg.startsWith("-")) continue;
    targets.push(arg);
  }
  return (
    targets.length > 0 &&
    targets.every((target) =>
      /(?:^|[\\/])fresh-clone-demo(?:\.e2e\.ts)?$/.test(target),
    )
  );
}

const ONLY_FRESH_CLONE = isFreshCloneOnlyInvocation(process.argv);

export default defineConfig({
  testDir: ".",
  testMatch: "**/*.e2e.ts",
  projects: [
    {
      name: "chromium",
      use: { browserName: "chromium" },
      testIgnore: ENGINE_IGNORE,
    },
    {
      name: "firefox",
      use: { browserName: "firefox" },
      testIgnore: ENGINE_IGNORE,
    },
    {
      name: "webkit",
      use: { browserName: "webkit" },
      testIgnore: ENGINE_IGNORE,
    },
    {
      name: "tour",
      use: { browserName: "chromium" },
      testMatch: [...TOUR_FILES.any, ...TOUR_DEMO_FILES],
      workers: 1,
    },
    {
      name: "tour-desktop",
      use: { browserName: "chromium" },
      testMatch: TOUR_FILES.desktop,
      workers: 1,
    },
  ],
  // Pin en-US so "system" resolves deterministically to English while new scripts default to US Letter (54 lines/page).
  use: { baseURL: `http://localhost:${E2E_PORT}`, locale: "en-US" },
  reporter: "line",
  // the tests stop and start the one server
  workers: 1,
  // fresh-clone-demo spawns its own isolated demo on E2E_PORT + 10; skip the outer webServer so two heavy seeds never compete
  ...(ONLY_FRESH_CLONE
    ? {}
    : {
        webServer: {
          command: `bun tools/demo/cli.ts demo --no-open --port ${E2E_PORT} --control-port ${E2E_CONTROL_PORT}`,
          env: {
            MANENT_DATA_DIR: mkdtempSync(join(tmpdir(), "manent e2e ")),
            MANENT_DEMO_FAST_RESET: "1",
          },
          cwd: join(import.meta.dirname, ".."),
          // the server listens on 127.0.0.1, and a lookup of localhost may try ::1 first
          url: `http://127.0.0.1:${E2E_PORT}/health`,
          reuseExistingServer: false,
          timeout: 240_000,
        },
      }),
});
