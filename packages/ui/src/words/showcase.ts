// Copy for the unified 11-chapter live Demo Tour rail, chooser CTA, popovers, captions and mid-demo banners.
import { formatCount } from "./format.ts";

const SHOWCASE_CHAPTERS = {
  "showcase-true-pages": {
    title: "Pages as they print",
    caption: "Watch Sam write Scene 14 as page breaks and cues update live.",
  },
  "showcase-organise-studio": {
    title: "Organise your studio",
    caption:
      "Organise folders, search projects and explore Favourites, Private drafts and Trash.",
  },
  "showcase-writers-room": {
    title: "Writers' room, live",
    caption:
      "See live carets, pitched alternates and room comments move on one page.",
  },
  "showcase-series-board": {
    title: "Series Board & outlines",
    caption:
      "Filter a season storyline, peek linked scenes and add a new beat.",
  },
  "showcase-locked-pages": {
    title: "Page locks & revisions",
    caption: "Watch Priya revise locked page 18 as new lines spill onto 18A.",
  },
  "showcase-history-diffs": {
    title: "Version history & diffs",
    caption:
      "Compare drafts side by side and trace who wrote every changed line.",
  },
  "showcase-book-studio": {
    title: "Book publishing studio",
    caption:
      "Switch book trims, inspect facing spreads and jump straight to archival footnotes.",
  },
  "showcase-broadcast-prompter": {
    title: "Broadcast & live prompter",
    caption:
      "Adjust a rundown cue, send a revised story and watch the prompter scroll.",
  },
  "showcase-game-ink": {
    title: "Game script & live Ink",
    caption:
      "Play branching choices beside the script and watch Ink edits recompile live.",
  },
  "showcase-offline-scale": {
    title: "Offline & long manuscripts",
    caption:
      "Go offline in a long manuscript, keep typing and merge on reconnect.",
  },
  "showcase-commands-themes": {
    title: "Commands & 24 themes",
    caption:
      "Audition studio themes and commands without shifting a single line break.",
  },
} as const;

const SHOWCASE_CAPTIONS: Readonly<Record<string, string>> = {
  "showcase-true-pages:intro": SHOWCASE_CHAPTERS["showcase-true-pages"].caption,
  "truePages.typing": "Sam is typing…",
  "truePages.autocomplete": "Autocomplete: LILY",
  "truePages.cards": "Scenes: Cards",

  "showcase-organise-studio:intro":
    SHOWCASE_CHAPTERS["showcase-organise-studio"].caption,
  "organise.folders": "Nested folders: Scripted › Features",
  "organise.moved": "Moved The Lamp Room to Features",
  "organise.favourites": "Favourites across projects and scripts",
  "organise.private": "Private drafts kept on your desk",
  "organise.search": "Searching workspace: Harbour",
  "organise.trash": "Trash · restorable for 30 days",

  "showcase-writers-room:intro":
    SHOWCASE_CHAPTERS["showcase-writers-room"].caption,
  "writersRoom.writers": "5 writers typing",
  "writersRoom.alternates": "Auditioning Sam's pitch",
  "writersRoom.comment": "Comment resolved",
  "writersRoom.caret": "Live collaborator in Scene 6",

  "showcase-series-board:intro":
    SHOWCASE_CHAPTERS["showcase-series-board"].caption,
  "seriesBoard.filter": "Filtered: C — Finn",
  "seriesBoard.peek": "Reading 204 · sc. 11",
  "seriesBoard.card": "Card added: C — Finn · 205",
  "seriesBoard.outline": "Opening 206 · The Bar outline",

  "showcase-locked-pages:intro":
    SHOWCASE_CHAPTERS["showcase-locked-pages"].caption,
  "lockedPages.lock": "Locked p. 18",
  "lockedPages.revising": "Priya is revising…",
  "lockedPages.overflow": "Spilled to 18A · Pink",
  "lockedPages.preflight": "Issue Pink · pre-flight checks",

  "showcase-history-diffs:intro":
    SHOWCASE_CHAPTERS["showcase-history-diffs"].caption,
  "historyDiffs.baseline": "Since: Shooting draft",
  "historyDiffs.sideBySide": "Side by side",
  "historyDiffs.author": "Filtered: Sam Okafor",

  "showcase-book-studio:intro":
    SHOWCASE_CHAPTERS["showcase-book-studio"].caption,
  "bookStudio.engine": "Book layout · Engine 3",
  "bookStudio.trim": "Trim: 6×9″",
  "bookStudio.footnotes": "Footnote [2] · Captain Mara Kerr",
  "bookStudio.spread": "Layout: Spread",

  "showcase-broadcast-prompter:intro":
    SHOWCASE_CHAPTERS["showcase-broadcast-prompter"].caption,
  "broadcast.timing": "Running time +0:15",
  "broadcast.sent": "07 on prompter",
  "broadcast.control": "Prompter operator active",
  "broadcast.prompter": "Prompter · live scroll",

  "showcase-game-ink:intro": SHOWCASE_CHAPTERS["showcase-game-ink"].caption,
  "gameInk.gameChoice": "Flag: finn_found",
  "gameInk.inkChoice": "Choice · trust = 1",
  "gameInk.recompile": "Up to date",
  "gameInk.knots": "Knots outline",

  "showcase-offline-scale:intro":
    SHOWCASE_CHAPTERS["showcase-offline-scale"].caption,
  "offlineScale.offline": "Offline · on this device",
  "offlineScale.timings": "Saved · 1 waiting",
  "offlineScale.synced": "Reconnected · synced",

  "showcase-commands-themes:intro":
    SHOWCASE_CHAPTERS["showcase-commands-themes"].caption,
  "commandsThemes.palette": "Commands · App theme",
  "commandsThemes.themes": "Theme: Clothbound",
  "commandsThemes.dark": "Page breaks unchanged",
  "commandsThemes.gem": "Collector vitrine",
  "commandsThemes.finale":
    "Tour complete — keep writing here, Restart, or open a Clean workspace.",
};

