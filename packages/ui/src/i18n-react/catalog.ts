// Canonical English UI word-table registry and strongly-typed catalog contracts for non-English overlays.
import {
  ACCOUNT_WORDS,
  API_KEYS_WORDS,
  APPEARANCE_STUDIO_WORDS,
  ARCHIVE_WORDS,
  ASSIGNMENT_WORDS,
  BESIDE_WORDS,
  BOARD_WORDS,
  BRAND_WORDS,
  BROADCAST_MOS_WORDS,
  CHECKS_WORDS,
  CHOOSE_WORDS,
  CLOSE_WORDS,
  COMMENTS_WORDS,
  COPIES_WORDS,
  DEMO_WORDS,
  DESKTOP_WORDS,
  DIALOG_WORDS,
  DOCUMENT_WORDS,
  DRAFTS_WORDS,
  EDITOR_WORDS,
  FACTS_WORDS,
  FIND_WORDS,
  FOCUS_MODE_WORDS,
  FORMAT_PALETTE_LABELS,
  GAME_EXPORTS_WORDS,
  GRAPHICS_WORDS,
  HEADER_FOOTER_WORDS,
  HISTORY_WORDS,
  IMPORT_WORDS,
  INK_WORDS,
  KEPT_LABELS,
  KEY_PROBE_WORDS,
  LAYOUT_SETTINGS_WORDS,
  LIBRARY_FILES_WORDS,
  LIBRARY_WORDS,
  LINKS_WORDS,
  MATERIAL_WORDS,
  MENU_WORDS,
  MESSAGES_WORDS,
  NAMES_WORDS,
  NEW_PROJECT_CARDS,
  NOTIFICATIONS_WORDS,
  OUTLINE_WORDS,
  PALETTE_WORDS,
  PLACE_WORDS,
  PREFERENCES_WORDS,
  PRESENT_WORDS,
  PRODUCTION_OUTPUTS_WORDS,
  PRODUCTION_WORDS,
  PROJECT_WORDS,
  PROMPTER_APPROVAL_WORDS,
  PROMPTER_CONTROL_WORDS,
  PROMPTER_FILES_WORDS,
  PROMPTER_WINDOW_WORDS,
  PROMPTER_WORDS,
  READER_WORDS,
  READOUT_WORDS,
  REVIEW_WORDS,
  ROOM_LOG_TAG_WORDS,
  ROOM_LOG_WORDS,
  ROOM_WORDS,
  RUNDOWN_HISTORY_WORDS,
  RUNDOWN_SEND_WORDS,
  RUNDOWN_WORDS,
  SCENES_WORDS,
  SCENE_MOVE_WORDS,
  SEARCH_WORDS,
  SELECTION_WORDS,
  SEND_WORDS,
  SERIES_WORDS,
  SHARING_WORDS,
  SHOWCASE_WORDS,
  SHOW_TEMPLATE_WORDS,
  SORTABLE_WORDS,
  STATUS_WORDS,
  STUDIO_CATEGORY_LABELS,
  SUGGESTIONS_WORDS,
  SYNC_CENTRE_WORDS,
  TIMING_WORDS,
  TOUR_WORDS,
  UNREAD_LABELS,
  WORKSPACE_WORDS,
  WRITING_TOOLS_WORDS,
  WRITING_WORDS,
} from "../words/index.ts";

