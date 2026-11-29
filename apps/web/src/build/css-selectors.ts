// Rewrites Tailwind v4 `group-has-*` selectors from `.cls:is(:where(.group/x):has(...) *)`
// to `:where(.group/x):has(...) .cls` with identical matching semantics and specificity.
// Putting `:has(...)` inside `:is(... *)` disables Blink's `:has()` fast-reject filter and
// triggers full-document style recalculation (~60 ms on 2,000-page manuscripts) on every DOM edit.

const GROUP_WRAPPERS = [":is(", ":-webkit-any(", ":-moz-any("] as const;

const isSpace = (ch: string): boolean =>
  ch === " " || ch === "\t" || ch === "\n" || ch === "\r" || ch === "\f";

const isCombinator = (ch: string): boolean =>
  isSpace(ch) || ch === ">" || ch === "+" || ch === "~";

/** Advances past a CSS string literal starting at `quoteIndex`, returning the index after the closing quote. */
function skipString(text: string, quoteIndex: number): number {
  const quote = text[quoteIndex];
  let i = quoteIndex + 1;
  while (i < text.length) {
    if (text[i] === "\\") {
      i += 2;
      continue;
    }
    if (text[i] === quote) return i + 1;
    i += 1;
  }
  return text.length;
}

/** Advances past a CSS block comment starting at `start`, returning the index after the closing delimiter. */
function skipComment(text: string, start: number): number {
  const close = text.indexOf("*/", start + 2);
  return close === -1 ? text.length : close + 2;
}

/** Finds the closing `)` matching the `(` at `openIndex`, respecting nested parens, brackets, strings, and comments. */
function findMatchingParen(text: string, openIndex: number): number {
  let depth = 1;
  let i = openIndex + 1;
  while (i < text.length) {
    const ch = text[i]!;
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      i = skipString(text, i);
      continue;
    }
    if (ch === "/" && text[i + 1] === "*") {
      i = skipComment(text, i);
      continue;
    }
    if (ch === "(") depth += 1;
    else if (ch === ")") {
      depth -= 1;
      if (depth === 0) return i;
    }
    i += 1;
  }
  return -1;
}

/** True when `text` has a comma outside parentheses, brackets, strings, and comments. */
function hasTopLevelComma(text: string): boolean {
  let parenDepth = 0;
  let bracketDepth = 0;
  let i = 0;
  while (i < text.length) {
    const ch = text[i]!;
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      i = skipString(text, i);
      continue;
    }
    if (ch === "/" && text[i + 1] === "*") {
      i = skipComment(text, i);
      continue;
    }
    if (ch === "(") parenDepth += 1;
    else if (ch === ")" && parenDepth > 0) parenDepth -= 1;
    else if (ch === "[") bracketDepth += 1;
    else if (ch === "]" && bracketDepth > 0) bracketDepth -= 1;
    else if (ch === "," && parenDepth === 0 && bracketDepth === 0) return true;
    i += 1;
  }
  return false;
}

/** Splits a CSS selector list on top-level commas while preserving exact whitespace in each item. */
function splitSelectorList(list: string): string[] {
  const parts: string[] = [];
  let start = 0;
  let parenDepth = 0;
  let bracketDepth = 0;
  let i = 0;
  while (i < list.length) {
    const ch = list[i]!;
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      i = skipString(list, i);
      continue;
    }
    if (ch === "/" && list[i + 1] === "*") {
      i = skipComment(list, i);
      continue;
    }
    if (ch === "(") parenDepth += 1;
    else if (ch === ")" && parenDepth > 0) parenDepth -= 1;
    else if (ch === "[") bracketDepth += 1;
    else if (ch === "]" && bracketDepth > 0) bracketDepth -= 1;
    else if (ch === "," && parenDepth === 0 && bracketDepth === 0) {
      parts.push(list.slice(start, i));
      start = i + 1;
    }
    i += 1;
  }
  parts.push(list.slice(start));
  return parts;
}

