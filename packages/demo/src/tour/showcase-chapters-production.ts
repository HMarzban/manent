// Chapters 05–08 of the Unified Live Demo Tour: page locks, history diffs, book publishing, and broadcast prompter.
import { docPath, seedDoc } from "../seed/catalogue.ts";
import type { ShowcaseChapter } from "./showcase-types.ts";

const LONG_NIGHT_HISTORY = `/s/${seedDoc("medium/the-long-night/script").docId}/history`;
const LANNICK_DAY_PROMPTER = `/s/${seedDoc("medium/lannick-one-news/rundowns/day").docId}/prompter`;

export const SHOWCASE_CHAPTERS_PRODUCTION: readonly ShowcaseChapter[] =
  Object.freeze([
    // 05 — Page locks & revisions
    {
      id: "showcase-locked-pages",
      index: 4,
      act: "craft",
      lens: "production",
      titleKey: "showcase-locked-pages",
      initialCaptionKey: "showcase-locked-pages:intro",
      entry: {
        userId: "priya",
        open: docPath("medium/the-long-night/script"),
        prepare: null,
      },
      actions: [
        { op: "setConfig", patch: { scrollToPage: 18 } },
        { op: "checkpoint", captionKey: "lockedPages.lock" },
        { op: "moveTo", target: { kind: "tour", id: "page_lock" } },
        { op: "wait", ms: 1200 },
        { op: "checkpoint", captionKey: "lockedPages.revising" },
        {
          op: "click",
          target: {
            kind: "editorBlock",
            match: {
              blockType: "dialogue",
              includes:
                "Dr. Feld phoned his spare ones through to the pharmacy",
            },
            edge: "end",
          },
        },
        {
          op: "type",
          target: {
            kind: "editorBlock",
            match: {
              blockType: "dialogue",
              includes:
                "Dr. Feld phoned his spare ones through to the pharmacy",
            },
            edge: "end",
          },
          newBlock: "action",
          text: "Jane checks her watch by the torch beam. Ten past ten. Somewhere deep in the shaft, a cable creaks.",
          cadence: "human",
        },
        {
          op: "type",
          target: {
            kind: "editorBlock",
            match: {
              blockType: "action",
              includes: "Jane checks her watch by the torch beam.",
            },
            edge: "end",
          },
          newBlock: "character",
          text: "MRS. ADEYEMI (CONT'D)",
          cadence: "fast",
        },
        {
          op: "type",
          target: {
            kind: "editorBlock",
            match: {
              blockType: "character",
              includes: "MRS. ADEYEMI (CONT'D)",
            },
            edge: "end",
          },
          newBlock: "dialogue",
          text: "He takes them at eight, Jane. Not ten. Not when the fire brigade finds a ladder.",
          cadence: "human",
        },
        { op: "checkpoint", captionKey: "lockedPages.overflow" },
        { op: "moveTo", target: { kind: "tour", id: "status:page" } },
        { op: "wait", ms: 900 },
        { op: "checkpoint", captionKey: "lockedPages.preflight" },
        {
          op: "runCommand",
          id: "production.issue",
          fromTarget: { kind: "tour", id: "state_bar" },
        },
        { op: "wait", ms: 1400 },
      ],
    },

    // 06 — Version history & diffs
    {
      id: "showcase-history-diffs",
      index: 5,
      act: "craft",
      lens: "history",
      titleKey: "showcase-history-diffs",
      initialCaptionKey: "showcase-history-diffs:intro",
      entry: {
        userId: "dana",
        open: LONG_NIGHT_HISTORY,
        prepare: null,
      },
      actions: [
        {
          op: "wait",
          until: { kind: "tour", id: "history_list" },
          timeoutMs: 4000,
        },
        { op: "checkpoint", captionKey: "historyDiffs.baseline" },
        {
          op: "click",
          target: {
            kind: "tour",
            id: "history_list",
            sub: "[data-draft='Shooting draft']",
          },
        },
        { op: "wait", ms: 800 },
        {
          op: "click",
          target: { kind: "demoTarget", id: "history-minimap-changed" },
        },
        { op: "wait", ms: 1000 },
        { op: "checkpoint", captionKey: "historyDiffs.sideBySide" },
        {
          op: "click",
          target: { kind: "demoTarget", id: "history-mode-side" },
        },
        { op: "wait", ms: 1400 },
        { op: "checkpoint", captionKey: "historyDiffs.author" },
        {
          op: "click",
          target: { kind: "demoTarget", id: "history-filter-person" },
        },
        { op: "wait", ms: 1000 },
        { op: "pressKey", key: "Escape" },
      ],
    },

    // 07 — Book publishing studio
    {
      id: "showcase-book-studio",
      index: 6,
      act: "formats",
      lens: "book",
      titleKey: "showcase-book-studio",
      initialCaptionKey: "showcase-book-studio:intro",
      entry: {
        userId: "dana",
        open: docPath("medium/the-salt-almanac/manuscript"),
        prepare: null,
      },
      actions: [
        { op: "checkpoint", captionKey: "bookStudio.engine" },
        {
          op: "wait",
          until: { kind: "demoTarget", id: "book-layout" },
          timeoutMs: 8000,
        },
        { op: "click", target: { kind: "demoTarget", id: "book-layout" } },
        {
          op: "toggle",
          target: { kind: "demoTarget", id: "book-engine-v3" },
          want: true,
        },
        { op: "wait", ms: 1100 },
        { op: "checkpoint", captionKey: "bookStudio.trim" },
        { op: "click", target: { kind: "demoTarget", id: "book-trim-55x85" } },
        { op: "wait", ms: 800 },
        { op: "click", target: { kind: "demoTarget", id: "book-trim-6x9" } },
        { op: "wait", ms: 700 },
        { op: "pressKey", key: "Escape" },
        { op: "checkpoint", captionKey: "bookStudio.footnotes" },
        { op: "click", target: { kind: "tour", id: "tab:details" } },
        { op: "click", target: { kind: "tour", id: "details:footnotes" } },
        { op: "wait", ms: 700 },
        {
          op: "click",
          target: { kind: "tour", id: "details:footnotes", sub: "button" },
        },
        { op: "wait", ms: 900 },
        { op: "checkpoint", captionKey: "bookStudio.spread" },
        { op: "runCommand", id: "doc.export" },
        {
          op: "wait",
          until: { kind: "demoTarget", id: "send-view-spread" },
          timeoutMs: 4000,
        },
        { op: "click", target: { kind: "demoTarget", id: "send-view-spread" } },
        { op: "wait", ms: 1400 },
      ],
    },

    // 08 — Broadcast & live prompter
    {
      id: "showcase-broadcast-prompter",
      index: 7,
      act: "formats",
      lens: "broadcast",
      titleKey: "showcase-broadcast-prompter",
      initialCaptionKey: "showcase-broadcast-prompter:intro",
      entry: {
        userId: "ana",
        open: docPath("medium/lannick-one-news/rundowns/day"),
        prepare: "showcase-news-ready",
      },
      actions: [
        { op: "checkpoint", captionKey: "broadcast.timing" },
        {
          op: "click",
          target: { kind: "rundownCell", rowMatch: "Open: titles", col: "dur" },
        },
        {
          op: "type",
          target: { kind: "rundownCell", rowMatch: "Open: titles", col: "dur" },
          text: "1:25",
          cadence: "fast",
          replace: true,
          submit: true,
        },
        { op: "wait", ms: 900 },
        { op: "checkpoint", captionKey: "broadcast.sent" },
        {
          op: "click",
          target: {
            kind: "rundownCell",
            rowMatch: "Gale warning: Wrenna ferries",
            col: "prompter",
          },
        },
        { op: "wait", ms: 900 },
        { op: "checkpoint", captionKey: "broadcast.control" },
        { op: "click", target: { kind: "tour", id: "prompter:take_control" } },
        { op: "wait", ms: 600 },
        {
          op: "click",
          target: {
            kind: "rundownCell",
            rowMatch: "Library: what happens to Mercer Street",
            col: "story",
          },
        },
        { op: "click", target: { kind: "demoTarget", id: "prompter-jump" } },
        { op: "wait", ms: 400 },
        {
          op: "wait",
          until: { kind: "tour", id: "prompter:play" },
          timeoutMs: 4000,
        },
        { op: "click", target: { kind: "tour", id: "prompter:play" } },
        { op: "wait", ms: 500 },
        { op: "checkpoint", captionKey: "broadcast.prompter" },
        { op: "navigate", path: LANNICK_DAY_PROMPTER },
        {
          op: "wait",
          until: { kind: "tour", id: "prompter:window" },
          timeoutMs: 5000,
        },
        { op: "wait", ms: 2200 },
      ],
    },
  ]);
