// Runs static checks and unit tests for workspaces affected by local changes.
import { parseArgs } from "node:util";
import {
  ALL_UNIT_ROOTS,
  classifyChangedFiles,
  normalizePath,
  workspaceDir,
} from "./ci/classify.ts";
import type { Classification } from "./ci/classify.ts";

export const BROWSER_BENCH_IGNORES = [
  "**/client-scenarios.test.ts",
  "**/typing-bench.test.ts",
  "**/driver.test.ts",
] as const;

export interface VerifyAffectedCliOptions {
  base: string;
}

export interface AffectedPlan {
  mode: "checks-only" | "site" | "affected" | "full";
  roots: string[];
  testArgs: string[];
  classification: Classification;
}

/** Parses `--base <ref>` for `tools/verify-affected.ts` (default `origin/main`). */
export function parseVerifyAffectedArgs(
  argv: readonly string[],
): VerifyAffectedCliOptions {
  const { values } = parseArgs({
    args: [...argv],
    strict: true,
    allowPositionals: false,
    options: { base: { type: "string" } },
  });
  const base = values.base === undefined ? "origin/main" : values.base.trim();
  if (base === "") throw new RangeError("--base requires a git ref");
  return { base };
}

function gitLines(args: readonly string[], cwd: string): string[] | null {
  const proc = Bun.spawnSync(["git", ...args], {
    cwd,
    stdout: "pipe",
    stderr: "pipe",
  });
  if (proc.exitCode !== 0) return null;
  return proc.stdout
    .toString()
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/** Collects committed changes since `base` plus staged, unstaged, and untracked files. */
export function collectLocalChangedFiles(
  base: string,
  cwd: string = process.cwd(),
): { files: string[]; fallbackAll: boolean } {
  const lists = [
    gitLines(["diff", "--name-only", `${base}...HEAD`], cwd),
    gitLines(["diff", "--name-only", "--cached"], cwd),
    gitLines(["diff", "--name-only"], cwd),
    gitLines(["ls-files", "--others", "--exclude-standard"], cwd),
  ];
  if (lists.some((list) => list === null))
    return { files: [], fallbackAll: true };
  return {
    files: [...new Set(lists.flatMap((list) => list ?? []))].toSorted(),
    fallbackAll: false,
  };
}

const buildTestArgs = (roots: readonly string[]): string[] =>
  roots.length === 0
    ? []
    : [
        "test",
        "--parallel",
        "--no-orphans",
        ...BROWSER_BENCH_IGNORES.map((p) => `--path-ignore-patterns=${p}`),
        ...roots,
      ];

/** Maps changed files to affected unit-test roots, falling back cleanly to all unit suites. */
export function planAffectedRun(
  files: readonly string[],
  options: { fallbackAll?: boolean } = {},
): AffectedPlan {
  const classification = classifyChangedFiles(files, {
    event: "push",
    fallbackAll: options.fallbackAll,
  });
  if (
    options.fallbackAll === true ||
    classification.verifyScope === "all-full"
  ) {
    const roots = [...ALL_UNIT_ROOTS];
    return {
      mode: "full",
      roots,
      testArgs: buildTestArgs(roots),
      classification,
    };
  }
  if (!classification.runCode) {
    const roots = classification.runSite ? ["./tools/test/site.test.ts"] : [];
    return {
      mode: classification.runSite ? "site" : "checks-only",
      roots,
      testArgs: buildTestArgs(roots),
      classification,
    };
  }
  const normalized = files.map(normalizePath).filter(Boolean);
  const rootSet = new Set<string>();
  for (const ws of classification.affectedWorkspaces) {
    if (ws === "e2e") {
      if (normalized.some((f) => f.startsWith("e2e/clone/")))
        rootSet.add("./e2e/clone");
      continue;
    }
    rootSet.add(`./${workspaceDir(ws)}`);
  }
  if (normalized.some((f) => f.startsWith(".github/workflows/")))
    rootSet.add("./tools");
  if (rootSet.size === 0) {
    const fullRoots = [...ALL_UNIT_ROOTS];
    return {
      mode: "full",
      roots: fullRoots,
      testArgs: buildTestArgs(fullRoots),
      classification,
    };
  }
  if (classification.runSite && !rootSet.has("./tools"))
    rootSet.add("./tools/test/site.test.ts");
  const roots = [...rootSet].toSorted();
  return {
    mode: "affected",
    roots,
    testArgs: buildTestArgs(roots),
    classification,
  };
}

async function runStep(args: readonly string[], cwd: string): Promise<number> {
  const proc = Bun.spawn([process.execPath, ...args], {
    cwd,
    stdout: "inherit",
    stderr: "inherit",
  });
  return await proc.exited;
}

const fmtSec = (ms: number): string => `${(ms / 1000).toFixed(2)}s`;

/** Executes `verify:checks` followed by affected unit suites with wall-clock timing output. */
export async function runVerifyAffected(
  options: VerifyAffectedCliOptions,
  cwd: string = process.cwd(),
): Promise<number> {
  const started = performance.now();
  const checksCode = await runStep(["run", "verify:checks"], cwd);
  const checksMs = performance.now() - started;
  if (checksCode !== 0) {
    console.log(
      `verify-affected: verify:checks exited ${checksCode} after ${fmtSec(checksMs)}`,
    );
    return checksCode;
  }
  const diff = collectLocalChangedFiles(options.base, cwd);
  const plan = planAffectedRun(diff.files, { fallbackAll: diff.fallbackAll });
  const scopeDesc = plan.roots.length === 0 ? "none" : plan.roots.join(" ");
  console.log(
    `verify-affected: mode=${plan.mode} base=${options.base} files=${diff.files.length} roots=${scopeDesc}`,
  );
  if (plan.testArgs.length === 0) {
    console.log(
      `verify-affected: checks ${fmtSec(checksMs)}, no unit suites affected, total ${fmtSec(performance.now() - started)}`,
    );
    return 0;
  }
  const testsStarted = performance.now();
  const testsCode = await runStep(plan.testArgs, cwd);
  const testsMs = performance.now() - testsStarted;
  console.log(
    `verify-affected: checks ${fmtSec(checksMs)}, tests ${fmtSec(testsMs)} (exit ${testsCode}), total ${fmtSec(performance.now() - started)}`,
  );
  return testsCode;
}

if (import.meta.main) {
  process.exit(
    await runVerifyAffected(parseVerifyAffectedArgs(process.argv.slice(2))),
  );
}
