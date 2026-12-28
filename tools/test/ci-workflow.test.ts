import { expect, test } from "bun:test";
import { join } from "node:path";
import { releaseNotes } from "../desktop/release-notes.ts";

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
  permissions?: Record<string, string>;
  env?: Record<string, string>;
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

async function actionSteps(name: string): Promise<Step[]> {
  const path = join(repoRoot, ".github/actions", name, "action.yml");
  const action = Bun.YAML.parse(await Bun.file(path).text()) as {
    runs: { using: string; steps: Step[] };
  };
  expect(action.runs.using).toBe("composite");
  return action.runs.steps;
}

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

test("CI avoids duplicate PR runs, supports manual full_matrix and nightly schedule, uses read-only permissions and exposes ci-gate", () => {
  expect(ci.on).toEqual({
    push: { branches: ["main"] },
    pull_request: { types: ["opened", "synchronize", "reopened"] },
    workflow_dispatch: {
      inputs: {
        full_matrix: {
          description:
            "Run full 3-OS verification and clone checks across all shards",
          type: "boolean",
          default: false,
        },
      },
    },
    schedule: [{ cron: "0 3 * * *" }],
  });
  expect(ci.permissions).toEqual({ contents: "read" });
  expect(ci.concurrency).toEqual({
    group: "ci-${{ github.head_ref || github.ref }}",
    "cancel-in-progress": "${{ github.ref != 'refs/heads/main' }}",
  });
  expect(Object.keys(ci.jobs)).toEqual([
    "checks",
    "verify",
    "verify-cross-os",
    "clone",
    "ci-gate",
  ]);
});

test("checks runs static verification, delegates routing to tools/ci/classify.ts and runs conditional site tests on Linux", () => {
  const checks = ci.jobs.checks!;
  expect(checks["runs-on"]).toBe("ubuntu-24.04");
  expect(Object.keys(checks.outputs ?? {})).toEqual([
    "unit_mode",
    "run_code",
    "run_clone",
    "run_site",
    "verify_scope",
    "os_targets",
    "clone_os_targets",
    "cross_os_roots",
    "cross_os_shards",
    "cross_os_shard_total",
  ]);
  expectSetupSteps(checks.steps, 0);
  expect(checks.steps.some((s) => s.run === "bun run verify:checks")).toBe(
    true,
  );
  const classifyStep = checks.steps.find((s) => s.id === "changes");
  expect(classifyStep?.run).toContain("bun tools/ci/classify.ts");
  expect(classifyStep?.run).toContain('--event "${{ github.event_name }}"');
  expect(classifyStep?.run).toContain(
    "--base \"${{ github.event_name == 'pull_request' && github.event.pull_request.base.sha || github.event.before }}\"",
  );
  expect(classifyStep?.run).toContain(
    "--head \"${{ github.event_name == 'pull_request' && github.event.pull_request.head.sha || github.sha }}\"",
  );
  expect(classifyStep?.run).toContain(
    '--full-matrix "${{ inputs.full_matrix == true }}"',
  );
  expect(classifyStep?.run).toContain('--github-output "$GITHUB_OUTPUT"');
  expect(classifyStep?.run).not.toContain("git diff --name-only");

  const siteStep = checks.steps.find(
    (s) => s.run === "bun test tools/test/site.test.ts",
  );
  expect(siteStep?.if).toBe("steps.changes.outputs.unit_mode == 'site'");
});

test("affected Ubuntu runs use the selected roots and full verification is explicit at release", async () => {
  const release = await parseWorkflow("release.yml");
  const checks = ci.jobs.checks!;
  const targeted = checks.steps.find(
    (step) => step.name === "Test affected workspaces",
  );
  expect(targeted?.if).toBe("steps.changes.outputs.unit_mode == 'affected'");
  expect(targeted?.env?.UNIT_ROOTS).toBe(
    "${{ steps.changes.outputs.unit_roots }}",
  );
  expect(targeted?.run).toContain('"${roots[@]}"');
  expect(ci.jobs.verify!.if).toBe("needs.checks.outputs.unit_mode == 'full'");
  expect(
    release.jobs.preflight!.steps.some(
      (step) => step.run === "bun run verify --full",
    ),
  ).toBe(true);
});

