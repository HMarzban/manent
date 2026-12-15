// Complete French UI locale catalog assembled against the frozen FullUiLocaleCatalog contract.
import type { FullUiLocaleCatalog } from "../../i18n-react/catalog.ts";
import {
  FR_APPEARANCE_STUDIO,
  FR_BRAND,
  FR_FORMAT_PALETTE_LABELS,
  FR_STUDIO_CATEGORY_LABELS,
} from "./appearance.ts";
import { FR_BOARD } from "./board.ts";
import { FR_CHOOSE } from "./choose.ts";
import {
  FR_BESIDE,
  FR_DIALOG,
  FR_FOCUS_MODE,
  FR_KEY_PROBE,
  FR_PALETTE,
  FR_PRESENT,
  FR_SELECTION,
  FR_SORTABLE,
} from "./chrome.ts";
import {
  FR_CLOSE,
  FR_COMMENTS,
  FR_REVIEW,
  FR_STATUS,
  FR_SUGGESTIONS,
  FR_SYNC_CENTRE,
} from "./comments.ts";
import { FR_DEMO, FR_TOUR } from "./demo.ts";
import { FR_DOCUMENT, FR_MENU, FR_READOUT, FR_SEND } from "./document.ts";
import {
  FR_GRAPHICS,
  FR_HEADER_FOOTER,
  FR_LAYOUT_SETTINGS,
  FR_TIMING,
} from "./editor-extras.ts";
import { FR_EDITOR } from "./editor.ts";
import { FR_HISTORY, FR_RUNDOWN_HISTORY } from "./history.ts";
import {
  FR_GAME_EXPORTS,
  FR_IMPORT,
  FR_INK,
  FR_KEPT_LABELS,
  FR_UNREAD_LABELS,
} from "./import-games.ts";
import {
  FR_ARCHIVE,
  FR_LIBRARY,
  FR_LIBRARY_FILES,
  FR_NEW_PROJECT_CARDS,
  FR_SEARCH,
} from "./library.ts";
import { FR_MESSAGES } from "./messages.ts";
import { FR_CHECKS, FR_FACTS, FR_NAMES } from "./names-checks.ts";
import {
  FR_ASSIGNMENT,
  FR_FIND,
  FR_OUTLINE,
  FR_PLACE,
  FR_SCENES,
  FR_SCENE_MOVE,
} from "./navigation.ts";
import { FR_ACCOUNT, FR_DESKTOP, FR_PREFERENCES } from "./preferences.ts";
import { FR_PRODUCTION, FR_PRODUCTION_OUTPUTS } from "./production.ts";
import { FR_PROJECT, FR_SERIES } from "./project.ts";
import {
  FR_PROMPTER,
  FR_PROMPTER_CONTROL,
  FR_PROMPTER_FILES,
  FR_PROMPTER_WINDOW,
} from "./prompter.ts";
import { FR_PROMPTER_APPROVAL } from "./prompter-approval.ts";
import { FR_ROOM, FR_ROOM_LOG, FR_ROOM_LOG_TAG } from "./room.ts";
import {
  FR_BROADCAST_MOS,
  FR_RUNDOWN_SEND,
  FR_SHOW_TEMPLATE,
} from "./rundown-send.ts";
import { FR_RUNDOWN } from "./rundown.ts";
import { FR_DRAFTS, FR_LINKS, FR_READER, FR_SHARING } from "./sharing.ts";
import { FR_SHOWCASE } from "./showcase.ts";
import { FR_API_KEYS, FR_NOTIFICATIONS, FR_WORKSPACE } from "./workspace.ts";
import {
  FR_COPIES,
  FR_MATERIAL,
  FR_WRITING,
  FR_WRITING_TOOLS,
} from "./writing.ts";

export const UI_LOCALE: FullUiLocaleCatalog = Object.freeze({
  account: FR_ACCOUNT,
  apiKeys: FR_API_KEYS,
  appearanceStudio: FR_APPEARANCE_STUDIO,
  archive: FR_ARCHIVE,
  assignment: FR_ASSIGNMENT,
  beside: FR_BESIDE,
  board: FR_BOARD,
  brand: FR_BRAND,
  broadcastMos: FR_BROADCAST_MOS,
  checks: FR_CHECKS,
  choose: FR_CHOOSE,
  close: FR_CLOSE,
  comments: FR_COMMENTS,
  copies: FR_COPIES,
  demo: FR_DEMO,
  desktop: FR_DESKTOP,
  dialog: FR_DIALOG,
  document: FR_DOCUMENT,
  drafts: FR_DRAFTS,
  editor: FR_EDITOR,
  facts: FR_FACTS,
  find: FR_FIND,
  focusMode: FR_FOCUS_MODE,
  formatPaletteLabels: FR_FORMAT_PALETTE_LABELS,
  gameExports: FR_GAME_EXPORTS,
  graphics: FR_GRAPHICS,
  headerFooter: FR_HEADER_FOOTER,
  history: FR_HISTORY,
  import: FR_IMPORT,
  ink: FR_INK,
  keptLabels: FR_KEPT_LABELS,
  keyProbe: FR_KEY_PROBE,
  layoutSettings: FR_LAYOUT_SETTINGS,
  library: FR_LIBRARY,
  libraryFiles: FR_LIBRARY_FILES,
  links: FR_LINKS,
  material: FR_MATERIAL,
  menu: FR_MENU,
  messages: FR_MESSAGES,
  names: FR_NAMES,
  newProjectCards: FR_NEW_PROJECT_CARDS,
  notifications: FR_NOTIFICATIONS,
  outline: FR_OUTLINE,
  palette: FR_PALETTE,
  place: FR_PLACE,
  preferences: FR_PREFERENCES,
  present: FR_PRESENT,
  production: FR_PRODUCTION,
  productionOutputs: FR_PRODUCTION_OUTPUTS,
  project: FR_PROJECT,
  prompter: FR_PROMPTER,
  prompterControl: FR_PROMPTER_CONTROL,
  prompterApproval: FR_PROMPTER_APPROVAL,
  prompterFiles: FR_PROMPTER_FILES,
  prompterWindow: FR_PROMPTER_WINDOW,
  reader: FR_READER,
  readout: FR_READOUT,
  review: FR_REVIEW,
  room: FR_ROOM,
  roomLog: FR_ROOM_LOG,
  roomLogTag: FR_ROOM_LOG_TAG,
  rundown: FR_RUNDOWN,
  rundownHistory: FR_RUNDOWN_HISTORY,
  rundownSend: FR_RUNDOWN_SEND,
  sceneMove: FR_SCENE_MOVE,
  scenes: FR_SCENES,
  search: FR_SEARCH,
  selection: FR_SELECTION,
  send: FR_SEND,
  series: FR_SERIES,
  sharing: FR_SHARING,
  showTemplate: FR_SHOW_TEMPLATE,
  showcase: FR_SHOWCASE,
  sortable: FR_SORTABLE,
  status: FR_STATUS,
  studioCategoryLabels: FR_STUDIO_CATEGORY_LABELS,
  suggestions: FR_SUGGESTIONS,
  syncCentre: FR_SYNC_CENTRE,
  timing: FR_TIMING,
  tour: FR_TOUR,
  unreadLabels: FR_UNREAD_LABELS,
  workspace: FR_WORKSPACE,
  writing: FR_WRITING,
  writingTools: FR_WRITING_TOOLS,
});
