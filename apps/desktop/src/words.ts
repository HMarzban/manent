// What the desktop app says before any page exists: localized via @manent/i18n with canonical English SHELL_WORDS.
import { DESKTOP_WORDS_EN, desktopWordsFor } from "@manent/i18n";
import type { DesktopWords, LocaleId } from "@manent/i18n";

export const SHELL_WORDS: DesktopWords = DESKTOP_WORDS_EN;

/** Returns the desktop shell's pre-page and native-menu strings for `locale`. */
export function shellWordsFor(locale: LocaleId = "en"): DesktopWords {
  return desktopWordsFor(locale);
}
