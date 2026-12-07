// Proclitic-aware ADR 0032 banned-word hygiene checker across English, Arabic (GCC), French and Spanish catalogs.
import { normalizeArabicSearch } from "@manent/i18n";
import type { LocaleId } from "@manent/i18n";

export interface BannedWordHit {
  readonly path: string;
  readonly word: string;
  readonly text: string;
}

export interface LabeledText {
  readonly path: string;
  readonly text: string;
}

// Built with new RegExp because the pattern holds apostrophes (boundary-scanner rule).
const WORD_RE = new RegExp(
  String.raw`[\p{L}\p{N}]+(?:['\u2019-][\p{L}\p{N}]+)*`,
  "gu",
);
const COMBINING_DIACRITICS = /\p{Mn}/gu;
const ARABIC_PROCLITIC = /^(?:و|ف)?(?:ب|ك|ل|لل)?(?:ال)?/;

const BANNED_TOKENS: Readonly<Record<LocaleId, ReadonlySet<string>>> =
  Object.freeze({
    en: new Set([
      "error",
      "errors",
      "failed",
      "conflict",
      "conflicts",
      "rebuild",
      "rebuilds",
      "generation",
      "generations",
    ]),
    // Normalized via normalizeArabicSearch (Alef/Ta-Marbuta/Yeh folded, harakat stripped).
    // Intentionally omits bare "جيل" (false-positives on "تسجيل" / "تأجيل") and keeps "عطل" exact (never hits "تعطيل" / "معطل").
    ar: new Set([
      "خطا",
      "اخطاء",
      "خاطي",
      "خاطيه",
      "فشل",
      "فشلت",
      "فاشل",
      "فاشله",
      "اخفق",
      "اخفقت",
      "اخفاق",
      "تعارض",
      "تعارضات",
      "تصادم",
      "تضارب",
      "توليد",
      "عطل",
      "اعطال",
    ]),
    // NFD-folded lowercase exact tokens (allows "terreur", "ne génère", "fautes d’orthographe").
    fr: new Set([
      "erreur",
      "erreurs",
      "echec",
      "echecs",
      "echoue",
      "echouee",
      "echouees",
      "echoues",
      "echouer",
      "conflit",
      "conflits",
      "conflictuel",
      "conflictuelle",
      "reconstruire",
      "reconstruit",
      "reconstruite",
      "reconstruction",
      "reconstructions",
      "generation",
      "generations",
    ]),
    // NFD-folded lowercase exact tokens (allows "terror", "no genera", "faltas de ortografía").
    es: new Set([
      "error",
      "errores",
      "fallo",
      "fallos",
      "falla",
      "fallas",
      "fallido",
      "fallida",
      "fallidos",
      "fallidas",
      "fallar",
      "fracaso",
      "fracasar",
      "conflicto",
      "conflictos",
      "conflictivo",
      "conflictiva",
      "reconstruir",
      "reconstruido",
      "reconstruida",
      "reconstruccion",
      "reconstrucciones",
      "generacion",
      "generaciones",
    ]),
    // Full Persian ADR 0032 denylist lands alongside the Persian catalogs.
    fa: new Set<string>(),
  });

const ARABIC_BANNED_PHRASES: readonly (readonly string[])[] = Object.freeze([
  ["اعاده", "بناء"],
  ["اعاد", "بناء"],
]);

function foldLatin(text: string): string {
  return text.normalize("NFD").replace(COMBINING_DIACRITICS, "").toLowerCase();
}

function stripArabicProclitic(token: string): string {
  return token.replace(ARABIC_PROCLITIC, "");
}

function arabicTokenMatches(token: string, set: ReadonlySet<string>): boolean {
  if (set.has(token)) return true;
  const stripped = stripArabicProclitic(token);
  return stripped.length >= 3 && set.has(stripped);
}

/** Returns every ADR 0032 banned word or phrase found in `text` for `locale`. */
export function findBannedWords(
  locale: LocaleId,
  text: string,
): readonly string[] {
  const prepared =
    locale === "ar" ? normalizeArabicSearch(text) : foldLatin(text);
  const tokens = [...prepared.matchAll(WORD_RE)].map((match) => match[0]);
  const banned = BANNED_TOKENS[locale];
  const hits: string[] = [];

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]!;
    if (locale === "ar") {
      if (arabicTokenMatches(token, banned)) {
        hits.push(token);
      }
      for (const phrase of ARABIC_BANNED_PHRASES) {
        if (
          i + phrase.length <= tokens.length &&
          phrase.every(
            (expected, offset) =>
              tokens[i + offset] === expected ||
              stripArabicProclitic(tokens[i + offset]!) === expected,
          )
        ) {
          hits.push(tokens.slice(i, i + phrase.length).join(" "));
        }
      }
    } else if (banned.has(token)) {
      hits.push(token);
    }
  }

  return hits;
}

/** Scans a list of labeled strings for ADR 0032 banned words in `locale`. */
export function checkLabeledBannedWords(
  locale: LocaleId,
  entries: readonly LabeledText[],
): readonly BannedWordHit[] {
  const hits: BannedWordHit[] = [];
  for (const entry of entries) {
    for (const word of findBannedWords(locale, entry.text)) {
      hits.push({ path: entry.path, word, text: entry.text });
    }
  }
  return hits;
}
