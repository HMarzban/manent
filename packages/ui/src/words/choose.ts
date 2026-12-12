// Words for Choose who you are: studio craft pillars, persona desk summaries and miniature sheet lines.
import { formatCount } from "./format.ts";

export interface ChoosePillar {
  readonly title: string;
  readonly body: string;
}

export interface ChooseSpotlightCopy {
  readonly deskTitle: string;
  readonly revisionLabel: string;
  readonly workspaceSummary: string;
  readonly craftLine: string;
  readonly tags: readonly string[];
  readonly sheetPage: string;
  readonly sheetHeading: string;
  readonly sheetLine: string;
  readonly sheetSpeaker: string;
  readonly sheetDialogue: string;
  readonly sheetNote: string;
}

const CLEAN_SPOTLIGHT_DESKTOP: ChooseSpotlightCopy = Object.freeze({
  deskTitle: "Your desk · Clean workspace",
  revisionLabel: "Blank workspace",
  workspaceSummary: "Empty · No Demo bar or Tour",
  craftLine:
    "A quiet desk with no Demo bar, no Tour and no demo scripts. Turn Demo and Tour back on any time in Preferences.",
  tags: ["No Demo bar", "No Tour", "On this device"],
  sheetPage: "1.",
  sheetHeading: "INT. STUDIO DESK - DAY",
  sheetLine: "A clean page on your own desk. Nothing leaves this device.",
  sheetSpeaker: "",
  sheetDialogue: "",
  sheetNote: "",
});

const CLEAN_SPOTLIGHT_WEB: ChooseSpotlightCopy = Object.freeze({
  ...CLEAN_SPOTLIGHT_DESKTOP,
  tags: ["No Demo bar", "No Tour", "In this browser"],
  sheetLine: "A clean page on your own desk, kept in this browser.",
});

