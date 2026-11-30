// Plain, JSON-serialisable choreography DSL types and port contracts for the 11-chapter live Demo Tour.
import type { WriterPlacement, WritersRequest } from "@manent/sync-protocol";
import type { DemoUserId } from "../people.ts";
import type { SeedWorkspaceId } from "../seed/catalogue.ts";

export const SHOWCASE_ACTS = ["craft", "formats", "scale"] as const;

export type ShowcaseActId = (typeof SHOWCASE_ACTS)[number];

export type ShowcaseLens =
  | "screenplay"
  | "library"
  | "writers_room"
  | "board"
  | "production"
  | "history"
  | "book"
  | "broadcast"
  | "game"
  | "resilience"
  | "studio";

export type ShowcaseSpeed = 0.75 | 1 | 1.5;

export type ShowcasePhase =
  | "idle"
  | "entering"
  | "playing"
  | "ambient"
  | "paused_manual"
  | "paused_user_takeover";

export type ShowcaseKey =
  "Enter" | "Tab" | "Shift+Tab" | "Escape" | "Backspace";

export interface EditorBlockMatch {
  readonly blockType?: string;
  readonly includes: string;
  readonly sceneNumber?: number;
  readonly afterCharacter?: string;
  readonly visible?: boolean;
}

export type ActionTarget =
  | { readonly kind: "tour"; readonly id: string; readonly sub?: string }
  | { readonly kind: "demoTarget"; readonly id: string }
  | {
      readonly kind: "editorBlock";
      readonly match: EditorBlockMatch;
      readonly edge?: "start" | "end" | "afterMatch";
    }
  | {
      readonly kind: "editorText";
      readonly blockIncludes: string;
      readonly substring: string;
    }
  | { readonly kind: "boardCard"; readonly cardId: string }
  | {
      readonly kind: "boardCellAdd";
      readonly storylineId: string;
      readonly episodeId: string;
    }
  | {
      readonly kind: "rundownCell";
      readonly rowMatch: string;
      readonly col: "dur" | "prompter" | "segment" | "story";
    }
  | { readonly kind: "inkChoice"; readonly index: number }
  | { readonly kind: "gameChoice"; readonly index: number }
  | { readonly kind: "autocomplete"; readonly label: string };

export interface ShowcaseConfigPatch {
  readonly connection?: "online" | "slow" | "offline";
  readonly theme?: "light" | "dark";
  readonly palette?: string;
  readonly engineVersion?: 2 | 3;
  readonly paper?: string;
  readonly scrollToPage?: number;
  /** Used instead of `scrollToPage` when the chapter entered via `fallbackEntry`. */
  readonly fallbackScrollToPage?: number;
}

export type ShowcaseAction =
  | {
      readonly op: "moveTo";
      readonly target: ActionTarget;
      readonly durationMs?: number;
    }
  | {
      readonly op: "click";
      readonly target: ActionTarget;
      readonly settleMs?: number;
      readonly idempotentGuard?: string;
    }
  | {
      readonly op: "toggle";
      readonly target: ActionTarget;
      readonly want: boolean;
    }
  | {
      readonly op: "type";
      readonly target: ActionTarget;
      readonly text: string;
      /** Used instead of `text` when the chapter entered via `fallbackEntry`. */
      readonly fallbackText?: string;
      readonly newBlock?: string;
      readonly cadence?: "human" | "fast";
      readonly typo?: { readonly at: number; readonly wrong: string };
      readonly replace?: boolean;
      readonly submit?: boolean;
      readonly idempotentGuard?: string;
    }
  | {
      readonly op: "pressKey";
      readonly key: ShowcaseKey;
      readonly target?: ActionTarget;
    }
  | {
      readonly op: "select";
      readonly target: Extract<ActionTarget, { kind: "editorText" }>;
    }
  | {
      readonly op: "runCommand";
      readonly id: string;
      readonly fromTarget?: ActionTarget;
    }
  | {
      readonly op: "navigate";
      readonly path: string;
      readonly teardownBeside?: boolean;
    }
  | {
      readonly op: "writers";
      readonly count: WritersRequest["count"];
      readonly placement: WriterPlacement;
    }
  | {
      readonly op: "moveProjectToFolder";
      readonly workspaceId: SeedWorkspaceId;
      readonly projectKey: string;
      readonly folderId: string | null;
      readonly fromTarget?: ActionTarget;
      readonly toTarget?: ActionTarget;
    }
  | { readonly op: "setConfig"; readonly patch: ShowcaseConfigPatch }
  | {
      readonly op: "wait";
      readonly ms?: number;
      readonly until?: ActionTarget;
      readonly timeoutMs?: number;
    }
  | {
      readonly op: "checkpoint";
      readonly captionKey: string;
      readonly idempotentGuard?: string;
    };

