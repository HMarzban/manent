import { expect, test } from "bun:test";
import { join } from "node:path";
import { RELEASE_NOTES } from "../desktop/release-notes.ts";

const repoRoot = join(import.meta.dir, "..", "..");
type Step = {
  uses?: string;
  run?: string;
  with?: Record<string, unknown>;
  env?: Record<string, string>;
};
interface Job {
  "runs-on": string;
  strategy?: {
    "fail-fast": boolean;
    matrix: { os: string[]; browser?: string[] };
  };
  steps: Step[];
}
const ci = Bun.YAML.parse(
  await Bun.file(join(repoRoot, ".github/workflows/ci.yml")).text(),
) as {
  permissions: unknown;
  concurrency: { group: string; "cancel-in-progress": string };
  jobs: Record<string, Job>;
};

const ALL_OS = ["ubuntu-24.04", "macos-26", "windows-2025"];

function expectSetupSteps(steps: Step[]): void {
  expect(steps[0]!.uses).toBe("actions/checkout@v5");
  expect(steps[0]!.with).toEqual({ "persist-credentials": false });
  expect(steps[1]!.uses).toBe("oven-sh/setup-bun@v2");
  expect(steps[1]!.with).toEqual({ "bun-version": "1.4.5" });
  expect(steps[2]!.uses).toBe("actions/cache@v4");
  expect(steps[2]!.with).toMatchObject({ path: "~/.bun/install/cache" });
}

test("CI uses read-only permissions, cancels superseded branch runs and fans out five jobs", () => {
  expect(ci.permissions).toEqual({ contents: "read" });
  expect(ci.concurrency).toEqual({
    group: "ci-${{ github.ref }}",
    "cancel-in-progress": "${{ github.ref != 'refs/heads/main' }}",
  });
  expect(Object.keys(ci.jobs)).toEqual([
    "checks",
    "verify",
    "e2e",
    "clone",
    "demo",
  ]);
});

test("checks runs the fast parallel static gate on Linux without browsers", () => {
  expect(ci.jobs.checks!["runs-on"]).toBe("ubuntu-24.04");
  const steps = ci.jobs.checks!.steps;
  expectSetupSteps(steps);
  expect(steps.map((s) => s.run).filter(Boolean)).toEqual([
    "bun install --frozen-lockfile",
    "bun run verify:checks",
  ]);
});

test("verify runs across three systems with Bun 1.4.5, Chromium only and the full gate", () => {
  expect(ci.jobs.verify!.strategy!.matrix.os).toEqual(ALL_OS);
  expect(ci.jobs.verify!.strategy!["fail-fast"]).toBe(false);
  const steps = ci.jobs.verify!.steps;
  expectSetupSteps(steps);
  expect(steps.map((s) => s.run).filter(Boolean)).toEqual([
    "bun install --frozen-lockfile",
    "bun run --filter @manent/e2e install-browser chromium",
    "bun run verify",
  ]);
});

test("e2e fans out across three systems and three browser engines in parallel", () => {
  expect(ci.jobs.e2e!.strategy!.matrix).toEqual({
    os: ALL_OS,
    browser: ["chromium", "firefox", "webkit"],
  });
  expect(ci.jobs.e2e!.strategy!["fail-fast"]).toBe(false);
  const steps = ci.jobs.e2e!.steps;
  expectSetupSteps(steps);
  expect(steps.map((s) => s.run).filter(Boolean)).toEqual([
    "bun install --frozen-lockfile",
    "bun run --filter @manent/e2e install-browser ${{ matrix.browser }}",
    "bun run build:web",
    "bun run --filter @manent/e2e test --project ${{ matrix.browser }}",
  ]);
  expect(steps.at(-2)!.env).toEqual({ MANENT_FLAVOUR: "test" });
  expect(steps.at(-1)!.env).toEqual({
    MANENT_FLAVOUR: "test",
    MANENT_DEMO_SKIP_INSTALL: "1",
    MANENT_DEMO_SKIP_BUILD: "1",
    MANENT_SKIP_BACKGROUND_SEED: "1",
  });
});

test("clone and demo run in parallel on three systems, installing only Chromium for demo", () => {
  expect(ci.jobs.clone!.strategy!.matrix.os).toEqual(ALL_OS);
  expect(ci.jobs.clone!.strategy!["fail-fast"]).toBe(false);
  expectSetupSteps(ci.jobs.clone!.steps);
  expect(ci.jobs.clone!.steps.map((s) => s.run).filter(Boolean)).toEqual([
    "bun install --frozen-lockfile",
    "bun run test:clone",
  ]);

  expect(ci.jobs.demo!.strategy!.matrix.os).toEqual(ALL_OS);
  expect(ci.jobs.demo!.strategy!["fail-fast"]).toBe(false);
  expectSetupSteps(ci.jobs.demo!.steps);
  expect(ci.jobs.demo!.steps.map((s) => s.run).filter(Boolean)).toEqual([
    "bun install --frozen-lockfile",
    "bun run --filter @manent/e2e install-browser chromium",
    "bun run seed:check",
    "bun run test:demo",
  ]);
  expect(ci.jobs.demo!.steps.at(-1)!.env).toEqual({
    MANENT_DEMO_SKIP_INSTALL: "1",
  });
});

