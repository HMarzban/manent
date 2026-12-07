// Plain TypeScript ShowcaseSession controller (zero React hooks) owning runEpoch, AbortController, LIFO teardowns, fences and writer tracking.
import { DEMO_SHOWCASE_CHAPTERS, runShowcaseChapter } from "@manent/demo";
import type { ShowcaseRunHandle, ShowcaseSpeed } from "@manent/demo";
import { SHOWCASE_WORDS, resolveWordDomain } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import { closeBeside } from "../../beside/open-beside.ts";
import {
  readDemoAppearance,
  writeDemoAppearance,
} from "../../boot/demo-appearance.ts";
import type {
  DemoEditFence,
  EditorDemoPort,
} from "../../editor-host/demo-port.ts";
import type { PersonServices } from "../../services/ports.ts";
import { paletteActions } from "../../state/palette.store.ts";
import {
  selectors as showcaseSelectors,
  showcaseActions,
} from "../../state/showcase.store.ts";
import type { ShowcaseOverrideKind } from "./chapter-cleanups.ts";
import type {
  ShowcasePortRuntime,
  TypedBlockState,
} from "./showcase-editor-actions.ts";
import {
  checkHeavyWorkspaceReady,
  prepareChapterEntry,
} from "./showcase-entry.ts";
import type { ShowcaseSessionHost } from "./showcase-entry.ts";
import { createShowcasePorts } from "./showcase-ports.ts";

export { flushDocBeforeSwitch, isHandleFlushed } from "./showcase-entry.ts";

const FEEDBACK_MS = 4_200;
const AUTO_ADVANCE_DWELL_MS = 2_400;
const HEAVY_POLL_MS = 2_500;

function speedLabelOf(
  speed: ShowcaseSpeed,
  words: UiWordTables["showcase"],
): string {
  if (speed === 0.75) return words.controls.speedSlow;
  if (speed === 1.5) return words.controls.speedFast;
  return words.controls.speedNormal;
}

export class ShowcaseSession implements ShowcasePortRuntime {
  activeCaptionKey: string | null = null;
  lastActionIndex = -1;
  lastCaretBlockId: string | null = null;
  lastTypedBlock: TypedBlockState | null = null;
  readonly guards = new Set<string>();
  readonly spawnedWriterDocs = new Set<string>();

  private abort: AbortController | null = null;
  private handle: ShowcaseRunHandle | null = null;
  private useFallback = false;
  private expectedDocId: string | null = null;
  private lastRequestedUserId: string | null = null;
  private readonly pendingFlushDocs = new Set<string>();
  private readonly userOverrides = new Set<ShowcaseOverrideKind>();
  private readonly fences = new Map<
    string,
    { readonly port: EditorDemoPort; readonly fence: DemoEditFence }
  >();
  private readonly cleanups: (() => void | Promise<void>)[] = [];
  private idaCapturer: ((blockId: string | null) => Promise<void>) | null =
    null;
  private feedbackCancel: (() => void) | null = null;
  private autoAdvanceCancel: (() => void) | null = null;

  readonly actions = Object.freeze({
    start: (): void => void this.launchChapter(0),
    goTo: (index: number): void => void this.launchChapter(index),
    next: (): void => {
      const i = showcaseSelectors.get().chapterIndex;
      const last = DEMO_SHOWCASE_CHAPTERS.length - 1;
      void this.launchChapter(i >= last ? 0 : i + 1);
    },
    prev: (): void => {
      const i = showcaseSelectors.get().chapterIndex;
      if (i > 0) void this.launchChapter(i - 1);
    },
    pause: (): void => {
      this.abortOnly("manual_pause");
      this.host.getPointer()?.hide();
      showcaseActions.setPhase("paused_manual");
    },
    resume: (): void => {
      const i = showcaseSelectors.get().chapterIndex;
      const ch = DEMO_SHOWCASE_CHAPTERS[i];
      if (!ch) return;
      const next = this.lastActionIndex + 1;
      const opts =
        next >= ch.actions.length
          ? undefined
          : { startAt: next, skipEntry: true };
      void this.launchChapter(i, opts);
    },
    replay: (): void =>
      void this.launchChapter(showcaseSelectors.get().chapterIndex),
    stop: (): void => showcaseActions.stop(),
    upgradeHeavyBook: (): void => {
      const idx = DEMO_SHOWCASE_CHAPTERS.findIndex(
        (c) => c.id === "showcase-offline-scale",
      );
      if (idx !== -1) void this.launchChapter(idx);
    },
    setSpeed: (speed: ShowcaseSpeed): void => {
      showcaseActions.setSpeed(speed);
      const w = this.showcaseWords();
      this.pushFeedback(w.feedback.speed(speedLabelOf(speed, w)));
    },
    setAutoAdvance: (autoAdvance: boolean): void => {
      showcaseActions.setAutoAdvance(autoAdvance);
      this.pushFeedback(this.showcaseWords().feedback.autoAdvance(autoAdvance));
    },
    noteUserOverride: (kind: ShowcaseOverrideKind): void =>
      void this.userOverrides.add(kind),
    pushFeedback: (text: string): void => this.pushFeedback(text),
    trackWritersDoc: (docId: string): void =>
      void this.spawnedWriterDocs.add(docId),
  });