test("verify runs 4-way sharded Ubuntu zero-browser test:unit:ci with Ubuntu-specific timings and corpus cache", () => {
  const verify = ci.jobs.verify!;
  expect(verify.needs).toBe("checks");
  expect(verify.if).toBe("needs.checks.outputs.unit_mode == 'full'");
  expect(verify["runs-on"]).toBe("ubuntu-24.04");
  expect(verify.strategy?.["fail-fast"]).toBe(false);
  expect(verify.strategy?.matrix).toEqual({ shard: [1, 2, 3, 4] });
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
        s.uses === "actions/cache@v4" && s.with?.path === "bench/corpus/cache",
    ),
  ).toBe(true);

  const installIdx = verify.steps.findIndex(
    (s) => s.run === "bun install --frozen-lockfile",
  );
  const timingsRestoreIdx = verify.steps.findIndex(
    (s) => s.uses === "actions/cache/restore@v4",
  );
  expect(timingsRestoreIdx).toBeGreaterThan(installIdx);
  const timingsRestore = verify.steps[timingsRestoreIdx]!;
  expect(timingsRestore.with).toEqual({
    path: "node_modules/.cache/manent-bun-timings/ubuntu-24.04/merged.json",
    key: "bun-timings-merged-ubuntu-24.04-${{ github.run_id }}-${{ github.run_attempt }}",
    "restore-keys": "bun-timings-merged-ubuntu-24.04-\n",
    enableCrossOsArchive: true,
  });

  expect(
    verify.steps.some(
      (s) =>
        s.run?.includes("bun run test:unit:ci --shard=${{ matrix.shard }}/4") &&
        s.run?.includes(
          "--timings=node_modules/.cache/manent-bun-timings/ubuntu-24.04/shard-${{ matrix.shard }}.json",
        ) &&
        s.run?.includes(
          "--timings=node_modules/.cache/manent-bun-timings/ubuntu-24.04/merged.json",
        ) &&
        s.run?.includes("--update-timings"),
    ),
  ).toBe(true);

  const upload = verify.steps.find(
    (s) => s.uses === "actions/upload-artifact@v4",
  );
  expect(upload?.with).toMatchObject({
    name: "bun-timings-ubuntu-24.04-${{ matrix.shard }}",
    path: "node_modules/.cache/manent-bun-timings/ubuntu-24.04/shard-${{ matrix.shard }}.json",
    "retention-days": 1,
    "if-no-files-found": "ignore",
  });
});

test("verify-cross-os runs dynamic macOS and Windows shards over classified roots with browser excludes, --smol and per-OS timings", () => {
  const cross = ci.jobs["verify-cross-os"]!;
  expect(cross.needs).toBe("checks");
  expect(cross.if).toBe(
    "needs.checks.outputs.verify_scope == 'os-targeted' || needs.checks.outputs.verify_scope == 'all-full'",
  );
  expect(cross["runs-on"]).toBe("${{ matrix.os }}");
  expect(cross.strategy?.["fail-fast"]).toBe(false);
  expect(cross.strategy?.matrix).toEqual({
    os: ["macos-15", "windows-2025"],
    shard: "${{ fromJSON(needs.checks.outputs.cross_os_shards) }}",
  });
  expectSetupSteps(cross.steps);

  const runs = cross.steps.map((s) => s.run ?? "").filter(Boolean);
  expect(
    runs.some((r) => r.includes("playwright") || r.includes("install-browser")),
  ).toBe(false);
  expect(runs).not.toContain("bun run verify:checks");
  expect(runs).not.toContain("bun run verify");
  expect(
    cross.steps.some(
      (s) =>
        s.uses === "actions/cache@v4" && s.with?.path === "bench/corpus/cache",
    ),
  ).toBe(true);

  const installIdx = cross.steps.findIndex(
    (s) => s.run === "bun install --frozen-lockfile",
  );
  const timingsRestoreIdx = cross.steps.findIndex(
    (s) => s.uses === "actions/cache/restore@v4",
  );
  expect(timingsRestoreIdx).toBeGreaterThan(installIdx);
  expect(cross.steps[timingsRestoreIdx]!.with).toEqual({
    path: "node_modules/.cache/manent-bun-timings/${{ matrix.os }}/merged.json",
    key: "bun-timings-merged-${{ matrix.os }}-${{ github.run_id }}-${{ github.run_attempt }}",
    "restore-keys": "bun-timings-merged-${{ matrix.os }}-\n",
    enableCrossOsArchive: true,
  });

  const macStep = cross.steps.find((s) => s.if === "runner.os != 'Windows'");
  const winStep = cross.steps.find((s) => s.if === "runner.os == 'Windows'");
  for (const [step, expectedCmd] of [
    [macStep, "bun test --parallel --no-orphans"],
    [winStep, "bun --smol test --parallel --no-orphans"],
  ] as const) {
    expect(step?.env).toEqual({
      CROSS_OS_ROOTS: "${{ needs.checks.outputs.cross_os_roots }}",
      CROSS_OS_SHARD_TOTAL: "${{ needs.checks.outputs.cross_os_shard_total }}",
    });
    expect(step?.run).toContain(expectedCmd);
    expect(step?.run).toContain(
      '--shard="${{ matrix.shard }}/${CROSS_OS_SHARD_TOTAL}"',
    );
    expect(step?.run).toContain(
      '--timings="node_modules/.cache/manent-bun-timings/${{ matrix.os }}/shard-${{ matrix.shard }}.json"',
    );
    expect(step?.run).toContain(
      '--timings="node_modules/.cache/manent-bun-timings/${{ matrix.os }}/merged.json"',
    );
    expect(step?.run).toContain("--update-timings");
    expect(step?.run).toContain(
      "--path-ignore-patterns='**/client-scenarios.test.ts'",
    );
    expect(step?.run).toContain(
      "--path-ignore-patterns='**/typing-bench.test.ts'",
    );
    expect(step?.run).toContain("--path-ignore-patterns='**/driver.test.ts'");
    expect(step?.run).toContain('"${roots[@]}"');
    expect(step?.run).not.toContain("test:unit:ci");
  }

  const upload = cross.steps.find(
    (s) => s.uses === "actions/upload-artifact@v4",
  );
  expect(upload?.with).toMatchObject({
    name: "bun-timings-${{ matrix.os }}-${{ matrix.shard }}",
    path: "node_modules/.cache/manent-bun-timings/${{ matrix.os }}/shard-${{ matrix.shard }}.json",
    "retention-days": 1,
    "if-no-files-found": "ignore",
  });
});

