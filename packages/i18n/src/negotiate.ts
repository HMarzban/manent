// BCP-47 locale negotiation and resolution (GCC Arabic, French, Spanish and English fallback).
import { EN_RESOLVED, LOCALE_META, isLocaleId } from "./registry.ts";
import type {
  LocaleId,
  LocalePreference,
  ResolvedLocale,
  WeekStartDay,
} from "./types.ts";

const REGION_SUBTAG = /^[a-z]{2}$/i;
// UAE moved its official weekend to Saturday–Sunday in 2022, so its week starts on Monday.
const MONDAY_ARABIC_REGIONS: ReadonlySet<string> = new Set(["AE"]);

interface ParsedTag {
  readonly language: string;
  readonly region: string | null;
  readonly canonical: string;
}

function parseTag(raw: string): ParsedTag | null {
  const cleaned = raw.trim().replaceAll("_", "-");
  if (cleaned === "") return null;
  const parts = cleaned.split("-").filter((part) => part !== "");
  const primary = parts[0]?.toLowerCase();
  if (primary === undefined || primary === "") return null;
  let region: string | null = null;
  for (let i = 1; i < parts.length; i += 1) {
    const part = parts[i]!;
    // Stop at singleton extension subtags such as `-u-` or `-x-`.
    if (part.length === 1) break;
    if (REGION_SUBTAG.test(part)) {
      region = part.toUpperCase();
      break;
    }
  }
  const canonical = region === null ? primary : `${primary}-${region}`;
  return { language: primary, region, canonical };
}

function resolvedFor(id: LocaleId, parsed: ParsedTag | null): ResolvedLocale {
  if (id === "en" && (parsed === null || parsed.canonical === "en-GB")) {
    return EN_RESOLVED;
  }
  const meta = LOCALE_META[id];
  const weekStart: WeekStartDay =
    id === "ar" &&
    parsed?.region !== null &&
    parsed?.region !== undefined &&
    MONDAY_ARABIC_REGIONS.has(parsed.region)
      ? 1
      : meta.weekStart;
  return Object.freeze({
    id,
    dir: meta.dir,
    bcp47: meta.bcp47,
    intlTag: meta.intlTag,
    weekStart,
    weekdayStyle: meta.weekdayStyle,
    regionalTag: parsed?.canonical ?? meta.bcp47,
  });
}

/** Matches an ordered list of BCP-47 tags (for example `navigator.languages`) to a supported locale ID, defaulting to `"en"`. */
export function negotiateLocale(candidates: readonly string[]): LocaleId {
  for (const candidate of candidates) {
    const parsed = parseTag(candidate);
    if (parsed !== null && isLocaleId(parsed.language)) return parsed.language;
  }
  return "en";
}

/** Resolves a personal `LocalePreference` against optional system BCP-47 tags into concrete `dir`, `bcp47`, `intlTag` and `weekStart`. */
export function resolveLocale(
  preference: LocalePreference,
  systemLanguages: readonly string[] = [],
): ResolvedLocale {
  if (preference !== "system") {
    const matchingSystem = systemLanguages
      .map(parseTag)
      .find((parsed) => parsed !== null && parsed.language === preference);
    return resolvedFor(preference, matchingSystem ?? null);
  }
  for (const candidate of systemLanguages) {
    const parsed = parseTag(candidate);
    if (parsed !== null && isLocaleId(parsed.language)) {
      return resolvedFor(parsed.language, parsed);
    }
  }
  return EN_RESOLVED;
}
