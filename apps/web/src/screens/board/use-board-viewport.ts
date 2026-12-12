// Board viewport scroll/overflow observation, smooth episode jumping, and pure card filtering.
import type { EpisodeEntry } from "@manent/crdt";
import { normalizeSearchText } from "@manent/i18n";
import { isRtlElement } from "@manent/ui";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { RefObject } from "react";
import type { EpisodeScenesState } from "../../board/episode-scenes.ts";
import { resolveStorylineLanes } from "../../board/model.ts";
import type { BoardCard, BoardStoryline } from "../../board/model.ts";
import type { BoardDensity } from "./board-view.ts";
import { computeNextEpisodeScrollLeft, useBoardPan } from "./board-pan.tsx";

export interface BoardViewportState {
  readonly scrolledX: boolean;
  readonly scrolledY: boolean;
  readonly overflowEnd: boolean;
  readonly hasHorizontalOverflow: boolean;
  readonly visibleEpisodeIds: ReadonlySet<string>;
}

const scrollBehavior = (): ScrollBehavior =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";

const stickyRailWidth = (viewport: HTMLElement): number => {
  const rail = viewport.querySelector<HTMLElement>(".mn-board-corner");
  if (rail === null) return 0;
  const pos =
    typeof getComputedStyle === "function"
      ? getComputedStyle(rail).position
      : "";
  return pos === "" || pos === "sticky" ? rail.offsetWidth : 0;
};

const inlineStartOffset = (
  viewport: HTMLElement,
  col: HTMLElement,
  rtl: boolean,
): number =>
  rtl
    ? viewport.scrollWidth - (col.offsetLeft + col.offsetWidth)
    : col.offsetLeft;

/** Filters season cards by search text (card body, storyline title, linked scene), storyline set, and unlinked toggle. */
export function filterBoardCards(params: {
  readonly seasonCards: readonly BoardCard[];
  readonly episodes: readonly EpisodeEntry[];
  readonly storylines: readonly BoardStoryline[];
  readonly scenesByScript: ReadonlyMap<string, EpisodeScenesState>;
  readonly query: string;
  readonly selectedStorylineIds: ReadonlySet<string>;
  readonly unlinkedOnly: boolean;
  readonly flaggedOnly?: boolean;
}): readonly BoardCard[] {
  const {
    seasonCards,
    episodes,
    storylines,
    scenesByScript,
    query,
    selectedStorylineIds,
    unlinkedOnly,
    flaggedOnly = false,
  } = params;
  const trimmed = normalizeSearchText(query);
  if (
    trimmed === "" &&
    selectedStorylineIds.size === 0 &&
    !unlinkedOnly &&
    !flaggedOnly
  ) {
    return seasonCards;
  }
  const epById = new Map(episodes.map((e) => [e.id, e]));
  const slById = new Map(storylines.map((s) => [s.id, s]));
  return seasonCards.filter((card) => {
    if (
      selectedStorylineIds.size > 0 &&
      !selectedStorylineIds.has(card.storylineId)
    )
      return false;
    if (unlinkedOnly && card.link !== null) return false;
    if (flaggedOnly && card.flagged !== true) return false;
    if (trimmed === "") return true;
    if (normalizeSearchText(card.text).includes(trimmed)) return true;
    const storyline = slById.get(card.storylineId);
    if (
      storyline !== undefined &&
      normalizeSearchText(storyline.title).includes(trimmed)
    )
      return true;
    const ep = epById.get(card.episodeId);
    const state =
      ep?.docIds.script != null && card.link !== null
        ? scenesByScript.get(ep.docIds.script)
        : undefined;
    const scene =
      state?.status === "ready"
        ? state.scenes.find((s) => s.blockId === card.link?.blockId)
        : undefined;
    return (
      scene !== undefined &&
      (normalizeSearchText(scene.heading).includes(trimmed) ||
        normalizeSearchText(scene.number).includes(trimmed))
    );
  });
}

