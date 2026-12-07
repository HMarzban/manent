// How a query matches a row, and the order matched rows are shown in.
import { normalizeSearchText } from "@manent/i18n";
import type { PaletteRow } from "./palette-sources.ts";

const WORD = new RegExp(String.raw`[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*`, "gu");
const RAW_WORD = new RegExp(
  String.raw`[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*`,
  "gu",
);
const APOSTROPHES = new RegExp("['’]", "g");
const NON_ASCII = /[^\u0020-\u007E\t\n\r]/;
const EASTERN_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g;
const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
const COMBINING_MARK = /^\p{M}$/u;

/** Pre-normalised searchable words and multi-word initials for fast per-keystroke palette matching. */
export interface PreparedSearch {
  readonly words: readonly string[];
  readonly initials: readonly string[];
}

/** Converts Arabic-Indic (`٠–٩`) and Extended Arabic-Indic (`۰–۹`) numerals into Western ASCII digits (`0–9`). */
export function normalizeDigits(text: string): string {
  if (!NON_ASCII.test(text)) return text;
  return text.replace(EASTERN_DIGITS, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });
}

function normalizeForSearch(text: string): string {
  if (!NON_ASCII.test(text)) return text.toLowerCase();
  return normalizeSearchText(normalizeDigits(text));
}

const stripApostrophes = (word: string): string =>
  word.replace(APOSTROPHES, "");

export const wordsOf = (text: string): string[] =>
  [...normalizeForSearch(text).matchAll(WORD)].map((m) =>
    stripApostrophes(m[0]),
  );

const initialsOfWords = (words: readonly string[]): string =>
  words.map((word) => word[0] ?? "").join("");

const initialsOf = (text: string): string => initialsOfWords(wordsOf(text));

/** Builds a reusable pre-normalised token and acronym index for a list of searchable strings. */
export function prepareSearchTexts(texts: readonly string[]): PreparedSearch {
  const words: string[] = [];
  const initials: string[] = [];
  for (const text of texts) {
    if (text === "") continue;
    const w = wordsOf(text);
    if (w.length === 0) continue;
    words.push(...w);
    if (w.length >= 2) initials.push(initialsOfWords(w));
  }
  return { words, initials };
}

function wordMatchesPrefix(word: string, q: string): boolean {
  if (word.startsWith(q)) return true;
  // Let Arabic queries match both with and without the definite article "ال" (e.g. "اعدادات" -> "الإعدادات").
  return (
    word.length > 4 &&
    word.startsWith("ال") &&
    !q.startsWith("ال") &&
    word.slice(2).startsWith(q)
  );
}

/** Matches pre-tokenised query words against a pre-normalised index plus optional dynamic live words. */
export function matchesPreparedQuery(
  queryWords: readonly string[],
  prepared: PreparedSearch,
  liveWords: readonly string[] = [],
  liveInitials = "",
): boolean {
  if (queryWords.length === 0) return true;
  const wordMatch = queryWords.every(
    (q) =>
      prepared.words.some((w) => wordMatchesPrefix(w, q)) ||
      liveWords.some((w) => wordMatchesPrefix(w, q)),
  );
  if (wordMatch) return true;
  if (queryWords.length !== 1) return false;
  const q = queryWords[0]!;
  if (q.length < 2) return false;
  if (liveInitials.length >= q.length && liveInitials.startsWith(q))
    return true;
  return prepared.initials.some(
    (init) => init.length >= q.length && init.startsWith(q),
  );
}

const matchesWords = (
  queryWords: readonly string[],
  texts: readonly string[],
): boolean => {
  if (queryWords.length === 0) return true;
  const words = texts.flatMap(wordsOf);
  return queryWords.every((q) =>
    words.some((word) => wordMatchesPrefix(word, q)),
  );
};

/** True when a single-word query of at least 2 characters matches the leading initials of a multi-word text (e.g. "fm" -> "Focus mode"). */
const matchesAcronym = (
  queryWords: readonly string[],
  texts: readonly string[],
): boolean => {
  if (queryWords.length !== 1) return false;
  const q = queryWords[0]!;
  if (q.length < 2) return false;
  return texts.some((text) => {
    const initials = initialsOf(text);
    return initials.length >= q.length && initials.startsWith(q);
  });
};

