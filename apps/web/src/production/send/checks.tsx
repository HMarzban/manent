// The Checks row of Issue: each check a line with its mark and its sentence, and a check that needs attention with
// the way to it.
import type { I18nFormatters } from "@manent/i18n";
import type { ProductionCheck } from "@manent/revisions";
import { Button, useI18n, useWords } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import type { ReactNode } from "react";
import { CheckMark } from "../../send/check-mark.tsx";

/** Where a check that needs attention leads. */
export interface CheckActions {
  seePage(label: string): void;
  seeScene(scene: string): void;
  consolidate(labels: readonly string[]): void;
}

function sentenceOf(
  check: ProductionCheck,
  words: UiWordTables["production"],
  formatters: I18nFormatters,
): string {
  switch (check.kind) {
    case "numbers_unchanged":
      return words.checkNumbersUnchanged;
    case "numbers_changed":
      return words.checkNumbersChanged(formatters.joinNames(check.scenes));
    case "pages_intact":
      return words.checkPagesIntact;
    case "pages_moved":
      return words.checkPagesChanged(formatters.joinNames(check.pages));
    case "empty_page":
      return words.checkEmpty(check.page);
    case "overflow":
      return words.checkOverflow(check.page, check.next);
    case "fragments":
      return words.checkFragments(check.first, check.last);
    case "omitted":
      return words.checkOmitted(check.scenes);
  }
}

/** The button of a check that needs attention; null for one that passes. */
function actionOf(
  check: ProductionCheck,
  actions: CheckActions,
  words: UiWordTables["production"],
): { label: string; run(): void } | null {
  switch (check.kind) {
    case "numbers_unchanged":
    case "pages_intact":
      return null;
    case "numbers_changed":
    case "omitted":
      return {
        label: words.seePage,
        run: () => actions.seeScene(check.scenes[0] ?? ""),
      };
    case "pages_moved":
      return {
        label: words.seePage,
        run: () => actions.seePage(check.pages[0] ?? ""),
      };
    case "empty_page":
    case "overflow":
      return { label: words.seePage, run: () => actions.seePage(check.page) };
    case "fragments":
      return {
        label: words.consolidate,
        run: () => actions.consolidate(check.labels),
      };
  }
}

export function Checks(props: {
  checks: readonly ProductionCheck[];
  actions: CheckActions;
}): ReactNode {
  const words = useWords("production");
  const { formatters } = useI18n();
  return (
    <ul className="flex flex-col gap-1">
      {props.checks.map((check, index) => {
        const action = actionOf(check, props.actions, words);
        return (
          <li key={index} className="flex flex-wrap items-start gap-2">
            <CheckMark ok={check.ok} />
            <span>{sentenceOf(check, words, formatters)}</span>
            {action === null ? null : (
              <Button variant="link" size="sm" onClick={action.run}>
                {action.label}
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
