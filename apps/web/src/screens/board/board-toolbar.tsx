// Compact Board filter, episode quick-jump, and density toolbar mounted above the Board stage.
import type { EpisodeEntry } from "@manent/crdt";
import {
  Button,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Segmented,
  useI18n,
  useWords,
} from "@manent/ui";
import {
  ChevronDownIcon,
  FlagIcon,
  LayersIcon,
  Rows3Icon,
  Rows4Icon,
  SearchIcon,
  StretchHorizontalIcon,
  Unlink2Icon,
  XIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { BoardStoryline, StorylineTone } from "../../board/model.ts";
import { BoardEpisodeJumpControls } from "./board-pan.tsx";
import type { BoardDensity } from "./board-view.ts";

export interface BoardToolbarProps {
  readonly query: string;
  readonly storylines: readonly BoardStoryline[];
  readonly laneByStoryline: ReadonlyMap<string, StorylineTone>;
  readonly cardCountByStoryline: ReadonlyMap<string, number>;
  readonly selectedStorylineIds: ReadonlySet<string>;
  readonly unlinkedOnly: boolean;
  readonly unlinkedCount: number;
  readonly flaggedOnly?: boolean;
  readonly flaggedCount?: number;
  readonly episodes: readonly EpisodeEntry[];
  readonly visibleEpisodeIds: ReadonlySet<string>;
  readonly canScrollStart?: boolean;
  readonly canScrollEnd?: boolean;
  readonly hasHorizontalOverflow?: boolean;
  readonly density: BoardDensity;
  readonly filteredCardCount: number;
  readonly totalCardCount: number;
  readonly hasActiveFilter: boolean;
  onQueryChange(next: string): void;
  onToggleStoryline(storylineId: string): void;
  onClearStorylines(): void;
  onToggleUnlinked(): void;
  onToggleFlagged?(): void;
  onClearFilters(): void;
  onJumpEpisode(episodeId: string): void;
  onScrollEpisodes?(direction: -1 | 1): void;
  onDensityChange(density: BoardDensity): void;
}

function FilterToggle(props: {
  readonly pressed: boolean;
  readonly ariaLabel: string;
  readonly label: string;
  readonly count: number;
  readonly formattedCount: string;
  readonly icon: ReactNode;
  readonly onClick: () => void;
}): ReactNode {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-pressed={props.pressed}
      aria-label={props.ariaLabel}
      onClick={props.onClick}
      className="cursor-pointer gap-1.5 text-ui"
    >
      {props.icon}
      <span>{props.label}</span>
      {props.count > 0 ? (
        <span className="text-micro text-fg-muted tabular-nums">
          {props.formattedCount}
        </span>
      ) : null}
    </Button>
  );
}

