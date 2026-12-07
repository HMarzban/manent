// Words and metadata for Manent's brand identity, 24 studio themes, Hidden Gem whispers and CC BY 3.0 icon credits.
import type { PaletteCopy } from "@manent/i18n";
import type { FormatPaletteKey, StudioPaletteId } from "@manent/settings";

export const BRAND_WORDS = Object.freeze({
  name: "Manent",
  ligatureTail: "anent",
  motto: "Scripta manent",
  tagline: "Write anywhere. Lose nothing.",
} as const);

export type StudioPaletteCategory =
  "all" | "film" | "tv" | "news" | "books" | "stage" | "podcast" | "games";

export interface StudioPaletteMeta {
  readonly id: StudioPaletteId;
  readonly categories: readonly Exclude<StudioPaletteCategory, "all">[];
  readonly iconName: string;
  readonly iconAuthor: string;
}

export interface StudioPaletteEntry extends StudioPaletteMeta, PaletteCopy {}

export const STUDIO_CATEGORY_LABELS: Readonly<
  Record<StudioPaletteCategory, string>
> = Object.freeze({
  all: "All",
  film: "Film",
  tv: "TV and shows",
  news: "News",
  books: "Books",
  stage: "Stage play",
  podcast: "Podcast",
  games: "Games",
});

export const STUDIO_CATEGORY_ORDER: readonly StudioPaletteCategory[] =
  Object.freeze([
    "all",
    "film",
    "tv",
    "news",
    "books",
    "stage",
    "podcast",
    "games",
  ]);

const ALL_CATEGORIES = Object.freeze([
  "film",
  "tv",
  "news",
  "books",
  "stage",
  "podcast",
  "games",
] as const);

type PaletteCategory = Exclude<StudioPaletteCategory, "all">;
type MetaTuple = readonly [
  StudioPaletteId,
  readonly PaletteCategory[],
  string,
  string,
];

const PALETTE_META_TUPLES: readonly MetaTuple[] = [
  ["studio", ALL_CATEGORIES, "fountain-pen", "Delapouite"],
  ["hyperdrive", ["film"], "light-sabers", "Lorc"],
  ["starfleet", ["film", "tv"], "starfighter", "Delapouite"],
  ["celluloid", ["film"], "film-projector", "Delapouite"],
  ["nightwire", ["film", "games"], "sheep", "Delapouite"],
  ["viridian", ["tv"], "maze", "Lorc"],
  ["marquee", ["tv"], "star-swirl", "Lorc"],
  ["newsdesk", ["news"], "radio-tower", "Delapouite"],
  ["breakingdesk", ["news"], "satellite-communication", "Delapouite"],
  ["broadsheet", ["news"], "newspaper", "Delapouite"],
  ["telegraph", ["news"], "aerial-signal", "Lorc"],
  ["sylvan", ["books"], "elven-castle", "Delapouite"],
  ["clothbound", ["books"], "open-book", "Lorc"],
  ["ambercourt", ["books"], "chess-queen", "Skoll"],
  ["seaandink", ["books"], "compass", "Lorc"],
  ["copperplate", ["books"], "scroll-quill", "Lorc"],
  ["proscenium", ["stage"], "theater-curtains", "Delapouite"],
  ["globetimber", ["stage"], "quill-ink", "Lorc"],
  ["velvetbox", ["stage"], "harp", "Lorc"],
  ["soundbooth", ["podcast"], "old-microphone", "Delapouite"],
  ["reeltoreel", ["podcast"], "audio-cassette", "Delapouite"],
  ["nightfreq", ["podcast"], "radar-sweep", "Lorc"],
  ["chiaroscuro", ["games"], "dice-twenty-faces-twenty", "Delapouite"],
  ["nocturne", ["games"], "moon-orbit", "Lorc"],
];

/** Invariant per-palette metadata (IDs, categories and CC BY 3.0 icon attribution), declared once across all locales. */
export const STUDIO_PALETTE_META: readonly StudioPaletteMeta[] = Object.freeze(
  PALETTE_META_TUPLES.map(([id, categories, iconName, iconAuthor]) =>
    Object.freeze({ id, categories, iconName, iconAuthor }),
  ),
);

/** Canonical English copy for the 24 studio themes; non-English overlays override only these four fields. */
export const STUDIO_PALETTE_COPY: Readonly<
  Record<StudioPaletteId, PaletteCopy>