/** Tracks Board scroll shadows, horizontal overflow fade, visible episode pills, and smooth episode jumping. */
export function useBoardViewport(
  viewportRef: RefObject<HTMLElement | null>,
  deps: {
    readonly episodeCount: number;
    readonly storylineCount: number;
    readonly density: BoardDensity;
  },
): {
  readonly scrollState: BoardViewportState;
  bindViewport(node: HTMLElement | null): void;
  jumpToEpisode(episodeId: string): void;
  scrollByEpisodes(direction: -1 | 1): void;
} {
  const [viewport, setViewport] = useState<HTMLElement | null>(null);
  const bindViewport = useCallback(
    (node: HTMLElement | null) => {
      viewportRef.current = node;
      setViewport(node);
    },
    [viewportRef],
  );
  useBoardPan(viewport);
  const [scrollState, setScrollState] = useState<BoardViewportState>(() => ({
    scrolledX: false,
    scrolledY: false,
    overflowEnd: false,
    hasHorizontalOverflow: false,
    visibleEpisodeIds: new Set(),
  }));

  const jumpToEpisode = useCallback(
    (episodeId: string): void => {
      const node = viewportRef.current;
      if (node === null) return;
      const col = node.querySelector<HTMLElement>(
        `[data-episode-col="${CSS.escape(episodeId)}"]`,
      );
      if (col === null) return;
      const rtl = isRtlElement(node);
      const target = Math.max(
        0,
        inlineStartOffset(node, col, rtl) - stickyRailWidth(node),
      );
      node.scrollTo({
        left: rtl ? -target : target,
        behavior: scrollBehavior(),
      });
    },
    [viewportRef],
  );

  const scrollByEpisodes = useCallback(
    (direction: -1 | 1): void => {
      const node = viewportRef.current;
      if (node === null) return;
      const rtl = isRtlElement(node);
      const cols = node.querySelectorAll<HTMLElement>("[data-episode-col]");
      const next = computeNextEpisodeScrollLeft({
        scrollLeft: Math.abs(node.scrollLeft),
        clientWidth: node.clientWidth,
        scrollWidth: node.scrollWidth,
        railWidth: stickyRailWidth(node),
        columnLefts: [...cols].map((col) => inlineStartOffset(node, col, rtl)),
        direction,
      });
      node.scrollTo({
        left: rtl ? -next : next,
        behavior: scrollBehavior(),
      });
    },
    [viewportRef],
  );

  const measureViewport = useCallback((): void => {
    if (viewport === null) return;
    const scrolledX = Math.abs(viewport.scrollLeft) > 2;
    const scrolledY = viewport.scrollTop > 2;
    const maxScrollX = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const hasHorizontalOverflow = maxScrollX > 4;
    const overflowEnd =
      hasHorizontalOverflow && Math.abs(viewport.scrollLeft) < maxScrollX - 4;
    const rtl = isRtlElement(viewport);
    const railW = stickyRailWidth(viewport);
    const vpRect = viewport.getBoundingClientRect();
    const startBound = rtl ? vpRect.left : vpRect.left + railW;
    const endBound = rtl ? vpRect.right - railW : vpRect.right;
    const visible = new Set<string>();
    const cols = viewport.querySelectorAll<HTMLElement>("[data-episode-col]");
    for (const col of cols) {
      const id = col.getAttribute("data-episode-col");
      if (id === null) continue;
      const rect = col.getBoundingClientRect();
      if (rect.right > startBound + 16 && rect.left < endBound - 16) {
        visible.add(id);
      }
    }
    setScrollState((prev) => {
      const sameVisible =
        prev.visibleEpisodeIds.size === visible.size &&
        [...visible].every((id) => prev.visibleEpisodeIds.has(id));
      if (
        prev.scrolledX === scrolledX &&
        prev.scrolledY === scrolledY &&
        prev.overflowEnd === overflowEnd &&
        prev.hasHorizontalOverflow === hasHorizontalOverflow &&
        sameVisible
      ) {
        return prev;
      }
      return {
        scrolledX,
        scrolledY,
        overflowEnd,
        hasHorizontalOverflow,
        visibleEpisodeIds: visible,
      };
    });
  }, [viewport]);

  useEffect(() => {
    if (viewport === null) return;
    measureViewport();
    viewport.addEventListener("scroll", measureViewport, { passive: true });
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measureViewport);
      observer.observe(viewport);
    }
    return () => {
      viewport.removeEventListener("scroll", measureViewport);
      observer?.disconnect();
    };
  }, [
    viewport,
    measureViewport,
    deps.episodeCount,
    deps.storylineCount,
    deps.density,
  ]);

  return { scrollState, jumpToEpisode, scrollByEpisodes, bindViewport };
}

