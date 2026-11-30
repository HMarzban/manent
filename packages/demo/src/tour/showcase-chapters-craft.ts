// Chapters 01–04 of the Unified Live Demo Tour: screenplay pages, studio library, writers' room, and series board.
import { seedDocId } from "@manent/sync-protocol";
import { docPath, seedProject } from "../seed/catalogue.ts";
import type { ShowcaseChapter } from "./showcase-types.ts";

const HARBOUR_LIGHTS_BOARD = `/p/${seedProject("medium/harbour-lights").projectId}/board`;
const SCRIPTED_FEATURES_FOLDER = seedDocId("folder:medium/scripted/features");

export const SHOWCASE_CHAPTERS_CRAFT: readonly ShowcaseChapter[] =
  Object.freeze([
    // 01 — Pages as they print
    {
      id: "showcase-true-pages",
      index: 0,
      act: "craft",
      lens: "screenplay",
      titleKey: "showcase-true-pages",
      initialCaptionKey: "showcase-true-pages:intro",
      entry: {
        userId: "sam",
        open: docPath("small/every-key-but-one/script"),
        prepare: "ekbo-screenplay",
      },
      actions: [
        {
          op: "click",
          target: {
            kind: "editorBlock",
            match: {
              blockType: "dialogue",
              includes: "Two strings that have stopped arguing.",
            },
            edge: "end",
          },
        },
        { op: "checkpoint", captionKey: "truePages.autocomplete" },
        {
          op: "type",
          target: {
            kind: "editorBlock",
            match: {
              blockType: "dialogue",
              includes: "Two strings that have stopped arguing.",
            },
            edge: "end",
          },
          newBlock: "character",
          text: "L",
          cadence: "fast",
        },
        { op: "wait", ms: 450 },
        { op: "click", target: { kind: "autocomplete", label: "LILY" } },
        { op: "checkpoint", captionKey: "truePages.typing" },
        {
          op: "type",
          target: {
            kind: "editorBlock",
            match: {
              blockType: "character",
              includes: "LILY",
              sceneNumber: 14,
            },
            edge: "end",
          },
          newBlock: "dialogue",
          text: "Play the top C once more. Let me hear when they stop.",
          cadence: "human",
          typo: { at: 48, wrong: "stpo" },
        },
        {
          op: "type",
          target: {
            kind: "editorBlock",
            match: {
              blockType: "dialogue",
              includes: "Play the top C once more.",
              sceneNumber: 14,
            },
            edge: "end",
          },
          newBlock: "action",
          text: "Mira rests two fingers on the spruce soundboard and listens with her hand.",
          cadence: "human",
        },
        { op: "checkpoint", captionKey: "truePages.cards" },
        { op: "click", target: { kind: "tour", id: "tab:scenes" } },
        { op: "wait", ms: 700 },
        {
          op: "toggle",
          target: { kind: "tour", id: "cards_switch" },
          want: true,
        },
        { op: "wait", ms: 1200 },
        {
          op: "toggle",
          target: { kind: "tour", id: "cards_switch" },
          want: false,
        },
      ],
    },

    // 02 — Organise your studio
    {
      id: "showcase-organise-studio",
      index: 1,
      act: "craft",
      lens: "library",
      titleKey: "showcase-organise-studio",
      initialCaptionKey: "showcase-organise-studio:intro",
      entry: {
        userId: "dana",
        open: "/",
        prepare: null,
      },
      actions: [
        { op: "checkpoint", captionKey: "organise.folders" },
        {
          op: "click",
          target: { kind: "demoTarget", id: "library-folder-scripted" },
        },
        { op: "wait", ms: 700 },
        { op: "checkpoint", captionKey: "organise.moved" },
        {
          op: "moveProjectToFolder",
          workspaceId: "medium",
          projectKey: "medium/the-lamp-room",
          folderId: SCRIPTED_FEATURES_FOLDER,
          fromTarget: { kind: "demoTarget", id: "library-project-lamp-room" },
          toTarget: { kind: "demoTarget", id: "library-folder-features" },
        },
        { op: "wait", ms: 1400 },
        {
          op: "moveProjectToFolder",
          workspaceId: "medium",
          projectKey: "medium/the-lamp-room",
          folderId: null,
          fromTarget: { kind: "demoTarget", id: "library-folder-features" },
        },
        { op: "wait", ms: 600 },
        { op: "checkpoint", captionKey: "organise.favourites" },
        { op: "click", target: { kind: "tour", id: "library:favourites" } },
        { op: "wait", ms: 1100 },
        { op: "checkpoint", captionKey: "organise.private" },
        { op: "click", target: { kind: "tour", id: "library:private" } },
        { op: "wait", ms: 1100 },
        { op: "checkpoint", captionKey: "organise.search" },
        { op: "click", target: { kind: "demoTarget", id: "library-search" } },
        {
          op: "type",
          target: { kind: "demoTarget", id: "library-search" },
          text: "Harbour",
          cadence: "fast",
          replace: true,
        },
        { op: "wait", ms: 1200 },
        {
          op: "pressKey",
          key: "Escape",
          target: { kind: "demoTarget", id: "library-search" },
        },
        { op: "checkpoint", captionKey: "organise.trash" },
        { op: "click", target: { kind: "tour", id: "library:trash" } },
        { op: "wait", ms: 1200 },
      ],
    },

    // 03 — Writers' room, live
    {
      id: "showcase-writers-room",
      index: 2,
      act: "craft",
      lens: "writers_room",
      titleKey: "showcase-writers-room",
      initialCaptionKey: "showcase-writers-room:intro",
      entry: {
        userId: "dana",
        open: docPath("medium/harbour-lights/205"),
        prepare: null,
      },
      ambient: { keepWriters: true },
      actions: [
        { op: "checkpoint", captionKey: "writersRoom.writers" },
        { op: "writers", count: 5, placement: "own_scenes" },
        { op: "wait", ms: 1200 },
        { op: "checkpoint", captionKey: "writersRoom.alternates" },
        {
          op: "click",
          target: {
            kind: "editorBlock",
            match: {
              blockType: "dialogue",
              includes: "",
              sceneNumber: 6,
              afterCharacter: "IDA",
            },
            edge: "end",
          },
        },
        { op: "click", target: { kind: "tour", id: "alternates" } },
        { op: "wait", ms: 900 },
        { op: "click", target: { kind: "demoTarget", id: "alt-use-1" } },
        { op: "wait", ms: 800 },
        { op: "checkpoint", captionKey: "writersRoom.comment" },
        { op: "click", target: { kind: "tour", id: "tab:comments" } },
        { op: "wait", ms: 700 },
        {
          op: "click",
          target: { kind: "demoTarget", id: "comment-reply-input" },
          idempotentGuard: "ch03-reply",
        },
        {
          op: "type",
          target: { kind: "demoTarget", id: "comment-reply-input" },
          text: "Keep him in the wheelhouse — sharper tension with Cal.",
          cadence: "human",
          idempotentGuard: "ch03-reply",
        },
        {
          op: "click",
          target: { kind: "demoTarget", id: "comment-submit" },
          idempotentGuard: "ch03-reply",
        },
        { op: "wait", ms: 700 },
        { op: "click", target: { kind: "demoTarget", id: "comment-resolve" } },
        { op: "checkpoint", captionKey: "writersRoom.caret" },
        { op: "writers", count: 1, placement: "caret_scene" },
        { op: "wait", ms: 1200 },
        { op: "click", target: { kind: "tour", id: "people_list" } },
        { op: "wait", ms: 1100 },
        { op: "pressKey", key: "Escape" },
      ],
    },

    // 04 — Series Board & outlines
    {
      id: "showcase-series-board",
      index: 3,
      act: "craft",
      lens: "board",
      titleKey: "showcase-series-board",
      initialCaptionKey: "showcase-series-board:intro",
      entry: {
        userId: "dana",
        open: HARBOUR_LIGHTS_BOARD,
        prepare: null,
      },
      actions: [
        { op: "checkpoint", captionKey: "seriesBoard.filter" },
        { op: "click", target: { kind: "demoTarget", id: "board-storylines" } },
        { op: "click", target: { kind: "demoTarget", id: "board-filter-c" } },
        { op: "wait", ms: 1000 },
        { op: "click", target: { kind: "demoTarget", id: "board-storylines" } },
        { op: "click", target: { kind: "demoTarget", id: "board-filter-c" } },
        { op: "checkpoint", captionKey: "seriesBoard.peek" },
        { op: "click", target: { kind: "boardCard", cardId: "c13" } },
        { op: "wait", ms: 1500 },
        { op: "pressKey", key: "Escape" },
        { op: "checkpoint", captionKey: "seriesBoard.card" },
        {
          op: "click",
          target: {
            kind: "boardCellAdd",
            storylineId: "c",
            episodeId: "ep-205",
          },
        },
        {
          op: "type",
          target: {
            kind: "boardCellAdd",
            storylineId: "c",
            episodeId: "ep-205",
          },
          text: "Finn spots Elspeth's harbour-board badge on the lounge table.",
          cadence: "human",
          submit: true,
        },
        { op: "wait", ms: 800 },
        { op: "checkpoint", captionKey: "seriesBoard.outline" },
        {
          op: "click",
          target: { kind: "demoTarget", id: "board-ep206-outline" },
        },
        { op: "wait", ms: 1600 },
      ],
    },
  ]);
