// Exhaustive per-chapter teardown registry and shared held-handle lifecycle helper for the 11-chapter Live Demo Showcase.
import { readBlocks, readRundown, scriptBody, setCell } from "@manent/crdt";
import { seedDoc, seedProject } from "@manent/demo";
import type { ActionTarget } from "@manent/demo";
import type { DocHandle } from "@manent/sync-client";
import { indexDocId } from "@manent/sync-protocol";
import { closeBeside } from "../../beside/open-beside.ts";
import { readBoard, removeCard } from "../../board/model.ts";
import { beginDemoAppearanceSuspend } from "../../boot/demo-appearance.ts";
import type { PersonServices } from "../../services/ports.ts";
import { liveMap } from "../../services/sync/private-index.ts";
import { commentsActions } from "../../state/comments.store.ts";
import { historyActions } from "../../state/history.store.ts";
import { paletteActions } from "../../state/palette.store.ts";
import { panelsActions } from "../../state/panels.store.ts";
import { prompterActions } from "../../state/prompter.store.ts";
import type { ConnectionControl } from "../connection-transport.ts";
import {
  clickDomElement,
  dispatchShowcaseKey,
  resolveTargetElement,
  setControlledInputValue,
} from "./dom-adapters.ts";

export type ShowcaseOverrideKind = "connection" | "writers" | "appearance";
type ShowcaseChapterId =
  | "showcase-true-pages"
  | "showcase-organise-studio"
  | "showcase-writers-room"
  | "showcase-series-board"
  | "showcase-locked-pages"
  | "showcase-history-diffs"
  | "showcase-book-studio"
  | "showcase-broadcast-prompter"
  | "showcase-game-ink"
  | "showcase-offline-scale"
  | "showcase-commands-themes";

interface HeldHandle {
  readonly ready: () => Promise<DocHandle | null>;
  readonly cleanup: () => void;
}

interface ChapterCleanupContext {
  readonly services: PersonServices;
  readonly now: () => number;
  readonly getConnection: () => ConnectionControl | null;
  readonly hasOverride: (kind: ShowcaseOverrideKind) => boolean;
  readonly queueFlush: (docId: string) => void;
  readonly setCaptureOriginalIda: (
    fn: ((blockId: string | null) => Promise<void>) | null,
  ) => void;
}

type ChapterCleanupFactory = (
  ctx: ChapterCleanupContext,
) => (() => void) | null;

const LANNICK_OPEN_ORIGINAL_MS = 70_000; // 1:10
const BOARD_DEMO_CARD_NEEDLE = "Finn spots Elspeth's harbour-board badge";
const CH03_REPLY_NEEDLE = "Keep him in the wheelhouse";
const HARBOUR_ID = seedProject("medium/harbour-lights").projectId;
export const SLACK_WATER_DOC_ID = seedDoc("medium/harbour-lights/205").docId;
const SALT_DOC_ID = seedDoc("medium/the-salt-almanac/manuscript").docId;
const LANNICK_DOC_ID = seedDoc("medium/lannick-one-news/rundowns/day").docId;

function closePanelIf(side: "left" | "side", tab: string): void {
  if (panelsActions.get()[side].tab === tab) panelsActions.close(side);
}

function readBlockText(
  doc: Parameters<typeof scriptBody>[0],
  blockId: string,
): string | null {
  const block = readBlocks(doc, new Set([blockId])).get(blockId);
  return block ? (block.content ?? []).map((r) => r.text).join("") : null;
}

/** True when `guardId` is recorded or satisfied by live chapter state (such as Ch. 03's reply). */
export function hasChapterGuard(guardId: string, guards: Set<string>): boolean {
  if (guards.has(guardId)) return true;
  if (guardId !== "ch03-reply") return false;
  const items = Object.values(commentsActions.get(SLACK_WATER_DOC_ID).items);
  if (!items.some((i) => i.body.includes(CH03_REPLY_NEEDLE))) return false;
  guards.add(guardId);
  return true;
}

/** Opens a sync `DocHandle` eagerly and guarantees synchronous cleanup + close with zero handle leaks. */
export function withHeldHandle(
  services: PersonServices,
  docId: string,
  onCleanup: (handle: DocHandle) => void,
): HeldHandle {
  let held: DocHandle | null = null;
  let disposed = false;
  const pending: Promise<DocHandle | null> = services
    .openHandle(docId)
    .then((handle) => {
      if (disposed) {
        void handle.close().catch(() => {});
        return null;
      }
      held = handle;
      return handle;
    })
    .catch(() => null);

  return {
    ready: () => (disposed ? Promise.resolve(null) : pending),
    cleanup() {
      disposed = true;
      const handle = held;
      held = null;
      if (handle === null) return;
      try {
        onCleanup(handle);
      } finally {
        void handle.close().catch(() => {});
      }
    },
  };
}

export const CHAPTER_CLEANUPS: Readonly<
  Record<ShowcaseChapterId, ChapterCleanupFactory>
