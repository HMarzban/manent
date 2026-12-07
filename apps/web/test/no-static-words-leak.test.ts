import { expect, test } from "bun:test";
import { join } from "node:path";

const REPO_ROOT = join(import.meta.dir, "..", "..", "..");

const STATIC_WORD_IMPORT =
  /^(?:[A-Z][A-Z0-9_]*_WORDS|NEW_PROJECT_CARDS|STUDIO_PALETTES|FORMAT_PALETTE_LABELS|KEPT_LABELS|UNREAD_LABELS|STUDIO_CATEGORY_LABELS|formatCount|formatWhen|formatDay|formatDate|formatDayTime|formatTime|formatClockTime|formatDuration|formatPosition|joinNames)$/;

// Built with new RegExp so the boundary scanner parses quotes cleanly.
const VALUE_IMPORT_RE = new RegExp(
  String.raw`(^|\n)import\s+(?!type\b)\{([^}]*)\}\s+from\s+["']([^"']+)["']`,
  "g",
);

const ALLOWED_LEAKS: ReadonlySet<string> = new Set();

function findStaticWordImports(source: string): string[] {
  const hits: string[] = [];
  for (const match of source.matchAll(VALUE_IMPORT_RE)) {
    const specifiers = match[2] ?? "";
    const fromPath = match[3] ?? "";
    if (
      fromPath !== "@manent/ui" &&
      !fromPath.includes("/words/") &&
      !fromPath.endsWith("/words")
    ) {
      continue;
    }
    for (const raw of specifiers.split(",")) {
      const tokens = raw.trim().split(/\s+/).filter(Boolean);
      const imported = tokens[0];
      if (imported === undefined || imported === "type") continue;
      if (STATIC_WORD_IMPORT.test(imported)) hits.push(imported);
    }
  }
  return hits;
}

async function scanRoot(relRoot: string): Promise<string[]> {
  const violations: string[] = [];
  const rootDir = join(REPO_ROOT, relRoot);
  for await (const relFile of new Bun.Glob("**/*.tsx").scan({ cwd: rootDir })) {
    const repoPath = `${relRoot}/${relFile.replaceAll("\\", "/")}`;
    if (ALLOWED_LEAKS.has(repoPath)) continue;
    const text = await Bun.file(join(rootDir, relFile)).text();
    const leaked = findStaticWordImports(text);
    if (leaked.length > 0) {
      violations.push(`${repoPath}: ${leaked.join(", ")}`);
    }
  }
  return violations.toSorted();
}

test("no React component in apps/web/src imports static *_WORDS or static catalog tables", async () => {
  expect(await scanRoot("apps/web/src")).toEqual([]);
});

test("no React component in packages/ui/src/components imports static *_WORDS or static catalog tables", async () => {
  expect(await scanRoot("packages/ui/src/components")).toEqual([]);
});
