// The words of the question asked before leaving a document this device cannot save.
import { enFormatters } from "@manent/i18n";
import type { I18nFormatters } from "@manent/i18n";
import { EMPTY_UI_CATALOG, resolveWordDomain } from "@manent/ui";
import type {
  ConsequenceDialogProps,
  UiLocaleCatalog,
  UiWordTables,
} from "@manent/ui";

const noop = (): void => {};

export interface CloseDialogLocale {
  readonly catalog?: UiLocaleCatalog;
  readonly words?: UiWordTables["close"];
  readonly formatters?: Pick<I18nFormatters, "formatTime">;
}

/** The question for a document this device has not saved since `since` (milliseconds since the epoch). */
export function closeDialog(
  since: number,
  locale?: CloseDialogLocale,
): ConsequenceDialogProps {
  const words =
    locale?.words ??
    resolveWordDomain(locale?.catalog ?? EMPTY_UI_CATALOG, "close");
  const formatters = locale?.formatters ?? enFormatters();
  return {
    open: true,
    title: words.title,
    body: words.body(formatters.formatTime(since)),
    action: words.exportCopy,
    destructive: false,
    alternative: {
      label: words.closeWithout,
      destructive: true,
      onAction: noop,
    },
    busyLabel: null,
    refusal: null,
    onAction: noop,
    onCancel: noop,
  };
}
