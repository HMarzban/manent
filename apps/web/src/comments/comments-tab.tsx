// The right panel's Comments tab: exclusive filters with counts, round triage header, thread rows and empty states.
import type { Choice, SettingValue } from "@manent/settings";
import { Button, Segmented, Skeleton, useWords } from "@manent/ui";
import { MessageSquareIcon, MessageSquarePlusIcon } from "lucide-react";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { EmptyHeroCard } from "../empty-hero-card.tsx";
import { useEnvironment, useServices } from "../services/context.tsx";
import type { PanelTab } from "../shell/panel-tab.ts";
import {
  commentsActions,
  useComments,
  useCommentsUi,
  useRetainComments,
} from "../state/comments.store.ts";
import {
  commentCounts,
  filteredThreads,
  roundStats,
  sortedRounds,
} from "./comments-filter.ts";
import type { RoundThreadFilter } from "./comments-filter.ts";
import { anchorPlaceLabel } from "./comments-format.ts";
import { RoundRow } from "./round-row.tsx";
import { NoteRow, ThreadRow } from "./thread-rows.tsx";

function useScriptFormat(docId: string | null): SettingValue<"script.format"> {
  const { settings, openScriptStore } = useServices();
  const store = docId === null ? settings : openScriptStore(docId);
  const subscribe = useCallback(
    (listener: () => void) => store.subscribe("script.format", listener),
    [store],
  );
  return useSyncExternalStore(subscribe, () => store.get("script.format"));
}

const SKELETON_CARDS = [
  { author: "w-28", line: "w-4/5" },
  { author: "w-32", line: "w-2/3" },
  { author: "w-24", line: "w-3/4" },
] as const;

function CommentsSkeleton(): ReactNode {
  const commentsWords = useWords("comments");
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <p role="status" aria-live="polite" className="sr-only">
        {commentsWords.loadingComments}
      </p>
      <div aria-busy="true" className="divide-y divide-line">
        {SKELETON_CARDS.map((card, index) => (
          <div
            key={index}
            aria-hidden="true"
            className="flex flex-col gap-2 p-3"
          >
            <div className="flex items-center gap-2">
              <Skeleton className="size-avatar-sm shrink-0 rounded-full" />
              <Skeleton className={`h-3 ${card.author}`} />
            </div>
            <Skeleton className="h-3 w-full" />
            <Skeleton className={`h-3 ${card.line}`} />
          </div>
        ))}
      </div>
    </div>
  );
}