  constructor(private host: ShowcaseSessionHost) {}
  update(host: ShowcaseSessionHost): void {
    this.host = host;
  }

  private showcaseWords(): UiWordTables["showcase"] {
    const catalog = this.host.environment.i18n?.uiCatalog.get();
    return catalog !== undefined
      ? resolveWordDomain(catalog, "showcase")
      : SHOWCASE_WORDS;
  }

  liveServices = (): PersonServices =>
    this.host.environment.personServices.get() ?? this.host.initialServices;
  getActiveDocId = (): string | null =>
    this.expectedDocId ?? this.host.environment.shellState.get().docId;
  setExpectedDocId = (docId: string | null): void => {
    this.expectedDocId = docId;
  };
  ensureFence = (port: EditorDemoPort): DemoEditFence => {
    const existing = this.fences.get(port.docId);
    if (existing) return existing.fence;
    const fence = port.beginEditFence();
    this.fences.set(port.docId, { port, fence });
    return fence;
  };
  captureOriginalIda = (blockId: string | null): Promise<void> =>
    this.idaCapturer ? this.idaCapturer(blockId) : Promise.resolve();
  pushCleanup = (fn: () => void | Promise<void>): void => {
    this.cleanups.push(fn);
  };

  private clearAutoAdvance(): void {
    this.autoAdvanceCancel?.();
    this.autoAdvanceCancel = null;
  }

  private pushFeedback(text: string): void {
    this.feedbackCancel?.();
    showcaseActions.setFeedback(text);
    this.feedbackCancel = this.host.environment.schedule(() => {
      this.feedbackCancel = null;
      showcaseActions.setFeedback(null);
    }, FEEDBACK_MS);
  }

  private fireStopAllWriters(): void {
    if (this.spawnedWriterDocs.size === 0) return;
    const docs = [...this.spawnedWriterDocs];
    this.spawnedWriterDocs.clear();
    const { api } = this.liveServices();
    const off = {
      count: 0,
      afterBlockId: null,
      placement: "own_scenes",
    } as const;
    for (const docId of docs) {
      void api.writers({ docId, ...off }).catch(() => {});
    }
  }

  private teardownCurrentSync(): void {
    this.clearAutoAdvance();
    this.host.getPointer()?.hide();
    paletteActions.close();
    closeBeside();
    this.host.closePopovers();
    for (const [docId, { port, fence }] of this.fences) {
      if (fence.blocks.size > 0) this.pendingFlushDocs.add(docId);
      try {
        port.revertEditFence(fence);
      } catch {
        // isolate individual fence revert throws
      }
    }
    this.fences.clear();
    this.expectedDocId = this.activeCaptionKey = this.lastCaretBlockId = null;
    this.lastTypedBlock = this.idaCapturer = null;
    for (const fn of this.cleanups.splice(0).toReversed()) {
      try {
        void fn();
      } catch {
        // isolate individual cleanup throws
      }
    }
    const prev = this.handle;
    this.handle = null;
    if (prev) void prev.teardown().catch(() => {});
    this.fireStopAllWriters();
  }

