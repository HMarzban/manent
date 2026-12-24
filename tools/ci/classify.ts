// Classifies changed paths into CI routing targets and transitive affected workspaces.
import { appendFileSync, existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { RULES } from "../boundaries.config.ts";
import type { WorkspaceRule } from "../boundaries.config.ts";

export type CiEvent =
  "push" | "pull_request" | "schedule" | "workflow_dispatch";
export type VerifyScope = "none" | "linux-only" | "os-targeted" | "all-full";
export type OsTarget = "ubuntu-24.04" | "macos-15" | "windows-2025";

const words = (s: string): string[] => s.trim().split(/\s+/);

export const ALL_OS_TARGETS = words(
  "ubuntu-24.04 macos-15 windows-2025",
) as readonly OsTarget[];
export const LINUX_OS_TARGETS: readonly OsTarget[] = ["ubuntu-24.04"];
export const OS_TARGETED_ROOTS: readonly string[] = words(
  "./tools ./apps/server ./apps/desktop ./packages/i18n ./packages/storage ./packages/local-node ./packages/server-core ./bench ./apps/web/test/build.test.ts ./packages/demo/test/coverage.test.ts ./packages/demo/test/locale-ar.test.ts ./packages/demo/test/locale-es.test.ts ./packages/demo/test/locale-fa.test.ts ./packages/demo/test/locale-fr.test.ts ./packages/demo/test/locale-meta.test.ts ./packages/demo/test/locale-seeder.test.ts ./packages/demo/test/locale-seeds.test.ts",
);
export const ALL_UNIT_ROOTS: readonly string[] = words(
  "./bench ./tools ./packages ./apps ./e2e/test",
);
export const ZERO_SHA = "0000000000000000000000000000000000000000";

export interface ClassifyOptions {
  event: CiEvent;
  fullMatrix?: boolean;
  fallbackAll?: boolean;
}

export interface Classification {
  runCode: boolean;
  runSite: boolean;
  runClone: boolean;
  verifyScope: VerifyScope;
  osTargets: OsTarget[];
  cloneOsTargets: OsTarget[];
  crossOsRoots: string[];
  crossOsShards: number[];
  crossOsShardTotal: number;
  affectedWorkspaces: string[];
}

const EVENTS = new Set(words("push pull_request schedule workflow_dispatch"));

const makeRule = (spec: string): ((path: string) => boolean) => {
  const items = words(spec);
  const exact = new Set(items.filter((s) => !s.endsWith("/")));
  const prefixes = items.filter((s) => s.endsWith("/"));
  return (p) => exact.has(p) || prefixes.some((pre) => p.startsWith(pre));
};

const NON_CODE_RULE = makeRule(
  "docs/ site/ .github/ISSUE_TEMPLATE/ .github/pull_request_template.md LICENSE NOTICE .prettierignore",
);
const isNonCode = (p: string) =>
  NON_CODE_RULE(p) || (!p.includes("/") && p.endsWith(".md"));
const isSite = makeRule(
  "site/ tools/site/ tools/stamp-site.ts tools/build-site-locales.ts tools/build-site-vendor.ts tools/test/site.test.ts tools/test/stamp-site.test.ts tools/test/build-site-vendor.test.ts",
);
const isClone = makeRule(
  "package.json bun.lock bunfig.toml Makefile apps/web/build.ts .github/workflows/ci.yml tools/demo/ e2e/clone/ apps/server/ packages/demo/",
);
const isRootInfra = makeRule(
  "package.json bun.lock bunfig.toml tsconfig.json tsconfig.base.json .oxlintrc.json .gitattributes Makefile .github/workflows/ci.yml tools/boundaries.config.ts types/ tools/ci/ tools/verify-affected.ts packages/testkit/",
);
const isOsSensitive = makeRule(
  "apps/web/build.ts apps/web/test/build.test.ts tools/ apps/server/ apps/desktop/ packages/i18n/src/desktop-words.ts packages/storage/ packages/local-node/ packages/server-core/ bench/ e2e/clone/ packages/demo/",
);

export const normalizePath = (raw: string): string => {
  const s = raw.trim().replaceAll("\\", "/");
  return s.startsWith("./") ? s.slice(2) : s;
};

export function workspaceOfPath(file: string): string | null {
  const path = normalizePath(file);
  if (path === "") return null;
  const [head = "", second] = path.split("/");
  const key = head === "packages" || head === "apps" ? second : head;
  return key !== undefined && Object.hasOwn(RULES.workspaces, key) ? key : null;
}

export function workspaceDir(key: string): string {
  const row = RULES.workspaces[key];
  if (row === undefined) throw new RangeError(`unknown workspace: ${key}`);
  if (row.layer === "tooling" && row.importable === "never") return key;
  return row.layer === 4 && row.importable === "never"
    ? `apps/${key}`
    : `packages/${key}`;
}

export function affectedWorkspacesFor(
  files: readonly string[],
  workspaces: Readonly<Record<string, WorkspaceRule>> = RULES.workspaces,
): string[] {
  const dependents = new Map<string, string[]>();
  for (const [ws, rule] of Object.entries(workspaces)) {
    if (!Array.isArray(rule.internal)) continue;
    for (const dep of rule.internal)
      dependents.set(dep, [...(dependents.get(dep) ?? []), ws]);
  }
  const visited = new Set<string>();
  const queue: string[] = [];
  const visit = (ws: string | null) => {
    if (ws !== null && ws in workspaces && !visited.has(ws)) {
      visited.add(ws);
      queue.push(ws);
    }
  };
  for (const file of files) visit(workspaceOfPath(file));
  for (let i = 0; i < queue.length; i += 1)
    for (const next of dependents.get(queue[i]!) ?? []) visit(next);
  return [...visited].toSorted();
}

export interface UnitSelection {
  mode: "checks-only" | "site" | "affected" | "full";
  roots: string[];
}

const fullUnits = (): UnitSelection => ({
  mode: "full",
  roots: [...ALL_UNIT_ROOTS],
});
const sharedCode = makeRule(
  "packages/client-web/ packages/schema/ packages/crdt/ packages/crdt-binding/ packages/sync-client/ packages/sync-protocol/ packages/revisions/ packages/storage/ packages/local-node/ packages/server-core/ packages/pagination/ packages/perf/ tools/verify-affected.ts",
);

/** Only pass known workspace paths or existing, shell-safe test names to runners. */
function changedTests(paths: readonly string[]): string[] | null {
  const code = paths.filter((path) => !isNonCode(path));
  if (!code.length) return null;
  for (const path of code) {
    const ws = workspaceOfPath(path);
    if (
      !ws ||
      ws === "e2e" ||
      ws === "bench" ||
      !path.startsWith(workspaceDir(ws) + "/test/") ||
      !/^[a-zA-Z0-9_./-]+\.test\.tsx?$/.test(path) ||
      path.includes("..") ||
      !existsSync(path)
    )
      return null;
  }
  return code.map((path) => "./" + path).toSorted();
}

/** The same unit selection for a developer's checkout and the Linux CI gate. */
export function selectUnits(
  files: readonly string[],
  r: Classification,
): UnitSelection {
  if (r.verifyScope === "all-full") return fullUnits();
  if (!r.runCode)
    return r.runSite
      ? { mode: "site", roots: ["./tools/test/site.test.ts"] }
      : { mode: "checks-only", roots: [] };
  const paths = [...new Set(files.map(normalizePath).filter(Boolean))];
  if (!paths.length) return fullUnits();
  const tests = changedTests(paths);
  const roots = new Set(tests);
  if (!tests) {
    for (const path of paths) {
      if (isNonCode(path)) continue;
      if (
        sharedCode(path) ||
        path.endsWith("/package.json") ||
        path.endsWith("/tsconfig.json")
      )
        return fullUnits();
      if (path.startsWith(".github/workflows/")) {
        roots.add("./tools");
        continue;
      }
      const ws = workspaceOfPath(path);
      if (!ws || !path.startsWith(workspaceDir(ws) + "/")) return fullUnits();
      if (ws === "e2e")
        roots.add(path.startsWith("e2e/clone/") ? "./e2e/clone" : "./e2e/test");
    }
    for (const ws of r.affectedWorkspaces)
      if (ws !== "e2e") roots.add("./" + workspaceDir(ws));
    // Testkit and bench start the server directly. They have no app import edge.
    if (roots.has("./apps/server")) {
      roots.add("./packages/testkit");
      roots.add("./bench");
      roots.add("./tools");
    }
    // These tests also read source files rather than importing them.
    if (!roots.has("./tools")) {
      if (roots.has("./apps/web"))
        for (const name of [
          "colours",
          "glossary",
          "i18n",
          "registry-words",
          "theme",
          "ui-rules",
        ])
          roots.add("./tools/test/" + name + ".test.ts");
      if (roots.has("./apps/desktop"))
        roots.add("./tools/test/desktop-build.test.ts");
      if (r.affectedWorkspaces.some((ws) => ws !== "e2e"))
        roots.add("./tools/test/size.test.ts");
    }
  }
  if (r.runSite && !roots.has("./tools"))
    roots.add("./tools/test/site.test.ts");
  if (!roots.size) return fullUnits();
  return { mode: "affected", roots: [...roots].toSorted() };
}

const osFor = (all: boolean): OsTarget[] =>
  all ? [...ALL_OS_TARGETS] : [...LINUX_OS_TARGETS];

export function classifyChangedFiles(
  files: readonly string[],
  options: ClassifyOptions,
): Classification {
  const paths = [...new Set(files.map(normalizePath).filter(Boolean))];
  const affectedWorkspaces = affectedWorkspacesFor(paths);
  const full =
    options.event === "schedule" ||
    options.fullMatrix === true ||
    options.fallbackAll === true;
  const dispatchDefault =
    !full && options.event === "workflow_dispatch" && paths.length === 0;
  const runSite = full || dispatchDefault || paths.some(isSite);
  const runCode = full || dispatchDefault || paths.some((p) => !isNonCode(p));
  const direct = full || paths.some(isRootInfra) ? null : changedTests(paths);
  const runClone = full || dispatchDefault || (!direct && paths.some(isClone));
  const verifyScope: VerifyScope = full
    ? "all-full"
    : dispatchDefault
      ? "linux-only"
      : !runCode
        ? "none"
        : paths.some(isRootInfra)
          ? "all-full"
          : options.event === "push" && paths.some(isOsSensitive)
            ? "os-targeted"
            : "linux-only";
  const targeted = verifyScope === "os-targeted";
  const allFull = verifyScope === "all-full";
  const crossOsShards = targeted
    ? direct
      ? [1]
      : [1, 2]
    : allFull
      ? [1, 2, 3, 4]
      : [];
  return {
    runCode,
    runSite,
    runClone,
    verifyScope,
    osTargets: verifyScope === "none" ? [] : osFor(targeted || allFull),
    cloneOsTargets: runClone ? osFor(allFull || options.event === "push") : [],
    crossOsRoots: targeted
      ? (direct ?? [...OS_TARGETED_ROOTS])
      : allFull
        ? [...ALL_UNIT_ROOTS]
        : [],
    crossOsShards,
    crossOsShardTotal: crossOsShards.length,
    affectedWorkspaces,
  };
}

export const formatGithubOutputs = (
  r: Classification,
  units: UnitSelection,
): string =>
  `unit_mode=${units.mode}\nunit_roots=${units.roots.join(" ")}\nrun_code=${r.runCode}\nrun_clone=${r.runClone}\nrun_site=${r.runSite}\nverify_scope=${r.verifyScope}\nos_targets=${JSON.stringify(r.osTargets)}\nclone_os_targets=${JSON.stringify(r.cloneOsTargets)}\ncross_os_roots=${r.crossOsRoots.join(" ")}\ncross_os_shards=${JSON.stringify(r.crossOsShards)}\ncross_os_shard_total=${r.crossOsShardTotal}\n`;

export const formatSummary = (
  r: Classification,
  files: number,
  fallback: boolean,
): string =>
  `classify: scope=${r.verifyScope} code=${r.runCode} site=${r.runSite} clone=${r.runClone} os=${r.osTargets.length} cross-os-shards=${r.crossOsShardTotal}${fallback ? " fallback=all" : ` files=${files}`}`;

export function parseClassifyArgs(argv: readonly string[]) {
  const s = { type: "string" } as const;
  const { values: v } = parseArgs({
    args: [...argv],
    strict: true,
    allowPositionals: false,
    options: {
      event: s,
      base: s,
      head: s,
      "full-matrix": s,
      "github-output": s,
      json: { type: "boolean", default: false },
    },
  });
  const ev = v.event ?? "push";
  if (!EVENTS.has(ev)) throw new RangeError(`unknown --event: "${ev}"`);
  const rawFull = v["full-matrix"] ?? "false";
  if (rawFull !== "true" && rawFull !== "false")
    throw new RangeError(`invalid --full-matrix: "${rawFull}"`);
  return {
    event: ev as CiEvent,
    base: v.base?.trim() || undefined,
    head: v.head?.trim() || undefined,
    fullMatrix: rawFull === "true",
    githubOutput: v["github-output"]?.trim() || undefined,
    json: v.json === true,
  };
}

export function diffChangedFiles(opts: {
  event: CiEvent;
  base?: string;
  head?: string;
  cwd?: string;
}): { files: string[]; fallbackAll: boolean } {
  const base = opts.base?.trim() ?? "";
  if (
    opts.event === "schedule" ||
    (opts.event === "workflow_dispatch" && base === "")
  )
    return { files: [], fallbackAll: false };
  if (base === "" || base === ZERO_SHA) return { files: [], fallbackAll: true };
  const range = `${base}${opts.event === "pull_request" ? "..." : ".."}${opts.head?.trim() || "HEAD"}`;
  const proc = Bun.spawnSync(
    ["git", "diff", "--no-renames", "--name-only", "-z", range, "--"],
    {
      cwd: opts.cwd ?? process.cwd(),
      stdout: "pipe",
      stderr: "pipe",
    },
  );
  if (proc.exitCode !== 0) return { files: [], fallbackAll: true };
  const files = proc.stdout.toString().split("\0").filter(Boolean);
  return { files, fallbackAll: files.length === 0 };
}

if (import.meta.main) {
  const cli = parseClassifyArgs(process.argv.slice(2));
  const diff = cli.fullMatrix
    ? { files: [], fallbackAll: false }
    : diffChangedFiles(cli);
  const res = classifyChangedFiles(diff.files, { ...cli, ...diff });
  const units = selectUnits(diff.files, res);
  // Hosted clone tests run in a separate job.
  if (res.runClone && units.mode === "affected") {
    units.roots = units.roots.filter((root) => root !== "./e2e/clone");
    if (!units.roots.length) units.mode = "checks-only";
  }
  if (cli.githubOutput)
    appendFileSync(cli.githubOutput, formatGithubOutputs(res, units), "utf8");
  const out = cli.json
    ? JSON.stringify({ ...res, units }, null, 2)
    : formatSummary(res, diff.files.length, diff.fallbackAll);
  console.log(out);
}