function CommentsTab(props: { docId: string | null }): ReactNode {
  const { docId } = props;
  const services = useServices();
  const { where, now } = useEnvironment();
  const commentsWords = useWords("comments");
  const historyWords = useWords("history");
  const writingWords = useWords("writing");
  const state = useComments(docId);
  const ui = useCommentsUi(docId);
  const format = useScriptFormat(docId);
  const [roundFilter, setRoundFilter] = useState<RoundThreadFilter>("all");

  useEffect(() => {
    setRoundFilter("all");
  }, [ui.filter]);

  if (docId === null) return null;

  const roundFilterChoices: readonly Choice<RoundThreadFilter>[] = [
    { value: "all", label: commentsWords.filterAll },
    { value: "open", label: commentsWords.filterOpen },
    { value: "resolved", label: commentsWords.filterResolved },
  ];
  const counts = commentCounts(state, services.userId);
  const filterChoices: Choice<string>[] = [
    {
      value: "open",
      label: commentsWords.filterWithCount(
        commentsWords.filterOpen,
        counts.open,
      ),
    },
    {
      value: "mine",
      label: commentsWords.filterWithCount(
        commentsWords.filterMine,
        counts.mine,
      ),
    },
    ...(state.canEdit
      ? [
          {
            value: "writers",
            label: commentsWords.filterWithCount(
              commentsWords.writersOnly,
              counts.writers,
            ),
          },
        ]
      : []),
  ];
  const rounds = sortedRounds(state.rounds);
  const activeRoundId = ui.filter.startsWith("round:")
    ? ui.filter.slice("round:".length)
    : null;
  const activeRoundStats =
    activeRoundId !== null ? roundStats(state, activeRoundId) : null;
  const threads = filteredThreads(
    state,
    ui.filter,
    services.userId,
    roundFilter,
  );
  const notes = state.canEdit && ui.filter === "writers" ? state.notes : [];
  const currentNow = now();
  const isEmpty =
    ui.filter === "writers" ? notes.length === 0 : threads.length === 0;
  const defaultEmptyText =
    format === "variety"
      ? where.platform === "mac"
        ? commentsWords.emptyVarietyMac
        : commentsWords.emptyVarietyOther
      : where.platform === "mac"
        ? commentsWords.emptyMac
        : commentsWords.emptyOther;

  const emptyText =
    activeRoundId !== null
      ? roundFilter === "open"
        ? commentsWords.emptyRoundOpen
        : roundFilter === "resolved"
          ? commentsWords.emptyRoundResolved
          : commentsWords.emptyRoundAll
      : ui.filter === "mine"
        ? commentsWords.emptyMine
        : defaultEmptyText;

  const showOpenFallback =
    (ui.filter === "mine" && counts.open > 0) ||
    (activeRoundId !== null &&
      roundFilter !== "all" &&
      (activeRoundStats?.total ?? 0) > 0);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-col gap-2 border-b border-line p-3">
        <div className="flex items-center gap-1.5">
          <div className="min-w-0 flex-1">
            <Segmented
              label={historyWords.filter}
              size="sm"
              value={activeRoundId !== null ? "" : ui.filter}
              options={filterChoices}
              onChange={(next) => commentsActions.setFilter(docId, next)}
            />
          </div>
          {state.canComment ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={commentsWords.commentOnScriptCommand}
              title={commentsWords.commentOnScriptCommand}
              className="shrink-0 cursor-pointer text-fg-muted hover:text-fg"
              onClick={() =>
                commentsActions.openPopover(docId, { kind: "script_comment" })
              }
            >
              <MessageSquarePlusIcon aria-hidden="true" className="size-icon" />
            </Button>
          ) : null}
        </div>
        {rounds.length === 0 ? null : (
          <div className="flex flex-col gap-0.5">
            <h3 className="mn-group-label px-0 pt-1">
              {writingWords.reviewRounds}
            </h3>
            {rounds.map(({ id, round }) => (
              <RoundRow
                key={id}
                docId={docId}
                roundId={id}
                round={round}
                stats={roundStats(state, id)}
                selected={ui.filter === `round:${id}`}
                canEdit={state.canEdit}
                services={services}
                onSelect={() => commentsActions.setFilter(docId, `round:${id}`)}
              />
            ))}
          </div>
        )}
        {activeRoundId !== null && activeRoundStats !== null ? (
          <div className="flex flex-col gap-2 border-t border-line pt-2">
            <div className="flex items-center justify-between gap-2 text-meta text-fg-muted tabular-nums">
              <span>
                {commentsWords.roundProgress(
                  activeRoundStats.resolved,
                  activeRoundStats.total,
                )}
              </span>
            </div>
            <div className="mn-progress-track">
              <div
                className="mn-progress-fill"
                style={{
                  transform: `scaleX(${
                    activeRoundStats.total === 0
                      ? 0
                      : activeRoundStats.resolved / activeRoundStats.total
                  })`,
                }}
              />
            </div>
            <Segmented
              label={writingWords.reviewRounds}
              size="sm"
              value={roundFilter}
              options={roundFilterChoices}
              onChange={(next) => {
                if (next === "all" || next === "open" || next === "resolved")
                  setRoundFilter(next);
              }}
            />
          </div>
        ) : null}
      </div>
      {state.loading && isEmpty ? (
        <CommentsSkeleton />
      ) : isEmpty ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex min-h-full flex-col items-center justify-center p-4">
            <EmptyHeroCard
              compact
              icon={<MessageSquareIcon aria-hidden="true" className="size-4" />}
              description={emptyText}
              actions={
                showOpenFallback ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (activeRoundId !== null) setRoundFilter("all");
                      else commentsActions.setFilter(docId, "open");
                    }}
                  >
                    {activeRoundId !== null
                      ? commentsWords.filterAll
                      : commentsWords.showOpen}
                  </Button>
                ) : null
              }
            />
          </div>
        </div>
      ) : (
        <div
          role="list"
          aria-label={commentsWords.tab}
          className="min-h-0 flex-1 divide-y divide-line overflow-y-auto"
        >
          {ui.filter === "writers"
            ? notes.map((entry) => (
                <div key={entry.id} role="listitem">
                  <NoteRow
                    entry={entry}
                    removed={
                      entry.note.anchor !== null &&
                      state.removedIds.has(entry.id)
                    }
                    active={ui.activeId === entry.id}
                    now={currentNow}
                    place={anchorPlaceLabel(
                      entry.note.anchor,
                      state.blockScenes,
                      commentsWords,
                    )}
                    onOpen={() =>
                      commentsActions.openPopover(docId, {
                        kind: "open_id",
                        id: entry.id,
                      })
                    }
                  />
                </div>
              ))
            : threads.map((entry) => (
                <div key={entry.id} role="listitem">
                  <ThreadRow
                    entry={entry}
                    state={state}
                    currentUserId={services.userId}
                    active={ui.activeId === entry.id}
                    now={currentNow}
                    onOpen={() =>
                      commentsActions.openPopover(docId, {
                        kind: "open_id",
                        id: entry.id,
                      })
                    }
                  />
                </div>
              ))}
        </div>
      )}
    </div>
  );
}

export const commentsTab: PanelTab<"comments"> = {
  id: "comments",
  useTab(docId) {
    const services = useServices();
    const commentsWords = useWords("comments");
    useRetainComments(docId, services);
    return { present: docId !== null, label: commentsWords.tab };
  },
  Tab: CommentsTab,
};
