import { expect, test } from "bun:test";
import { join } from "node:path";
import { RELEASE_NOTES } from "../desktop/release-notes.ts";

const repoRoot = join(import.meta.dir, "..", "..");

type Step = {
  id?: string;
  name?: string;
  if?: string;
  uses?: string;
  run?: string;
  with?: Record<string, unknown>;
  env?: Record<string, string>;
};

interface Job {
  if?: string;
  needs?: string | string[];
  "runs-on": string;
  "timeout-minutes"?: number;
  outputs?: Record<string, string>;
  strategy?: {
    "fail-fast": boolean;
    matrix: Record<string, unknown>;
  };
  steps: Step[];
}

const parseWorkflow = async (name: string) =>
  Bun.YAML.parse(
    await Bun.file(join(repoRoot, ".github/workflows", name)).text(),
  ) as {
    on: Record<string, unknown>;
    permissions: unknown;
    concurrency: { group: string; "cancel-in-progress": string | boolean };
    jobs: Record<string, Job>;
  };

const ci = await parseWorkflow("ci.yml");

function expectSetupSteps(steps: Step[], fetchDepth?: number): void {
  expect(steps[0]!.uses).toBe("actions/checkout@v5");
  expect(steps[0]!.with).toEqual(
    fetchDepth === undefined
      ? { "persist-credentials": false }
      : { "persist-credentials": false, "fetch-depth": fetchDepth },
  );
  expect(steps[1]!.uses).toBe("oven-sh/setup-bun@v2");
  expect(steps[1]!.with).toEqual({ "bun-version": "1.4.5" });
  expect(steps[2]!.uses).toBe("actions/cache@v4");
  expect(steps[2]!.with).toMatchObject({ path: "~/.bun/install/cache" });
  expect(String(steps[2]!.with?.key)).toContain("bun-1.4.5-");
}

test("CI avoids duplicate PR runs, uses read-only permissions, unifies concurrency and exposes ci-gate", () => {
  expect(ci.on).toEqual({
    push: { branches: ["main"] },
    pull_request: { types: ["opened", "synchronize", "reopened"] },
  });
  expect(ci.permissions).toEqual({ contents: "read" });
  expect(ci.concurrency).toEqual({
    group: "ci-${{ github.head_ref || github.ref }}",
    "cancel-in-progress": "${{ github.ref != 'refs/heads/main' }}",
  });
  expect(Object.keys(ci.jobs)).toEqual([
    "checks",
    "verify",
    "clone",
    "ci-gate",
  ]);
});

test("checks runs static verification, path classification and conditional site tests on Linux", () => {
  const checks = ci.jobs.checks!;
  expect(checks["runs-on"]).toBe("ubuntu-24.04");
  expect(Object.keys(checks.outputs ?? {})).toEqual([
    "run_code",
    "run_clone",
    "run_site",
  ]);
  expectSetupSteps(checks.steps, 0);
  expect(checks.steps.some((s) => s.run === "bun run verify:checks")).toBe(
    true,
  );
  const siteStep = checks.steps.find(
    (s) => s.run === "bun test tools/test/site.test.ts",
  );
  expect(siteStep?.if).toBe("steps.changes.outputs.run_site == 'true'");
});

test("verify runs 4-way sharded zero-browser test:unit:ci with merged timings and corpus cache", () => {
  const verify = ci.jobs.verify!;
  expect(verify.needs).toBe("checks");
  expect(verify.if).toBe("needs.checks.outputs.run_code == 'true'");
  expect(verify.strategy?.["fail-fast"]).toBe(false);
  expect(verify.strategy?.matrix.shard).toEqual([1, 2, 3, 4]);
  expect(String(verify.strategy?.matrix.os)).toContain("ubuntu-24.04");
  expect(String(verify.strategy?.matrix.os)).toContain("macos-26");
  expect(String(verify.strategy?.matrix.os)).toContain("windows-2025");
  expectSetupSteps(verify.steps);

  const runs = verify.steps.map((s) => s.run ?? "").filter(Boolean);
  expect(
    runs.some((r) => r.includes("playwright") || r.includes("install-browser")),
  ).toBe(false);
  expect(runs).not.toContain("bun run verify:checks");
  expect(runs).not.toContain("bun run verify");
  expect(
    verify.steps.some(
      (s) =>
        s.if === "runner.os != 'Windows'" &&
        s.run?.includes("bun run test:unit:ci --shard=${{ matrix.shard }}/4") &&
        s.run?.includes("--update-timings"),
    ),
  ).toBe(true);
  expect(
    verify.steps.some(
      (s) =>
        s.if === "runner.os == 'Windows'" &&
        s.run?.includes("bun --smol test ") &&
        s.run?.includes("--shard=${{ matrix.shard }}/4"),
    ),
  ).toBe(true);
  expect(
    verify.steps.some(
      (s) =>
        s.uses === "actions/cache@v4" && s.with?.path === "bench/corpus/cache",
    ),
  ).toBe(true);
  const timingsRestore = verify.steps.find(
    (s) => s.uses === "actions/cache/restore@v4",
  );
  const timingsSave = ci.jobs["ci-gate"]!.steps.find(
    (s) => s.uses === "actions/cache/save@v4",
  );
  expect(timingsRestore?.with?.path).toBe(
    "~/.cache/manent-bun-timings/merged.json",
  );
  expect(timingsSave?.with?.path).toBe(timingsRestore?.with?.path);
});