export function BoardToolbar(props: BoardToolbarProps): ReactNode {
  const boardWords = useWords("board");
  const { formatters } = useI18n();
  const flaggedOnly = props.flaggedOnly ?? false;
  const flaggedCount = props.flaggedCount ?? 0;
  const selectedCount = props.selectedStorylineIds.size;
  const singleSelected =
    selectedCount === 1
      ? props.storylines.find((s) => props.selectedStorylineIds.has(s.id))
      : undefined;
  const storylineFilterLabel =
    selectedCount === 0
      ? boardWords.allStorylines
      : singleSelected !== undefined
        ? singleSelected.title
        : boardWords.storylinesSelected(selectedCount);

  return (
    <div className="@container shrink-0 border-b border-line bg-chrome print:hidden">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 px-3 py-1.5 text-ui">
        <div className="relative w-44 max-w-full shrink-0 @sm:w-52">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 start-2.5 size-3.5 -translate-y-1/2 text-fg-muted"
          />
          <Input
            type="search"
            dir="auto"
            data-board-search=""
            value={props.query}
            aria-label={boardWords.filterLabel}
            placeholder={boardWords.filterPlaceholder}
            onChange={(event) => props.onQueryChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && props.query !== "") {
                event.preventDefault();
                event.stopPropagation();
                props.onQueryChange("");
              }
            }}
            className="h-control-sm ps-7 pe-7 text-ui"
          />
          {props.query !== "" ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={boardWords.clearFilters}
              onClick={() => props.onQueryChange("")}
              className="absolute top-1/2 end-0.5 -translate-y-1/2 text-fg-muted hover:text-fg"
            >
              <XIcon aria-hidden="true" className="size-3.5" />
            </Button>
          ) : null}
        </div>

        {props.storylines.length > 1 ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-demo-target="board-storylines"
                  aria-pressed={selectedCount > 0 ? true : undefined}
                  className="max-w-44 cursor-pointer gap-1.5 text-ui"
                />
              }
            >
              {singleSelected !== undefined ? (
                <span
                  aria-hidden="true"
                  data-lane={props.laneByStoryline.get(singleSelected.id)}
                  className="mn-board-lane-dot"
                />
              ) : (
                <LayersIcon aria-hidden="true" className="size-icon shrink-0" />
              )}
              <span className="truncate">
                <bdi>{storylineFilterLabel}</bdi>
              </span>
              <ChevronDownIcon
                aria-hidden="true"
                className="size-3.5 shrink-0 text-fg-muted"
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {props.storylines.map((storyline) => {
                const count = props.cardCountByStoryline.get(storyline.id) ?? 0;
                return (
                  <DropdownMenuCheckboxItem
                    key={storyline.id}
                    data-demo-target={
                      storyline.id === "c" ? "board-filter-c" : undefined
                    }
                    checked={props.selectedStorylineIds.has(storyline.id)}
                    onCheckedChange={() =>
                      props.onToggleStoryline(storyline.id)
                    }
                  >
                    <span
                      aria-hidden="true"
                      data-lane={props.laneByStoryline.get(storyline.id)}
                      className="mn-board-lane-dot"
                    />
                    <span className="flex-1 truncate">
                      <bdi>{storyline.title}</bdi>
                    </span>
                    <span className="text-micro text-fg-muted tabular-nums">
                      {formatters.formatCount(count)}
                    </span>
                  </DropdownMenuCheckboxItem>
                );
              })}
              {selectedCount > 0 ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={props.onClearStorylines}>
                    <span>{boardWords.showAllStorylines}</span>
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}

        <FilterToggle
          pressed={props.unlinkedOnly}
          ariaLabel={boardWords.unlinkedOnlyLabel}
          label={boardWords.unlinkedOnly}
          count={props.unlinkedCount}
          formattedCount={formatters.formatCount(props.unlinkedCount)}
          icon={
            <Unlink2Icon aria-hidden="true" className="size-icon shrink-0" />
          }
          onClick={props.onToggleUnlinked}
        />

        {props.onToggleFlagged !== undefined &&
        (flaggedCount > 0 || flaggedOnly) ? (
          <FilterToggle
            pressed={flaggedOnly}
            ariaLabel={boardWords.flaggedOnlyLabel}
            label={boardWords.flaggedOnly}
            count={flaggedCount}
            formattedCount={formatters.formatCount(flaggedCount)}
            icon={
              <FlagIcon
                aria-hidden="true"
                className="size-icon shrink-0 text-attention"
              />
            }
            onClick={props.onToggleFlagged}
          />
        ) : null}

        {props.hasActiveFilter ? (
          <div className="flex items-center gap-1.5">
            <span
              aria-live="polite"
              className="text-meta text-fg-muted tabular-nums"
            >
              {boardWords.filterCount(
                props.filteredCardCount,
                props.totalCardCount,
              )}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={props.onClearFilters}
              className="cursor-pointer text-meta text-fg-muted hover:text-fg"
            >
              {boardWords.clearFilters}
            </Button>
          </div>
        ) : null}

        <div className="ms-auto flex flex-wrap items-center gap-2">
          <BoardEpisodeJumpControls
            episodes={props.episodes}
            visibleEpisodeIds={props.visibleEpisodeIds}
            canScrollStart={props.canScrollStart}
            canScrollEnd={props.canScrollEnd}
            hasHorizontalOverflow={props.hasHorizontalOverflow}
            onJumpEpisode={props.onJumpEpisode}
            onScrollEpisodes={props.onScrollEpisodes}
          />

          <Segmented
            label={boardWords.densityLabel}
            value={props.density}
            options={[
              {
                value: "fit",
                label: boardWords.densityFit,
                icon: (
                  <StretchHorizontalIcon
                    aria-hidden="true"
                    className="size-3.5"
                  />
                ),
              },
              {
                value: "comfortable",
                label: boardWords.densityComfortable,
                icon: <Rows3Icon aria-hidden="true" className="size-3.5" />,
              },
              {
                value: "compact",
                label: boardWords.densityCompact,
                icon: <Rows4Icon aria-hidden="true" className="size-3.5" />,
              },
            ]}
            onChange={(next) => {
              if (
                next === "comfortable" ||
                next === "compact" ||
                next === "fit"
              )
                props.onDensityChange(next);
            }}
          />
        </div>
      </div>
    </div>
  );
}
