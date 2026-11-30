// Chapters 09–11 of the Unified Live Demo Tour: game script & Ink, offline long manuscripts, and commands & 24 themes.
import { docPath } from "../seed/catalogue.ts";
import type { ShowcaseChapter } from "./showcase-types.ts";

export const SHOWCASE_CHAPTERS_SCALE: readonly ShowcaseChapter[] =
  Object.freeze([
    // 09 — Game script & live Ink
    {
      id: "showcase-game-ink",
      index: 8,
      act: "formats",
      lens: "game",
      titleKey: "showcase-game-ink",
      initialCaptionKey: "showcase-game-ink:intro",
      entry: {
        userId: "sam",
        open: docPath("medium/game-samples/twelve-on-foot-1"),
        prepare: null,
      },
      actions: [
        { op: "checkpoint", captionKey: "gameInk.gameChoice" },
        {
          op: "moveTo",
          target: {
            kind: "editorBlock",
            match: { blockType: "emote", includes: "PIKE: FLAT" },
            edge: "start",
          },
        },
        { op: "wait", ms: 700 },
        {
          op: "runCommand",
          id: "ink.play",
          fromTarget: { kind: "tour", id: "title:ink-play" },
        },
        {
          op: "wait",
          until: { kind: "gameChoice", index: 0 },
          timeoutMs: 4000,
        },
        { op: "click", target: { kind: "gameChoice", index: 0 } },
        { op: "wait", ms: 900 },
        { op: "checkpoint", captionKey: "gameInk.inkChoice" },
        {
          op: "navigate",
          path: docPath("medium/game-samples/keepers-logbook"),
          teardownBeside: true,
        },
        { op: "wait", ms: 500 },
        {
          op: "runCommand",
          id: "ink.play",
          fromTarget: { kind: "tour", id: "title:ink-play" },
        },
        {
          op: "wait",
          until: { kind: "inkChoice", index: 0 },
          timeoutMs: 5000,
        },
        { op: "click", target: { kind: "inkChoice", index: 0 } },
        { op: "wait", ms: 600 },
        { op: "click", target: { kind: "inkChoice", index: 0 } },
        { op: "wait", ms: 800 },
        { op: "checkpoint", captionKey: "gameInk.recompile" },
        {
          op: "select",
          target: {
            kind: "editorText",
            blockIncludes: "Four hours of turning",
            substring: "Four hours",
          },
        },
        {
          op: "type",
          target: {
            kind: "editorText",
            blockIncludes: "Four hours of turning",
            substring: "Four hours",
          },
          text: "Five hours",
          cadence: "human",
          replace: true,
        },
        { op: "wait", ms: 1200 },
        { op: "checkpoint", captionKey: "gameInk.knots" },
        { op: "click", target: { kind: "tour", id: "tab:scenes" } },
        { op: "wait", ms: 1000 },
      ],
    },

    // 10 — Offline & long manuscripts
    {
      id: "showcase-offline-scale",
      index: 9,
      act: "scale",
      lens: "resilience",
      titleKey: "showcase-offline-scale",
      initialCaptionKey: "showcase-offline-scale:intro",
      entry: {
        userId: "dana",
        open: docPath("heavy/h33/manuscript"),
        prepare: null,
      },
      fallbackEntry: {
        userId: "sam",
        open: docPath("small/jumpox/manuscript"),
        prepare: null,
      },
      actions: [
        {
          op: "setConfig",
          patch: { scrollToPage: 1400, fallbackScrollToPage: 210 },
        },
        { op: "wait", ms: 700 },
        { op: "checkpoint", captionKey: "offlineScale.offline" },
        { op: "click", target: { kind: "tour", id: "demo:timings" } },
        {
          op: "click",
          target: {
            kind: "tour",
            id: "demo:connection",
            sub: "[data-value='offline']",
          },
        },
        { op: "pressKey", key: "Escape" },
        {
          op: "click",
          target: {
            kind: "editorBlock",
            match: { blockType: "body", includes: "", visible: true },
            edge: "end",
          },
        },
        {
          op: "type",
          target: {
            kind: "editorBlock",
            match: { blockType: "body", includes: "", visible: true },
            edge: "end",
          },
          newBlock: "body",
          text: "Tamsin laid her bare palm against the bronze rim and waited for the cold metal to answer.",
          fallbackText:
            "Spark tipped the biscuit tin of brass screws onto the workbench and sorted the smallest ones by eye.",
          cadence: "human",
        },
        { op: "wait", ms: 1600 },
        { op: "checkpoint", captionKey: "offlineScale.timings" },
        { op: "click", target: { kind: "tour", id: "demo:timings" } },
        { op: "wait", ms: 1200 },
        { op: "checkpoint", captionKey: "offlineScale.synced" },
        {
          op: "click",
          target: {
            kind: "tour",
            id: "demo:connection",
            sub: "[data-value='online']",
          },
        },
        { op: "wait", ms: 1000 },
      ],
    },

    // 11 — Commands & 24 themes
    {
      id: "showcase-commands-themes",
      index: 10,
      act: "scale",
      lens: "studio",
      titleKey: "showcase-commands-themes",
      initialCaptionKey: "showcase-commands-themes:intro",
      entry: {
        userId: "dana",
        open: docPath("medium/harbour-lights/205"),
        prepare: null,
      },
      actions: [
        { op: "checkpoint", captionKey: "commandsThemes.palette" },
        { op: "click", target: { kind: "tour", id: "app.palette" } },
        {
          op: "wait",
          until: { kind: "demoTarget", id: "palette-input" },
          timeoutMs: 3000,
        },
        {
          op: "type",
          target: { kind: "demoTarget", id: "palette-input" },
          text: "App theme",
          cadence: "fast",
        },
        { op: "wait", ms: 600 },
        { op: "pressKey", key: "Escape" },
        { op: "checkpoint", captionKey: "commandsThemes.themes" },
        { op: "setConfig", patch: { palette: "clothbound" } },
        { op: "wait", ms: 950 },
        { op: "setConfig", patch: { palette: "nightfreq" } },
        { op: "wait", ms: 950 },
        { op: "checkpoint", captionKey: "commandsThemes.dark" },
        { op: "setConfig", patch: { theme: "dark" } },
        { op: "wait", ms: 1100 },
        { op: "checkpoint", captionKey: "commandsThemes.gem" },
        { op: "click", target: { kind: "demoTarget", id: "palette-gem" } },
        { op: "wait", ms: 1600 },
        { op: "pressKey", key: "Escape" },
        { op: "checkpoint", captionKey: "commandsThemes.finale" },
      ],
    },
  ]);