test("clone is path-gated over classified OS targets and ci-gate aggregates all four jobs with per-OS timings caches", () => {
  const clone = ci.jobs.clone!;
  expect(clone.needs).toBe("checks");
  expect(clone.if).toBe("needs.checks.outputs.run_clone == 'true'");
  expect(clone.strategy?.matrix).toEqual({
    os: "${{ fromJSON(needs.checks.outputs.clone_os_targets) }}",
  });
  expectSetupSteps(clone.steps);
  expect(clone.steps.map((s) => s.run).filter(Boolean)).toEqual([
    "bun install --frozen-lockfile",
    "bun run test:clone",
  ]);

  const gate = ci.jobs["ci-gate"]!;
  expect(gate.needs).toEqual(["checks", "verify", "verify-cross-os", "clone"]);
  expect(gate.if).toBe("always()");
  expect(gate["runs-on"]).toBe("ubuntu-24.04");

  const gateCheck = gate.steps[0]!;
  expect(gateCheck.run).toContain("needs.checks.result");
  expect(gateCheck.run).toContain("needs.verify.result");
  expect(gateCheck.run).toContain("needs.verify-cross-os.result");
  expect(gateCheck.run).toContain("needs.clone.result");
  expect(gateCheck.env?.VERIFY_SCOPE).toBe(
    "${{ needs.checks.outputs.verify_scope }}",
  );
  expect(gateCheck.env?.RUN_CLONE).toBe(
    "${{ needs.checks.outputs.run_clone }}",
  );
  expect(gateCheck.run).toContain('case "$VERIFY_SCOPE"');
  expect(gateCheck.run).toContain('case "$RUN_CLONE"');

  const download = gate.steps.find(
    (s) => s.uses === "actions/download-artifact@v4",
  );
  expect(download?.if).toBe(
    "needs.verify.result == 'success' || needs.verify-cross-os.result == 'success'",
  );
  expect(download?.with).toEqual({
    pattern: "bun-timings-*",
    path: "${{ runner.temp }}/bun-timings",
    "merge-multiple": false,
  });

  for (const [os, mergeId, jobIf] of [
    ["ubuntu-24.04", "merge-ubuntu", "needs.verify.result == 'success'"],
    ["macos-15", "merge-macos", "needs.verify-cross-os.result == 'success'"],
    [
      "windows-2025",
      "merge-windows",
      "needs.verify-cross-os.result == 'success'",
    ],
  ] as const) {
    const cachePath = `node_modules/.cache/manent-bun-timings/${os}/merged.json`;
    const restore = gate.steps.find(
      (s) =>
        s.uses === "actions/cache/restore@v4" && s.with?.path === cachePath,
    );
    const merge = gate.steps.find((s) => s.id === mergeId);
    const save = gate.steps.find(
      (s) => s.uses === "actions/cache/save@v4" && s.with?.path === cachePath,
    );
    expect(restore?.if).toBe(jobIf);
    expect(restore?.with).toEqual({
      path: cachePath,
      key: `bun-timings-merged-${os}-\${{ github.run_id }}-\${{ github.run_attempt }}`,
      "restore-keys": `bun-timings-merged-${os}-\n`,
      enableCrossOsArchive: true,
    });
    expect(merge?.if).toBe(jobIf);
    expect(merge?.run).toContain(`bun-timings-${os}-*/shard-*.json`);
    expect(merge?.run).toContain(
      'if [[ -s "$out" ]]; then inputs+=("$out"); fi',
    );
    expect(save?.if).toBe(`steps.${mergeId}.outputs.updated == 'true'`);
    expect(save?.with).toEqual({
      path: cachePath,
      key: `bun-timings-merged-${os}-\${{ github.run_id }}-\${{ github.run_attempt }}`,
      enableCrossOsArchive: true,
    });
  }
});

