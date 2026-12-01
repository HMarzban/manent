import { afterAll, expect, test } from "bun:test";
import { join } from "node:path";
import { createTempTrees } from "@manent/testkit";
import { runSuite } from "../harness.ts";
import { readResultFile } from "../result.ts";
import type { ResultFile, ScenarioResult } from "../result.ts";
import { parseBenchArgs } from "../run.ts";
import { mergeResultFiles, parseShard, selectShard } from "../shard.ts";

const trees = createTempTrees("manent-bench-shard-");
afterAll(() => trees.removeAll());

function sampleFile(
  overrides: Partial<ResultFile> & { scenarios: ScenarioResult[] },
): ResultFile {
  return {
    formatVersion: 2,
    startedAt: overrides.startedAt ?? 1_000,
    finishedAt: overrides.finishedAt ?? 2_000,
    environment: overrides.environment ?? {
      tier: "ci-shared",
      throttle: 1,
      mode: "quick",
      prove: false,
      bun: "1.4.5",
      platform: "linux",
      arch: "x64",
      cpus: 4,
      memoryBytes: 8 * 2 ** 30,
      limits: { cpus: null, memoryBytes: null },
      chromium: null,
      commit: "abc1234",
      dirty: false,
      corpusVersion: 1,
      command: "bun bench/run.ts --tier ci-shared --quick",
    },
    scenarios: overrides.scenarios,
    unmatched: overrides.unmatched ?? [],
    unproved: overrides.unproved ?? [],
  };
}

function notMeasured(id: string, area: ScenarioResult["area"]): ScenarioResult {
  return {
    id,
    area,
    workload: null,
    processes: 1,
    outcome: "not_measured",
    reason: "synthetic",
  };
}

test("parseShard accepts valid 1-based shards and rejects malformed or out-of-range specs", () => {
  expect(parseShard("1/4")).toEqual({ index: 1, total: 4 });
  expect(parseShard("4/4")).toEqual({ index: 4, total: 4 });
  expect(parseShard("1/1")).toEqual({ index: 1, total: 1 });
  expect(() => parseShard("0/4")).toThrow(RangeError);
  expect(() => parseShard("5/4")).toThrow(RangeError);
  expect(() => parseShard("1/0")).toThrow(RangeError);
  expect(() => parseShard("abc")).toThrow(RangeError);
  expect(() => parseShard("1/2/3")).toThrow(RangeError);
});

test("selectShard partitions a list round-robin with exact parity and zero overlap", () => {
  const items = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];
  const s1 = selectShard(items, { index: 1, total: 4 });
  const s2 = selectShard(items, { index: 2, total: 4 });
  const s3 = selectShard(items, { index: 3, total: 4 });
  const s4 = selectShard(items, { index: 4, total: 4 });
  expect(s1).toEqual(["a", "e", "i"]);
  expect(s2).toEqual(["b", "f", "j"]);
  expect(s3).toEqual(["c", "g"]);
  expect(s4).toEqual(["d", "h"]);
  expect([...s1, ...s2, ...s3, ...s4].toSorted()).toEqual(items);
});

test("mergeResultFiles combines disjoint shards, spans timestamps, deduplicates rows and rejects duplicates or mismatched runs", () => {
  const part1 = sampleFile({
    startedAt: 5_000,
    finishedAt: 9_000,
    scenarios: [notMeasured("s.c", "server"), notMeasured("c.a", "client")],
    unmatched: [{ scenario: "gone", metric: "ms" }],
    unproved: [{ scenario: "c.a", metric: "p50" }],
  });
  const part2 = sampleFile({
    startedAt: 4_000,
    finishedAt: 12_000,
    scenarios: [notMeasured("r.b", "crdt"), notMeasured("c.b", "client")],
    unmatched: [{ scenario: "gone", metric: "ms" }],
    unproved: [{ scenario: "r.b", metric: "ms" }],
  });

  const merged = mergeResultFiles([part1, part2]);
  expect(merged.startedAt).toBe(4_000);
  expect(merged.finishedAt).toBe(12_000);
  expect(merged.scenarios.map((s) => `${s.area}:${s.id}`)).toEqual([
    "crdt:r.b",
    "client:c.a",
    "client:c.b",
    "server:s.c",
  ]);
  expect(merged.unmatched).toEqual([{ scenario: "gone", metric: "ms" }]);
  expect(merged.unproved).toEqual([
    { scenario: "c.a", metric: "p50" },
    { scenario: "r.b", metric: "ms" },
  ]);

  expect(() => mergeResultFiles([])).toThrow();
  expect(() => mergeResultFiles([part1, part1])).toThrow(/duplicate/i);
  expect(() =>
    mergeResultFiles([
      part1,
      sampleFile({
        environment: { ...part2.environment, mode: "standard" },
        scenarios: [notMeasured("other", "crdt")],
      }),
    ]),
  ).toThrow(/environment/i);
});

test("parseBenchArgs parses --shard and merge subcommand", () => {
  expect(
    parseBenchArgs(["--tier", "ci-shared", "--quick", "--shard", "2/4"]),
  ).toMatchObject({
    tier: "ci-shared",
    mode: "quick",
    shard: { index: 2, total: 4 },
    subcommand: null,
  });
  expect(
    parseBenchArgs(["merge", "out.json", "a.json", "b.json"]),
  ).toMatchObject({
    shard: null,
    subcommand: { name: "merge", args: ["out.json", "a.json", "b.json"] },
  });
});

const scenarioSource = (id: string) =>
  `export default { id: ${JSON.stringify(id)}, workload: null, processes: 1, async run() { return [{ metric: "items", unit: "count", samples: [1] }]; } };\n`;

test("runSuite shards scenarios disjointly and merges back to the exact unsharded set", async () => {
  const root = await trees.tree({
    "budgets.md":
      "| Area | Scenario | Metric | Stat | Target | Hard fail |\n| --- | --- | --- | --- | --- | --- |\n",
    "crdt/a.bench.ts": scenarioSource("crdt.a"),
    "crdt/b.bench.ts": scenarioSource("crdt.b"),
    "client/c.bench.ts": scenarioSource("client.c"),
    "server/d.bench.ts": scenarioSource("server.d"),
  });
  const outDir = join(root, "out");
  const run1 = await runSuite({
    root,
    outDir,
    tier: "ci-shared",
    mode: "quick",
    areas: ["crdt", "client", "server"],
    shard: { index: 1, total: 2 },
  });
  const run2 = await runSuite({
    root,
    outDir,
    tier: "ci-shared",
    mode: "quick",
    areas: ["crdt", "client", "server"],
    shard: { index: 2, total: 2 },
  });
  expect(run1.scenarios).toBe(2);
  expect(run2.scenarios).toBe(2);
  const merged = mergeResultFiles([
    await readResultFile(run1.file),
    await readResultFile(run2.file),
  ]);
  expect(merged.scenarios.map((s) => s.id)).toEqual([
    "crdt.a",
    "crdt.b",
    "client.c",
    "server.d",
  ]);
});
