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

const RUNTIME_HELPER_MODULES: readonly string[] = [
  "apps/web/src/services/sync/close-dialog.ts",
  "apps/web/src/editor-host/writing-announcer.ts",
  "apps/web/src/history/history-events.ts",
  "apps/web/src/history/restore-flow.ts",
  "apps/web/src/writing/suggestions/decide.ts",
  "apps/web/src/services/sync/review-actions.ts",
  "apps/web/src/services/sync/follow-handle.ts",
  "apps/web/src/services/sync/device-trust.ts",
  "apps/web/src/services/person-commands.ts",
  "apps/web/src/handlers/editor.ts",
  "apps/web/src/handlers/editor-key-run.ts",
  "apps/web/src/handlers/ink.ts",
  "apps/web/src/handlers/names.ts",
  "apps/web/src/handlers/numeric-settings.ts",
  "apps/web/src/handlers/room.ts",
  "apps/web/src/handlers/room-log.ts",
  "apps/web/src/handlers/scenes.ts",
  "apps/web/src/read-aloud/runner.ts",
  "apps/web/src/writing-tools/rename.ts",
  "apps/web/src/screens/preferences/visit-undo.ts",
];

/** Runtime message/formatting helpers and the minimum argument count required so callers pass active locale context. */
const REQUIRED_LOCALE_ARGS: Readonly<Record<string, number>> = Object.freeze({
  messageFor: 2,
  receiptText: 2,
  historyMessage: 3,
  suggestionDecidedMessage: 2,
  closeDialog: 2,
  announcementsFor: 4,
  peopleAnnouncements: 4,
  formatSettingValue: 3,
});

const CALL_IDENT_RE = new RegExp(
  String.raw`\b(${Object.keys(REQUIRED_LOCALE_ARGS).join("|")})\s*\(`,
  "g",
);

const IS_IDENT_CHAR = /[A-Za-z0-9_$]/;

/** Replaces comments and string literal bodies with spaces so balanced-paren scanning preserves line numbers. */
function maskNonCode(source: string): string {
  const out: string[] = [];
  let i = 0;
  while (i < source.length) {
    const ch = source[i]!;
    const next = source[i + 1] ?? "";
    if (ch === "/" && next === "/") {
      while (i < source.length && source[i] !== "\n") {
        out.push(" ");
        i += 1;
      }
      continue;
    }
    if (ch === "/" && next === "*") {
      out.push(" ", " ");
      i += 2;
      while (
        i < source.length &&
        !(source[i] === "*" && source[i + 1] === "/")
      ) {
        out.push(source[i] === "\n" ? "\n" : " ");
        i += 1;
      }
      if (i < source.length) {
        out.push(" ", " ");
        i += 2;
      }
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      const quote = ch;
      out.push(quote);
      i += 1;
      while (i < source.length) {
        const c = source[i]!;
        if (c === "\\") {
          out.push(" ", " ");
          i += 2;
          continue;
        }
        if (c === quote) {
          out.push(quote);
          i += 1;
          break;
        }
        out.push(c === "\n" ? "\n" : " ");
        i += 1;
      }
      continue;
    }
    out.push(ch);
    i += 1;
  }
  return out.join("");
}

function previousToken(masked: string, index: number): string {
  let end = index - 1;
  while (end >= 0 && /\s/.test(masked[end]!)) end -= 1;
  if (end < 0) return "";
  if (masked[end] === ".") {
    // Distinguish member access `obj.fn(` from spread `...fn(`.
    return masked[end - 1] === "." ? "..." : ".";
  }
  let start = end;
  while (start >= 0 && IS_IDENT_CHAR.test(masked[start]!)) start -= 1;
  return masked.slice(start + 1, end + 1);
}

function countCallArguments(masked: string, openParenIndex: number): number {
  let depth = 0;
  let commas = 0;
  let hasContent = false;
  let lastNonSpace = "(";
  for (let i = openParenIndex; i < masked.length; i += 1) {
    const ch = masked[i]!;
    if (ch === "(" || ch === "{" || ch === "[") {
      if (depth >= 1) hasContent = true;
      depth += 1;
      if (depth > 1) lastNonSpace = ch;
    } else if (ch === ")" || ch === "}" || ch === "]") {
      depth -= 1;
      if (depth === 0) {
        if (!hasContent) return 0;
        return lastNonSpace === "," ? commas : commas + 1;
      }
      lastNonSpace = ch;
    } else if (depth === 1 && ch === ",") {
      commas += 1;
      lastNonSpace = ",";
    } else if (depth >= 1 && !/\s/.test(ch)) {
      hasContent = true;
      lastNonSpace = ch;
    }
  }
  return 0;
}

function findMissingLocaleArgCalls(source: string): string[] {
  const masked = maskNonCode(source);
  const violations: string[] = [];
  for (const match of masked.matchAll(CALL_IDENT_RE)) {
    const name = match[1]!;
    const idx = match.index ?? 0;
    const prev = previousToken(masked, idx);
    if (prev === "function" || prev === "." || prev === "typeof") continue;
    const openParen = idx + match[0].length - 1;
    const argCount = countCallArguments(masked, openParen);
    const minArgs = REQUIRED_LOCALE_ARGS[name]!;
    if (argCount < minArgs) {
      const line = masked.slice(0, idx).split("\n").length;
      violations.push(
        `L${line}: ${name}() called with ${argCount} arg(s), expected >= ${minArgs}`,
      );
    }
  }
  return violations;
}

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

test("hardened *.ts runtime helper modules in apps/web/src never import static *_WORDS or static formatters", async () => {
  const violations: string[] = [];
  for (const repoPath of RUNTIME_HELPER_MODULES) {
    const text = await Bun.file(join(REPO_ROOT, repoPath)).text();
    const leaked = findStaticWordImports(text);
    if (leaked.length > 0) {
      violations.push(`${repoPath}: ${leaked.join(", ")}`);
    }
  }
  expect(violations.toSorted()).toEqual([]);
});

test("no *.ts or *.tsx runtime caller in apps/web/src bypasses active locale words on message/format helpers", async () => {
  const violations: string[] = [];
  const rootDir = join(REPO_ROOT, "apps/web/src");
  for await (const relFile of new Bun.Glob("**/*.{ts,tsx}").scan({
    cwd: rootDir,
  })) {
    const repoPath = `apps/web/src/${relFile.replaceAll("\\", "/")}`;
    const text = await Bun.file(join(rootDir, relFile)).text();
    for (const hit of findMissingLocaleArgCalls(text)) {
      violations.push(`${repoPath}:${hit}`);
    }
  }
  expect(violations.toSorted()).toEqual([]);
});