function matchGroupWrapper(selector: string, index: number): number {
  for (const prefix of GROUP_WRAPPERS)
    if (selector.startsWith(prefix, index)) return index + prefix.length - 1;
  return -1;
}

/**
 * Rewrites a single selector when a compound subject carries `:is(<ancestor>:has(...) *)`
 * (or `-webkit-any` / `-moz-any`), hoisting `<ancestor>:has(...)` to the front.
 */
function rewriteSingleSelector(raw: string): string {
  let leadEnd = 0;
  while (leadEnd < raw.length && isSpace(raw[leadEnd]!)) leadEnd += 1;
  let trailStart = raw.length;
  while (trailStart > leadEnd && isSpace(raw[trailStart - 1]!)) trailStart -= 1;
  const leading = raw.slice(0, leadEnd);
  const core = raw.slice(leadEnd, trailStart);
  const trailing = raw.slice(trailStart);
  if (!core.includes(":has(")) return raw;

  let bracketDepth = 0;
  let i = 0;
  while (i < core.length) {
    const ch = core[i]!;
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      i = skipString(core, i);
      continue;
    }
    if (ch === "/" && core[i + 1] === "*") {
      i = skipComment(core, i);
      continue;
    }
    if (ch === "[") {
      bracketDepth += 1;
      i += 1;
      continue;
    }
    if (ch === "]") {
      if (bracketDepth > 0) bracketDepth -= 1;
      i += 1;
      continue;
    }
    if (bracketDepth > 0) {
      i += 1;
      continue;
    }
    // Only hoist from the leading compound selector so ancestor ordering is never altered.
    if (isCombinator(ch)) return raw;

    const openParen = ch === ":" ? matchGroupWrapper(core, i) : -1;
    if (openParen !== -1) {
      const closeParen = findMatchingParen(core, openParen);
      if (closeParen === -1) return raw;
      const inner = core.slice(openParen + 1, closeParen).trim();
      if (
        inner.includes(":has(") &&
        inner.length >= 2 &&
        inner.endsWith("*") &&
        isSpace(inner[inner.length - 2]!) &&
        !hasTopLevelComma(inner)
      ) {
        const ancestor = inner.slice(0, -1).trimEnd();
        const subject = `${core.slice(0, i)}${core.slice(closeParen + 1)}`;
        return `${leading}${ancestor} ${subject}${trailing}`;
      }
      i = closeParen + 1;
      continue;
    }
    if (ch === "(") {
      const closeParen = findMatchingParen(core, i);
      if (closeParen === -1) return raw;
      i = closeParen + 1;
      continue;
    }
    i += 1;
  }
  return raw;
}

/** Rewrites universal `group-has` `:is(...:has(...) *)` selectors across a stylesheet. */
export function rewriteGroupHasSelectors(css: string): string {
  if (!css.includes(":has(")) return css;
  let out = "";
  let segStart = 0;
  let parenDepth = 0;
  let bracketDepth = 0;
  let i = 0;
  while (i < css.length) {
    const ch = css[i]!;
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      i = skipString(css, i);
      continue;
    }
    if (ch === "/" && css[i + 1] === "*") {
      i = skipComment(css, i);
      continue;
    }
    if (ch === "(") parenDepth += 1;
    else if (ch === ")" && parenDepth > 0) parenDepth -= 1;
    else if (ch === "[") bracketDepth += 1;
    else if (ch === "]" && bracketDepth > 0) bracketDepth -= 1;
    else if (parenDepth === 0 && bracketDepth === 0) {
      if (ch === "{") {
        const prelude = css.slice(segStart, i);
        const trimmed = prelude.trimStart();
        if (!trimmed.startsWith("@") && prelude.includes(":has(")) {
          out += splitSelectorList(prelude)
            .map(rewriteSingleSelector)
            .join(",");
        } else {
          out += prelude;
        }
        out += "{";
        segStart = i + 1;
      } else if (ch === "}" || ch === ";") {
        out += css.slice(segStart, i + 1);
        segStart = i + 1;
      }
    }
    i += 1;
  }
  out += css.slice(segStart);
  return out;
}