/** Copy for the unified 11-chapter live Demo Tour rail, chooser CTA, popovers and mid-demo banners. */
export const SHOWCASE_WORDS = {
  startLiveTour: "Start live tour",
  startLiveTourLabel: (total: number): string =>
    `Start the ${formatCount(total)}-chapter live tour`,
  startLiveTourSubtitle:
    "Watch live writing, studio folders, room collaboration, layouts, broadcast, Ink and 24 themes.",
  idlePill: (total: number): string => `Tour · 0/${formatCount(total)}`,
  startTour: "Start tour",
  startTourLabel: "Start live tour at chapter 1",
  chooseChapter: "Choose a chapter",
  chooseChapterOf: (n: number, total: number): string =>
    `Choose a chapter (${formatCount(n)} of ${formatCount(total)})`,
  chapterPill: (index: number, total: number, title: string): string =>
    `${String(index + 1).padStart(2, "0")}/${String(total).padStart(2, "0")} · ${title}`,
  prev: "Prev",
  prevLabel: "Previous chapter",
  next: "Next",
  nextLabel: "Next chapter",
  restart: "Restart",
  restartLabel: "Restart tour from chapter 1",
  pause: "Pause",
  pauseLabel: "Pause live tour",
  resume: "Resume",
  resumeLabel: "Resume live tour",
  replay: "Replay",
  replayLabel: "Replay this chapter",
  hide: "Hide",
  tourLandmark: "Demo tour",
  liveTourHeading: "Live tour",
  replayChapter: "Replay this chapter",
  allChecks: (total: number): string => `All ${formatCount(total)} checks…`,
  allChecksLabel: (total: number): string =>
    `Open all ${formatCount(total)} Tour checks`,
  acts: {
    craft: "Craft & Room",
    formats: "Formats & Broadcast",
    scale: "Scale & Studio",
  },
  roles: {
    sam: { name: "Sam", role: "Writer", chip: "Sam · Writer" },
    dana: { name: "Dana", role: "Showrunner", chip: "Dana · Showrunner" },
    priya: { name: "Priya", role: "Coordinator", chip: "Priya · Coordinator" },
    ana: { name: "Ana", role: "Producer", chip: "Ana · Producer" },
    leo: { name: "Leo", role: "Executive", chip: "Leo · Executive" },
    you: { name: "You", role: "This device", chip: "You · This device" },
  },
  personChipLabel: (fullName: string): string =>
    `Signed in as ${fullName} — switch person`,
  idleHint: "Exploring freely — start the live tour at any time.",
  popupBlocked: "Allow pop-ups to open a second window, or open in a new tab.",
  serverStopped: "Server stopped — edits stay saved on this device.",
  startServer: "Start server",
  offlineLocal: "Offline — saved on this device.",
  pausedYourTurn: "Paused — your turn",
  settled: "Live — explore here, or click Next.",
  heavyPreparing:
    "Book (291 pages) live now — 2,000 pages preparing in the background.",
  heavyReady: "Long book (2,000 pages) ready.",
  openHeavyBook: "Open long book (2,000 pages)",
  curtainCall:
    "Tour complete — keep writing here, Restart, or open a Clean workspace.",
  cleanWorkspace: "Clean workspace",
  startCleanWorkspace: "Start in a clean workspace",
  startCleanWorkspaceLabel: "Dismiss Demo and Tour and open Your desk",
  chapters: SHOWCASE_CHAPTERS,
  captions: SHOWCASE_CAPTIONS,
  controls: {
    trigger: "Controls",
    triggerLabel: "Live controls",
    themeHeading: "Theme & polarity",
    themeLight: "Light",
    themeDark: "Dark",
    paletteStudio: "Studio",
    paletteClothbound: "Clothbound",
    paletteNightfreq: "Night frequency",
    allPalettes: "All 24…",
    themeHint: "Yours only — collaborators keep their own theme.",
    playback: "Playback",
    speedSlow: "0.75×",
    speedNormal: "1×",
    speedFast: "1.5×",
    autoAdvance: "Auto-advance chapters",
    playbackHint: "Adjusts live tour pacing.",
    openSecondWindow: (name: string): string => `Open second window as ${name}`,
    copyLink: "Copy link",
    copiedLink: "Copied",
    copySecondWindowLinkLabel: (name: string): string =>
      `Copy link to open as ${name} in a private window or another browser`,
    secondWindowSessionHint:
      "Opens in a separate tab session, or copy the link for a private window or another browser.",
    writersQuickIdle: "Writers",
    writersQuickActive: (count: number): string =>
      `${formatCount(count)} typing`,
    writersNonScript: "Live writers apply to open scripts.",
    jumpToWritersRoom: "Jump to Ch. 3 Writers' room",
    cleanWorkspaceHint: "Hides Demo and Tour and opens Your desk.",
  },
  feedback: {
    offline: (hasWriters: boolean): string =>
      hasWriters
        ? "Offline — changes stay saved on this device; remote writers paused."
        : "Offline — changes stay saved on this device.",
    slow: "Slow connection — typing stays fast on this device while sync trails.",
    online: "Back online — waiting changes merged cleanly.",
    writersJoined: (count: number): string =>
      count === 1
        ? "1 writer joined this script — watch their caret move while typing stays fast."
        : `${formatCount(count)} writers joined this script — watch carets move while typing stays fast.`,
    writersStopped: "Demo writers stopped.",
    serverStopped:
      "Server stopped — nothing synced is lost; keep writing on this device.",
    serverRunning:
      "Server running — reconnecting this window and syncing waiting changes.",
    secondWindow: (name: string): string =>
      `Opened second window as ${name} — watch changes merge side by side.`,
    theme: (palette: string, polarity: string): string =>
      `Switched to ${palette} (${polarity}) — personal to you; page breaks stay put.`,
    speed: (label: string): string => `Tour pacing set to ${label}.`,
    autoAdvance: (on: boolean): string =>
      on
        ? "Auto-advance on — chapters move forward automatically."
        : "Auto-advance off.",
    resetting:
      "Resetting the demo… Every workspace returns to its seeded state.",
  },
  sr: {
    popupBlocked: "Pop-up blocked. Use Open in a new tab.",
    serverStopped: "Server stopped. Your edits remain saved on this device.",
    offline: "Offline. Changes stay saved on this device.",
    yourTurn: "Tour paused. The desk is yours.",
    settled: "Chapter finished. Explore here or choose Next.",
    heavyPreparing:
      "Book (291 pages) open while the long book (2,000 pages) prepares in the background.",
    heavyReady: "The long book (2,000 pages) is ready to open.",
    curtainCall:
      "Tour complete. Keep writing, restart, or open a clean workspace.",
  },
  connectionToggle: {
    onlineLabel: "Online — click to switch offline",
    offlineLabel: "Offline — click to go online",
    slowLabel: "Slow — click to go online",
    onlineHint: "Currently online — click to switch offline.",
    offlineHint: "Currently offline — click to go online.",
    slowHint: "Slow connection — click to go online.",
  },
  spotlight: {
    putCaret: "Put caret here",
    typeHere: "Type here",
    toggleHere: "Toggle here",
    lookHere: "Look here",
    clickHere: "Click here",
    typing: (sample: string): string => `Typing ${sample}…`,
    clicking: (label: string): string => `Clicking ${label}`,
    selecting: (sample: string): string => `Selecting ${sample}`,
    toggling: (on: boolean): string => (on ? "Turning on" : "Turning off"),
    movingTo: (dest: string): string => `Moving to ${dest}`,
    editingHere: "Editing here",
  },
} as const;