export const CHOOSE_WORDS = Object.freeze({
  chooseTitle: "Choose who you are",
  chooseHintWeb:
    "Write from this browser, try the tour or pick a demo person. Each tab can use a different person.",
  chooseHintDesktop:
    "Write on this device, try the tour or pick a demo person. You can switch at any time.",
  chooseUnreachable: "Can't reach Manent. Start the server, then choose again.",
  chosen: "Chosen",
  youName: "You",
  personaTitle: (_userId: string, fallback: string): string => fallback,
  deskRegion: "Desk",
  themeSwitchLabel: "Theme",
  languageSwitchLabel: "Language",
  stepLanguageLabel: "Language",
  stepPersonLabel: "Pick a person",
  studioSeedSummary: (studio: string, count: number): string =>
    count === 1
      ? `${studio} · 1 project`
      : `${studio} · ${formatCount(count)} projects`,
  footerLabel: "Get Manent",
  footerDesktopTitle: "Get desktop app",
  footerDesktopBody: "Mac, Windows and Linux",
  footerPwaInstalled: "Installed app",
  footerPwaFallback: "Works offline in this browser",
  footerGithubTitle: "GitHub",
  footerGithubBody: "Public source and builds",
  pillarsLabel: "What is inside",
  studioSpecs: ["8 formats", "5 languages", "3 calendars", "24 themes"],
  pillars: [
    {
      title: "Pages as they print",
      body: "Check the pages of scripts written from left to right before you export a PDF.",
    },
    {
      title: "Offline first, live sync",
      body: "Every change saves on this device first and syncs across open tabs.",
    },
    {
      title: "Built for the room",
      body: "Page locks, revision colours, full history, rundowns and prompter.",
    },
  ],
  pillarsDesktop: [
    {
      title: "Pages as they print",
      body: "Check the pages of scripts written from left to right before you export a PDF.",
    },
    {
      title: "Offline first, live sync",
      body: "Every change saves on this device first and syncs when the server is online.",
    },
    {
      title: "Built for the room",
      body: "Page locks, revision colours, full history, rundowns and prompter.",
    },
  ],
  tourTip:
    "Once inside, open Tour in the side panel for ways to try Manent — or open a second tab as another person to see live cursors.",
  tourTipDesktop:
    "Once inside, open Tour in the side panel for ways to try Manent — or open Manent in a browser to see live cursors side by side.",
  rundownRows: [
    { code: "01", label: "News bulletin", time: "01:30" },
    { code: "02", label: "Harbour report", time: "02:15" },
    { code: "03", label: "Studio close", time: "00:45" },
  ],
  rundownTotal: "04:30",
  rundownBadge: "On prompter",
  blankOpening: "INT. STUDIO DESK - DAY",
  cleanWorkspaceTitle: "Start in a clean workspace",
  cleanWorkspaceName: "Clean workspace",
  cleanWorkspaceBodyWeb:
    "Removes the Demo bar and Tour — an empty workspace kept in this browser.",
  cleanWorkspaceBodyDesktop:
    "Removes the Demo bar and Tour — an empty workspace kept on this device.",
  cleanWorkspaceOpening: "Opening your workspace…",
  cleanSpotlightWeb: CLEAN_SPOTLIGHT_WEB,
  cleanSpotlightDesktop: CLEAN_SPOTLIGHT_DESKTOP,
  fallback: {
    deskTitle: "Studio desk",
    revisionLabel: "White draft",
    workspaceSummary: "Ready to open",
    craftLine: "Pick this person to open the Library and start writing.",
    tags: ["Offline first", "Live sync"],
    sheetPage: "1.",
    sheetHeading: "INT. STUDIO DESK - DAY",
    sheetLine: "Clean paper sits ready on the desk.",
    sheetSpeaker: "WRITER",
    sheetDialogue: "Every word stays on this device first.",
    sheetNote: "",
  } satisfies ChooseSpotlightCopy,
  personas: {
    dana: {
      deskTitle: "Writers' room · The Long Night",
      revisionLabel: "White draft",
      workspaceSummary: "Writers' room · 46 projects",
      craftLine:
        "Set workspace roles, shared styles, review rounds and the full studio slate.",
      tags: ["Workspace owner", "Board and outline", "Review rounds"],
      sheetPage: "14.",
      sheetHeading: "INT. WRITERS' ROOM - DAY",
      sheetLine: "Cards line the board. Two cursors move on the same page.",
      sheetSpeaker: "DANA",
      sheetDialogue: "Keep the harbour beat — hold the turn for Act 2.",
      sheetNote: "",
    },
    sam: {
      deskTitle: "Sam's desk · Film, book and stage",
      revisionLabel: "Working draft",
      workspaceSummary: "Sam's desk · Writers' room",
      craftLine:
        "Write across film, book, podcast, stage play and Ink, with alternates and private copies.",
      tags: ["Film and book", "Alternates", "Private copy"],
      sheetPage: "1.",
      sheetHeading: "EXT. HARBOUR - DAWN",
      sheetLine:
        "Sea mist moves across the stone glass. A quiet lantern light.",
      sheetSpeaker: "SAM",
      sheetDialogue: "Leave before the first light reaches the harbour.",
      sheetNote: "Saved on this device",
    },
    priya: {
      deskTitle: "The Long Night · Blue pages",
      revisionLabel: "Blue revision",
      workspaceSummary: "Writers' room · 46 projects",
      craftLine:
        "Lock pages and scenes, issue revision drafts and export Sides PDFs.",
      tags: ["Page lock", "Revision colours", "Sides PDF"],
      sheetPage: "42A.",
      sheetHeading: "34A  INT. HARBOUR ROOM - NIGHT  34A",
      sheetLine: "Cold rain moves across the outer glass.",
      sheetSpeaker: "PRIYA",
      sheetDialogue: "Hold the page lock — blue pages go out in five minutes.",
      sheetNote: "*",
    },
    leo: {
      deskTitle: "Writers' room · Comment round",
      revisionLabel: "Can comment",
      workspaceSummary: "Writers' room · 6 projects",
      craftLine:
        "Read drafts, leave comments in review rounds and follow live read-only rundowns.",
      tags: ["Can comment", "Review rounds", "Read-only rundown"],
      sheetPage: "28.",
      sheetHeading: "INT. ROOM - EVENING",
      sheetLine: "Rain moves across the glass. Silence holds at the desk.",
      sheetSpeaker: "LEO",
      sheetDialogue: "Nobody signed the page after the last draft.",
      sheetNote: "Sharp turn — keep this beat early in Scene 6.",
    },
    ana: {
      deskTitle: "News · Evening bulletin",
      revisionLabel: "Live rundown",
      workspaceSummary: "Writers' room · News",
      craftLine:
        "Time live show and news rundowns, add pictures and control the prompter.",
      tags: ["Timed rundown", "Pictures", "Prompter"],
      sheetPage: "LIVE",
      sheetHeading: "EVENING BULLETIN",
      sheetLine: "Timed live and sent straight to the prompter.",
      sheetSpeaker: "ANA",
      sheetDialogue: "Top of the hour — rain moves across the harbour.",
      sheetNote: "04:30",
    },
    you: {
      deskTitle: "Your desk · Blank page",
      revisionLabel: "Blank workspace",
      workspaceSummary: "Your desk · Empty",
      craftLine:
        "Start a blank script or import FDX, Fountain, Word or plain text on a quiet desk.",
      tags: ["Blank workspace", "Import files", "On this device"],
      sheetPage: "1.",
      sheetHeading: "INT. STUDIO DESK - DAY",
      sheetLine: "A clean page on your own desk. Nothing leaves this device.",
      sheetSpeaker: "",
      sheetDialogue: "",
      sheetNote: "",
    },
  } as Readonly<Record<string, ChooseSpotlightCopy>>,
} as const);

export function pillarsFor(desktop: boolean): readonly ChoosePillar[] {
  return desktop ? CHOOSE_WORDS.pillarsDesktop : CHOOSE_WORDS.pillars;
}

export function tourTipFor(desktop: boolean): string {
  return desktop ? CHOOSE_WORDS.tourTipDesktop : CHOOSE_WORDS.tourTip;
}

export function cleanWorkspaceBodyFor(desktop: boolean): string {
  return desktop
    ? CHOOSE_WORDS.cleanWorkspaceBodyDesktop
    : CHOOSE_WORDS.cleanWorkspaceBodyWeb;
}

export function cleanSpotlightFor(desktop: boolean): ChooseSpotlightCopy {
  return desktop
    ? CHOOSE_WORDS.cleanSpotlightDesktop
    : CHOOSE_WORDS.cleanSpotlightWeb;
}
