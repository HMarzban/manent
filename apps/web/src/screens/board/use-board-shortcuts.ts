// Single-key writers' room shortcuts, Mod+P print intercept, and lifecycle effects on the Board screen.
import type { EpisodeEntry } from "@manent/crdt";
import { useWords } from "@manent/ui";
import { useEffect, useLayoutEffect } from "react";
import type { MutableRefObject, RefObject } from "react";
import type { BoardCard, BoardStoryline } from "../../board/model.ts";
import { personTitleName } from "../../demo/demo-bridge.ts";
import { focusHeading } from "../../focus.ts";
import type { PersonServices } from "../../services/ports.ts";
import { usePageTitle } from "../../shell/use-page-title.ts";
import type { AddingCardCell } from "./board-grid.tsx";
import { focusBoardSelector } from "./use-board-viewport.ts";

/** Manages focus-after-create, non-series redirect, document title, and initial `?ep=` scroll on Board. */
export function useBoardLifecycle(args: {
  readonly projectId: string;
  readonly projectTitle: string | null;
  readonly userId: string;
  readonly notSeries: boolean;
  readonly boardLoaded: boolean;
  readonly focusedEpisodeId: string | null;
  readonly cards: readonly BoardCard[];
  readonly viewportRef: RefObject<HTMLElement | null>;
  readonly pendingFocusCardIdRef: MutableRefObject<string | null>;
  readonly scrolledToEpRef: MutableRefObject<string | null>;
  onRedirectHome(): void;
  onJumpEpisode(episodeId: string): void;
}): void {
  const {
    projectId,
    projectTitle,
    userId,
    notSeries,
    boardLoaded,
    focusedEpisodeId,
    cards,
    viewportRef,
    pendingFocusCardIdRef,
    scrolledToEpRef,
    onRedirectHome,
    onJumpEpisode,
  } = args;

  const boardWords = useWords("board");

  useLayoutEffect(() => {
    const targetId = pendingFocusCardIdRef.current;
    if (targetId === null) return;
    const el = viewportRef.current?.querySelector<HTMLElement>(
      `[data-board-card="${CSS.escape(targetId)}"]`,
    );
    if (el) {
      pendingFocusCardIdRef.current = null;
      // Mod+Enter leaves the composer open for the next beat.
      if (viewportRef.current?.querySelector("textarea:focus")) return;
      el.focus();
    }
  }, [cards, viewportRef, pendingFocusCardIdRef]);

  useEffect(() => {
    if (notSeries) onRedirectHome();
  }, [notSeries, onRedirectHome]);

  usePageTitle(
    projectTitle === null ? null : boardWords.title(projectTitle),
    personTitleName(userId),
  );

  useEffect(() => {
    if (projectTitle === null) return;
    focusHeading(document);
  }, [projectId, projectTitle, userId]);

  useEffect(() => {
    if (
      !boardLoaded ||
      focusedEpisodeId === null ||
      scrolledToEpRef.current === focusedEpisodeId
    )
      return;
    scrolledToEpRef.current = focusedEpisodeId;
    const raf = requestAnimationFrame(() => onJumpEpisode(focusedEpisodeId));
    return () => cancelAnimationFrame(raf);
  }, [boardLoaded, focusedEpisodeId, onJumpEpisode, scrolledToEpRef]);
}

const TYPING_SELECTOR =
  'input, textarea, select, [contenteditable="true"], [role="textbox"]';
const OPEN_OVERLAY_SELECTOR =
  '[role="dialog"], [role="menu"], [data-popup-open]';

