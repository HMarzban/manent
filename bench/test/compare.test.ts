import { expect, test } from "bun:test";
import { join } from "node:path";
import { compareRuns, isDeterministic, toBaseline } from "../compare.ts";
import type { MetricSummary, ResultFile, ScenarioResult } from "../result.ts";

const TOLERANCE = { deterministicPercent: 2, timingPercent: 25 };

function metric(
  name: string,
  unit: MetricSummary["unit"],
  p50: number,
  p50Interval: [number, number],
): MetricSummary {
  return {
    metric: name,
    unit,
    samples: 10,
    p50,
    p95: p50,
    p99: p50,
    max: p50,
    intervals: { p50: p50Interval, p95: p50Interval, p99: p50Interval },
    processP50: [p50, p50],
    warmup: 0,
    verdict: "no_budget",
    verdictReason: null,
    judgedStat: null,
    raw: [[p50]],
  };
}

function measured(
  id: string,
  area: ScenarioResult["area"],
  metrics: MetricSummary[],
): ScenarioResult {
  return {
    id,
    area,
    workload: null,
    processes: 1,
    outcome: "measured",
    metrics,
    quiet: null,
    elapsedMs: 0,
  };
}

function resultFile(scenarios: ScenarioResult[]): ResultFile {
  return {
    formatVersion: 2,
    startedAt: 1_794_909_600_000,
    finishedAt: 1_794_909_600_000,
    environment: {
      tier: "ci-shared",
      throttle: 1,
      mode: "quick",
      prove: false,
      bun: "1.4.4",
      platform: "linux",
      arch: "x64",
      cpus: 4,
      memoryBytes: 17_179_869_184,
      limits: { cpus: null, memoryBytes: null },
      chromium: null,
      commit: "abc",
      dirty: false,
      corpusVersion: 1,
      command: "bun bench/run.ts --tier ci-shared --quick",
    },
    scenarios,
    unmatched: [],
    unproved: [],
  };
}

test("a regression is a deterministic change past 2 % or a timing interval wholly past 25 %", () => {
  const baseline = resultFile([
    measured("crdt.size", "crdt", [
      metric("live_bytes", "bytes", 1000, [1000, 1000]),
      metric("state_bytes", "bytes", 1000, [1000, 1000]),
      metric("client_ids", "count", 100, [100, 100]),
    ]),
    measured("server.fanout", "server", [
      metric("fanout_ms", "ms", 100, [95, 105]),
      metric("lag_ms", "ms", 100, [95, 105]),
      metric("only_here_ms", "ms", 1, [1, 1]),
    ]),
    measured("server.gone", "server", [metric("x_ms", "ms", 1, [1, 1])]),
  ]);
  const candidate = resultFile([
    measured("server.fanout", "server", [
      metric("fanout_ms", "ms", 135, [130, 140]),
      metric("lag_ms", "ms", 125, [120, 130]),
    ]),
    measured("crdt.size", "crdt", [
      metric("live_bytes", "bytes", 1010, [1010, 1010]),
      metric("state_bytes", "bytes", 1030, [1030, 1030]),
      metric("client_ids", "count", 97, [97, 97]),
    ]),
    {
      id: "server.gone",
      area: "server",
      workload: null,
      processes: 1,
      outcome: "not_measured",
      reason: "Docker is not running",
    },
  ]);
  expect(compareRuns(baseline, candidate, TOLERANCE)).toEqual([
    {
      metric: "live_bytes",
      scenario: "crdt.size",
      baseline: 1000,
      candidate: 1010,
      regressed: false,
    },
    {
      metric: "state_bytes",
      scenario: "crdt.size",
      baseline: 1000,
      candidate: 1030,
      regressed: true,
    },
    {
      metric: "client_ids",
      scenario: "crdt.size",
      baseline: 100,
      candidate: 97,
      regressed: true,
    },
    {
      metric: "fanout_ms",
      scenario: "server.fanout",
      baseline: 100,
      candidate: 135,
      regressed: true,
    },
    {
      metric: "lag_ms",
      scenario: "server.fanout",
      baseline: 100,
      candidate: 125,
      regressed: false,
    },
  ]);
});

test("only sizes and counts from fixed seeds, and the blocks loaded, are deterministic", () => {
  const cases: [
    ScenarioResult["area"],
    MetricSummary["unit"],
    string,
    boolean,
  ][] = [
    ["crdt", "bytes", "live_bytes", true],
    ["corpus", "count", "blocks", true],
    ["client", "count", "input_blocks", true],
    ["server", "count", "input_blocks", true],
    ["crdt", "ms", "load_ms", false],
    ["crdt", "percent", "ratio", false],
    ["server", "bytes", "rss_bytes", false],
    ["client", "count", "dom_nodes", false],
  ];
  expect(
    cases.map(([area, unit, name]) => {
      const m = metric(name, unit, 1, [1, 1]);
      return isDeterministic(measured("s", area, [m]), m);
    }),
  ).toEqual(cases.map(([, , , deterministic]) => deterministic));
});

