// Scrollable refusal and accessible loading states for the external reader frame (`/r/$token`).
import type { I18nFormatters } from "@manent/i18n";
import type { DraftOpenResponse } from "@manent/sync-protocol";
import { Button, Skeleton, stateBarLines, useWords } from "@manent/ui";
import type { StateFact, StateLine, UiWordTables } from "@manent/ui";
import { Link2OffIcon, LockIcon, WifiOffIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ScriptPageSkeleton } from "../../editor-host/script-page-skeleton.tsx";
import { EmptyHeroCard } from "../../empty-hero-card.tsx";
import type { ReaderCommentsState } from "../../reader/reader-comments.ts";
import { formatReaderDayDate } from "../../reader/use-reader-draft.ts";
import type {
  ActiveReaderComparison,
  ReaderRefusal,
} from "../../reader/use-reader-draft.ts";

/** Maps each block with an open public comment thread to its newest open thread id. */
export function openThreadsByBlock(
  state: ReaderCommentsState | null,
): ReadonlyMap<string, string> {
  const byBlock = new Map<string, string>();
  if (state === null) return byBlock;
  const entries = Object.entries(state.threads).toSorted(
    ([, a], [, b]) => b.createdAt - a.createdAt,
  );
  for (const [id, thread] of entries) {
    if (
      thread.state.kind === "open" &&
      thread.anchor !== null &&
      !byBlock.has(thread.anchor.blockId)
    )
      byBlock.set(thread.anchor.blockId, id);
  }
  return byBlock;
}

/** Builds a passive informational StateLine with no action buttons. */
export const readerInfoLine = (sentence: string): StateLine => ({
  sentence,
  chip: null,
  actions: [],
  dismiss: null,
  attention: false,
});

/** Computes left and right StateBar lines for a ready reader draft (Ink or screenplay). */
export function readerBarLines(options: {
  readonly draft: DraftOpenResponse;
  readonly isInk: boolean;
  readonly offlineOpenedAt: number | null;
  readonly signedIn: boolean;
  readonly comparison: ActiveReaderComparison | null;
  readonly readAloudFacts: readonly StateFact[];
  readonly formatters?: I18nFormatters;
  readonly readerWords: UiWordTables["reader"];
  readonly historyWords?: UiWordTables["history"];
  readonly labelOf?: (commandId: string) => string | undefined;
}): { readonly left: StateLine | null; readonly right: StateLine | null } {
  const {
    draft,
    isInk,
    offlineOpenedAt,
    signedIn,
    comparison,
    readAloudFacts,
    formatters,
    readerWords,
    historyWords,
    labelOf,
  } = options;
  const date = formatReaderDayDate(draft.sentAt, formatters);
  const bar = isInk
    ? {
        left: readerInfoLine(readerWords.inkDraft(draft.name, date)),
        right: null,
      }
    : stateBarLines(
        [
          { kind: "reader_draft", name: draft.name, date },
          ...(comparison !== null && comparison.baselineName !== ""
            ? [
                {
                  kind: "showing_changes" as const,
                  name: comparison.baselineName,
                  date: null,
                },
              ]
            : []),
          ...readAloudFacts,
        ],
        {
          reader: readerWords,
          ...(historyWords === undefined ? {} : { history: historyWords }),
          ...(labelOf === undefined ? {} : { labelOf }),
        },
      );
  let right: StateLine | null = bar.right;
  if (right === null && offlineOpenedAt !== null) {
    right = readerInfoLine(
      readerWords.offlineCopy(formatReaderDayDate(offlineOpenedAt, formatters)),
    );
  } else if (right === null && !isInk && signedIn && draft.canComment) {
    right = readerInfoLine(readerWords.canComment);
  }
  return { left: bar.left, right };
}

function refusalDescription(
  reason: ReaderRefusal,
  readerWords: UiWordTables["reader"],
  chooseWords: UiWordTables["choose"],
): string {
  switch (reason) {
    case "link_expired":
      return readerWords.linkExpired;
    case "link_revoked":
      return readerWords.linkRevoked;
    case "not_sent":
      return readerWords.notSent;
    case "unreachable":
      return chooseWords.chooseUnreachable;
  }
}

export function ReaderRefusalView(props: {
  readonly reason: ReaderRefusal;
  onRetry?(): void;
}): ReactNode {
  const { reason, onRetry } = props;
  const chooseWords = useWords("choose");
  const dialogWords = useWords("dialog");
  const linksWords = useWords("links");
  const readerWords = useWords("reader");
  const Icon =
    reason === "not_sent"
      ? LockIcon
      : reason === "unreachable"
        ? WifiOffIcon
        : Link2OffIcon;
  return (
    <div className="relative z-10 flex min-h-0 flex-1 overflow-y-auto overscroll-contain bg-chrome p-6 text-fg">
      <div className="flex min-h-full w-full flex-col items-center justify-center">
        <EmptyHeroCard
          icon={<Icon aria-hidden="true" className="size-5" />}
          headingAs="h1"
          headingTabIndex={-1}
          title={linksWords.linkUnavailable}
          description={refusalDescription(reason, readerWords, chooseWords)}
          descriptionRole={reason === "unreachable" ? "alert" : undefined}
          actions={
            <>
              {reason === "unreachable" ? (
                <Button
                  variant="default"
                  onClick={() =>
                    onRetry !== undefined ? onRetry() : window.location.reload()
                  }
                >
                  {dialogWords.tryAgain}
                </Button>
              ) : null}
              <Button
                variant="outline"
                nativeButton={false}
                render={<a href="/" />}
              >
                {linksWords.backToLibrary}
              </Button>
            </>
          }
        />
      </div>
    </div>
  );
}

export function ReaderLoadingView(props: {
  readonly frameClass: string;
}): ReactNode {
  const documentWords = useWords("document");
  return (
    <div className={props.frameClass}>
      <p role="status" className="sr-only">
        {documentWords.opening}
      </p>
      <div aria-busy="true" className="flex min-h-0 flex-1 flex-col">
        <div
          aria-hidden="true"
          className="flex h-statebar shrink-0 items-center justify-between border-b border-line bg-chrome px-3"
        >
          <Skeleton className="h-3.5 w-44" />
          <Skeleton className="h-3.5 w-28" />
        </div>
        <ScriptPageSkeleton />
      </div>
    </div>
  );
}