test("all benchmark runners use the locked Chromium installer", async () => {
  for (const dir of ["e2e", "bench"]) {
    const manifest = await Bun.file(join(repoRoot, dir, "package.json")).json();
    expect(manifest.devDependencies["@playwright/test"]).toBe("catalog:");
  }
  const { jobs } = await parseWorkflow("bench.yml");
  for (const job of ["client-scenarios", "deterministic", "works"]) {
    const steps = jobs[job]!.steps;
    const install = steps.findIndex(
      (step) => step.run === "bun install --frozen-lockfile",
    );
    expect(install).toBeGreaterThan(0);
    expect(steps[install + 1]).toEqual({
      uses: "./.github/actions/install-browser",
      with: { browser: "chromium" },
    });
  }
});

test("all browser jobs install the engine from the same locked workspace that runs the tests, including on a cache hit", async () => {
  const { jobs } = await parseWorkflow("e2e.yml");
  for (const [job, browser] of [
    ["e2e", "${{ matrix.browser }}"],
    ["fresh-clone-demo", "chromium"],
    ["demo", "chromium"],
  ] as const) {
    const steps = jobs[job]!.steps;
    const firstTest = steps.length - (job === "e2e" ? 2 : 1);
    for (const step of steps.slice(firstTest))
      expect(step.run).toContain("test --project=");
    expect(steps[firstTest - 2]?.run).toBe("bun install --frozen-lockfile");
    expect(steps[firstTest - 1]).toEqual({
      uses: "./.github/actions/install-browser",
      with: { browser },
    });
    expect(steps.some((step) => step.run?.includes("bun x playwright"))).toBe(
      false,
    );
  }
  const action = Bun.YAML.parse(
    await Bun.file(
      join(repoRoot, ".github/actions/install-browser/action.yml"),
    ).text(),
  ) as {
    runs: { using: string; steps: (Step & { "working-directory"?: string })[] };
  };
  expect(action.runs.using).toBe("composite");
  const [cache, install] = action.runs.steps;
  expect(cache?.with?.key).toBe(
    "${{ runner.os }}-${{ runner.arch }}-playwright-${{ inputs.browser }}-${{ hashFiles('bun.lock') }}",
  );
  expect(install?.if).toBeUndefined();
  expect(install?.["working-directory"]).toBe("e2e");
  expect(install?.env).toEqual({ MANENT_BROWSER: "${{ inputs.browser }}" });
  expect(install?.run).toContain(
    'bun --bun playwright install "${deps[@]}" "$MANENT_BROWSER"',
  );
  expect(install?.run).toContain("deps=(--with-deps)");
});

test("the focused Windows Firefox run keeps both investigations separate from the complete matrix", async () => {
  const { jobs, on } = await parseWorkflow("e2e.yml");
  expect(on.workflow_dispatch).toMatchObject({
    inputs: { windows_firefox: { type: "boolean", default: false } },
  });
  const plan = jobs.plan!.steps[0]!.run!;
  expect(plan)
    .toContain(`elif [[ "\${{ inputs.windows_firefox }}" == "true" ]]; then
  os='["windows-2025"]'
  browser='["firefox"]'
  shards='[1,2]'
  shard_total='2'
  include_demo='false'`);
  const steps = jobs.e2e!.steps;
  const focused = steps.find(
    (step) => step.if === "inputs.windows_firefox == true",
  )!;
  expect(on.workflow_dispatch).toMatchObject({
    inputs: { compare_firefox_axe: { type: "boolean", default: false } },
  });
  expect(focused.run).toContain(
    '"${{ inputs.compare_firefox_axe }}" -eq "true" -and ${{ matrix.shard }} -eq 2',
  );
  expect(focused.run).toContain('$env:MANENT_AXE_TIMING = "0"');
  expect(focused.run).not.toContain("MANENT_AXE_SINGLE_FRAME");
  expect(focused.run).not.toContain("MANENT_AXE_NO_ION");
  expect(focused.run).toContain("i18n/rtl-and-locales.e2e.ts");
  expect(focused.run).toContain(
    '"editor/remote.e2e.ts", "offline/sentences.e2e.ts"',
  );
  expect(focused.run).toContain("interface/demo.e2e.ts");
  expect(focused.run).toContain("New script");
  expect(focused.run).toContain("--project=firefox");
  expect(steps.at(-1)!.if).toBe("inputs.windows_firefox != true");
});