test("a baseline keeps only deterministic metrics, and only scenarios that still hold one", () => {
  const bytes = metric("live_bytes", "bytes", 1000, [1000, 1000]);
  const blocks = metric("input_blocks", "count", 3000, [3000, 3000]);
  const file = resultFile([
    measured("crdt.size", "crdt", [bytes, metric("load_ms", "ms", 4, [3, 5])]),
    measured("server.fanout", "server", [metric("fanout_ms", "ms", 9, [8, 9])]),
    measured("typing-120", "client", [
      metric("keystroke_paint", "ms", 9, [8, 9]),
      blocks,
    ]),
    {
      id: "server.gone",
      area: "server",
      workload: null,
      processes: 1,
      outcome: "not_measured",
      reason: "Docker is not running",
    },
  ]);
  expect(toBaseline(file)).toEqual({
    ...file,
    scenarios: [
      measured("crdt.size", "crdt", [bytes]),
      measured("typing-120", "client", [blocks]),
    ],
  });
});

const CORPUS_HASH =
  "${{ hashFiles('bench/corpus/**', 'bench/crdt/aged*.ts', 'bench/crdt/daily*.ts', 'packages/crdt/src/**', 'packages/schema/src/**') }}";

const setupSteps = (corpusPrefix?: string) => [
  { uses: "actions/checkout@v5", with: { "persist-credentials": false } },
  { uses: "oven-sh/setup-bun@v2", with: { "bun-version": "1.4.5" } },
  {
    uses: "actions/cache@v4",
    with: {
      path: "~/.bun/install/cache",
      key: "${{ runner.os }}-bun-1.4.5-${{ hashFiles('bun.lock') }}",
      "restore-keys": "${{ runner.os }}-bun-1.4.5-\n",
    },
  },
  {
    uses: "actions/cache@v4",
    with: {
      path: "bench/corpus/cache",
      key:
        corpusPrefix === undefined
          ? `bench-corpus-cache-${CORPUS_HASH}`
          : `bench-corpus-cache-${corpusPrefix}-\${{ matrix.shard }}-${CORPUS_HASH}`,
      "restore-keys":
        corpusPrefix === undefined
          ? "bench-corpus-cache-\n"
          : `bench-corpus-cache-${corpusPrefix}-\${{ matrix.shard }}-\nbench-corpus-cache-\n`,
    },
  },
  { run: "bun install --frozen-lockfile" },
  { uses: "./.github/actions/install-browser", with: { browser: "chromium" } },
  ...(corpusPrefix === undefined
    ? []
    : [
        {
          uses: "./.github/actions/install-browser",
          with: { browser: "firefox" },
        },
        {
          uses: "./.github/actions/install-browser",
          with: { browser: "webkit" },
        },
        { run: "bun run bench fetch-traces" },
      ]),
];