> = Object.freeze({
  "showcase-true-pages": () => () => closePanelIf("left", "scenes"),
  "showcase-organise-studio": () => () => {
    const search = resolveTargetElement(
      { kind: "demoTarget", id: "library-search" },
      { forTyping: true },
    );
    if (
      search instanceof HTMLInputElement ||
      search instanceof HTMLTextAreaElement
    ) {
      if (search.value !== "") setControlledInputValue(search, "");
      dispatchShowcaseKey("Escape", search);
    }
    const allNavTarget: ActionTarget = { kind: "tour", id: "library:all" };
    const allNav = resolveTargetElement(allNavTarget);
    if (allNav) clickDomElement(allNav, allNavTarget);
  },
  "showcase-writers-room": (ctx) => {
    let ida: { readonly blockId: string; readonly text: string } | null = null;
    const held = withHeldHandle(ctx.services, SLACK_WATER_DOC_ID, (handle) => {
      const saved = ida;
      ida = null;
      if (!saved) return;
      const liveText = readBlockText(handle.doc(), saved.blockId);
      if (liveText !== null && liveText !== saved.text) {
        scriptBody(handle.doc()).write((w) => {
          if (liveText) w.deleteText(saved.blockId, 0, liveText.length);
          if (saved.text) w.insertText(saved.blockId, 0, saved.text);
        });
        ctx.queueFlush(SLACK_WATER_DOC_ID);
      }
    });
    ctx.setCaptureOriginalIda(async (blockId) => {
      if (ida || !blockId) return;
      const handle = await held.ready();
      if (!handle || ida) return;
      const text = readBlockText(handle.doc(), blockId);
      if (text !== null) ida = { blockId, text };
    });
    return () => {
      ctx.setCaptureOriginalIda(null);
      dispatchShowcaseKey("Escape");
      closePanelIf("side", "comments");
      const { items, threads } = commentsActions.get(SLACK_WATER_DOC_ID);
      const allItems = Object.values(items);
      for (const [threadId, thread] of Object.entries(threads)) {
        if (thread.state.kind !== "resolved") continue;
        const first = allItems.find((i) => i.threadId === threadId);
        if (first?.body.toLowerCase().includes("wheelhouse")) {
          commentsActions.reopen(SLACK_WATER_DOC_ID, ctx.services, threadId);
        }
      }
      held.cleanup();
    };
  },
  "showcase-series-board": (ctx) => {
    const boardIndexId = indexDocId("project", HARBOUR_ID);
    const held = withHeldHandle(ctx.services, boardIndexId, (handle) => {
      const map = liveMap(handle, "board");
      for (const card of readBoard(map).cards) {
        if (card.text.includes(BOARD_DEMO_CARD_NEEDLE)) {
          removeCard(map, card.id);
          ctx.queueFlush(boardIndexId);
        }
      }
    });
    return () => {
      dispatchShowcaseKey("Escape");
      held.cleanup();
    };
  },
  "showcase-locked-pages": () => null,
  "showcase-history-diffs": () => () => {
    historyActions.setBaseline(null);
    historyActions.setMode("page");
  },
  "showcase-book-studio": (ctx) => {
    const store = ctx.services.openScriptStore(SALT_DOC_ID);
    // The manuscript can arrive after the chapter starts. Its settings, including any
    // later remote edits, replace the defaults we saw while the book was opening.
    const remember = (key: "script.engineVersion" | "script.paper") => {
      let original = store.get(key);
      const stop = store.subscribe(key, (origin) => {
        if (origin === "remote") original = store.get(key);
      });
      return () => {
        stop();
        if (store.get(key) !== original) store.set(key, original);
      };
    };
    const restoreEngine = remember("script.engineVersion");
    const restorePaper = remember("script.paper");
    return () => {
      closePanelIf("side", "details");
      restoreEngine();
      restorePaper();
    };
  },
  "showcase-broadcast-prompter": (ctx) => {
    const held = withHeldHandle(ctx.services, LANNICK_DOC_ID, (handle) => {
      const openRow = readRundown(handle.doc()).rows.find((row) =>
        String(row.cells.segment ?? row.cells.story ?? "")
          .toLowerCase()
          .includes("open: titles"),
      );
      if (openRow) {
        setCell(handle.doc(), openRow.id, "dur", LANNICK_OPEN_ORIGINAL_MS, {
          userId: ctx.services.userId,
          now: ctx.now,
        });
        ctx.queueFlush(LANNICK_DOC_ID);
      }
    });
    return () => {
      prompterActions.sendControl(LANNICK_DOC_ID, { action: "pause" });
      prompterActions.stopControlling(LANNICK_DOC_ID);
      held.cleanup();
    };
  },
  "showcase-game-ink": () => () => {
    closeBeside();
    closePanelIf("left", "scenes");
  },
  "showcase-offline-scale": (ctx) => () => {
    const conn = ctx.getConnection();
    if (
      conn &&
      !ctx.hasOverride("connection") &&
      conn.mode.get() !== "online"
    ) {
      conn.set("online");
    }
  },
  "showcase-commands-themes": (ctx) => {
    const { settings, userId } = ctx.services;
    const prevTheme = settings.get("appearance.theme");
    const prevPalette = settings.get("appearance.palette");
    const prevGems = settings.get("appearance.gems");
    return () => {
      paletteActions.close();
      dispatchShowcaseKey("Escape");
      if (ctx.hasOverride("appearance")) return;
      // Restore synchronously inside beginDemoAppearanceSuspend so Replay/person switches never leak stale theme.
      const resumePin = beginDemoAppearanceSuspend();
      try {
        settings.set("appearance.theme", prevTheme);
        settings.set("appearance.palette", prevPalette);
        settings.set("appearance.gems", prevGems);
      } finally {
        resumePin();
      }
      ctx.queueFlush(indexDocId("user", userId));
    };
  },
});

/** Registers chapter-specific teardown for `chapterId`, returning the disposer or null if none applies. */
export function registerChapterCleanup(
  chapterId: string,
  ctx: ChapterCleanupContext,
): (() => void) | null {
  if (!Object.hasOwn(CHAPTER_CLEANUPS, chapterId)) return null;
  return CHAPTER_CLEANUPS[chapterId as ShowcaseChapterId](ctx);
}