test("clone is path-gated after checks and ci-gate aggregates every automatic CI job", () => {
  const clone = ci.jobs.clone!;
  expect(clone.needs).toBe("checks");
  expect(clone.if).toBe("needs.checks.outputs.run_clone == 'true'");
  expectSetupSteps(clone.steps);
  expect(clone.steps.map((s) => s.run).filter(Boolean)).toEqual([
    "bun install --frozen-lockfile",
    "bun run test:clone",
  ]);

  const gate = ci.jobs["ci-gate"]!;
  expect(gate.needs).toEqual(["checks", "verify", "clone"]);
  expect(gate.if).toBe("always()");
  expect(gate["runs-on"]).toBe("ubuntu-24.04");
});

test("e2e workflow is manual on-demand with single web build, balanced 6-way ci:e2e sharding and split demo Tour", async () => {
  const e2e = await parseWorkflow("e2e.yml");
  expect(Object.keys(e2e.on)).toEqual([
    "workflow_dispatch",
    "pull_request",
    "schedule",
  ]);
  expect(e2e.on.pull_request).toEqual({ types: ["labeled"] });
  expect(
    (
      e2e.on.workflow_dispatch as {
        inputs: { shards: { default: string; options: string[] } };
      }
    ).inputs.shards,
  ).toMatchObject({ default: "6", options: ["1", "2", "4", "6"] });
  expect(e2e.permissions).toEqual({ contents: "read" });
  expect(Object.keys(e2e.jobs)).toEqual([
    "plan",
    "build-web",
    "e2e",
    "seed-check",
    "fresh-clone-demo",
    "demo",
  ]);

  const plan = e2e.jobs.plan!;
  expect(plan.if).toContain("ci:e2e");
  expect(plan.if).toContain("ci:full-matrix");
  expect(plan.steps[0]!.run).toContain("shards='[1,2,3,4,5,6]'");

  const buildWeb = e2e.jobs["build-web"]!;
  expect(buildWeb.needs).toBe("plan");
  expectSetupSteps(buildWeb.steps);
  expect(
    buildWeb.steps.some(
      (s) =>
        s.env?.MANENT_FLAVOUR === "test" &&
        s.run?.includes("bun run build:web") &&
        s.run?.includes("*.map"),
    ),
  ).toBe(true);
  expect(
    buildWeb.steps.some(
      (s) =>
        s.uses === "actions/upload-artifact@v4" &&
        s.with?.name === "web-dist-test",
    ),
  ).toBe(true);
  expect(
    buildWeb.steps.some(
      (s) =>
        s.uses === "actions/upload-artifact@v4" &&
        s.with?.name === "web-dist-prod",
    ),
  ).toBe(true);

  const e2eJob = e2e.jobs.e2e!;
  expect(e2eJob.needs).toEqual(["plan", "build-web"]);
  expectSetupSteps(e2eJob.steps);
  expect(
    e2eJob.steps.some(
      (s) =>
        s.uses === "actions/download-artifact@v4" &&
        s.with?.name === "web-dist-test" &&
        s.with?.path === "apps/web/dist",
    ),
  ).toBe(true);
  const runE2e = e2eJob.steps.at(-1)!;
  expect(runE2e.run).toBe(
    "bun run --filter @manent/e2e test --project=${{ matrix.browser }} --grep-invert @frame-budget --shard=${{ matrix.shard }}/${{ needs.plan.outputs.shard_total }}",
  );
  expect(runE2e.env).toEqual({
    MANENT_FLAVOUR: "test",
    MANENT_DEMO_SKIP_INSTALL: "1",
    MANENT_DEMO_SKIP_BUILD: "1",
    MANENT_SKIP_BACKGROUND_SEED: "1",
  });

  const seedCheck = e2e.jobs["seed-check"]!;
  expect(seedCheck.needs).toBe("plan");
  expect(seedCheck.steps.map((s) => s.run).filter(Boolean)).toEqual([
    "bun install --frozen-lockfile",
    "bun run seed:check",
  ]);

  const freshClone = e2e.jobs["fresh-clone-demo"]!;
  expect(freshClone.needs).toEqual(["plan", "seed-check"]);
  expect(freshClone.steps.at(-1)!.run).toBe(
    "bun run --filter @manent/e2e test --project=tour demo/fresh-clone-demo.e2e.ts",
  );
  expect(freshClone.steps.at(-1)!.env).toEqual({
    MANENT_DEMO_SKIP_INSTALL: "1",
  });

  const demo = e2e.jobs.demo!;
  expect(demo.needs).toEqual(["plan", "build-web", "seed-check"]);
  expect(demo["timeout-minutes"]).toBe(75);
  expect(demo.strategy?.matrix.shard).toEqual([1, 2, 3]);
  expect(demo.steps.at(-1)!.run).toBe(
    "bun run --filter @manent/e2e test --project=tour --project=tour-desktop --shard=${{ matrix.shard }}/3",
  );
  expect(demo.steps.at(-1)!.env).toEqual({
    MANENT_DEMO_SKIP_INSTALL: "1",
    MANENT_DEMO_SKIP_BUILD: "1",
    MANENT_TOUR_EXCLUDE_FRESH_CLONE: "1",
  });
});

