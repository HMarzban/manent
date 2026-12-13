// A beat can name only characters present in its cast.
import type { StyleGuide } from "./guide.ts";

const WORD = new RegExp("[\\p{L}\\p{N}'’.-]+", "gu");
const WORD_EDGES = new RegExp("^[.'’-]+|[.'’-]+$", "g");
const POSSESSIVE = new RegExp("['’]s$");

// a word without the punctuation at its edges or a final 's, so "Orla's" is "Orla"
const wordsOf = (text: string): string[] =>
  (text.match(WORD) ?? []).map((word) =>
    word.replace(WORD_EDGES, "").replace(POSSESSIVE, ""),
  );

const castWords = (cast: StyleGuide["cast"]): string[] =>
  cast.flatMap((member) =>
    wordsOf(`${member.cue} ${member.name}`).map((word) => word.toLowerCase()),
  );

/** Eligible action lines in their original draw order, before excluding recently used lines. */
export function castActions(
  guide: StyleGuide,
  cues: readonly string[],
): readonly string[] {
  const present = new Set(
    castWords(guide.cast.filter((member) => cues.includes(member.cue))),
  );
  const absent = new Set(
    castWords(guide.cast).filter((word) => !present.has(word)),
  );
  return absent.size === 0
    ? guide.action
    : guide.action.filter(
        (text) =>
          !wordsOf(text).some(
            (word) => /^\p{Lu}/u.test(word) && absent.has(word.toLowerCase()),
          ),
      );
}