test("pages deploys site/ on pushes to main touching site/** and manual dispatch, verifying site tests before upload", async () => {
  const pages = Bun.YAML.parse(
    await Bun.file(join(repoRoot, ".github/workflows/pages.yml")).text(),
  ) as {
    on: {
      push?: { branches: string[]; paths: string[] };
      workflow_dispatch?: unknown;
    };
    permissions: unknown;
    concurrency: { group: string; "cancel-in-progress": boolean };
    jobs: { deploy: { "runs-on": string; steps: Step[] } };
  };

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

  const steps = pages.jobs.deploy.steps;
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

test("desktop workflow installs Electrobun Linux runtime libraries, uses 24-bit Xvfb and autoclose Windows setup", async () => {
  const desktop = Bun.YAML.parse(
    await Bun.file(join(repoRoot, ".github/workflows/desktop.yml")).text(),
  ) as {
    jobs: { desktop: { steps: Array<Step & { if?: string; name?: string }> } };
  };
  const aptStep = desktop.jobs.desktop.steps.find(
    (s) =>
      s.if === "runner.os == 'Linux'" && s.run?.includes("apt-get install"),
  );
  expect(aptStep?.run).toContain("libgtk-3-0");
  expect(aptStep?.run).toContain("libwebkit2gtk-4.1-0");
  expect(aptStep?.run).toContain("libayatana-appindicator3-1");
  expect(aptStep?.run).toContain("xvfb");

  const linuxSmoke = desktop.jobs.desktop.steps.find(
    (s) => s.if === "runner.os == 'Linux'" && s.run?.includes("desktop:smoke"),
  );
  expect(linuxSmoke?.run).toContain("dbus-run-session");
  expect(linuxSmoke?.run).toContain("-screen 0 1440x940x24");
  expect(linuxSmoke?.env).toEqual({
    GTK_USE_PORTAL: "0",
    NO_AT_BRIDGE: "1",
  });

  const winInstall = desktop.jobs.desktop.steps.find(
    (s) => s.name === "Install (Windows)",
  );
  expect(winInstall?.run).toContain("ELECTROBUN_INSTALLER_UI_AUTOCLOSE");
  expect(winInstall?.run).not.toContain('"/S"');
});

test("release workflow guards concurrency, checks shell types and installer size, publishes SHA256SUMS and marks canary prereleases", async () => {
  const release = Bun.YAML.parse(
    await Bun.file(join(repoRoot, ".github/workflows/release.yml")).text(),
  ) as {
    concurrency?: { group: string; "cancel-in-progress": boolean };
    jobs: {
      build: { steps: Array<Step & { name?: string }> };
      publish: { steps: Array<Step & { name?: string }> };
    };
  };
  expect(release.concurrency).toEqual({
    group: "release-${{ github.ref }}",
    "cancel-in-progress": false,
  });

  const buildSteps = release.jobs.build.steps;
  const checkIdx = buildSteps.findIndex(
    (s) => s.run === "bun run desktop:check",
  );
  const buildIdx = buildSteps.findIndex(
    (s) => s.name === "Build the tag's version",
  );
  const sizeIdx = buildSteps.findIndex((s) =>
    s.run?.includes("tools/desktop/check-size.ts"),
  );
  const uploadIdx = buildSteps.findIndex(
    (s) => s.uses === "actions/upload-artifact@v4",
  );
  expect(checkIdx).toBeGreaterThan(0);
  expect(buildIdx).toBeGreaterThan(checkIdx);
  expect(sizeIdx).toBeGreaterThan(buildIdx);
  expect(uploadIdx).toBeGreaterThan(sizeIdx);

  const publishSteps = release.jobs.publish.steps;
  const sumsIdx = publishSteps.findIndex(
    (s) => s.run?.includes("SHA256SUMS.txt") && s.run?.includes("sha256sum"),
  );
  const createIdx = publishSteps.findIndex(
    (s) => s.name === "Create the release with the installers and the server",
  );
  expect(sumsIdx).toBeGreaterThan(0);
  expect(createIdx).toBeGreaterThan(sumsIdx);
  const createStep = publishSteps[createIdx];
  expect(createStep?.run).toContain('if [[ "$CHANNEL" == canary ]]');
  expect(createStep?.run).toContain("--prerelease");
  expect(createStep?.run).toContain("artifacts/SHA256SUMS.txt");
});

test("release notes explain unsigned first-open steps, SHA256SUMS verification and avoid banned words", () => {
  expect(RELEASE_NOTES).toContain("unsigned");
  expect(RELEASE_NOTES).toContain("macOS:");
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
