// Deterministic round-robin sharding and merging for benchmark result files.

import type { ResultFile, ScenarioResult } from "./result.ts";
import { AREAS } from "./tiers/tiers.ts";

export interface BenchShard {
  /** 1-based shard index (`1 <= index <= total`). */
  index: number;
  total: number;
}

const SHARD_SPEC = /^(\d+)\/(\d+)$/;

/** Parses `<index>/<total>` (1-based) into a validated shard spec. */
export function parseShard(value: string): BenchShard {
  const match = SHARD_SPEC.exec(value);
  if (match === null)
    throw new RangeError(`--shard must be <index>/<total>, not ${value}`);
  const index = Number(match[1]);
  const total = Number(match[2]);
  if (
    !Number.isSafeInteger(index) ||
    !Number.isSafeInteger(total) ||
    total < 1 ||
    index < 1 ||
    index > total
  )
    throw new RangeError(
      `--shard must satisfy 1 <= index <= total, not ${value}`,
    );
  return { index, total };
}

/** Selects the round-robin slice belonging to `shard` so every area stays balanced across runners. */
export function selectShard<T>(items: readonly T[], shard: BenchShard): T[] {
  return items.filter((_, i) => i % shard.total === shard.index - 1);
}

function sameEnvironment(a: ResultFile, b: ResultFile): boolean {
  return (
    a.formatVersion === b.formatVersion &&
    a.environment.tier === b.environment.tier &&
    a.environment.throttle === b.environment.throttle &&
    a.environment.mode === b.environment.mode &&
    a.environment.prove === b.environment.prove
  );
}

function compareScenarios(a: ScenarioResult, b: ScenarioResult): number {
  const areaDiff = AREAS.indexOf(a.area) - AREAS.indexOf(b.area);
  if (areaDiff !== 0) return areaDiff;
  if (a.id === b.id) return 0;
  return a.id < b.id ? -1 : 1;
}

function unionRows(
  lists: readonly (readonly { scenario: string; metric: string }[])[],
): { scenario: string; metric: string }[] {
  const seen = new Set<string>();
  const rows: { scenario: string; metric: string }[] = [];
  for (const list of lists)
    for (const row of list) {
      const key = `${row.scenario}\0${row.metric}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ scenario: row.scenario, metric: row.metric });
    }
  return rows.toSorted((a, b) => {
    if (a.scenario !== b.scenario) return a.scenario < b.scenario ? -1 : 1;
    if (a.metric === b.metric) return 0;
    return a.metric < b.metric ? -1 : 1;
  });
}

/** Merges disjoint shard `ResultFile`s from one benchmark tier/mode into a single canonical result file. */
export function mergeResultFiles(files: readonly ResultFile[]): ResultFile {
  const first = files[0];
  if (first === undefined)
    throw new Error("merge needs at least one result file");
  const seenIds = new Set<string>();
  const scenarios: ScenarioResult[] = [];
  let startedAt = first.startedAt;
  let finishedAt = first.finishedAt;
  for (const file of files) {
    if (!sameEnvironment(first, file))
      throw new Error(
        `cannot merge mismatched environment (${first.environment.tier}/${first.environment.mode} vs ${file.environment.tier}/${file.environment.mode})`,
      );
    startedAt = Math.min(startedAt, file.startedAt);
    finishedAt = Math.max(finishedAt, file.finishedAt);
    for (const scenario of file.scenarios) {
      if (seenIds.has(scenario.id))
        throw new Error(`duplicate scenario in merged shards: ${scenario.id}`);
      seenIds.add(scenario.id);
      scenarios.push(scenario);
    }
  }
  return {
    formatVersion: 2,
    startedAt,
    finishedAt,
    environment: first.environment,
    scenarios: scenarios.toSorted(compareScenarios),
    unmatched: unionRows(files.map((f) => f.unmatched)),
    unproved: unionRows(files.map((f) => f.unproved)),
  };
}