> = Object.freeze({
  studio: {
    name: "Studio",
    badge: "Default",
    tagline: "Warm archival paper and cobalt focus",
    whisper: "Two brads, three holes and a clean first draft.",
  },
  hyperdrive: {
    name: "Twin suns",
    badge: "Film",
    tagline: "Binary-sunset ochre and warm desert ink",
    whisper: "A long time ago, on page one of the draft.",
  },
  starfleet: {
    name: "Starlog",
    badge: "Film",
    tagline: "Warm console amber and calm slate",
    whisper: "Stardate today. Draft in progress.",
  },
  celluloid: {
    name: "Celluloid",
    badge: "Film",
    tagline: "Desert sand, copper ink and archival film",
    whisper:
      "Sixty-five millimetres, desert light and a clean cut before dawn.",
  },
  nightwire: {
    name: "Electric sheep",
    badge: "Film and games",
    tagline: "Rain-glass slate and calibrated cyan",
    whisper: "Rain on the glass, calibrated cyan and quiet dreams.",
  },
  viridian: {
    name: "Cold harbour",
    badge: "TV and shows",
    tagline: "Quiet corridor teal and crisp white",
    whisper: "Please try to enjoy each scene equally.",
  },
  marquee: {
    name: "Fifty-third",
    badge: "TV and shows",
    tagline: "Stained-glass indigo and stage gold",
    whisper: "Beneath the dome — cue cards ready in five.",
  },
  newsdesk: {
    name: "Dateline",
    badge: "News",
    tagline: "Broadcast slate and crisp cerulean",
    whisper: "Top of the hour — sharp copy, straight face.",
  },
  breakingdesk: {
    name: "Breaking desk",
    badge: "News",
    tagline: "Evening navy and calm desk crimson",
    whisper: "Key bulletin ready — crisp copy, calm hands.",
  },
  broadsheet: {
    name: "Broadsheet",
    badge: "News",
    tagline: "Gentle blush broadsheet and claret ink",
    whisper: "Broadsheet on the desk — verify twice, print once.",
  },
  telegraph: {
    name: "Telegraph",
    badge: "News",
    tagline: "Wire-service slate and signal teal",
    whisper: "Clatter of the wire — clear facts, clean paragraphs.",
  },
  sylvan: {
    name: "West march",
    badge: "Books",
    tagline: "Lantern parchment and deep forest green",
    whisper: "The faithful chronicle — amber light, chapter by chapter.",
  },
  clothbound: {
    name: "Clothbound",
    badge: "Books",
    tagline: "Sewn linen paper and library cobalt",
    whisper: "Sewn binding, uncut edges and a quiet library desk.",
  },
  ambercourt: {
    name: "Amber court",
    badge: "Books",
    tagline: "Warm ivory stone and royal violet",
    whisper: "Walk the pattern steadily, page by page.",
  },
  seaandink: {
    name: "Sea and ink",
    badge: "Books",
    tagline: "Sea-salt paper and maritime indigo",
    whisper: "Only in silence the word — chart the outer reach.",
  },
  copperplate: {
    name: "Copperplate",
    badge: "Books",
    tagline: "Archival cream and iron-gall rust",
    whisper: "Steady lines set in archival ink.",
  },
  proscenium: {
    name: "Ghost light",
    badge: "Stage play",
    tagline: "Playbill cream and velvet crimson",
    whisper: "The ghost light stays lit till the final curtain.",
  },
  globetimber: {
    name: "Globe timber",
    badge: "Stage play",
    tagline: "Oak-warm folio and folio burgundy",
    whisper: "Quill ink and afternoon daylight on the stage.",
  },
  velvetbox: {
    name: "Velvet box",
    badge: "Stage play",
    tagline: "Champagne silk and royal plum",
    whisper: "Overture in two — quiet in the stalls.",
  },
  soundbooth: {
    name: "Green room",
    badge: "Podcast",
    tagline: "Acoustic foam warmth and studio amber",
    whisper: "Levels steady at minus twelve; quiet in the booth.",
  },
  reeltoreel: {
    name: "Reel to reel",
    badge: "Podcast",
    tagline: "Analogue tape warmth and meter copper",
    whisper: "Fifteen inches per second — warm tape, steady needles.",
  },
  nightfreq: {
    name: "Night frequency",
    badge: "Podcast",
    tagline: "Late-night dial slate and soft phosphor",
    whisper: "Past midnight — calm phosphor on the dial.",
  },
  chiaroscuro: {
    name: "Gilded die",
    badge: "Games",
    tagline: "Graph-paper parchment and gilded brass",
    whisper: "Graph paper, twenty facets and ink set in gold.",
  },
  nocturne: {
    name: "Crossroads",
    badge: "Games",
    tagline: "Lantern indigo and moonlit slate",
    whisper: "By lantern light and sea mist, every path kept.",
  },
});

