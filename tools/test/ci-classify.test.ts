import { describe, expect, test } from "bun:test";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { RULES } from "../boundaries.config.ts";
import {
  ALL_OS_TARGETS,
  ALL_UNIT_ROOTS,
  LINUX_OS_TARGETS,
  OS_TARGETED_ROOTS,
  ZERO_SHA,
  affectedWorkspacesFor,
  classifyChangedFiles,
  diffChangedFiles,
  formatGithubOutputs,
  formatSummary,
  normalizePath,
  parseClassifyArgs,
  selectUnits,
  workspaceDir,
  workspaceOfPath,
} from "../ci/classify.ts";
import {
  BROWSER_BENCH_IGNORES,
  collectLocalChangedFiles,
  parseVerifyAffectedArgs,
  planAffectedRun,
} from "../verify-affected.ts";

const repoRoot = join(import.meta.dir, "..", "..");
const BANNED_WORDS = new RegExp(
  "\\b(generation|rebuild|conflict|error|failed)\\b",
  "i",
);

function git(cwd: string, ...args: string[]): string {
  const proc = Bun.spawnSync(["git", ...args], {
    cwd,
    stdout: "pipe",
    stderr: "pipe",
  });
  if (proc.exitCode !== 0) {
    throw new Error(
      `git ${args.join(" ")} exited ${proc.exitCode}: ${proc.stderr.toString()}`,
    );
  }
  return proc.stdout.toString().trim();
}

