// The Checks row both forms share: what the script font cannot draw, which prints as boxes.
import type { I18nFormatters } from "@manent/i18n";
import type { Pagination } from "@manent/pagination";
import type { UiWordTables } from "@manent/ui";
import type { SendRow } from "../screens/send/send-frame.tsx";
import { CheckMark } from "./check-mark.tsx";
import { outsideFontSentence } from "./outside-font.ts";

export { outsideFontSentence } from "./outside-font.ts";

/** The Checks row, with its mark before the sentence; null when the script font draws every character. */
export function outsideFontRow(
  p: Pagination,
  words?: UiWordTables["editor"],
  formatters?: I18nFormatters,
): SendRow | null {
  const sentence = outsideFontSentence(p, words, formatters);
  if (sentence === null) return null;
  return {
    id: "checks",
    content: (
      <span className="flex items-start gap-2">
        <CheckMark ok={false} />
        {sentence}
      </span>
    ),
  };
}
