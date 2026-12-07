// Print-only archival masthead rendered at the top of a printed landscape Season Wall-Board.
import type { SeasonEntry } from "@manent/crdt";
import { useI18n, useWords } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import type { ReactNode } from "react";

function formatSeasonHeading(
  season: SeasonEntry | null,
  boardWords: UiWordTables["board"],
): string | null {
  if (season === null) return null;
  const title = season.title?.trim() ?? "";
  return title === ""
    ? boardWords.seasonOption(season.number)
    : boardWords.seasonOptionWithTitle(season.number, title);
}

export function BoardPrintHeader(props: {
  readonly projectTitle: string;
  readonly activeSeason: SeasonEntry | null;
  readonly summary: string | null;
  readonly hasActiveFilter: boolean;
}): ReactNode {
  const { projectTitle, activeSeason, summary, hasActiveFilter } = props;
  const { formatters } = useI18n();
  const boardWords = useWords("board");
  const seasonText = formatSeasonHeading(activeSeason, boardWords);
  const dateText = formatters.formatFullDate(Date.now());
  return (
    <header className="mn-board-print-header hidden print:flex print:items-baseline print:justify-between print:gap-4 print:border-b print:border-line print:pb-2 print:mb-3">
      <div className="flex min-w-0 flex-wrap items-baseline gap-2">
        <span className="text-heading font-semibold text-fg">
          {boardWords.title(projectTitle)}
        </span>
        {seasonText !== null ? (
          <span className="text-title text-fg-muted">{seasonText}</span>
        ) : null}
        {hasActiveFilter ? (
          <span className="mn-tag">{boardWords.printFilteredNote}</span>
        ) : null}
      </div>
      <div className="flex shrink-0 items-baseline gap-3 text-meta text-fg-muted tabular-nums">
        {summary !== null ? <span>{summary}</span> : null}
        <span>{boardWords.printedOn(dateText)}</span>
      </div>
    </header>
  );
}