function makeTempRepo(): { dir: string; cleanup: () => void } {
  const dir = mkdtempSync(join(tmpdir(), "manent-ci-classify-"));
  git(dir, "init", "-b", "main");
  git(dir, "config", "user.name", "Test Bot");
  git(dir, "config", "user.email", "test@example.invalid");
  writeFileSync(join(dir, "README.md"), "# Test\n");
  mkdirSync(join(dir, "packages/ui/src"), { recursive: true });
  writeFileSync(join(dir, "packages/ui/src/index.ts"), "export const a = 1;\n");
  git(dir, "add", ".");
  git(dir, "commit", "-m", "initial");
  return {
    dir,
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}

describe("workspace mapping and reverse-dependency closure", () => {
  test("every workspace in boundaries.config.ts maps to its real directory on disk", () => {
    for (const key of Object.keys(RULES.workspaces)) {
      const dir = workspaceDir(key);
      expect({
        key,
        dir,
        exists: existsSync(join(repoRoot, dir, "package.json")),
      }).toEqual({
        key,
        dir,
        exists: true,
      });
    }
    for (const root of OS_TARGETED_ROOTS) {
      expect({ root, exists: existsSync(join(repoRoot, root)) }).toEqual({
        root,
        exists: true,
      });
    }

    const normalizedRoots = OS_TARGETED_ROOTS.map((r) =>
      r.replace(/^\.\//, ""),
    );
    const isCoveredByOsTargeted = (relPath: string): boolean => {
      const normalized = normalizePath(relPath);
      return normalizedRoots.some(
        (root) => normalized === root || normalized.startsWith(`${root}/`),
      );
    };

    const requiredLocaleTests = [
      ...new Bun.Glob("packages/i18n/test/*.test.ts").scanSync({
        cwd: repoRoot,
      }),
      ...new Bun.Glob("packages/*/test/locale-*.test.ts").scanSync({
        cwd: repoRoot,
      }),
      ...new Bun.Glob("apps/*/test/locale-*.test.ts").scanSync({
        cwd: repoRoot,
      }),
    ]
      .map(normalizePath)
      .toSorted();
    expect(requiredLocaleTests.length).toBeGreaterThanOrEqual(17);
    expect(
      isCoveredByOsTargeted("packages\\i18n\\test\\calendar.test.ts"),
    ).toBe(true);
    expect(
      isCoveredByOsTargeted("packages\\demo\\test\\locale-ar.test.ts"),
    ).toBe(true);
    const uncovered = requiredLocaleTests.filter(
      (file) => !isCoveredByOsTargeted(file),
    );
    expect(uncovered).toEqual([]);
  });

  test("workspaceOfPath resolves packages, apps, tooling, and ignores non-workspace paths", () => {
    expect(workspaceOfPath("packages/pagination/src/layout.ts")).toBe(
      "pagination",
    );
    expect(workspaceOfPath("./apps/web/src/main.tsx")).toBe("web");
    expect(workspaceOfPath("apps\\server\\src\\main.ts")).toBe("server");
    expect(workspaceOfPath("tools/desktop/package-dmg.ts")).toBe("tools");
    expect(workspaceOfPath("bench/crdt/aged.ts")).toBe("bench");
    expect(workspaceOfPath("packages/i18n/src/calendar.ts")).toBe("i18n");
    expect(workspaceOfPath("packages/ui/src/locales/fa/common.ts")).toBe("ui");
    expect(workspaceOfPath("e2e/clone/fresh-clone.test.ts")).toBe("e2e");
    expect(workspaceOfPath("e2e/i18n/rtl-and-locales.e2e.ts")).toBe("e2e");
    expect(workspaceOfPath("e2e/i18n/multilingual-demo-seed.e2e.ts")).toBe(
      "e2e",
    );
    expect(workspaceOfPath("packages/unknown/src/x.ts")).toBeNull();
    expect(workspaceOfPath("docs/README.md")).toBeNull();
    expect(workspaceOfPath("package.json")).toBeNull();
  });

  test("affectedWorkspacesFor computes exact transitive reverse-dependency closure from boundaries.config.ts", () => {
    expect(affectedWorkspacesFor(["apps/web/src/main.tsx"])).toEqual(["web"]);
    expect(affectedWorkspacesFor(["packages/ui/src/button.tsx"])).toEqual([
      "ui",
      "web",
    ]);
    expect(
      affectedWorkspacesFor(["packages/ui/src/locales/fa/common.ts"]),
    ).toEqual(["ui", "web"]);
    expect(
      affectedWorkspacesFor(["packages/i18n/src/locales/ar/settings.ts"]),
    ).toEqual(["commands", "desktop", "i18n", "ui", "web"]);
    expect(affectedWorkspacesFor(["e2e/i18n/rtl-and-locales.e2e.ts"])).toEqual([
      "e2e",
    ]);
    expect(
      affectedWorkspacesFor(["e2e/i18n/multilingual-demo-seed.e2e.ts"]),
    ).toEqual(["e2e"]);
    expect(affectedWorkspacesFor(["packages/commands/src/index.ts"])).toEqual([
      "commands",
      "ui",
      "web",
    ]);
    expect(affectedWorkspacesFor(["packages/editor/src/view.ts"])).toEqual([
      "crdt-binding",
      "editor",
      "web",
    ]);
    expect(affectedWorkspacesFor(["packages/storage/src/sqlite.ts"])).toEqual([
      "demo",
      "desktop",
      "local-node",
      "server",
      "server-core",
      "storage",
      "web",
    ]);
    expect(
      affectedWorkspacesFor(["packages/pagination/src/layout.ts"]),
    ).toEqual([
      "client-web",
      "crdt-binding",
      "demo",
      "desktop",
      "editor",
      "formats",
      "local-node",
      "pagination",
      "revisions",
      "server",
      "server-core",
      "sync-client",
      "web",
    ]);
    expect(affectedWorkspacesFor(["tools/ci/classify.ts"])).toEqual(["tools"]);
  });
});

describe("classifyChangedFiles routing", () => {
  test("docs-only push skips code, site, and clone completely", () => {
    expect(
      classifyChangedFiles(
        [
          "README.md",
          "CHANGELOG.md",
          "AGENTS.md",
          "LICENSE",
          "NOTICE",
          ".prettierignore",
          ".github/pull_request_template.md",
          ".github/ISSUE_TEMPLATE/bug.md",
          "docs/decisions/0095-smart-ci.md",
          "docs/images/editor.png",
        ],
        { event: "push" },
      ),
    ).toEqual({
      runCode: false,
      runSite: false,
      runClone: false,
      verifyScope: "none",
      osTargets: [],
      cloneOsTargets: [],
      crossOsRoots: [],
      crossOsShards: [],
      crossOsShardTotal: 0,
      affectedWorkspaces: [],
    });
  });

  test("site-only push runs site tests without unit verify or clone", () => {
    expect(
      classifyChangedFiles(["site/index.html", "site/assets/site.js"], {
        event: "push",
      }),
    ).toEqual({
      runCode: false,
      runSite: true,
      runClone: false,
      verifyScope: "none",
      osTargets: [],
      cloneOsTargets: [],
      crossOsRoots: [],
      crossOsShards: [],
      crossOsShardTotal: 0,
      affectedWorkspaces: [],
    });
  });

  test("site tool changes trigger both runSite and os-targeted on push", () => {
    for (const file of [
      "tools/stamp-site.ts",
      "tools/build-site-vendor.ts",
      "tools/site/landing-vendor-entry.ts",
      "tools/test/site.test.ts",
    ]) {
      const result = classifyChangedFiles([file], { event: "push" });
      expect({
        file,
        runCode: result.runCode,
        runSite: result.runSite,
        verifyScope: result.verifyScope,
      }).toEqual({
        file,
        runCode: true,
        runSite: true,
        verifyScope: "os-targeted",
      });
    }
  });

  test("pure and browser-only pushes route to linux-only without macOS/Windows verify", () => {
    expect(
      classifyChangedFiles(["packages/pagination/src/layout.ts"], {
        event: "push",
      }),
    ).toEqual({
      runCode: true,
      runSite: false,
      runClone: false,
      verifyScope: "linux-only",
      osTargets: [...LINUX_OS_TARGETS],
      cloneOsTargets: [],
      crossOsRoots: [],
      crossOsShards: [],
      crossOsShardTotal: 0,
      affectedWorkspaces: [
        "client-web",
        "crdt-binding",
        "demo",
        "desktop",
        "editor",
        "formats",
        "local-node",
        "pagination",
        "revisions",
        "server",
        "server-core",
        "sync-client",
        "web",
      ],
    });

    expect(
      classifyChangedFiles(["packages/editor/src/view.ts"], { event: "push" }),
    ).toEqual({
      runCode: true,
      runSite: false,
      runClone: false,
      verifyScope: "linux-only",
      osTargets: [...LINUX_OS_TARGETS],
      cloneOsTargets: [],
      crossOsRoots: [],
      crossOsShards: [],
      crossOsShardTotal: 0,
      affectedWorkspaces: ["crdt-binding", "editor", "web"],
    });

    expect(
      classifyChangedFiles(["apps/web/src/screens/library.tsx"], {
        event: "push",
      }),
    ).toEqual({
      runCode: true,
      runSite: false,
      runClone: false,
      verifyScope: "linux-only",
      osTargets: [...LINUX_OS_TARGETS],
      cloneOsTargets: [],
      crossOsRoots: [],
      crossOsShards: [],
      crossOsShardTotal: 0,
      affectedWorkspaces: ["web"],
    });

    expect(
      classifyChangedFiles(
        [
          "packages/i18n/src/calendar.ts",
          "packages/i18n/src/locales/fa/settings.ts",
        ],
        { event: "push" },
      ),
    ).toEqual({
      runCode: true,
      runSite: false,
      runClone: false,
      verifyScope: "linux-only",
      osTargets: [...LINUX_OS_TARGETS],
      cloneOsTargets: [],
      crossOsRoots: [],
      crossOsShards: [],
      crossOsShardTotal: 0,
      affectedWorkspaces: ["commands", "desktop", "i18n", "ui", "web"],
    });

    expect(
      classifyChangedFiles(["packages/ui/src/locales/ar/document.ts"], {
        event: "push",
      }),
    ).toEqual({
      runCode: true,
      runSite: false,
      runClone: false,
      verifyScope: "linux-only",
      osTargets: [...LINUX_OS_TARGETS],
      cloneOsTargets: [],
      crossOsRoots: [],
      crossOsShards: [],
      crossOsShardTotal: 0,
      affectedWorkspaces: ["ui", "web"],
    });

    expect(
      classifyChangedFiles(["e2e/i18n/rtl-and-locales.e2e.ts"], {
        event: "push",
      }),
    ).toEqual({
      runCode: true,
      runSite: false,
      runClone: false,
      verifyScope: "linux-only",
      osTargets: [...LINUX_OS_TARGETS],
      cloneOsTargets: [],
      crossOsRoots: [],
      crossOsShards: [],
      crossOsShardTotal: 0,
      affectedWorkspaces: ["e2e"],
    });
  });

  test("OS-sensitive pushes route to os-targeted with 2 cross-OS shards and exact roots", () => {
    expect(
      classifyChangedFiles(["apps/server/src/seed/heavy.ts"], {
        event: "push",
      }),
    ).toEqual({
      runCode: true,
      runSite: false,
      runClone: true,
      verifyScope: "os-targeted",
      osTargets: [...ALL_OS_TARGETS],
      cloneOsTargets: [...ALL_OS_TARGETS],
      crossOsRoots: [...OS_TARGETED_ROOTS],
      crossOsShards: [1, 2],
      crossOsShardTotal: 2,
      affectedWorkspaces: ["server"],
    });

    expect(
      classifyChangedFiles(["tools/desktop/package-dmg.ts"], {
        event: "push",
      }),
    ).toEqual({
      runCode: true,
      runSite: false,
      runClone: false,
      verifyScope: "os-targeted",
      osTargets: [...ALL_OS_TARGETS],
      cloneOsTargets: [],
      crossOsRoots: [...OS_TARGETED_ROOTS],
      crossOsShards: [1, 2],
      crossOsShardTotal: 2,
      affectedWorkspaces: ["tools"],
    });

    expect(
      classifyChangedFiles(["packages/storage/src/sqlite.ts"], {
        event: "push",
      }),
    ).toEqual({
      runCode: true,
      runSite: false,
      runClone: false,
      verifyScope: "os-targeted",
      osTargets: [...ALL_OS_TARGETS],
      cloneOsTargets: [],
      crossOsRoots: [...OS_TARGETED_ROOTS],
      crossOsShards: [1, 2],
      crossOsShardTotal: 2,
      affectedWorkspaces: [
        "demo",
        "desktop",
        "local-node",
        "server",
        "server-core",
        "storage",
        "web",
      ],
    });

    expect(
      classifyChangedFiles(["apps/web/build.ts"], { event: "push" }),
    ).toMatchObject({
      runCode: true,
      runClone: true,
      verifyScope: "os-targeted",
      osTargets: [...ALL_OS_TARGETS],
      cloneOsTargets: [...ALL_OS_TARGETS],
      crossOsShards: [1, 2],
      crossOsShardTotal: 2,
    });

    expect(
      classifyChangedFiles(["packages/demo/src/seed/index.ts"], {
        event: "push",
      }),
    ).toMatchObject({
      runCode: true,
      runClone: true,
      verifyScope: "os-targeted",
      crossOsShards: [1, 2],
      crossOsShardTotal: 2,
    });

    expect(
      classifyChangedFiles(["packages/i18n/src/desktop-words.ts"], {
        event: "push",
      }),
    ).toEqual({
      runCode: true,
      runSite: false,
      runClone: false,
      verifyScope: "os-targeted",
      osTargets: [...ALL_OS_TARGETS],
      cloneOsTargets: [],
      crossOsRoots: [...OS_TARGETED_ROOTS],
      crossOsShards: [1, 2],
      crossOsShardTotal: 2,
      affectedWorkspaces: ["commands", "desktop", "i18n", "ui", "web"],
    });
  });

  test("OS-sensitive pull requests stay linux-only unless fullMatrix is requested", () => {
    expect(
      classifyChangedFiles(["packages/i18n/src/desktop-words.ts"], {
        event: "pull_request",
      }),
    ).toEqual({
      runCode: true,
      runSite: false,
      runClone: false,
      verifyScope: "linux-only",
      osTargets: [...LINUX_OS_TARGETS],
      cloneOsTargets: [],
      crossOsRoots: [],
      crossOsShards: [],
      crossOsShardTotal: 0,
      affectedWorkspaces: ["commands", "desktop", "i18n", "ui", "web"],
    });
    expect(
      classifyChangedFiles(
        ["apps/server/src/main.ts", "tools/desktop/build.ts"],
        {
          event: "pull_request",
        },
      ),
    ).toEqual({
      runCode: true,
      runSite: false,
      runClone: true,
      verifyScope: "linux-only",
      osTargets: [...LINUX_OS_TARGETS],
      cloneOsTargets: [...LINUX_OS_TARGETS],
      crossOsRoots: [],
      crossOsShards: [],
      crossOsShardTotal: 0,
      affectedWorkspaces: ["server", "tools"],
    });

    expect(
      classifyChangedFiles(["apps/server/src/main.ts"], {
        event: "pull_request",
        fullMatrix: true,
      }),
    ).toEqual({
      runCode: true,
      runSite: true,
      runClone: true,
      verifyScope: "all-full",
      osTargets: [...ALL_OS_TARGETS],
      cloneOsTargets: [...ALL_OS_TARGETS],
      crossOsRoots: [...ALL_UNIT_ROOTS],
      crossOsShards: [1, 2, 3, 4],
      crossOsShardTotal: 4,
      affectedWorkspaces: ["server"],
    });
  });

  test("root and shared infrastructure escalates both push and pull_request to all-full", () => {
    const infraFiles = [
      "package.json",
      "bun.lock",
      "bunfig.toml",
      "tsconfig.json",
      "tsconfig.base.json",
      ".oxlintrc.json",
      ".gitattributes",
      "Makefile",
      "types/global.d.ts",
      ".github/workflows/ci.yml",
      "tools/ci/classify.ts",
      "tools/boundaries.config.ts",
      "packages/testkit/src/dom.ts",
    ];
    for (const file of infraFiles) {
      for (const event of ["push", "pull_request"] as const) {
        const res = classifyChangedFiles([file], { event });
        expect({
          file,
          event,
          runCode: res.runCode,
          verifyScope: res.verifyScope,
          osTargets: res.osTargets,
          crossOsRoots: res.crossOsRoots,
          crossOsShards: res.crossOsShards,
          crossOsShardTotal: res.crossOsShardTotal,
        }).toEqual({
          file,
          event,
          runCode: true,
          verifyScope: "all-full",
          osTargets: [...ALL_OS_TARGETS],
          crossOsRoots: [...ALL_UNIT_ROOTS],
          crossOsShards: [1, 2, 3, 4],
          crossOsShardTotal: 4,
        });
      }
    }

    expect(classifyChangedFiles(["bun.lock"], { event: "push" }).runClone).toBe(
      true,
    );
    expect(
      classifyChangedFiles([".github/workflows/ci.yml"], { event: "push" })
        .runClone,
    ).toBe(true);
    expect(
      classifyChangedFiles(["packages/testkit/src/dom.ts"], { event: "push" })
        .runClone,
    ).toBe(false);
  });

  test("schedule, fallbackAll, and workflow_dispatch handle matrix selection cleanly", () => {
    const fullExpected = {
      runCode: true,
      runSite: true,
      runClone: true,
      verifyScope: "all-full" as const,
      osTargets: [...ALL_OS_TARGETS],
      cloneOsTargets: [...ALL_OS_TARGETS],
      crossOsRoots: [...ALL_UNIT_ROOTS],
      crossOsShards: [1, 2, 3, 4],
      crossOsShardTotal: 4,
      affectedWorkspaces: [],
    };
    expect(classifyChangedFiles([], { event: "schedule" })).toEqual(
      fullExpected,
    );
    expect(
      classifyChangedFiles([], { event: "push", fallbackAll: true }),
    ).toEqual(fullExpected);
    expect(
      classifyChangedFiles([], {
        event: "workflow_dispatch",
        fullMatrix: true,
      }),
    ).toEqual(fullExpected);

    expect(
      classifyChangedFiles([], {
        event: "workflow_dispatch",
        fullMatrix: false,
      }),
    ).toEqual({
      runCode: true,
      runSite: true,
      runClone: true,
      verifyScope: "linux-only",
      osTargets: [...LINUX_OS_TARGETS],
      cloneOsTargets: [...LINUX_OS_TARGETS],
      crossOsRoots: [],
      crossOsShards: [],
      crossOsShardTotal: 0,
      affectedWorkspaces: [],
    });
  });
});

describe("classify CLI, git diff fallback, and output formatting", () => {
  test("parseClassifyArgs parses strict flags cleanly", () => {
    expect(
      parseClassifyArgs([
        "--event",
        "push",
        "--base",
        "abc123",
        "--head",
        "def456",
        "--full-matrix",
        "true",
        "--github-output",
        "/tmp/out.txt",
        "--json",
      ]),
    ).toEqual({
      event: "push",
      base: "abc123",
      head: "def456",
      fullMatrix: true,
      githubOutput: "/tmp/out.txt",
      json: true,
    });

    expect(
      parseClassifyArgs(["--event=pull_request", "--full-matrix=false"]),
    ).toEqual({
      event: "pull_request",
      base: undefined,
      head: undefined,
      fullMatrix: false,
      githubOutput: undefined,
      json: false,
    });

    expect(() => parseClassifyArgs(["--event", "unknown"])).toThrow();
    expect(() =>
      parseClassifyArgs(["--event", "push", "--full-matrix", "maybe"]),
    ).toThrow();
  });

  test("formatGithubOutputs and formatSummary match schema and omit banned words", () => {
    const targeted = classifyChangedFiles(["apps/server/src/main.ts"], {
      event: "push",
    });
    const out = formatGithubOutputs(
      targeted,
      selectUnits(["apps/server/src/main.ts"], targeted),
    );
    expect(out).toBe(
      [
        "unit_mode=affected",
        "unit_roots=./apps/server ./bench ./packages/testkit ./tools",
        "run_code=true",
        "run_clone=true",
        "run_site=false",
        "verify_scope=os-targeted",
        'os_targets=["ubuntu-24.04","macos-15","windows-2025"]',
        'clone_os_targets=["ubuntu-24.04","macos-15","windows-2025"]',
        `cross_os_roots=${OS_TARGETED_ROOTS.join(" ")}`,
        "cross_os_shards=[1,2]",
        "cross_os_shard_total=2",
        "",
      ].join("\n"),
    );
    const summary = formatSummary(targeted, 1, false);
    expect(summary).not.toMatch(BANNED_WORDS);
    expect(summary).toContain("scope=os-targeted");
    expect(out).not.toMatch(BANNED_WORDS);

    const fallbackSummary = formatSummary(
      classifyChangedFiles([], { event: "push", fallbackAll: true }),
      0,
      true,
    );
    expect(fallbackSummary).not.toMatch(BANNED_WORDS);
    expect(fallbackSummary).toContain("fallback=all");
  });

  test("diffChangedFiles handles zero-SHA, missing base, real push diff, and PR merge-base diff", () => {
    const repo = makeTempRepo();
    try {
      const baseSha = git(repo.dir, "rev-parse", "HEAD");
      writeFileSync(join(repo.dir, "README.md"), "# Updated\n");
      git(repo.dir, "add", "README.md");
      git(repo.dir, "commit", "-m", "docs update");
      const headSha = git(repo.dir, "rev-parse", "HEAD");

      expect(
        diffChangedFiles({
          event: "push",
          base: baseSha,
          head: headSha,
          cwd: repo.dir,
        }),
      ).toEqual({ files: ["README.md"], fallbackAll: false });

      expect(
        diffChangedFiles({
          event: "push",
          base: ZERO_SHA,
          head: headSha,
          cwd: repo.dir,
        }),
      ).toEqual({ files: [], fallbackAll: true });

      expect(
        diffChangedFiles({
          event: "push",
          base: "deadbeefdeadbeefdeadbeefdeadbeefdeadbeef",
          head: headSha,
          cwd: repo.dir,
        }),
      ).toEqual({ files: [], fallbackAll: true });

      expect(
        diffChangedFiles({
          event: "push",
          base: "",
          head: headSha,
          cwd: repo.dir,
        }),
      ).toEqual({ files: [], fallbackAll: true });

      expect(
        diffChangedFiles({
          event: "schedule",
          base: "",
          head: headSha,
          cwd: repo.dir,
        }),
      ).toEqual({ files: [], fallbackAll: false });

      expect(
        diffChangedFiles({
          event: "workflow_dispatch",
          base: "",
          head: headSha,
          cwd: repo.dir,
        }),
      ).toEqual({ files: [], fallbackAll: false });

      // PR merge-base diff ignores unrelated commits on base branch
      git(repo.dir, "checkout", "-b", "feature", baseSha);
      writeFileSync(
        join(repo.dir, "packages/ui/src/index.ts"),
        "export const a = 2;\n",
      );
      git(repo.dir, "add", ".");
      git(repo.dir, "commit", "-m", "ui change");
      const prHead = git(repo.dir, "rev-parse", "HEAD");

      expect(
        diffChangedFiles({
          event: "pull_request",
          base: headSha,
          head: prHead,
          cwd: repo.dir,
        }),
      ).toEqual({ files: ["packages/ui/src/index.ts"], fallbackAll: false });

      // CLI writes --github-output and supports --json cleanly
      const runCli = (args: string[]) =>
        Bun.spawnSync(
          [process.execPath, join(repoRoot, "tools/ci/classify.ts"), ...args],
          { cwd: repo.dir, stdout: "pipe", stderr: "pipe" },
        );

      const ghOut = join(repo.dir, "github_output.txt");
      const proc = runCli([
        "--event",
        "push",
        "--base",
        baseSha,
        "--head",
        headSha,
        "--github-output",
        ghOut,
        "--json",
      ]);
      expect(proc.exitCode).toBe(0);
      const parsed = JSON.parse(proc.stdout.toString());
      expect(parsed.runCode).toBe(false);
      expect(parsed.verifyScope).toBe("none");
      expect(readFileSync(ghOut, "utf8")).toContain("verify_scope=none\n");

      // Exact GHA invocation patterns with empty --base "" and --full-matrix true|false
      const schedProc = runCli([
        "--event",
        "schedule",
        "--base",
        "",
        "--head",
        headSha,
        "--full-matrix",
        "false",
      ]);
      expect(schedProc.exitCode).toBe(0);
      expect(schedProc.stdout.toString().trim()).toBe(
        "classify: scope=all-full code=true site=true clone=true os=3 cross-os-shards=4 files=0",
      );
      expect(schedProc.stdout.toString()).not.toMatch(BANNED_WORDS);

      const dispatchFast = runCli([
        "--event",
        "workflow_dispatch",
        "--base",
        "",
        "--head",
        headSha,
        "--full-matrix",
        "false",
        "--json",
      ]);
      expect(dispatchFast.exitCode).toBe(0);
      expect(JSON.parse(dispatchFast.stdout.toString())).toMatchObject({
        runCode: true,
        runSite: true,
        runClone: true,
        verifyScope: "linux-only",
        osTargets: [...LINUX_OS_TARGETS],
        cloneOsTargets: [...LINUX_OS_TARGETS],
        crossOsShards: [],
        crossOsShardTotal: 0,
      });

      const dispatchFull = runCli([
        "--event",
        "workflow_dispatch",
        "--base",
        "",
        "--head",
        headSha,
        "--full-matrix",
        "true",
        "--json",
      ]);
      expect(dispatchFull.exitCode).toBe(0);
      expect(JSON.parse(dispatchFull.stdout.toString())).toMatchObject({
        verifyScope: "all-full",
        osTargets: [...ALL_OS_TARGETS],
        cloneOsTargets: [...ALL_OS_TARGETS],
        crossOsShards: [1, 2, 3, 4],
        crossOsShardTotal: 4,
      });

      const pushEmptyBase = runCli([
        "--event",
        "push",
        "--base",
        "",
        "--head",
        headSha,
        "--full-matrix",
        "false",
      ]);
      expect(pushEmptyBase.exitCode).toBe(0);
      expect(pushEmptyBase.stdout.toString().trim()).toBe(
        "classify: scope=all-full code=true site=true clone=true os=3 cross-os-shards=4 fallback=all",
      );
      expect(pushEmptyBase.stdout.toString()).not.toMatch(BANNED_WORDS);

      // Empty commit triggers fail-safe fallbackAll
      git(repo.dir, "commit", "--allow-empty", "-m", "empty");
      const emptyHead = git(repo.dir, "rev-parse", "HEAD");
      expect(
        diffChangedFiles({
          event: "push",
          base: prHead,
          head: emptyHead,
          cwd: repo.dir,
        }),
      ).toEqual({ files: [], fallbackAll: true });
    } finally {
      repo.cleanup();
    }
  });
});

describe("verify-affected planning and local diff collection", () => {
  const webGuards = [
    "colours",
    "glossary",
    "i18n",
    "registry-words",
    "size",
    "theme",
    "ui-rules",
  ].map((name) => "./tools/test/" + name + ".test.ts");
  test("parseVerifyAffectedArgs parses --base and defaults to origin/main", () => {
    expect(parseVerifyAffectedArgs([])).toEqual({
      base: "origin/main",
      full: false,
      plan: false,
    });
    expect(parseVerifyAffectedArgs(["--base", "HEAD~1"])).toEqual({
      base: "HEAD~1",
      full: false,
      plan: false,
    });
    expect(parseVerifyAffectedArgs(["--base=main"])).toEqual({
      base: "main",
      full: false,
      plan: false,
    });
  });

  test("planAffectedRun maps docs, site, affected packages, workflows, e2e/clone, and root infra", () => {
    expect(
      planAffectedRun(["README.md", "docs/guide/writing.md"]),
    ).toMatchObject({
      mode: "checks-only",
      roots: [],
      testArgs: [],
    });

    expect(planAffectedRun(["site/index.html"])).toMatchObject({
      mode: "site",
      roots: ["./tools/test/site.test.ts"],
    });

    expect(
      planAffectedRun(["site/index.html", "apps/web/src/screens/library.tsx"]),
    ).toMatchObject({
      mode: "affected",
      roots: [
        "./apps/web",
        ...webGuards,
        "./tools/test/site.test.ts",
      ].toSorted(),
    });

    expect(
      planAffectedRun(["site/index.html", "tools/stamp-site.ts"]),
    ).toMatchObject({
      mode: "affected",
      roots: ["./tools"],
    });

    expect(
      planAffectedRun(["site/index.html", "e2e/editor/basic.e2e.ts"]),
    ).toMatchObject({
      mode: "affected",
      roots: ["./e2e/test", "./tools/test/site.test.ts"],
    });

    const uiPlan = planAffectedRun(["packages/ui/src/button.tsx"]);
    expect(uiPlan.mode).toBe("affected");
    expect(uiPlan.roots).toEqual(["./apps/web", "./packages/ui", ...webGuards]);
    expect(uiPlan.testArgs).toEqual([
      "test",
      "--parallel",
      "--no-orphans",
      ...BROWSER_BENCH_IGNORES.map((p) => `--path-ignore-patterns=${p}`),
      "./apps/web",
      "./packages/ui",
      ...webGuards,
    ]);

    expect(planAffectedRun([".github/workflows/e2e.yml"])).toMatchObject({
      mode: "affected",
      roots: ["./tools"],
    });

    expect(planAffectedRun(["e2e\\clone\\fresh-clone.test.ts"])).toMatchObject({
      mode: "affected",
      roots: ["./e2e/clone"],
    });

    expect(
      classifyChangedFiles(["e2e/clone/fresh-clone.test.ts"], {
        event: "push",
      }),
    ).toMatchObject({
      runCode: true,
      runClone: true,
      verifyScope: "os-targeted",
      osTargets: [...ALL_OS_TARGETS],
      cloneOsTargets: [...ALL_OS_TARGETS],
    });

    expect(
      classifyChangedFiles(["bun.lock"], { event: "pull_request" }),
    ).toMatchObject({
      runCode: true,
      runClone: true,
      verifyScope: "all-full",
      osTargets: [...ALL_OS_TARGETS],
      cloneOsTargets: [...ALL_OS_TARGETS],
    });

    const i18nPlan = planAffectedRun([
      "packages/i18n/src/locales/fa/settings.ts",
    ]);
    expect(i18nPlan.mode).toBe("affected");
    expect(i18nPlan.roots).toEqual(
      [
        "./apps/desktop",
        "./apps/web",
        "./packages/commands",
        "./packages/i18n",
        "./packages/ui",
        ...webGuards,
        "./tools/test/desktop-build.test.ts",
      ].toSorted(),
    );

    const localeCopyPlan = planAffectedRun([
      "packages/ui/src/locales/ar/editor.ts",
    ]);
    expect(localeCopyPlan.mode).toBe("affected");
    expect(localeCopyPlan.roots).toEqual([
      "./apps/web",
      "./packages/ui",
      ...webGuards,
    ]);

    expect(planAffectedRun(["e2e/i18n/rtl-and-locales.e2e.ts"])).toMatchObject({
      mode: "affected",
      roots: ["./e2e/test"],
    });

    expect(
      planAffectedRun(["e2e/i18n/multilingual-demo-seed.e2e.ts"]),
    ).toMatchObject({
      mode: "affected",
      roots: ["./e2e/test"],
    });

    expect(planAffectedRun(["e2e/editor/basic.e2e.ts"])).toMatchObject({
      mode: "affected",
      roots: ["./e2e/test"],
    });

    expect(planAffectedRun(["bun.lock"])).toMatchObject({
      mode: "full",
      roots: [...ALL_UNIT_ROOTS],
    });

    expect(planAffectedRun(["packages/testkit/src/dom.ts"])).toMatchObject({
      mode: "full",
      roots: [...ALL_UNIT_ROOTS],
    });

    expect(planAffectedRun([], { fallbackAll: true })).toMatchObject({
      mode: "full",
      roots: [...ALL_UNIT_ROOTS],
    });
  });

  test("targeted runs include consumers that do not import a product workspace directly", () => {
    expect(planAffectedRun(["apps/server/src/main.ts"]).roots).toEqual([
      "./apps/server",
      "./bench",
      "./packages/testkit",
      "./tools",
    ]);
    for (const path of [
      "packages/ui/src/words/buttons.ts",
      "apps/web/src/root-layout.tsx",
    ]) {
      expect(planAffectedRun([path]).roots).toEqual(
        expect.arrayContaining([
          "./tools/test/colours.test.ts",
          "./tools/test/ui-rules.test.ts",
          "./tools/test/size.test.ts",
          "./tools/test/i18n.test.ts",
          "./tools/test/registry-words.test.ts",
        ]),
      );
    }
    expect(planAffectedRun(["packages/client-web/src/index.ts"]).mode).toBe(
      "full",
    );
    expect(planAffectedRun(["packages/settings/src/index.ts"]).roots).toContain(
      "./tools",
    );
  });

  test("one OS-specific test uses one shard per system without building a clone", () => {
    const file = "apps/desktop/test/cloud.test.ts";
    expect(classifyChangedFiles([file], { event: "push" })).toMatchObject({
      runClone: false,
      crossOsRoots: ["./" + file],
      crossOsShards: [1],
      crossOsShardTotal: 1,
    });
    const schedule = classifyChangedFiles([file], { event: "schedule" });
    expect(selectUnits([file], schedule)).toEqual({
      mode: "full",
      roots: [...ALL_UNIT_ROOTS],
    });
    expect(schedule.crossOsShardTotal).toBe(4);
  });

  test("the complete unit run includes the browser harness unit tests", () => {
    expect(ALL_UNIT_ROOTS).toContain("./e2e/test");
    for (const name of ["test:unit", "test:unit:ci"]) {
      const scripts = JSON.parse(
        readFileSync(join(repoRoot, "package.json"), "utf8"),
      ).scripts;
      expect(scripts[name]).toEndWith(ALL_UNIT_ROOTS.join(" "));
    }
  });

  test("test selection previews and full runs can be requested explicitly", () => {
    expect(
      parseVerifyAffectedArgs(["--plan", "--full", "--base", "HEAD"]),
    ).toEqual({
      base: "HEAD",
      plan: true,
      full: true,
    });
    const changed = ["apps/web/src/root-layout.tsx"];
    for (const opts of [
      { event: "schedule" },
      { event: "workflow_dispatch", fullMatrix: true },
      { event: "push", fallbackAll: true },
    ] as const) {
      expect(selectUnits(changed, classifyChangedFiles(changed, opts))).toEqual(
        { mode: "full", roots: [...ALL_UNIT_ROOTS] },
      );
    }
    expect(
      planAffectedRun(["packages/ui/test/not safe.test.ts"]).roots,
    ).not.toContain("./packages/ui/test/not safe.test.ts");
  });

  test("a test-only edit runs that exact file, even alongside documentation", () => {
    const name = "packages/ui/test/avatar.dom.test.tsx";
    expect(planAffectedRun(["CHANGELOG.md", name, name])).toMatchObject({
      mode: "affected",
      roots: [`./${name}`],
    });
    expect(planAffectedRun([name, "apps/web/src/main.tsx"]).roots).toEqual([
      "./apps/web",
      "./packages/ui",
      ...webGuards,
    ]);
    expect(planAffectedRun(["packages/ui/test/gone.test.ts"]).roots).toEqual([
      "./apps/web",
      "./packages/ui",
      ...webGuards,
    ]);
  });

  test("unrecognised mixed changes and data-sensitive code keep the full gate", () => {
    for (const file of [
      "unknown.json",
      "packages/no-such-package/src/x.ts",
      "apps/web/package.json",
      "packages/sync-client/src/outbox.ts",
      "packages/storage/src/sqlite.ts",
      "packages/crdt/src/index.ts",
      "packages/revisions/src/merge/merge-doc.ts",
      "tools/verify-affected.ts",
      "packages/schema/src/schema.ts",
    ]) {
      expect(planAffectedRun(["apps/web/src/main.tsx", file])).toMatchObject({
        mode: "full",
        roots: [...ALL_UNIT_ROOTS],
      });
    }
  });

  test("local and CI diffs keep both paths of a rename into documentation", () => {
    const repo = makeTempRepo();
    try {
      const base = git(repo.dir, "rev-parse", "HEAD");
      mkdirSync(join(repo.dir, "docs"));
      git(repo.dir, "mv", "packages/ui/src/index.ts", "docs/moved.md");
      git(repo.dir, "commit", "-m", "move code");
      const expected = ["docs/moved.md", "packages/ui/src/index.ts"];
      expect(collectLocalChangedFiles(base, repo.dir).files).toEqual(expected);
      expect(
        diffChangedFiles({ event: "push", base, cwd: repo.dir }).files,
      ).toEqual(expected);
    } finally {
      repo.cleanup();
    }
  });

  test("collectLocalChangedFiles unions committed, staged, unstaged, and untracked files", () => {
    const repo = makeTempRepo();
    try {
      const baseSha = git(repo.dir, "rev-parse", "HEAD");
      mkdirSync(join(repo.dir, "packages/perf/src"), { recursive: true });
      writeFileSync(
        join(repo.dir, "packages/perf/src/a.ts"),
        "export const a = 1;\n",
      );
      git(repo.dir, "add", "packages/perf/src/a.ts");
      git(repo.dir, "commit", "-m", "committed change");

      // staged
      writeFileSync(
        join(repo.dir, "packages/ui/src/staged.ts"),
        "export const s = 1;\n",
      );
      git(repo.dir, "add", "packages/ui/src/staged.ts");

      // unstaged
      writeFileSync(
        join(repo.dir, "packages/ui/src/index.ts"),
        "export const a = 3;\n",
      );

      // untracked
      writeFileSync(
        join(repo.dir, "packages/ui/src/untracked.ts"),
        "export const u = 1;\n",
      );

      expect(collectLocalChangedFiles(baseSha, repo.dir)).toEqual({
        files: [
          "packages/perf/src/a.ts",
          "packages/ui/src/index.ts",
          "packages/ui/src/staged.ts",
          "packages/ui/src/untracked.ts",
        ],
        fallbackAll: false,
      });

      expect(collectLocalChangedFiles("nonexistent-ref-xyz", repo.dir)).toEqual(
        {
          files: [],
          fallbackAll: true,
        },
      );
    } finally {
      repo.cleanup();
    }
  });
});
