import { expect, test } from "bun:test";
import { DEMO_WORDS, SHOWCASE_WORDS } from "../src/index.ts";

const BANNED_WORDS = new RegExp(
  "\\b(generat\\w*|rebuild\\w*|conflict\\w*|error\\w*|fail\\w*)\\b",
  "i",
);

const AMERICAN_SPELLING = /\b(organize\w*|favorite\w*|color\w*)\b/i;

const CANONICAL_CHAPTER_IDS = [
  "showcase-true-pages",
  "showcase-organise-studio",
  "showcase-writers-room",
  "showcase-series-board",
  "showcase-locked-pages",
  "showcase-history-diffs",
  "showcase-book-studio",
  "showcase-broadcast-prompter",
  "showcase-game-ink",
  "showcase-offline-scale",
  "showcase-commands-themes",
] as const;

function collectStrings(value: unknown, out: string[]): void {
  if (typeof value === "string") {
    out.push(value);
    return;
  }
  if (typeof value === "function") return;
  if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out);
    return;
  }
  if (typeof value === "object" && value !== null) {
    for (const item of Object.values(value)) collectStrings(item, out);
  }
}

function wordCount(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0).length;
}

test("SHOWCASE_WORDS holds all 11 canonical chapters with concise <= 14-word captions", () => {
  expect(Object.keys(SHOWCASE_WORDS.chapters)).toEqual([
    ...CANONICAL_CHAPTER_IDS,
  ]);
  for (const id of CANONICAL_CHAPTER_IDS) {
    const chapter = SHOWCASE_WORDS.chapters[id];
    expect(chapter.title.length).toBeGreaterThan(0);
    expect(chapter.caption.length).toBeGreaterThan(0);
    expect(wordCount(chapter.caption)).toBeLessThanOrEqual(14);
    expect(SHOWCASE_WORDS.captions[`${id}:intro`]).toBe(chapter.caption);
  }
  expect(SHOWCASE_WORDS.chapters["showcase-organise-studio"]).toEqual({
    title: "Organise your studio",
    caption:
      "Organise folders, search projects and explore Favourites, Private drafts and Trash.",
  });
});

