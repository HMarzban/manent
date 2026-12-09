// Arabic/Persian orthographic and harakat-insensitive search matching with exact UTF-16 offset mapping for Find & Replace.
import type { EditorState } from "prosemirror-state";
import type { Match } from "./find-plugin.ts";

const ARABIC_SCRIPT =
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

function isStrippedArabicCode(code: number): boolean {
  return (
    code === 0x0640 ||
    code === 0x0670 ||
    (code >= 0x0610 && code <= 0x061a) ||
    (code >= 0x064b && code <= 0x065f) ||
    (code >= 0x06d6 && code <= 0x06ed)
  );
}
const ARABIC_CHAR_MAP: Readonly<Record<string, string>> = Object.freeze({
  "\u0622": "\u0627", // آ -> ا
  "\u0623": "\u0627", // أ -> ا
  "\u0625": "\u0627", // إ -> ا
  "\u0671": "\u0627", // ٱ -> ا
  "\u0629": "\u0647", // ة -> ه
  "\u06C0": "\u0647", // ۀ -> ه
  "\u06D5": "\u0647", // ە -> ه
  "\u0649": "\u064A", // ى -> ي
  "\u06CC": "\u064A", // ی -> ي
  "\u0626": "\u064A", // ئ -> ي
  "\u0624": "\u0648", // ؤ -> و
  "\u06A9": "\u0643", // ک -> ك
});

/** True when `search` contains Arabic-script characters and should use orthographic/diacritic-insensitive matching. */
export function isArabicSearch(search: string): boolean {
  return ARABIC_SCRIPT.test(search);
}

/** Normalises Arabic/Persian orthographic variants, removes harakat and tatweel, and lowercases Latin letters. */
export function normalizeArabicQuery(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    if (isStrippedArabicCode(text.charCodeAt(i))) continue;
    const ch = text[i]!;
    out += (ARABIC_CHAR_MAP[ch] ?? ch).toLowerCase();
  }
  return out;
}

/**
 * Finds all non-overlapping matches of an already-normalised Arabic query inside `state.doc` within `[from, to]`,
 * mapping each match back to exact original document positions (including trailing harakat on the final letter).
 */
export function findArabicMatches(
  state: EditorState,
  normalizedQuery: string,
  from: number,
  to: number,
): Match[] {
  if (normalizedQuery === "") return [];
  const matches: Match[] = [];
  state.doc.nodesBetween(from, to, (node, pos) => {
    if (!node.isTextblock) return true;
    const text = node.textContent;
    if (text === "") return false;
    const blockStart = pos + 1;
    let norm = "";
    const starts: number[] = [];
    const ends: number[] = [];
    for (let i = 0; i < text.length; i++) {
      if (isStrippedArabicCode(text.charCodeAt(i))) {
        if (ends.length > 0) ends[ends.length - 1] = i + 1;
        continue;
      }
      const ch = text[i]!;
      const lowered = (ARABIC_CHAR_MAP[ch] ?? ch).toLowerCase();
      for (let j = 0; j < lowered.length; j++) {
        starts.push(i);
        ends.push(i + 1);
      }
      norm += lowered;
    }
    if (norm.length < normalizedQuery.length) return false;
    let at = 0;
    while (at <= norm.length - normalizedQuery.length) {
      const idx = norm.indexOf(normalizedQuery, at);
      if (idx < 0) break;
      const matchFrom = blockStart + starts[idx]!;
      const matchTo = blockStart + ends[idx + normalizedQuery.length - 1]!;
      if (matchFrom >= from && matchTo <= to) {
        matches.push({ from: matchFrom, to: matchTo });
      }
      at = idx + normalizedQuery.length;
    }
    return false;
  });
  return matches;
}