/** True when every word of `query` begins a word of one of `texts` (script-, diacritic-, digit- and apostrophe-normalised), or matches a multi-word acronym. */
export function matchesQuery(query: string, texts: readonly string[]): boolean {
  const queryWords = wordsOf(query);
  if (queryWords.length === 0) return true;
  return matchesWords(queryWords, texts) || matchesAcronym(queryWords, texts);
}

/**
 * The label cut into runs, each marked when a query word matched its start; the runs joined are the label.
 * For Arabic-script words, the entire word is highlighted rather than split mid-word so cursive shaping never breaks.
 */
export function matchedRuns(
  query: string,
  label: string,
): { text: string; matched: boolean }[] {
  const queryWords = wordsOf(query);
  if (queryWords.length === 0) return [{ text: label, matched: false }];
  const runs: { text: string; matched: boolean }[] = [];
  let at = 0;
  for (const m of label.matchAll(RAW_WORD)) {
    const raw = m[0];
    const norm = stripApostrophes(normalizeForSearch(raw));
    let matchedNormLen = 0;
    for (const q of queryWords) {
      if (wordMatchesPrefix(norm, q) && q.length > matchedNormLen) {
        matchedNormLen = q.length;
      }
    }
    if (matchedNormLen === 0) continue;
    let rawLen: number;
    if (ARABIC_SCRIPT.test(raw)) {
      // Never split an Arabic-script word mid-glyph with an inline span, which breaks cursive joining.
      rawLen = raw.length;
    } else {
      rawLen = 0;
      let seen = 0;
      while (rawLen < raw.length && seen < matchedNormLen) {
        const ch = raw[rawLen]!;
        rawLen += 1;
        if (ch !== "'" && ch !== "\u2019" && !COMBINING_MARK.test(ch)) {
          seen += 1;
        }
      }
      while (rawLen < raw.length && COMBINING_MARK.test(raw[rawLen]!)) {
        rawLen += 1;
      }
    }
    if (m.index > at)
      runs.push({ text: label.slice(at, m.index), matched: false });
    runs.push({ text: label.slice(m.index, m.index + rawLen), matched: true });
    at = m.index + rawLen;
  }
  if (at < label.length) runs.push({ text: label.slice(at), matched: false });
  return runs;
}

// 0: exact full label; 1: label starts with whole query at word boundary; 2: label starts with query; 3: label holds every word; 4: label acronym; 5: keyword/synonym/value
function scoreOf(
  trimmed: string,
  queryWords: readonly string[],
  row: PaletteRow,
): number {
  if (trimmed === "") return 1;
  const label = normalizeForSearch(row.label);
  if (label === trimmed) return 0;
  if (label.startsWith(`${trimmed} `)) return 1;
  if (label.startsWith(trimmed)) return 2;
  if (matchesWords(queryWords, [row.label])) return 3;
  if (matchesAcronym(queryWords, [row.label])) return 4;
  return 5;
}

// the palette's sections, in the order they are shown: each holds the rows of one kind
const SECTION_KINDS: readonly PaletteRow["kind"][] = Object.freeze([
  "command",
  "setting",
  "place",
  "document",
  "person",
  "help",
]);

export interface RankOptions {
  /** Optional contextual + frecency boost (higher ranks earlier within the same tier and section). */
  readonly boost?: (row: PaletteRow) => number;
}

/**
 * Orders rows a source already matched: by section, then enabled before unavailable, then match quality,
 * then optional contextual/frecency boost, and finally in the order given.
 */
export function rankRows(
  query: string,
  rows: readonly PaletteRow[],
  options?: RankOptions,
): readonly PaletteRow[] {
  const trimmed = normalizeForSearch(query.trim());
  const queryWords = wordsOf(query);
  const boost = options?.boost;
  return rows
    .map((row, index) => ({
      row,
      index,
      section: SECTION_KINDS.indexOf(row.kind),
      disabled: row.enabled ? 0 : 1,
      score: scoreOf(trimmed, queryWords, row),
      boost: boost === undefined ? 0 : boost(row),
    }))
    .toSorted(
      (a, b) =>
        a.disabled - b.disabled ||
        a.section - b.section ||
        a.score - b.score ||
        b.boost - a.boost ||
        a.index - b.index,
    )
    .map(({ row }) => row);
}
