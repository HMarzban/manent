// Complete native Persian (fa) UI word-table catalog covering 100% of FullUiLocaleCatalog.
import type { FullUiLocaleCatalog } from "../../i18n-react/catalog.ts";
import {
  FA_ACCOUNT,
  FA_API_KEYS,
  FA_DESKTOP,
  FA_DIALOG,
  FA_KEY_PROBE,
  FA_NOTIFICATIONS,
  FA_WORKSPACE,
} from "./account-workspace.ts";
import {
  FA_APPEARANCE_STUDIO,
  FA_BRAND,
  FA_CHOOSE,
  FA_FORMAT_PALETTE_LABELS,
  FA_STUDIO_CATEGORY_LABELS,
} from "./brand-appearance.ts";
import { FA_COMMENTS, FA_SUGGESTIONS } from "./comments.ts";
import { FA_DEMO, FA_TOUR } from "./demo-tour.ts";
import {
  FA_BESIDE,
  FA_DOCUMENT,
  FA_FOCUS_MODE,
  FA_MENU,
  FA_READOUT,
  FA_SELECTION,
} from "./document.ts";
import { FA_DRAFTS, FA_READER, FA_SEND } from "./drafts-reader.ts";
import {
  FA_EDITOR,
  FA_GRAPHICS,
  FA_HEADER_FOOTER,
  FA_LAYOUT_SETTINGS,
} from "./editor.ts";
import { FA_HISTORY } from "./history.ts";
import { FA_IMPORT, FA_KEPT_LABELS, FA_UNREAD_LABELS } from "./import.ts";
import { FA_GAME_EXPORTS, FA_INK, FA_PALETTE } from "./ink-palette.ts";
import {
  FA_ARCHIVE,
  FA_LIBRARY,
  FA_LIBRARY_FILES,
  FA_NEW_PROJECT_CARDS,
  FA_SEARCH,
} from "./library.ts";
import {
  FA_CHECKS,
  FA_FACTS,
  FA_FIND,
  FA_NAMES,
  FA_OUTLINE,
  FA_PLACE,
} from "./names-checks.ts";
import { FA_MESSAGES } from "./messages.ts";
import { FA_PREFERENCES } from "./preferences.ts";
import { FA_PRODUCTION, FA_PRODUCTION_OUTPUTS } from "./production.ts";
import { FA_PROJECT } from "./project.ts";
import {
  FA_BROADCAST_MOS,
  FA_PROMPTER,
  FA_PROMPTER_CONTROL,
  FA_PROMPTER_FILES,
  FA_PROMPTER_WINDOW,
  FA_SHOW_TEMPLATE,
  FA_TIMING,
} from "./prompter.ts";
import { FA_PROMPTER_APPROVAL } from "./prompter-approval.ts";
import {
  FA_COPIES,
  FA_PRESENT,
  FA_ROOM,
  FA_ROOM_LOG,
  FA_ROOM_LOG_TAG,
} from "./room-copies.ts";
import { FA_RUNDOWN_HISTORY, FA_RUNDOWN_SEND } from "./rundown-send.ts";
import { FA_RUNDOWN } from "./rundown.ts";
import {
  FA_ASSIGNMENT,
  FA_MATERIAL,
  FA_SCENES,
  FA_SCENE_MOVE,
  FA_SORTABLE,
} from "./scenes-material.ts";
import { FA_BOARD, FA_SERIES } from "./series-board.ts";
import {
  FA_CLOSE,
  FA_LINKS,
  FA_REVIEW,
  FA_SHARING,
  FA_STATUS,
  FA_SYNC_CENTRE,
} from "./sharing.ts";
import { FA_SHOWCASE } from "./showcase.ts";
import { FA_WRITING, FA_WRITING_TOOLS } from "./writing.ts";

export const UI_LOCALE: FullUiLocaleCatalog = Object.freeze({
  account: FA_ACCOUNT,
  apiKeys: FA_API_KEYS,
  appearanceStudio: FA_APPEARANCE_STUDIO,
  archive: FA_ARCHIVE,
  assignment: FA_ASSIGNMENT,
  beside: FA_BESIDE,
  board: FA_BOARD,
  brand: FA_BRAND,
  broadcastMos: FA_BROADCAST_MOS,
  checks: FA_CHECKS,
  choose: FA_CHOOSE,
  close: FA_CLOSE,
  comments: FA_COMMENTS,
  copies: FA_COPIES,
  demo: FA_DEMO,
  desktop: FA_DESKTOP,
  dialog: FA_DIALOG,
  document: FA_DOCUMENT,
  drafts: FA_DRAFTS,
  editor: FA_EDITOR,
  facts: FA_FACTS,
  find: FA_FIND,
  focusMode: FA_FOCUS_MODE,
  formatPaletteLabels: FA_FORMAT_PALETTE_LABELS,
  gameExports: FA_GAME_EXPORTS,
  graphics: FA_GRAPHICS,
  headerFooter: FA_HEADER_FOOTER,
  history: FA_HISTORY,
  import: FA_IMPORT,
  ink: FA_INK,
  keptLabels: FA_KEPT_LABELS,
  keyProbe: FA_KEY_PROBE,
  layoutSettings: FA_LAYOUT_SETTINGS,
  library: FA_LIBRARY,
  libraryFiles: FA_LIBRARY_FILES,
  links: FA_LINKS,
  material: FA_MATERIAL,
  menu: FA_MENU,
  messages: FA_MESSAGES,
  names: FA_NAMES,
  newProjectCards: FA_NEW_PROJECT_CARDS,
  notifications: FA_NOTIFICATIONS,
  outline: FA_OUTLINE,
  palette: FA_PALETTE,
  place: FA_PLACE,
  preferences: FA_PREFERENCES,
  present: FA_PRESENT,
  production: FA_PRODUCTION,
  productionOutputs: FA_PRODUCTION_OUTPUTS,
  project: FA_PROJECT,
  prompter: FA_PROMPTER,
  prompterControl: FA_PROMPTER_CONTROL,
  prompterApproval: FA_PROMPTER_APPROVAL,
  prompterFiles: FA_PROMPTER_FILES,
  prompterWindow: FA_PROMPTER_WINDOW,
  reader: FA_READER,
  readout: FA_READOUT,
  review: FA_REVIEW,
  room: FA_ROOM,
  roomLog: FA_ROOM_LOG,
  roomLogTag: FA_ROOM_LOG_TAG,
  rundown: FA_RUNDOWN,
  rundownHistory: FA_RUNDOWN_HISTORY,
  rundownSend: FA_RUNDOWN_SEND,
  sceneMove: FA_SCENE_MOVE,
  scenes: FA_SCENES,
  search: FA_SEARCH,
  selection: FA_SELECTION,
  send: FA_SEND,
  series: FA_SERIES,
  sharing: FA_SHARING,
  showTemplate: FA_SHOW_TEMPLATE,
  showcase: FA_SHOWCASE,
  sortable: FA_SORTABLE,
  status: FA_STATUS,
  studioCategoryLabels: FA_STUDIO_CATEGORY_LABELS,
  suggestions: FA_SUGGESTIONS,
  syncCentre: FA_SYNC_CENTRE,
  timing: FA_TIMING,
  tour: FA_TOUR,
  unreadLabels: FA_UNREAD_LABELS,
  workspace: FA_WORKSPACE,
  writing: FA_WRITING,
  writingTools: FA_WRITING_TOOLS,
});