  async launchChapter(
    index: number,
    opts?: { readonly startAt?: number; readonly skipEntry?: boolean },
  ): Promise<void> {
    const lastIdx = DEMO_SHOWCASE_CHAPTERS.length - 1;
    const clamped = Math.max(0, Math.min(lastIdx, index));
    const chapter = DEMO_SHOWCASE_CHAPTERS[clamped]!;
    const skipEntry = opts?.skipEntry ?? false;
    const epoch = showcaseActions.bumpEpoch();
    this.abort?.abort("switch");
    this.abort = new AbortController();
    const { signal } = this.abort;
    const isStale = () =>
      signal.aborted || showcaseSelectors.get().runEpoch !== epoch;

    if (!skipEntry) {
      if (readDemoAppearance(this.host.environment.tabStorage) === null) {
        const current = this.liveServices().settings.get("appearance.theme");
        const resolved =
          current === "light" || current === "dark"
            ? current
            : typeof document !== "undefined" &&
                document.documentElement.getAttribute("data-theme") === "dark"
              ? "dark"
              : "light";
        writeDemoAppearance(this.host.environment.tabStorage, {
          theme: resolved,
        });
      }
      this.teardownCurrentSync();
      this.userOverrides.clear();
      this.lastActionIndex = -1;
      this.useFallback = false;
      showcaseActions.enterChapter(clamped, chapter.initialCaptionKey, epoch);
    } else {
      showcaseActions.setPhase("playing", epoch);
    }

    // Yield one microtask so 10× rapid Prev/Next clicks coalesce onto the last target cleanly.
    await Promise.resolve();
    if (isStale()) return;

    if (!skipEntry) {
      const entered = await prepareChapterEntry({
        chapter,
        epoch,
        signal,
        isStale,
        getHost: () => this.host,
        initialServices: this.liveServices(),
        lastRequestedUserId: this.lastRequestedUserId,
        pendingFlushDocs: this.pendingFlushDocs,
        userOverrides: this.userOverrides,
        onRouteTarget: (userId, docId) => {
          this.lastRequestedUserId = userId;
          this.expectedDocId = docId;
        },
        onCleanup: (fn) => void this.cleanups.push(fn),
        onSetIdaCapturer: (fn) => {
          this.idaCapturer = fn;
        },
      });
      if (!entered || isStale()) return;
      this.useFallback = entered.useFallback;
    }

    const ports = createShowcasePorts({
      chapter,
      epoch,
      environment: this.host.environment,
      runtime: this,
      navigateHref: (href) => this.host.navigateHref(href),
      getServices: this.liveServices,
      getConnection: () => this.host.connection,
      getPointer: () => this.host.getPointer(),
      closePopovers: () => this.host.closePopovers(),
    });
    this.handle = runShowcaseChapter(chapter, ports, {
      epoch,
      signal,
      useFallback: this.useFallback,
      startAt: opts?.startAt ?? 0,
    });
    const result = await this.handle.done;
    if (isStale() || result.status !== "completed") return;

    this.host.getPointer()?.hide();
    showcaseActions.setPhase("ambient", epoch);
    const isLast = clamped >= lastIdx;
    const sr = this.showcaseWords().sr;
    this.host.announcer.announce(isLast ? sr.curtainCall : sr.settled);
    if (showcaseSelectors.get().autoAdvance && !isLast) {
      this.clearAutoAdvance();
      this.autoAdvanceCancel = this.host.environment.schedule(() => {
        this.autoAdvanceCancel = null;
        const { runEpoch, phase, autoAdvance } = showcaseSelectors.get();
        if (runEpoch === epoch && phase === "ambient" && autoAdvance) {
          void this.launchChapter(clamped + 1);
        }
      }, AUTO_ADVANCE_DWELL_MS);
    }
  }

  private abortOnly(reason: string): void {
    this.clearAutoAdvance();
    this.abort?.abort(reason);
  }
  private stopWith(reason: string): void {
    this.abort?.abort(reason);
    this.abort = this.lastRequestedUserId = null;
    this.teardownCurrentSync();
  }
  handleStopFromStore(): void {
    this.stopWith("stop");
  }
  handleTakeover(): void {
    this.abortOnly("user_takeover");
    this.host.getPointer()?.hide();
    showcaseActions.setPhase("paused_user_takeover");
    this.host.announcer.announce(this.showcaseWords().sr.yourTurn);
  }
  handlePageHide(): void {
    this.abort?.abort("pagehide");
    this.fireStopAllWriters();
  }
  dispose(): void {
    this.feedbackCancel?.();
    this.feedbackCancel = null;
    this.stopWith("unmount");
  }

  startHeavyPoll(): () => void {
    let open = true;
    const { schedule } = this.host.environment;
    let cancel: (() => void) | null = null;
    const poll = (): void => {
      void checkHeavyWorkspaceReady(this.liveServices()).then((ready) => {
        if (!open) return;
        if (!ready) {
          cancel = schedule(poll, HEAVY_POLL_MS);
          return;
        }
        showcaseActions.setHeavyFallback(true, true);
        this.host.announcer.announce(this.showcaseWords().sr.heavyReady);
      });
    };
    cancel = schedule(poll, HEAVY_POLL_MS);
    return () => {
      open = false;
      cancel?.();
    };
  }
}
