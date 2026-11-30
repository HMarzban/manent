// Low-frequency Zustand store for the unified Live Demo Showcase rail.
// Never written per keystroke or per pointer animation frame (ADR 0031).

import { useSyncExternalStore } from "react";
import { createStore } from "zustand";
import { guardWrite } from "./guard.ts";

export type ShowcaseMode = "idle" | "active";

export type ShowcasePhase =
  | "idle"
  | "entering"
  | "playing"
  | "ambient"
  | "paused_manual"
  | "paused_user_takeover";

export type ShowcaseSpeed = 0.75 | 1 | 1.5;

export interface ShowcaseState {
  readonly mode: ShowcaseMode;
  readonly chapterIndex: number;
  readonly visitedMask: number;
  readonly phase: ShowcasePhase;
  readonly speed: ShowcaseSpeed;
  readonly autoAdvance: boolean;
  readonly captionKey: string | null;
  readonly feedbackText: string | null;
  readonly heavyFallbackActive: boolean;
  readonly heavyReady: boolean;
  readonly runEpoch: number;
  readonly pendingLaunchChapter: number | null;
}

const INITIAL: ShowcaseState = Object.freeze({
  mode: "idle",
  chapterIndex: 0,
  visitedMask: 0,
  phase: "idle",
  speed: 1,
  autoAdvance: false,
  captionKey: null,
  feedbackText: null,
  heavyFallbackActive: false,
  heavyReady: false,
  runEpoch: 0,
  pendingLaunchChapter: null,
});

const store = createStore<ShowcaseState>()(() => INITIAL);
const stopHandlers = new Set<() => void>();

const readState = (): ShowcaseState => store.getState();
const readActive = (): boolean => store.getState().mode === "active";
const readPendingLaunch = (): number | null =>
  store.getState().pendingLaunchChapter;

/** Full low-frequency showcase rail state. */
export function useShowcaseState(): ShowcaseState {
  return useSyncExternalStore(store.subscribe, readState, readState);
}

/** True only while a live showcase chapter is active (narrow primitive selector for RootLayout and TourFloatingBar). */
export function useShowcaseActive(): boolean {
  return useSyncExternalStore(store.subscribe, readActive, readActive);
}

/** Queued chapter index requested before ShellControls mounted (for example from ChooseScreen). */
export function useShowcasePendingLaunch(): number | null {
  return useSyncExternalStore(
    store.subscribe,
    readPendingLaunch,
    readPendingLaunch,
  );
}

/** Synchronous selectors for non-React showcase runtime code. */
export const selectors: {
  get(): ShowcaseState;
  isActive(): boolean;
} = Object.freeze({
  get: readState,
  isActive: readActive,
});

function bitFor(index: number): number {
  if (!Number.isInteger(index) || index < 0 || index > 30) return 0;
  return 1 << index;
}

export const showcaseActions: {
  bumpEpoch(): number;
  enterChapter(index: number, captionKey: string | null, epoch: number): void;
  setPhase(phase: ShowcasePhase, epoch?: number): void;
  setCaptionKey(captionKey: string | null, epoch?: number): void;
  setFeedback(feedbackText: string | null): void;
  setSpeed(speed: ShowcaseSpeed): void;
  setAutoAdvance(autoAdvance: boolean): void;
  setHeavyFallback(active: boolean, ready?: boolean): void;
  requestLaunch(chapterIndex: number): void;
  consumePendingLaunch(): number | null;
  registerStopHandler(handler: () => void): () => void;
  stop(): void;
  reset(): void;
} = Object.freeze({
  bumpEpoch(): number {
    const next = store.getState().runEpoch + 1;
    store.setState((prev) => ({ ...prev, runEpoch: next }));
    return next;
  },
  enterChapter(index: number, captionKey: string | null, epoch: number) {
    guardWrite("showcase");
    store.setState((prev) => {
      if (epoch < prev.runEpoch) return prev;
      return {
        ...prev,
        mode: "active",
        chapterIndex: index,
        visitedMask: prev.visitedMask | bitFor(index),
        phase: "entering",
        captionKey,
        feedbackText: null,
        heavyFallbackActive: false,
        heavyReady: false,
        runEpoch: epoch,
        pendingLaunchChapter: null,
      };
    });
  },
  setPhase(phase: ShowcasePhase, epoch?: number) {
    guardWrite("showcase");
    store.setState((prev) => {
      if (epoch !== undefined && epoch !== prev.runEpoch) return prev;
      if (prev.phase === phase) return prev;
      return { ...prev, phase };
    });
  },
  setCaptionKey(captionKey: string | null, epoch?: number) {
    guardWrite("showcase");
    store.setState((prev) => {
      if (epoch !== undefined && epoch !== prev.runEpoch) return prev;
      if (prev.captionKey === captionKey) return prev;
      return { ...prev, captionKey };
    });
  },
  setFeedback(feedbackText: string | null) {
    guardWrite("showcase");
    store.setState((prev) =>
      prev.feedbackText === feedbackText ? prev : { ...prev, feedbackText },
    );
  },
  setSpeed(speed: ShowcaseSpeed) {
    guardWrite("showcase");
    store.setState((prev) =>
      prev.speed === speed ? prev : { ...prev, speed },
    );
  },
  setAutoAdvance(autoAdvance: boolean) {
    guardWrite("showcase");
    store.setState((prev) =>
      prev.autoAdvance === autoAdvance ? prev : { ...prev, autoAdvance },
    );
  },
  setHeavyFallback(active: boolean, ready = false) {
    guardWrite("showcase");
    store.setState((prev) =>
      prev.heavyFallbackActive === active && prev.heavyReady === ready
        ? prev
        : { ...prev, heavyFallbackActive: active, heavyReady: ready },
    );
  },
  requestLaunch(chapterIndex: number) {
    store.setState((prev) => ({
      ...prev,
      pendingLaunchChapter: chapterIndex,
    }));
  },
  consumePendingLaunch(): number | null {
    const pending = store.getState().pendingLaunchChapter;
    if (pending === null) return null;
    store.setState((prev) => ({ ...prev, pendingLaunchChapter: null }));
    return pending;
  },
  registerStopHandler(handler: () => void): () => void {
    stopHandlers.add(handler);
    return () => {
      stopHandlers.delete(handler);
    };
  },
  stop() {
    for (const handler of stopHandlers) {
      try {
        handler();
      } catch {
        // stop handler best-effort during teardown
      }
    }
    store.setState((prev) => ({
      ...prev,
      mode: "idle",
      phase: "idle",
      captionKey: null,
      feedbackText: null,
      heavyFallbackActive: false,
      heavyReady: false,
      runEpoch: prev.runEpoch + 1,
      pendingLaunchChapter: null,
    }));
  },
  reset() {
    store.setState(INITIAL);
  },
});