export function useBoardShortcuts(args: {
  readonly enabled: boolean;
  readonly canEdit: boolean;
  readonly visibleStorylines: readonly BoardStoryline[];
  readonly episodes: readonly EpisodeEntry[];
  readonly visibleCards: readonly BoardCard[];
  readonly selectedCardId: string | null;
  readonly viewportRef: RefObject<HTMLElement | null>;
  readonly messages: PersonServices["messages"];
  onSelectCard(cardId: string): void;
  onStartAddCard(cell: AddingCardCell): void;
  onStartLinkScene(cardId: string): void;
  onDuplicateCard(card: BoardCard): void;
  onToggleFlag(card: BoardCard): void;
  onTogglePeek(cardId: string): void;
  onScrollEpisodes(direction: -1 | 1): void;
  onPrint(): void;
}): void {
  const {
    enabled,
    canEdit,
    visibleStorylines,
    episodes,
    visibleCards,
    selectedCardId,
    viewportRef,
    messages,
    onSelectCard,
    onStartAddCard,
    onStartLinkScene,
    onDuplicateCard,
    onToggleFlag,
    onTogglePeek,
    onScrollEpisodes,
    onPrint,
  } = args;

  const boardWords = useWords("board");

  useEffect(() => {
    if (!enabled) return;
    const isAscii = (k: string): boolean =>
      k.length === 1 && k.charCodeAt(0) >= 0x20 && k.charCodeAt(0) <= 0x7e;
    const onKeyDown = (event: KeyboardEvent): void => {
      const target = event.target instanceof Element ? event.target : null;
      const nonAscii = !isAscii(event.key);
      const matchKey = (ascii: string, code: string): boolean =>
        event.key === ascii || (nonAscii && event.code === code);
      const matchLower = (ascii: string, code: string): boolean =>
        event.key.toLowerCase() === ascii || (nonAscii && event.code === code);

      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey &&
        matchLower("p", "KeyP")
      ) {
        event.preventDefault();
        onPrint();
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (target?.closest(TYPING_SELECTOR) !== null) return;
      if (document.querySelector(OPEN_OVERLAY_SELECTOR) !== null) return;

      if (matchKey("/", "Slash")) {
        event.preventDefault();
        const search = document.querySelector<HTMLInputElement>(
          "[data-board-search]",
        );
        search?.focus();
        search?.select();
        return;
      }
      if (matchKey("[", "BracketLeft")) {
        event.preventDefault();
        onScrollEpisodes(-1);
        return;
      }
      if (matchKey("]", "BracketRight")) {
        event.preventDefault();
        onScrollEpisodes(1);
        return;
      }

      const focusedId =
        document.activeElement?.getAttribute("data-board-card") ??
        selectedCardId;
      const selected =
        focusedId === null
          ? undefined
          : visibleCards.find((c) => c.id === focusedId);

      if (matchLower("n", "KeyN") && canEdit) {
        const storylineId = selected?.storylineId ?? visibleStorylines[0]?.id;
        const episodeId = selected?.episodeId ?? episodes[0]?.id;
        if (storylineId !== undefined && episodeId !== undefined) {
          event.preventDefault();
          onStartAddCard({ storylineId, episodeId });
        }
        return;
      }
      if (matchLower("l", "KeyL") && canEdit && selected !== undefined) {
        const ep = episodes.find((e) => e.id === selected.episodeId);
        if (ep?.docIds.script !== null && ep !== undefined) {
          event.preventDefault();
          onStartLinkScene(selected.id);
        }
        return;
      }
      if (matchLower("d", "KeyD") && canEdit && selected !== undefined) {
        event.preventDefault();
        onDuplicateCard(selected);
        return;
      }
      if (matchLower("f", "KeyF") && canEdit && selected !== undefined) {
        event.preventDefault();
        onToggleFlag(selected);
        return;
      }
      if (
        matchLower("i", "KeyI") &&
        selected !== undefined &&
        selected.link !== null
      ) {
        event.preventDefault();
        onTogglePeek(selected.id);
        return;
      }
      if (matchLower("u", "KeyU")) {
        const unlinked = visibleCards.filter((c) => c.link === null);
        event.preventDefault();
        if (unlinked.length === 0) {
          messages.push({
            id: "board.all_linked",
            text: boardWords.noUnlinkedCards,
            actions: [],
            lifetime: "brief",
            ownWork: false,
          });
          return;
        }
        const currentIdx = unlinked.findIndex((c) => c.id === focusedId);
        const next = unlinked[(currentIdx + 1) % unlinked.length]!;
        onSelectCard(next.id);
        const selector = `[data-board-card="${CSS.escape(next.id)}"]`;
        const el = viewportRef.current?.querySelector<HTMLElement>(selector);
        el?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
        focusBoardSelector(selector, viewportRef.current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    enabled,
    canEdit,
    boardWords,
    visibleStorylines,
    episodes,
    visibleCards,
    selectedCardId,
    viewportRef,
    messages,
    onSelectCard,
    onStartAddCard,
    onStartLinkScene,
    onDuplicateCard,
    onToggleFlag,
    onTogglePeek,
    onScrollEpisodes,
    onPrint,
  ]);
}