test("pages deploys site/ on pushes to main touching site/** and manual dispatch, verifying site tests before upload", async () => {
  const pages = await parseWorkflow("pages.yml");
  expect(pages.on.push).toEqual({ branches: ["main"], paths: ["site/**"] });
  expect("workflow_dispatch" in pages.on).toBe(true);
  expect(pages.permissions).toEqual({
    contents: "read",
    pages: "write",
    "id-token": "write",
  });
  expect(pages.concurrency).toEqual({
    group: "pages",
    "cancel-in-progress": false,
  });

  const steps = pages.jobs.deploy!.steps;
  expect(steps[0]!.uses).toBe("actions/checkout@v5");
  expect(steps[0]!.with).toEqual({ "persist-credentials": false });

  const bunIdx = steps.findIndex(
    (s) =>
      s.uses === "oven-sh/setup-bun@v2" && s.with?.["bun-version"] === "1.4.5",
  );
  const testIdx = steps.findIndex(
    (s) => s.run === "bun test tools/test/site.test.ts",
  );
  const uploadIdx = steps.findIndex(
    (s) => s.uses === "actions/upload-pages-artifact@v4",
  );
  expect(bunIdx).toBeGreaterThan(0);
  expect(testIdx).toBeGreaterThan(bunIdx);
  expect(uploadIdx).toBeGreaterThan(testIdx);
});