export interface ShowcaseEntry {
  readonly userId: DemoUserId;
  readonly open: string;
  readonly prepare: string | null;
}

export interface ShowcaseChapter {
  readonly id: string;
  readonly index: number;
  readonly act: ShowcaseActId;
  readonly lens: ShowcaseLens;
  readonly titleKey: string;
  readonly initialCaptionKey: string;
  readonly entry: ShowcaseEntry;
  /** Instant zero-wait foreground fallback when `entry` targets `heavy` before background adoption completes. */
  readonly fallbackEntry?: ShowcaseEntry;
  readonly actions: readonly ShowcaseAction[];
  readonly ambient?: { readonly keepWriters?: boolean };
}

export interface ShowcaseRunOptions {
  readonly epoch: number;
  readonly signal: AbortSignal;
  /** True when the caller entered via `chapter.fallbackEntry`. */
  readonly useFallback?: boolean;
  /** Starting action index (default 0). */
  readonly startAt?: number;
}

export interface ShowcaseRunResult {
  readonly status: "completed" | "aborted";
  readonly lastActionIndex: number;
  readonly lastCaptionKey: string;
}

export interface TeardownStack {
  register(fn: () => void | Promise<void>): void;
  runAll(): Promise<void>;
}

export interface ShowcaseRunHandle {
  readonly epoch: number;
  readonly chapterId: string;
  readonly done: Promise<ShowcaseRunResult>;
  registerTeardown(fn: () => void | Promise<void>): void;
  teardown(): Promise<void>;
  cancel(reason?: string): Promise<void>;
}

export interface ShowcaseRunnerPorts {
  isCurrentEpoch(epoch: number): boolean;
  getSpeed(): ShowcaseSpeed;
  isReducedMotion?(): boolean;
  sleep(ms: number, signal: AbortSignal): Promise<void>;
  onCaption(captionKey: string, actionIndex: number): void;
  hasGuard?(guardId: string): boolean;
  markGuard?(guardId: string): void;
  onAction?(actionIndex: number, action: ShowcaseAction): void;
  moveTo(
    target: ActionTarget,
    durationMs: number,
    signal: AbortSignal,
  ): Promise<boolean>;
  click(
    target: ActionTarget,
    settleMs: number,
    signal: AbortSignal,
  ): Promise<boolean>;
  toggle(
    target: ActionTarget,
    want: boolean,
    signal: AbortSignal,
  ): Promise<boolean>;
  type(
    action: {
      readonly target: ActionTarget;
      readonly text: string;
      readonly newBlock?: string;
      readonly cadence: "human" | "fast";
      readonly typo?: { readonly at: number; readonly wrong: string };
      readonly replace?: boolean;
      readonly submit?: boolean;
    },
    signal: AbortSignal,
  ): Promise<boolean>;
  pressKey(
    key: ShowcaseKey,
    target: ActionTarget | undefined,
    signal: AbortSignal,
  ): Promise<boolean>;
  select(
    target: Extract<ActionTarget, { kind: "editorText" }>,
    signal: AbortSignal,
  ): Promise<boolean>;
  runCommand(
    id: string,
    fromTarget: ActionTarget | undefined,
    signal: AbortSignal,
  ): Promise<boolean>;
  navigate(
    path: string,
    options: { readonly teardownBeside: boolean },
    signal: AbortSignal,
  ): Promise<boolean>;
  writers(
    count: WritersRequest["count"],
    placement: WriterPlacement,
    signal: AbortSignal,
  ): Promise<boolean>;
  moveProjectToFolder(
    params: {
      readonly workspaceId: SeedWorkspaceId;
      readonly projectKey: string;
      readonly folderId: string | null;
      readonly fromTarget?: ActionTarget;
      readonly toTarget?: ActionTarget;
    },
    signal: AbortSignal,
  ): Promise<boolean>;
  setConfig(
    patch: {
      readonly connection?: "online" | "slow" | "offline";
      readonly theme?: "light" | "dark";
      readonly palette?: string;
      readonly engineVersion?: 2 | 3;
      readonly paper?: string;
      readonly scrollToPage?: number;
    },
    signal: AbortSignal,
  ): Promise<boolean>;
  waitUntil?(
    target: ActionTarget,
    timeoutMs: number,
    signal: AbortSignal,
  ): Promise<boolean>;
}
