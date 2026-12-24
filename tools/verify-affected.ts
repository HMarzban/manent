// Runs static checks and unit tests for workspaces affected by local changes.
import { parseArgs } from "node:util";
import { classifyChangedFiles, selectUnits } from "./ci/classify.ts";
import type { Classification, UnitSelection } from "./ci/classify.ts";

export const BROWSER_BENCH_IGNORES = [
  "**/client-scenarios.test.ts",
  "**/typing-bench.test.ts",
  "**/driver.test.ts",
] as const;

export interface VerifyAffectedCliOptions {
  base: string;
  full: boolean;
  plan: boolean;
}

export interface AffectedPlan extends UnitSelection {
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
    options: {
      base: { type: "string" },
      full: { type: "boolean" },
      plan: { type: "boolean" },
    },
  });
  const base = values.base === undefined ? "origin/main" : values.base.trim();
  if (base === "") throw new RangeError("--base requires a git ref");
  return { base, full: values.full === true, plan: values.plan === true };
}

function gitLines(args: readonly string[], cwd: string): string[] | null {
  const proc = Bun.spawnSync(["git", ...args], {
    cwd,
    stdout: "pipe",
    stderr: "pipe",
  });
  if (proc.exitCode !== 0) return null;
  return proc.stdout.toString().split("\0").filter(Boolean);
}

/** Collects committed changes since `base` plus staged, unstaged, and untracked files. */
export function collectLocalChangedFiles(
  base: string,
  cwd: string = process.cwd(),
): { files: string[]; fallbackAll: boolean } {
  const lists = [
    gitLines(
      ["diff", "--no-renames", "--name-only", "-z", `${base}...HEAD`, "--"],
      cwd,
    ),
    gitLines(["diff", "--no-renames", "--name-only", "-z", "--cached"], cwd),
    gitLines(["diff", "--no-renames", "--name-only", "-z"], cwd),
    gitLines(["ls-files", "-z", "--others", "--exclude-standard"], cwd),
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
  const units = selectUnits(files, classification);
  return { ...units, testArgs: buildTestArgs(units.roots), classification };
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

/** Static checks are run by the gate before this command. */
export async function runVerifyAffected(
  options: VerifyAffectedCliOptions,
  cwd: string = process.cwd(),
): Promise<number> {
  const diff = options.full
    ? { files: [], fallbackAll: true }
    : collectLocalChangedFiles(options.base, cwd);
  const plan = planAffectedRun(diff.files, { fallbackAll: diff.fallbackAll });
  const scopeDesc = plan.roots.join(" ") || "none";
  console.log(
    `verify-affected: mode=${plan.mode} base=${options.base} files=${diff.files.length} roots=${scopeDesc}`,
  );
  if (options.plan || !plan.testArgs.length) return 0;
  const started = performance.now();
  const code = await runStep(plan.testArgs, cwd);
  console.log(
    `verify-affected: tests ${fmtSec(performance.now() - started)} (exit ${code})`,
  );
  return code;
}

if (import.meta.main) {
  process.exit(
    await runVerifyAffected(parseVerifyAffectedArgs(process.argv.slice(2))),
  );
}
