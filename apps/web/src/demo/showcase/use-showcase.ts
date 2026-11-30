// Thin React wrapper mounting ShowcaseSession, subscribing to low-frequency ShowcaseState, and wiring takeover/lifecycle effects.
import { DEMO_SHOWCASE_CHAPTERS } from "@manent/demo";
import type { ShowcaseChapter, ShowcaseSpeed } from "@manent/demo";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { useEnvironment, useServices } from "../../services/context.tsx";
import type { TabPerson } from "../../session.ts";
import { useAnnouncer } from "../../shell/announcer-region.tsx";
import {
  showcaseActions,
  useShowcasePendingLaunch,
  useShowcaseState,
} from "../../state/showcase.store.ts";
import type { ShowcaseState } from "../../state/showcase.store.ts";
import type { ConnectionControl } from "../connection-transport.ts";
import type { DemoControl } from "../use-demo.ts";
import type { ShowcaseOverrideKind } from "./chapter-cleanups.ts";
import type { ShowcasePointerHandle } from "./pointer-overlay.tsx";
import { ShowcaseSession } from "./showcase-session.ts";
import { installTakeoverGuard } from "./takeover-guard.ts";

export type { ShowcaseOverrideKind } from "./chapter-cleanups.ts";

export interface ShowcaseController {
  readonly state: ShowcaseState;
  readonly chapter: ShowcaseChapter;
  readonly totalChapters: number;
  start(): void;
  goTo(index: number): void;
  next(): void;
  prev(): void;
  pause(): void;
  resume(): void;
  replay(): void;
  stop(): void;
  upgradeHeavyBook(): void;
  setSpeed(speed: ShowcaseSpeed): void;
  setAutoAdvance(autoAdvance: boolean): void;
  noteUserOverride(kind: ShowcaseOverrideKind): void;
  pushFeedback(text: string): void;
  trackWritersDoc(docId: string): void;
}

export function useShowcase(options: {
  readonly person: TabPerson;
  readonly control: DemoControl | null;
  readonly connection: ConnectionControl | null;
  readonly pointerRef: RefObject<ShowcasePointerHandle | null>;
  readonly closePopovers: () => void;
}): ShowcaseController {
  const { control, connection, pointerRef, closePopovers } = options;
  const environment = useEnvironment();
  const initialServices = useServices();
  const router = useRouter();
  const queryClient = useQueryClient();
  const announcer = useAnnouncer();
  const state = useShowcaseState();
  const pendingLaunch = useShowcasePendingLaunch();

  const host = {
    environment,
    queryClient,
    announcer,
    initialServices,
    connection,
    control,
    navigateHref: async (href: string) => {
      await router.navigate({ href });
    },
    getPointer: () => pointerRef.current,
    closePopovers,
  };

  const sessionRef = useRef<ShowcaseSession | null>(null);
  if (sessionRef.current === null) {
    sessionRef.current = new ShowcaseSession(host);
  } else {
    sessionRef.current.update(host);
  }
  const session = sessionRef.current;

  useEffect(
    () =>
      showcaseActions.registerStopHandler(() => session.handleStopFromStore()),
    [session],
  );

  useEffect(() => {
    const onPageHide = (): void => session.handlePageHide();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      session.dispose();
    };
  }, [session]);

  useEffect(() => {
    if (state.phase !== "playing" && state.phase !== "ambient") {
      return undefined;
    }
    return installTakeoverGuard({ onTakeover: () => session.handleTakeover() });
  }, [session, state.phase]);

  useEffect(() => {
    if (pendingLaunch === null) return;
    const target = showcaseActions.consumePendingLaunch();
    if (target !== null) session.actions.goTo(target);
  }, [pendingLaunch, session]);

  useEffect(() => {
    if (!state.heavyFallbackActive || state.heavyReady) return undefined;
    return session.startHeavyPoll();
  }, [session, state.heavyFallbackActive, state.heavyReady]);

  const chapter =
    DEMO_SHOWCASE_CHAPTERS[state.chapterIndex] ?? DEMO_SHOWCASE_CHAPTERS[0]!;

  return {
    state,
    chapter,
    totalChapters: DEMO_SHOWCASE_CHAPTERS.length,
    ...session.actions,
  };
}
