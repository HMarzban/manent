// Cross-script search normalisation (Arabic/Persian + Latin diacritic folding) and single-grapheme Arabic-safe initials.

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

const COMBINING_MARKS = /\p{Mn}/gu;
const SEARCH_SPACES = new RegExp("[\\s\\u200c]+", "g");
const ARABIC_SCRIPT =
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

/**
 * Normalises Arabic and Persian orthographic variants (Alef, Heh/Ta Marbuta, Yeh/Alef Maksura/Persian Yeh,
 * Waw-Hamza, Persian Kaf) and strips Arabic harakat/diacritics and Tatweel (U+0640).
 * Fast-paths non-Arabic strings untouched. Identical to `@manent/sync-protocol`'s `normalizeArabicSearch`.
 */
export function normalizeArabicSearch(text: string): string {
  if (!ARABIC_NORM_TRIGGER.test(text)) return text;
  return text.replace(ARABIC_NORM_PATTERN, (ch) => ARABIC_CHAR_MAP[ch] ?? "");
}

/**
 * Normalises text for bilingual palette and preferences search: applies Arabic/Persian orthographic folding,
 * strips Latin combining marks (NFD), lowercases and collapses whitespace plus ZWNJ.
 */
export function normalizeSearchText(text: string): string {
  return normalizeArabicSearch(text)
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase()
    .replace(SEARCH_SPACES, " ")
    .trim();
}

/**
 * A person's initials for avatars and presence chips.
 * Returns one letter for Arabic-script names (avoiding disconnected Arabic letter pairs) and up to two
 * uppercase letters for Latin and other scripts ("Dana Reyes" → "DR", "محمد العتيبي" → "م").
 */
export function initialsOf(name: string): string {
  const words = name.split(/\s+/).filter((word) => word !== "");
  if (words.length === 0) return "";
  const first = Array.from(words[0]!)[0] ?? "";
  if (ARABIC_SCRIPT.test(first)) return first;
  const second = words[1] !== undefined ? (Array.from(words[1])[0] ?? "") : "";
  if (second === "" || ARABIC_SCRIPT.test(second)) return first.toUpperCase();
  return `${first}${second}`.toUpperCase();
}
