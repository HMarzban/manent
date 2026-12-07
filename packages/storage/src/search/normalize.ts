// Arabic and Persian orthographic normalisation for FTS5 indexing, querying, and excerpt matching.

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