test("desktop workflow checks shell types before building, caches devkit, reuses staged assets and keeps 24-bit Xvfb and Windows autoclose", async () => {
  const desktop = await parseWorkflow("desktop.yml");
  expect(desktop.concurrency).toEqual({
    group:
      "desktop-${{ github.head_ref || github.ref }}-${{ github.event.label.name || github.event_name }}",
    "cancel-in-progress": "${{ github.ref != 'refs/heads/main' }}",
  });
  const steps = desktop.jobs.desktop!.steps;
  expectSetupSteps(steps);

  const devkitIdx = steps.findIndex(
    (s) => s.run === "bun tools/desktop/devkit.ts",
  );
  const checkIdx = steps.findIndex((s) => s.run === "bun run desktop:check");
  const firstBuildIdx = steps.findIndex((s) =>
    s.run?.includes("desktop:build --channel canary --version 0.0.1"),
  );
  const secondBuildIdx = steps.findIndex((s) =>
    s.run?.includes("desktop:build --channel canary --version 0.0.2"),
  );
  expect(devkitIdx).toBeGreaterThan(0);
  expect(checkIdx).toBeGreaterThan(devkitIdx);
  expect(firstBuildIdx).toBeGreaterThan(checkIdx);
  expect(secondBuildIdx).toBeGreaterThan(firstBuildIdx);
  expect(steps[secondBuildIdx]!.env?.MANENT_PREBUILT_WEB_DIR).toBe(
    "${{ runner.temp }}/stage-cache/web",
  );
  expect(steps[secondBuildIdx]!.env?.MANENT_PREBUILT_SEED_DIR).toBe(
    "${{ runner.temp }}/stage-cache/seed",
  );

  const aptStep = steps.find(
    (s) =>
      s.if === "runner.os == 'Linux'" && s.run?.includes("apt-get install"),
  );
  expect(aptStep?.run).toContain("libgtk-3-0");
  expect(aptStep?.run).toContain("libwebkit2gtk-4.1-0");
  expect(aptStep?.run).toContain("libayatana-appindicator3-1");
  expect(aptStep?.run).toContain("xvfb");

  const linuxSmoke = steps.find(
    (s) => s.if === "runner.os == 'Linux'" && s.run?.includes("desktop:smoke"),
  );
  expect(linuxSmoke?.run).toContain("dbus-run-session");
  expect(linuxSmoke?.run).toContain("-screen 0 1440x940x24");
  expect(linuxSmoke?.env).toEqual({
    GTK_USE_PORTAL: "0",
    NO_AT_BRIDGE: "1",
  });

  const winInstall = steps.find((s) => s.name === "Install (Windows)");
  expect(winInstall?.run).toContain("ELECTROBUN_INSTALLER_UI_AUTOCLOSE");
  expect(winInstall?.run).not.toContain('"/S"');
});