test("SHOWCASE_WORDS exposes exact British English rail, chooser, controls, Zone B and feedback copy", () => {
  const S = SHOWCASE_WORDS;
  expect({
    startLiveTour: S.startLiveTour,
    startLiveTourLabel: S.startLiveTourLabel(11),
    idlePill: S.idlePill(11),
    startTour: S.startTour,
    chapterPill: S.chapterPill(0, 11, "Pages as they print"),
    chooseChapterOf: S.chooseChapterOf(2, 11),
    prev: S.prev,
    next: S.next,
    restart: S.restart,
    pause: S.pause,
    resume: S.resume,
    replay: S.replay,
    hide: S.hide,
    liveTourHeading: S.liveTourHeading,
    replayChapter: S.replayChapter,
    allChecks: S.allChecks(93),
    acts: S.acts,
    roles: {
      sam: S.roles.sam.chip,
      dana: S.roles.dana.chip,
      priya: S.roles.priya.chip,
      ana: S.roles.ana.chip,
      leo: S.roles.leo.chip,
      you: S.roles.you.chip,
    },
    personChipLabel: S.personChipLabel("Sam Okafor"),
    pausedYourTurn: S.pausedYourTurn,
    heavyPreparing: S.heavyPreparing,
    heavyReady: S.heavyReady,
    openHeavyBook: S.openHeavyBook,
    curtainCall: S.curtainCall,
    cleanWorkspace: S.cleanWorkspace,
    controls: {
      trigger: S.controls.trigger,
      themeLight: S.controls.themeLight,
      themeDark: S.controls.themeDark,
      playback: S.controls.playback,
      autoAdvance: S.controls.autoAdvance,
      writersNonScript: S.controls.writersNonScript,
      jumpToWritersRoom: S.controls.jumpToWritersRoom,
    },
    feedback: [
      S.feedback.offline(false),
      S.feedback.offline(true),
      S.feedback.slow,
      S.feedback.online,
      S.feedback.writersJoined(1),
      S.feedback.writersJoined(5),
      S.feedback.writersStopped,
      S.feedback.serverStopped,
      S.feedback.serverRunning,
      S.feedback.secondWindow("Sam Okafor"),
      S.feedback.theme("Clothbound", "Light"),
      S.feedback.speed("1.5×"),
      S.feedback.autoAdvance(true),
      S.feedback.autoAdvance(false),
      S.feedback.resetting,
    ],
  }).toEqual({
    startLiveTour: "Start live tour",
    startLiveTourLabel: "Start the 11-chapter live tour",
    idlePill: "Tour · 0/11",
    startTour: "Start tour",
    chapterPill: "01/11 · Pages as they print",
    chooseChapterOf: "Choose a chapter (2 of 11)",
    prev: "Prev",
    next: "Next",
    restart: "Restart",
    pause: "Pause",
    resume: "Resume",
    replay: "Replay",
    hide: "Hide",
    liveTourHeading: "Live tour",
    replayChapter: "Replay this chapter",
    allChecks: "All 93 checks…",
    acts: {
      craft: "Craft & Room",
      formats: "Formats & Broadcast",
      scale: "Scale & Studio",
    },
    roles: {
      sam: "Sam · Writer",
      dana: "Dana · Showrunner",
      priya: "Priya · Coordinator",
      ana: "Ana · Producer",
      leo: "Leo · Executive",
      you: "You · This device",
    },
    personChipLabel: "Signed in as Sam Okafor — switch person",
    pausedYourTurn: "Paused — your turn",
    heavyPreparing:
      "Book (291 pages) live now — 2,000 pages preparing in the background.",
    heavyReady: "Long book (2,000 pages) ready.",
    openHeavyBook: "Open long book (2,000 pages)",
    curtainCall:
      "Tour complete — keep writing here, Restart, or open a Clean workspace.",
    cleanWorkspace: "Clean workspace",
    controls: {
      trigger: "Controls",
      themeLight: "Light",
      themeDark: "Dark",
      playback: "Playback",
      autoAdvance: "Auto-advance chapters",
      writersNonScript: "Live writers apply to open scripts.",
      jumpToWritersRoom: "Jump to Ch. 3 Writers' room",
    },
    feedback: [
      "Offline — changes stay saved on this device.",
      "Offline — changes stay saved on this device; remote writers paused.",
      "Slow connection — typing stays fast on this device while sync trails.",
      "Back online — waiting changes merged cleanly.",
      "1 writer joined this script — watch their caret move while typing stays fast.",
      "5 writers joined this script — watch carets move while typing stays fast.",
      "Demo writers stopped.",
      "Server stopped — nothing synced is lost; keep writing on this device.",
      "Server running — reconnecting this window and syncing waiting changes.",
      "Opened second window as Sam Okafor — watch changes merge side by side.",
      "Switched to Clothbound (Light) — personal to you; page breaks stay put.",
      "Tour pacing set to 1.5×.",
      "Auto-advance on — chapters move forward automatically.",
      "Auto-advance off.",
      "Resetting the demo… Every workspace returns to its seeded state.",
    ],
  });
});

test("SHOWCASE_WORDS contains zero forbidden words, zero exclamation marks and British spelling", () => {
  const strings: string[] = [];
  collectStrings(SHOWCASE_WORDS, strings);
  strings.push(
    SHOWCASE_WORDS.startLiveTourLabel(11),
    SHOWCASE_WORDS.idlePill(11),
    SHOWCASE_WORDS.chooseChapterOf(1, 11),
    SHOWCASE_WORDS.chapterPill(0, 11, "Pages as they print"),
    SHOWCASE_WORDS.allChecks(93),
    SHOWCASE_WORDS.allChecksLabel(93),
    SHOWCASE_WORDS.personChipLabel("Dana Reyes"),
    SHOWCASE_WORDS.controls.openSecondWindow("Sam Okafor"),
    SHOWCASE_WORDS.feedback.offline(false),
    SHOWCASE_WORDS.feedback.offline(true),
    SHOWCASE_WORDS.feedback.writersJoined(1),
    SHOWCASE_WORDS.feedback.writersJoined(20),
    SHOWCASE_WORDS.feedback.secondWindow("Sam Okafor"),
    SHOWCASE_WORDS.feedback.theme("Night frequency", "Dark"),
    SHOWCASE_WORDS.feedback.speed("0.75×"),
    SHOWCASE_WORDS.feedback.autoAdvance(true),
    SHOWCASE_WORDS.feedback.autoAdvance(false),
  );
  expect(strings.length).toBeGreaterThan(80);
  const violations: string[] = [];
  for (const text of strings) {
    if (BANNED_WORDS.test(text)) violations.push(`banned: ${text}`);
    if (text.includes("!")) violations.push(`exclamation: ${text}`);
    if (AMERICAN_SPELLING.test(text)) violations.push(`american: ${text}`);
  }
  expect(violations).toEqual([]);
  // Existing DEMO_WORDS stays untouched
  expect(DEMO_WORDS.proofLab).toBe("Demo controls");
  expect(DEMO_WORDS.timings).toBe("Timings");
});