/** Every English UI word table indexed by domain key; `packages/ui/src/words/*.ts` remains the single canonical EN source. */
export const UI_WORDS_EN = Object.freeze({
  account: ACCOUNT_WORDS,
  apiKeys: API_KEYS_WORDS,
  appearanceStudio: APPEARANCE_STUDIO_WORDS,
  archive: ARCHIVE_WORDS,
  assignment: ASSIGNMENT_WORDS,
  beside: BESIDE_WORDS,
  board: BOARD_WORDS,
  brand: BRAND_WORDS,
  broadcastMos: BROADCAST_MOS_WORDS,
  checks: CHECKS_WORDS,
  choose: CHOOSE_WORDS,
  close: CLOSE_WORDS,
  comments: COMMENTS_WORDS,
  copies: COPIES_WORDS,
  demo: DEMO_WORDS,
  desktop: DESKTOP_WORDS,
  dialog: DIALOG_WORDS,
  document: DOCUMENT_WORDS,
  drafts: DRAFTS_WORDS,
  editor: EDITOR_WORDS,
  facts: FACTS_WORDS,
  find: FIND_WORDS,
  focusMode: FOCUS_MODE_WORDS,
  formatPaletteLabels: FORMAT_PALETTE_LABELS,
  gameExports: GAME_EXPORTS_WORDS,
  graphics: GRAPHICS_WORDS,
  headerFooter: HEADER_FOOTER_WORDS,
  history: HISTORY_WORDS,
  import: IMPORT_WORDS,
  ink: INK_WORDS,
  keptLabels: KEPT_LABELS,
  keyProbe: KEY_PROBE_WORDS,
  layoutSettings: LAYOUT_SETTINGS_WORDS,
  library: LIBRARY_WORDS,
  libraryFiles: LIBRARY_FILES_WORDS,
  links: LINKS_WORDS,
  material: MATERIAL_WORDS,
  menu: MENU_WORDS,
  messages: MESSAGES_WORDS,
  names: NAMES_WORDS,
  newProjectCards: NEW_PROJECT_CARDS,
  notifications: NOTIFICATIONS_WORDS,
  outline: OUTLINE_WORDS,
  palette: PALETTE_WORDS,
  place: PLACE_WORDS,
  preferences: PREFERENCES_WORDS,
  present: PRESENT_WORDS,
  production: PRODUCTION_WORDS,
  productionOutputs: PRODUCTION_OUTPUTS_WORDS,
  project: PROJECT_WORDS,
  prompter: PROMPTER_WORDS,
  prompterControl: PROMPTER_CONTROL_WORDS,
  prompterApproval: PROMPTER_APPROVAL_WORDS,
  prompterFiles: PROMPTER_FILES_WORDS,
  prompterWindow: PROMPTER_WINDOW_WORDS,
  reader: READER_WORDS,
  readout: READOUT_WORDS,
  review: REVIEW_WORDS,
  room: ROOM_WORDS,
  roomLog: ROOM_LOG_WORDS,
  roomLogTag: ROOM_LOG_TAG_WORDS,
  rundown: RUNDOWN_WORDS,
  rundownHistory: RUNDOWN_HISTORY_WORDS,
  rundownSend: RUNDOWN_SEND_WORDS,
  sceneMove: SCENE_MOVE_WORDS,
  scenes: SCENES_WORDS,
  search: SEARCH_WORDS,
  selection: SELECTION_WORDS,
  send: SEND_WORDS,
  series: SERIES_WORDS,
  sharing: SHARING_WORDS,
  showTemplate: SHOW_TEMPLATE_WORDS,
  showcase: SHOWCASE_WORDS,
  sortable: SORTABLE_WORDS,
  status: STATUS_WORDS,
  studioCategoryLabels: STUDIO_CATEGORY_LABELS,
  suggestions: SUGGESTIONS_WORDS,
  syncCentre: SYNC_CENTRE_WORDS,
  timing: TIMING_WORDS,
  tour: TOUR_WORDS,
  unreadLabels: UNREAD_LABELS,
  workspace: WORKSPACE_WORDS,
  writing: WRITING_WORDS,
  writingTools: WRITING_TOOLS_WORDS,
});

type WidenStrings<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => WidenStrings<R>
    : T extends readonly (infer U)[]
      ? readonly WidenStrings<U>[]
      : T extends object
        ? { readonly [K in keyof T]: WidenStrings<T[K]> }
        : T;

export type UiWordDomain = keyof typeof UI_WORDS_EN;

export type UiWordTables = {
  readonly [K in UiWordDomain]: WidenStrings<(typeof UI_WORDS_EN)[K]>;
};

/** Full exhaustive UI catalog shape enforced by complete non-English locale bundles. */
export type FullUiLocaleCatalog = UiWordTables;

/** Partial or full UI locale overlay; missing domains or keys fall back cleanly to canonical English. */
export type UiLocaleCatalog = {
  readonly [K in UiWordDomain]?: UiWordTables[K] extends readonly unknown[]
    ? UiWordTables[K]
    : Partial<UiWordTables[K]>;
};

export const EMPTY_UI_CATALOG: UiLocaleCatalog = Object.freeze({});

/** Resolves a word domain from `catalog`, falling back cleanly to `UI_WORDS_EN[domain]` with zero allocation when absent. */
export function resolveWordDomain<K extends UiWordDomain>(
  catalog: UiLocaleCatalog,
  domain: K,
): UiWordTables[K] {
  const base = UI_WORDS_EN[domain] as UiWordTables[K];
  const override = catalog[domain];
  if (override === undefined) return base;
  if (Array.isArray(base) || Array.isArray(override)) {
    return override as UiWordTables[K];
  }
  return { ...base, ...override } as UiWordTables[K];
}