/** Combines invariant `STUDIO_PALETTE_META` with localized copy, falling back per palette to canonical English. */
export function mergeStudioPalettes(
  overrides: Readonly<Partial<Record<StudioPaletteId, PaletteCopy>>>,
): readonly StudioPaletteEntry[] {
  return Object.freeze(
    STUDIO_PALETTE_META.map((meta) =>
      Object.freeze({
        ...meta,
        ...(overrides[meta.id] ?? STUDIO_PALETTE_COPY[meta.id]),
      }),
    ),
  );
}

export const STUDIO_PALETTES: readonly StudioPaletteEntry[] =
  mergeStudioPalettes(STUDIO_PALETTE_COPY);

export const FORMAT_PALETTE_LABELS: Readonly<Record<FormatPaletteKey, string>> =
  Object.freeze({
    screenplay: "Screenplay",
    multicam: "Multi-camera",
    stage: "Stage play",
    manuscript: "Manuscript",
    animation: "Animation",
    variety: "Variety and podcast",
    game: "Game script",
    ink: "Ink",
    show: "Show rundown",
    news: "News rundown",
  });

export const APPEARANCE_STUDIO_WORDS = Object.freeze({
  schemeHeading: "Theme",
  schemeLead: "Choose how Manent sits on your desk.",
  darkMode: "Dark",
  lightMode: "Light",
  followSystem: "Follow system",
  manualScheme: (label: string): string => `Manual (${label})`,
  whitePageLabel: "White page in dark theme",
  whitePageLead: "Daylight sheet on a dark desk.",
  whitePageLightHint: "Applies when Dark is active.",
  gemsLabel: "Theme hidden gems",
  gemsLead: "Subtle collector emblems and quiet genre whispers.",
  paletteHeading: "App theme",
  paletteLead:
    "Calibrated for long sessions: low-glare surfaces, steady contrast and soft darks.",
  filterLabel: "Filter themes by category",
  proofHeading: "Scene 14",
  proofSelected: "Selected",
  proofComment: "Comment",
  proofAdded: "Added",
  proofRemoved: "Removed",
  autoFormatLabel: "Match each project's format",
  autoFormatLead:
    "Switch themes automatically to suit the kind of script you open.",
  formatMapHeading: "Theme for each format",
  projectOverridesHeading: "Personal project themes",
  projectOverridesNote: "Yours only — collaborators keep their own theme.",
  projectOverridesEmpty: "Every project currently follows its format theme.",
  matchFormatAction: "Match format",
  iconCreditsHeading: "Icon credits",
  iconCreditsLead:
    "Theme hidden gem emblems from game-icons.net under CC BY 3.0.",
  iconCreditsToggle: "Show icon credits",
  paginationGuarantee:
    "Themes change colour and subtle emblems only — line breaks, margins and page counts stay identical across every theme, and print always uses white archival paper.",
  newProjectThemeHint: (themeName: string): string => `Theme: ${themeName}`,
  gemTrigger: (themeName: string): string => `${themeName} hidden gem`,
  gemReplay: "Play again",
  gemOpenAppearance: "Change theme",
  gemApplyTheme: "Apply theme",
  gemPrevious: "Previous theme",
  gemNext: "Next theme",
  gemSoundOn: "Sound on",
  gemSoundOff: "Sound off",
  gemKeptCount: (kept: number, total: number): string =>
    kept >= total ? `All ${total} kept` : `${kept} of ${total} kept`,
  gemClose: "Close",
  gemEdition: (index: number, total: number): string =>
    `${String(index).padStart(2, "0")} / ${String(total).padStart(2, "0")}`,
  gemCredit: (author: string): string => `${author} · CC BY 3.0`,
} as const);
