// What the search route answers, and the limits a client and server share.
import { isDocId, isDocKind } from "./doc-id.ts";
import type { DocKind } from "./doc-id.ts";

/** Maximum number of results GET /api/search returns. */
export const SEARCH_RESULT_LIMIT = 50;

/** Maximum raw character length of the `q` query parameter on GET /api/search. */
export const SEARCH_QUERY_MAX_LEN = 500;

/** One search hit returned by GET /api/search; `changedAt` is epoch ms. */
export interface SearchResult {
  docId: string;
  workspaceId: string | null;
  title: string;
  projectTitle: string | null;
  kind: DocKind;
  changedAt: number;
  excerpt: string | null;
}

/** Answer to GET /api/search, best match first. */
export interface SearchResponse {
  results: SearchResult[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const isSafeInt = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);

export function isSearchResult(value: unknown): value is SearchResult {
  return (
    isRecord(value) &&
    isDocId(value.docId) &&
    (value.workspaceId === null || typeof value.workspaceId === "string") &&
    typeof value.title === "string" &&
    (value.projectTitle === null || typeof value.projectTitle === "string") &&
    typeof value.kind === "string" &&
    isDocKind(value.kind) &&
    isSafeInt(value.changedAt) &&
    (value.excerpt === null || typeof value.excerpt === "string")
  );
}

const ARABIC_NORM_TRIGGER =
  /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0622-\u0626\u0629\u0640\u0649\u0671\u06A9\u06C0\u06CC\u06D5]/;
const ARABIC_NORM_PATTERN = new RegExp(ARABIC_NORM_TRIGGER.source, "g");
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

/**
 * Normalises Arabic and Persian orthographic variants (Alef, Heh/Ta Marbuta, Yeh/Alef Maksura/Persian Yeh,
 * Waw-Hamza, Persian Kaf) and strips Arabic harakat/diacritics and Tatweel (U+0640).
 * Fast-paths non-Arabic strings untouched.
 */
export function normalizeArabicSearch(text: string): string {
  if (!ARABIC_NORM_TRIGGER.test(text)) return text;
  return text.replace(ARABIC_NORM_PATTERN, (ch) => ARABIC_CHAR_MAP[ch] ?? "");
}

export function isSearchResponse(value: unknown): value is SearchResponse {
  return (
    isRecord(value) &&
    Array.isArray(value.results) &&
    value.results.every(isSearchResult)
  );
}