/** Manages Board filter state, derived storyline lanes, counts, and filtered storylines/cards. */
export function useBoardFilters(args: {
  readonly episodes: readonly EpisodeEntry[];
  readonly storylines: readonly BoardStoryline[];
  readonly cards: readonly BoardCard[];
  readonly scenesByScript: ReadonlyMap<string, EpisodeScenesState>;
}) {
  const { episodes, storylines, cards, scenesByScript } = args;
  const [query, setQuery] = useState("");
  const [selectedStorylineIds, setSelectedStorylineIds] = useState<
    ReadonlySet<string>
  >(() => new Set());
  const [unlinkedOnly, setUnlinkedOnly] = useState(false);
  const [flaggedOnly, setFlaggedOnly] = useState(false);

  const episodeIds = useMemo(
    () => new Set(episodes.map((e) => e.id)),
    [episodes],
  );
  const seasonCards = useMemo(
    () => cards.filter((c) => episodeIds.has(c.episodeId)),
    [cards, episodeIds],
  );
  const laneByStoryline = useMemo(
    () => resolveStorylineLanes(storylines),
    [storylines],
  );
  const cardCountByStoryline = useMemo(() => {
    const counts = new Map<string, number>();
    for (const card of seasonCards) {
      counts.set(card.storylineId, (counts.get(card.storylineId) ?? 0) + 1);
    }
    return counts;
  }, [seasonCards]);
  const unlinkedCount = useMemo(
    () => seasonCards.filter((c) => c.link === null).length,
    [seasonCards],
  );
  const flaggedCount = useMemo(
    () => seasonCards.filter((c) => c.flagged === true).length,
    [seasonCards],
  );
  const hasActiveFilter =
    query.trim() !== "" ||
    selectedStorylineIds.size > 0 ||
    unlinkedOnly ||
    flaggedOnly;
  const visibleStorylines = useMemo(
    () =>
      selectedStorylineIds.size === 0
        ? storylines
        : storylines.filter((s) => selectedStorylineIds.has(s.id)),
    [storylines, selectedStorylineIds],
  );
  const visibleCards = useMemo(
    () =>
      filterBoardCards({
        seasonCards,
        episodes,
        storylines,
        scenesByScript,
        query,
        selectedStorylineIds,
        unlinkedOnly,
        flaggedOnly,
      }),
    [
      seasonCards,
      episodes,
      storylines,
      scenesByScript,
      query,
      selectedStorylineIds,
      unlinkedOnly,
      flaggedOnly,
    ],
  );

  const toggleStoryline = useCallback((id: string) => {
    setSelectedStorylineIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);
  const clearStorylines = useCallback(
    () => setSelectedStorylineIds(new Set()),
    [],
  );
  const toggleUnlinked = useCallback(() => setUnlinkedOnly((v) => !v), []);
  const toggleFlagged = useCallback(() => setFlaggedOnly((v) => !v), []);
  const clearFilters = useCallback(() => {
    setQuery("");
    setSelectedStorylineIds(new Set());
    setUnlinkedOnly(false);
    setFlaggedOnly(false);
  }, []);

  return {
    query,
    selectedStorylineIds,
    unlinkedOnly,
    flaggedOnly,
    hasActiveFilter,
    seasonCards,
    visibleStorylines,
    visibleCards,
    laneByStoryline,
    cardCountByStoryline,
    unlinkedCount,
    flaggedCount,
    setQuery,
    toggleStoryline,
    clearStorylines,
    toggleUnlinked,
    toggleFlagged,
    clearFilters,
  };
}

/** Restores focus on the next frame to `selector` inside `root` (or `document` when omitted). */
export function focusBoardSelector(
  selector: string,
  root: ParentNode | null = document,
): void {
  requestAnimationFrame(() =>
    root?.querySelector<HTMLElement>(selector)?.focus(),
  );
}

/** Resolves the route href for opening a card's linked scene, episode script, or episode outline; null if none exists. */
export function boardCardHref(
  card: BoardCard,
  ep: EpisodeEntry,
): string | null {
  if (ep.docIds.script !== null) {
    const at =
      card.link === null ? "" : `?at=${encodeURIComponent(card.link.blockId)}`;
    return `/s/${ep.docIds.script}${at}`;
  }
  return ep.docIds.outline !== null ? `/s/${ep.docIds.outline}` : null;
}