test("manual Windows recovery runs only demo reset and server stop on the locked browsers", async () => {
  const { jobs, on } = await parseWorkflow("e2e.yml");
  expect(on.workflow_dispatch).toMatchObject({
    inputs: { windows_recovery: { type: "boolean", default: false } },
  });
  expect(jobs.plan!.if).toContain("inputs.windows_recovery != true");
  const job = jobs["windows-recovery"]!;
  expect(job.if).toBe(
    "github.event_name == 'workflow_dispatch' && inputs.windows_recovery == true",
  );
  expect(job["runs-on"]).toBe("windows-2025");
  expect(job.strategy?.matrix).toEqual({ browser: ["chromium", "webkit"] });
  expect(job.strategy?.["fail-fast"]).toBe(false);
  expect(
    job.steps.some(
      (step) =>
        step.uses === "./.github/actions/install-browser" &&
        step.with?.browser === "${{ matrix.browser }}",
    ),
  ).toBe(true);
  expect(job.steps.at(-1)?.run).toContain(
    "--project=tour demo/reset-forgets.e2e.ts",
  );
  expect(job.steps.at(-1)?.run).toContain(
    "--project=webkit interface/showcase-controls-and-resilience.e2e.ts --grep",
  );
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
    "windows-recovery",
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
  for (const rel of [
    "e2e/i18n/rtl-and-locales.e2e.ts",
    "e2e/i18n/multilingual-demo-seed.e2e.ts",
  ]) {
    const file = Bun.file(join(repoRoot, rel));
    expect(await file.exists(), `Missing E2E i18n spec: ${rel}`).toBe(true);
    const i18nSpec = await file.text();
    expect(i18nSpec).not.toContain("@frame-budget");
    expect(i18nSpec).toContain("test(");
  }
  const pwConfig = await Bun.file(
    join(repoRoot, "e2e/playwright.config.ts"),
  ).text();
  expect(pwConfig).toContain('testMatch: "**/*.e2e.ts"');
  expect(pwConfig).not.toContain("e2e/i18n");
  expect(pwConfig).not.toContain("rtl-and-locales");
  expect(pwConfig).not.toContain("multilingual-demo-seed");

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

test("pages deploys site/ via separate build and deploy jobs on pushes to main and manual dispatch, verifying site tests before upload", async () => {
  const pages = await parseWorkflow("pages.yml");
  expect(pages.on.push).toEqual({
    branches: ["main"],
    paths: ["site/**", ".github/workflows/pages.yml"],
  });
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
  expect(Object.keys(pages.jobs)).toEqual(["build", "deploy"]);

  const build = pages.jobs.build!;
  expect(build["runs-on"]).toBe("ubuntu-24.04");
  expectSetupSteps(build.steps);

  const installIdx = build.steps.findIndex(
    (s) => s.run === "bun install --frozen-lockfile",
  );
  const testIdx = build.steps.findIndex(
    (s) => s.run === "bun test tools/test/site.test.ts",
  );
  const uploadIdx = build.steps.findIndex(
    (s) => s.uses === "actions/upload-pages-artifact@v4",
  );
  expect(installIdx).toBe(3);
  expect(testIdx).toBeGreaterThan(installIdx);
  expect(uploadIdx).toBeGreaterThan(testIdx);

  const deploy = pages.jobs.deploy!;
  expect(deploy.needs).toBe("build");
  expect(deploy["runs-on"]).toBe("ubuntu-24.04");
  expect(deploy.steps).toEqual([
    { id: "deployment", uses: "actions/deploy-pages@v4" },
  ]);
});

test("desktop workflow runs a shared Linux prepare job with desktop:check and portable SQLite seed before reusing assets in 0.0.1 and 0.0.2", async () => {
  const desktop = await parseWorkflow("desktop.yml");
  expect(desktop.concurrency).toEqual({
    group:
      "desktop-${{ github.head_ref || github.ref }}-${{ github.event.label.name || github.event_name }}",
    "cancel-in-progress": "${{ github.ref != 'refs/heads/main' }}",
  });
  expect(Object.keys(desktop.jobs)).toEqual(["prepare", "desktop"]);
  for (const event of ["push", "pull_request"]) {
    const trigger = desktop.on[event] as { paths: string[] };
    expect(trigger.paths).toContain("!apps/desktop/test/**");
    expect(trigger.paths).toContain("!packages/local-node/test/**");
    expect(trigger.paths).toContain("apps/desktop/**");
    expect(trigger.paths).toContain("packages/local-node/**");
  }

  const prepare = desktop.jobs.prepare!;
  expect(prepare["runs-on"]).toBe("ubuntu-24.04");
  expect(prepare.if).toBe(
    "github.event_name != 'pull_request' || github.event.action != 'labeled' || github.event.label.name == 'ci:full-matrix'",
  );
  expectSetupSteps(prepare.steps);
  const prepHutchIdx = prepare.steps.findIndex(
    (s) => s.id === "hutch-cache" && s.uses === "actions/cache@v4",
  );
  const prepDevkitIdx = prepare.steps.findIndex(
    (s) =>
      s.if === "steps.hutch-cache.outputs.cache-hit != 'true'" &&
      s.run === "bun tools/desktop/devkit.ts",
  );
  const prepCheckIdx = prepare.steps.findIndex(
    (s) => s.run === "bun run desktop:check",
  );
  const prepStageIdx = prepare.steps.findIndex(
    (s) =>
      s.run?.includes("stageWeb") &&
      s.run?.includes("stageSeed") &&
      s.env?.PREPARED_DIR === "${{ runner.temp }}/desktop-prepared",
  );
  const prepFinalizeIdx = prepare.steps.findIndex(
    (s) =>
      s.run?.includes("PRAGMA wal_checkpoint(TRUNCATE)") &&
      s.run?.includes("PRAGMA journal_mode = DELETE") &&
      s.run?.includes("PRAGMA quick_check") &&
      s.env?.PREPARED_DIR === "${{ runner.temp }}/desktop-prepared",
  );
  const prepUploadIdx = prepare.steps.findIndex(
    (s) =>
      s.uses === "actions/upload-artifact@v4" &&
      s.with?.name === "desktop-prepared" &&
      s.with?.path === "${{ runner.temp }}/desktop-prepared" &&
      s.with?.["retention-days"] === 1,
  );
  expect(prepHutchIdx).toBeGreaterThan(0);
  expect(prepDevkitIdx).toBeGreaterThan(prepHutchIdx);
  expect(prepCheckIdx).toBeGreaterThan(prepDevkitIdx);
  expect(prepStageIdx).toBeGreaterThan(prepCheckIdx);
  expect(prepFinalizeIdx).toBeGreaterThan(prepStageIdx);
  expect(prepUploadIdx).toBeGreaterThan(prepFinalizeIdx);

  const desktopJob = desktop.jobs.desktop!;
  expect(desktopJob.needs).toBe("prepare");
  const steps = desktopJob.steps;
  expectSetupSteps(steps);

  const devkitIdx = steps.findIndex(
    (s) => s.run === "bun tools/desktop/devkit.ts",
  );
  const downloadIdx = steps.findIndex(
    (s) =>
      s.uses === "actions/download-artifact@v4" &&
      s.with?.name === "desktop-prepared" &&
      s.with?.path === "${{ runner.temp }}/desktop-prepared",
  );
  const firstBuildIdx = steps.findIndex((s) =>
    s.run?.includes("desktop:build --channel canary --version 0.0.1"),
  );
  const secondBuildIdx = steps.findIndex((s) =>
    s.run?.includes("desktop:build --channel canary --version 0.0.2"),
  );
  expect(devkitIdx).toBeGreaterThan(0);
  expect(downloadIdx).toBeGreaterThan(0);
  expect(steps.some((s) => s.run === "bun run desktop:check")).toBe(false);
  expect(
    steps.some((s) => s.name === "Reuse staged web and seed for 0.0.2"),
  ).toBe(false);
  expect(firstBuildIdx).toBeGreaterThan(devkitIdx);
  expect(firstBuildIdx).toBeGreaterThan(downloadIdx);
  expect(secondBuildIdx).toBeGreaterThan(firstBuildIdx);
  for (const idx of [firstBuildIdx, secondBuildIdx]) {
    expect(steps[idx]!.env?.MANENT_PREBUILT_WEB_DIR).toBe(
      "${{ runner.temp }}/desktop-prepared/web",
    );
    expect(steps[idx]!.env?.MANENT_PREBUILT_SEED_DIR).toBe(
      "${{ runner.temp }}/desktop-prepared/seed",
    );
  }

  const installStep = steps.find(
    (s) => s.uses === "./.github/actions/install-desktop",
  );
  expect(installStep?.with).toEqual({ prefix: "Manent-0.0.1-canary" });
  const installSteps = await actionSteps("install-desktop");
  const aptStep = installSteps.find(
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

  const winInstall = installSteps.find((s) => s.name === "Install (Windows)");
  expect(winInstall?.run).toContain("ELECTROBUN_INSTALLER_UI_AUTOCLOSE");
  expect(winInstall?.run).not.toContain('"/S"');
});

test("a manual release rehearsal uses production packaging with read-only access and cannot publish", async () => {
  const release = await parseWorkflow("release.yml");
  expect(release.on.push).toEqual({ tags: ["v*"] });
  expect(release.on.workflow_dispatch).toMatchObject({
    inputs: { candidate: { required: true, type: "string" } },
  });
  expect(release.permissions).toEqual({ contents: "read" });
  const { preflight, build, rehearse, publish } = release.jobs;
  expect(preflight?.outputs).toEqual({
    channel: "${{ steps.target.outputs.channel }}",
    version: "${{ steps.target.outputs.version }}",
  });
  const target = preflight!.steps.find((s) => s.id === "target")!;
  expect(target.env).toEqual({
    MANENT_TAG: "${{ inputs.candidate || github.ref_name }}",
  });
  expect(target.run).toContain('[[ "$MANENT_TAG" =~');
  expect(build?.env).toEqual({
    MANENT_VERSION: "${{ needs.preflight.outputs.version }}",
    CHANNEL: "${{ needs.preflight.outputs.channel }}",
  });
  expect(rehearse?.if).toBe("github.event_name == 'workflow_dispatch'");
  expect(publish?.if).toBe(
    "github.event_name == 'push' && startsWith(github.ref, 'refs/tags/v')",
  );
  for (const [name, job] of Object.entries(release.jobs)) {
    expect(job.permissions).toEqual(
      name === "publish" ? { contents: "write" } : undefined,
    );
    if (name !== "publish") {
      expect(job.env?.GH_TOKEN).toBeUndefined();
      expect(job.steps.some((step) => step.run?.includes("gh release"))).toBe(
        false,
      );
    }
  }
  for (const job of [rehearse!, publish!]) {
    expect(job.needs).toEqual(["preflight", "build", "server"]);
    expect(job.env?.CHANNEL).toBe("${{ needs.preflight.outputs.channel }}");
    expect(job.steps[2]).toEqual({ uses: "./.github/actions/prepare-release" });
  }
  const report = rehearse!.steps.at(-1)!;
  expect(report.uses).toBe("actions/upload-artifact@v4");
  expect(report.with?.name).toBe("candidate-report");
  expect(report.with?.path).toContain("artifacts/SHA256SUMS.txt");
  expect(report.with?.path).toContain("release-notes.md");
});

test("the candidate installer must launch on its labelled version, reopen offline and produce the sample PDFs", async () => {
  const { jobs } = await parseWorkflow("release.yml");
  const steps = jobs.build!.steps;
  const install = steps.findIndex(
    (s) => s.uses === "./.github/actions/install-desktop",
  );
  expect(install).toBeGreaterThan(
    steps.findIndex((s) => s.run?.includes("check-size.ts")),
  );
  expect(steps[install]?.with).toEqual({
    prefix: "Manent-${{ env.MANENT_VERSION }}-${{ env.CHANNEL }}",
  });
  expect(steps[install]?.if).toBe("github.event_name == 'workflow_dispatch'");
  const check = steps.find((s) => s.name === "Check the installed candidate")!;
  expect(check.if).toBe("github.event_name == 'workflow_dispatch'");
  expect(check.run).toContain(
    'desktop:smoke --app "$MANENT_SMOKE_APP" --expect-version "$MANENT_VERSION"',
  );
  expect(check.run).toContain(
    'bun tools/desktop/reader.ts "$MANENT_SMOKE_APP" "$MANENT_VERSION"',
  );
  expect(check.run).toContain("dbus-run-session");
  expect(steps.indexOf(check)).toBeGreaterThan(install);
  const report = steps.find(
    (s) => s.with?.name === "installed-${{ matrix.os }}",
  );
  expect(report?.with?.path).toBe("results/");
});

test("release workflow tests the tag, builds production web once, reuses it across desktop and server, publishes SHA256SUMS and marks canary prereleases", async () => {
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
    "rehearse",
    "publish",
  ]);

  const preflightSteps = release.jobs.preflight!.steps;
  expectSetupSteps(preflightSteps);
  expect(preflightSteps[3]?.id).toBe("target");
  expect(
    preflightSteps
      .slice(4)
      .map((s) => s.run)
      .filter(Boolean),
  ).toEqual([
    "bun install --frozen-lockfile",
    "bun run verify --full",
    "bun tools/desktop/devkit.ts",
    "bun run desktop:check",
    "bun run --filter @manent/e2e install-browser chromium",
    "bun run build:web",
    "bun run --filter @manent/e2e test --project=chromium i18n/rtl-and-locales.e2e.ts i18n/multilingual-demo-seed.e2e.ts interface/clean-workspace.e2e.ts history/history-flows.e2e.ts offline/reload.e2e.ts offline/candidate-handoff.e2e.ts",
  ]);
  expect(preflightSteps.at(-2)?.env).toEqual({ MANENT_FLAVOUR: "test" });
  expect(preflightSteps.at(-1)?.env).toEqual({
    MANENT_FLAVOUR: "test",
    MANENT_DEMO_SKIP_INSTALL: "1",
    MANENT_DEMO_SKIP_BUILD: "1",
    MANENT_SKIP_BACKGROUND_SEED: "1",
  });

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
  const pathCheck = buildJob.steps.findIndex(
    (s) =>
      s.if === "runner.os == 'Windows'" &&
      s.run === "bun test ./tools/test/ci-classify.test.ts",
  );
  expect(pathCheck).toBeGreaterThan(
    buildJob.steps.findIndex((s) => s.run === "bun install --frozen-lockfile"),
  );
  expect(pathCheck).toBeLessThan(buildIdx);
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

  const publishSteps = [
    ...(await actionSteps("prepare-release")),
    ...release.jobs.publish!.steps.slice(3),
  ];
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
  const checks = publishSteps[sumsIdx]!.run!;
  expect(checks).toContain("macos-arm64 win-x64 linux-x64");
  for (const manifest of ["update-v2.json", "update.json"])
    expect(checks).toContain('test -s "$CHANNEL-$platform-' + manifest + '"');
  expect(checks).toContain('test -s "${bundles[0]}"');
  expect(checks).toContain("sha256sum -c SHA256SUMS.txt");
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
  const RELEASE_NOTES = releaseNotes("0.1.2", "stable");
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

test("the download instructions name only installers published in this channel and describe scope accurately", () => {
  for (const channel of ["stable", "canary"] as const) {
    const notes = releaseNotes("0.1.2", channel);
    expect(notes).toContain("Manent 0.1.2");
    expect(notes).toContain(channel === "canary" ? "Canary" : "Stable");
    expect(notes).toContain(
      "Get-FileHash .\\Manent-0.1.2-" +
        channel +
        "-windows-x64-setup.zip -Algorithm SHA256",
    );
    expect(notes).toContain("Arabic and Persian");
    expect(notes).toContain("Word or EPUB");
    expect(notes).toContain("named drafts");
    expect(notes).toContain("credits");
    expect(notes).not.toContain("an older version opens");
    expect(notes).not.toMatch(
      /\b(generation|rebuild|conflict|error|failed)\b/i,
    );
  }
  expect(releaseNotes("0.1.2", "canary")).not.toContain(
    "Manent-windows-x64-setup.zip",
  );
  expect(releaseNotes("0.1.3", "stable")).not.toContain("0.1.2");
});

test("benchmark shards have every browser and locked trace, including a display for Linux spellcheck", async () => {
  const { jobs } = await parseWorkflow("bench.yml");
  for (const job of ["deterministic", "works"]) {
    const steps = jobs[job]!.steps;
    const run = steps.findIndex((s) =>
      s.run?.includes("bun run bench --tier ci-shared --quick --shard"),
    );
    expect(run).toBeGreaterThan(0);
    const preparation = steps.slice(0, run);
    expect(
      preparation
        .filter((s) => s.uses === "./.github/actions/install-browser")
        .map((s) => s.with?.browser),
    ).toEqual(["chromium", "firefox", "webkit"]);
    expect(
      preparation.filter((s) => s.run === "bun run bench fetch-traces"),
    ).toHaveLength(1);
    if (job === "deterministic")
      expect(steps[run]?.run).toStartWith("xvfb-run -a ");
  }
});