test("the published workflow is manual on-demand, runs headless bench tests and frame budgets on Linux, and runs cross-OS works only when requested", async () => {
  const workflow: unknown = Bun.YAML.parse(
    await Bun.file(
      join(import.meta.dir, "../../.github/workflows/bench.yml"),
    ).text(),
  );
  expect(workflow).toEqual({
    name: "bench",
    on: {
      workflow_dispatch: {
        inputs: {
          os: {
            description: "Operating system matrix (linux or all three systems)",
            type: "choice",
            default: "linux",
            options: ["linux", "all"],
          },
        },
      },
      pull_request: { types: ["labeled"] },
      schedule: [{ cron: "0 5 * * 0" }],
    },
    permissions: { contents: "read" },
    concurrency: {
      group:
        "bench-${{ github.head_ref || github.ref }}-${{ github.event.label.name || github.event_name }}",
      "cancel-in-progress": "${{ github.ref != 'refs/heads/main' }}",
    },
    jobs: {
      "client-scenarios": {
        if: "github.event_name != 'pull_request' || github.event.label.name == 'ci:bench' || github.event.label.name == 'ci:full-matrix'",
        "runs-on": "ubuntu-24.04",
        "timeout-minutes": 30,
        strategy: {
          "fail-fast": false,
          matrix: { check: ["drivers", "frames"] },
        },
        steps: [
          ...setupSteps(),
          {
            run: "bun run build:web",
            env: { MANENT_FLAVOUR: "test" },
          },
          {
            if: "matrix.check == 'drivers'",
            run: "bun run test:bench:client",
            env: {
              MANENT_BENCH_WEB_DIR: "${{ github.workspace }}/apps/web/dist",
            },
          },
          {
            if: "matrix.check == 'frames'",
            run: "bun run --filter @manent/e2e test --project=chromium --grep @frame-budget",
            "continue-on-error": false,
            env: {
              MANENT_FLAVOUR: "test",
              MANENT_DEMO_SKIP_INSTALL: "1",
              MANENT_DEMO_SKIP_BUILD: "1",
              MANENT_SKIP_BACKGROUND_SEED: "1",
            },
          },
        ],
      },
      deterministic: {
        if: "github.event_name != 'pull_request' || github.event.label.name == 'ci:bench' || github.event.label.name == 'ci:full-matrix'",
        "runs-on": "ubuntu-24.04",
        "timeout-minutes": 60,
        strategy: {
          "fail-fast": false,
          matrix: { shard: [1, 2, 3, 4, 5, 6] },
        },
        steps: [
          ...setupSteps("d6"),
          {
            run: "bun run build:web",
            env: { MANENT_FLAVOUR: "test" },
          },
          {
            run: "bun -e 'const { ensureSeed } = await import(\"./tools/demo/seed.ts\"); await ensureSeed(process.env.MANENT_BENCH_SEED_DIR!);'",
            env: {
              MANENT_BENCH_SEED_DIR: "${{ runner.temp }}/manent-bench-seed",
            },
          },
          {
            run: "xvfb-run -a bun run bench --tier ci-shared --quick --shard ${{ matrix.shard }}/6",
            env: {
              MANENT_BENCH_WEB_DIR: "${{ github.workspace }}/apps/web/dist",
              MANENT_BENCH_SEED_DIR: "${{ runner.temp }}/manent-bench-seed",
            },
          },
          {
            if: "always()",
            uses: "actions/upload-artifact@v4",
            with: {
              name: "bench-shard-linux-${{ matrix.shard }}",
              path: "bench/results/",
              "retention-days": 1,
            },
          },
        ],
      },
      compare: {
        needs: "deterministic",
        "runs-on": "ubuntu-24.04",
        "timeout-minutes": 10,
        steps: [
          {
            uses: "actions/checkout@v5",
            with: { "persist-credentials": false },
          },
          { uses: "oven-sh/setup-bun@v2", with: { "bun-version": "1.4.5" } },
          {
            uses: "actions/cache@v4",
            with: {
              path: "~/.bun/install/cache",
              key: "${{ runner.os }}-bun-1.4.5-${{ hashFiles('bun.lock') }}",
              "restore-keys": "${{ runner.os }}-bun-1.4.5-\n",
            },
          },
          { run: "bun install --frozen-lockfile" },
          {
            uses: "actions/download-artifact@v4",
            with: {
              pattern: "bench-shard-linux-*",
              path: "bench/shards",
            },
          },
          {
            run: "bun run bench merge bench/results/ci-shared-linux.json bench/shards/*/*.json",
          },
          {
            run: "bun run bench compare bench/baseline.json bench/results/ci-shared-linux.json",
          },
          {
            if: "always()",
            uses: "actions/upload-artifact@v4",
            with: {
              name: "bench-results-linux",
              path: "bench/results/ci-shared-linux.json",
            },
          },
        ],
      },
      works: {
        if: "(github.event_name == 'workflow_dispatch' && inputs.os == 'all') || (github.event_name == 'pull_request' && github.event.label.name == 'ci:full-matrix') || github.event_name == 'schedule'",
        "timeout-minutes": 60,
        strategy: {
          "fail-fast": false,
          matrix: { os: ["windows-2025", "macos-26"], shard: [1, 2, 3, 4] },
        },
        "runs-on": "${{ matrix.os }}",
        steps: [
          ...setupSteps("w4"),
          {
            run: "bun run build:web",
            env: { MANENT_FLAVOUR: "test" },
          },
          {
            run: "bun -e 'const { ensureSeed } = await import(\"./tools/demo/seed.ts\"); await ensureSeed(process.env.MANENT_BENCH_SEED_DIR!);'",
            env: {
              MANENT_BENCH_SEED_DIR: "${{ runner.temp }}/manent-bench-seed",
            },
          },
          {
            run: "bun run bench --tier ci-shared --quick --shard ${{ matrix.shard }}/4",
            env: {
              MANENT_BENCH_WEB_DIR: "${{ github.workspace }}/apps/web/dist",
              MANENT_BENCH_SEED_DIR: "${{ runner.temp }}/manent-bench-seed",
            },
          },
          {
            if: "always()",
            uses: "actions/upload-artifact@v4",
            with: {
              name: "bench-results-${{ matrix.os }}-${{ matrix.shard }}",
              path: "bench/results/",
            },
          },
        ],
      },
    },
  });
});