test("release workflow runs fast preflight, builds web once, reuses it across desktop and server, publishes SHA256SUMS and marks canary prereleases", async () => {
  const release = await parseWorkflow("release.yml");
  expect(release.concurrency).toEqual({
    group: "release-${{ github.ref }}",
    "cancel-in-progress": false,
  });
  expect(Object.keys(release.jobs)).toEqual([
    "preflight",
    "web",
    "build",
    "server",
    "publish",
  ]);

  const preflightSteps = release.jobs.preflight!.steps;
  expectSetupSteps(preflightSteps);
  expect(preflightSteps.map((s) => s.run).filter(Boolean)).toEqual([
    "bun install --frozen-lockfile",
    "bun run verify:checks",
    "bun tools/desktop/devkit.ts",
    "bun run desktop:check",
  ]);

  const webJob = release.jobs.web!;
  expect(webJob.needs).toBe("preflight");
  expectSetupSteps(webJob.steps);
  expect(
    webJob.steps.some(
      (s) =>
        s.uses === "actions/upload-artifact@v4" &&
        s.with?.name === "web-dist-prod",
    ),
  ).toBe(true);

  const buildJob = release.jobs.build!;
  expect(buildJob.needs).toEqual(["preflight", "web"]);
  const buildHutchCacheIdx = buildJob.steps.findIndex(
    (s) => s.id === "hutch-cache" && s.uses === "actions/cache@v4",
  );
  const buildDevkitIdx = buildJob.steps.findIndex(
    (s) =>
      s.if === "steps.hutch-cache.outputs.cache-hit != 'true'" &&
      s.run === "bun tools/desktop/devkit.ts",
  );
  const buildIdx = buildJob.steps.findIndex(
    (s) => s.name === "Build the tag's version",
  );
  const sizeIdx = buildJob.steps.findIndex((s) =>
    s.run?.includes("tools/desktop/check-size.ts"),
  );
  const uploadIdx = buildJob.steps.findIndex(
    (s) => s.uses === "actions/upload-artifact@v4",
  );
  expect(buildHutchCacheIdx).toBeGreaterThan(0);
  expect(buildDevkitIdx).toBeGreaterThan(buildHutchCacheIdx);
  expect(buildIdx).toBeGreaterThan(buildDevkitIdx);
  expect(buildJob.steps[buildIdx]!.env).toEqual({
    MANENT_PREBUILT_WEB_DIR: "apps/web/dist",
  });
  expect(sizeIdx).toBeGreaterThan(buildIdx);
  expect(uploadIdx).toBeGreaterThan(sizeIdx);

  const serverJob = release.jobs.server!;
  expect(serverJob.needs).toEqual(["preflight", "web"]);
  const compileStep = serverJob.steps.find((s) =>
    s.run?.includes("tools/build-server-release.ts"),
  );
  expect(compileStep?.env).toEqual({
    MANENT_PREBUILT_WEB_DIR: "apps/web/dist",
  });

  const publishSteps = release.jobs.publish!.steps;
  expect(
    publishSteps.some(
      (s) =>
        s.uses === "actions/download-artifact@v4" &&
        s.with?.pattern === "release-*",
    ),
  ).toBe(true);
  const aliasStep = publishSteps.find(
    (s) => s.name === "Add stable unversioned download aliases",
  );
  expect(aliasStep?.if).toBe("env.CHANNEL == 'stable'");
  expect(aliasStep?.run).toContain("Manent-macos-arm64.dmg");
  expect(aliasStep?.run).toContain("Manent-windows-x64-setup.zip");
  expect(aliasStep?.run).toContain("Manent-linux-x64.tar.gz");
  expect(aliasStep?.run).toContain("test -f artifacts/Manent-macos-arm64.dmg");
  expect(aliasStep?.run).toContain(
    "test -f artifacts/Manent-windows-x64-setup.zip",
  );
  expect(aliasStep?.run).toContain("test -f artifacts/Manent-linux-x64.tar.gz");
  expect(aliasStep?.run).not.toContain("Manent-macos-x64.dmg");

  const sumsIdx = publishSteps.findIndex(
    (s) => s.run?.includes("SHA256SUMS.txt") && s.run?.includes("sha256sum"),
  );
  const createIdx = publishSteps.findIndex(
    (s) => s.name === "Create the release with the installers and the server",
  );
  const channelReleaseIdx = publishSteps.findIndex(
    (s) => s.name === "Make sure the channel's release exists",
  );
  const bundlesIdx = publishSteps.findIndex(
    (s) => s.name === "Upload the channel's bundles",
  );
  const manifestsIdx = publishSteps.findIndex(
    (s) => s.name === "Upload the channel's update manifests",
  );
  expect(sumsIdx).toBeGreaterThan(0);
  expect(createIdx).toBeGreaterThan(sumsIdx);
  expect(channelReleaseIdx).toBeGreaterThan(createIdx);
  expect(bundlesIdx).toBeGreaterThan(channelReleaseIdx);
  expect(manifestsIdx).toBeGreaterThan(bundlesIdx);

  const createStep = publishSteps[createIdx];
  expect(createStep?.run).toContain('if [[ "$CHANNEL" == canary ]]');
  expect(createStep?.run).toContain("--prerelease");
  expect(createStep?.run).toContain("artifacts/SHA256SUMS.txt");

  const channelReleaseStep = publishSteps[channelReleaseIdx];
  expect(channelReleaseStep?.run).toContain("--prerelease");

  const bundlesStep = publishSteps[bundlesIdx];
  expect(bundlesStep?.run).toContain('artifacts/"$CHANNEL"-*.tar.zst');
  expect(bundlesStep?.run).toContain('artifacts/"$CHANNEL"-*.patch');
  expect(bundlesStep?.run).toContain('test "${#bundles[@]}" -gt 0');

  const manifestsStep = publishSteps[manifestsIdx];
  expect(manifestsStep?.run).toContain('artifacts/"$CHANNEL"-*-update-v2.json');
  expect(manifestsStep?.run).toContain('artifacts/"$CHANNEL"-*-update.json');
  expect(manifestsStep?.run).toContain('test "${#manifests[@]}" -gt 0');
});

test("release notes explain unsigned first-open steps, SHA256SUMS verification and avoid banned words", () => {
  expect(RELEASE_NOTES).toContain("unsigned");
  expect(RELEASE_NOTES).toContain("macOS:");
  expect(RELEASE_NOTES).toContain("drag Manent into Applications first");
  expect(RELEASE_NOTES).toContain("Windows:");
  expect(RELEASE_NOTES).toContain("Linux:");
  expect(RELEASE_NOTES).toContain("SHA256SUMS.txt");
  expect(RELEASE_NOTES).toContain("shasum -a 256");
  expect(RELEASE_NOTES).toContain("sha256sum");
  expect(RELEASE_NOTES).toContain("Get-FileHash");
  expect(RELEASE_NOTES).toContain("THIRD-PARTY-NOTICES.txt");
  expect(RELEASE_NOTES).not.toMatch(
    /\b(generation|rebuild|conflict|error|failed)\b/i,
  );
});
