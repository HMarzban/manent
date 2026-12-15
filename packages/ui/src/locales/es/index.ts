// Catálogo completo de interfaz de usuario en español (`es`) con las 83 tablas de palabras.
import type { FullUiLocaleCatalog } from "../../i18n-react/catalog.ts";
import {
  ES_ACCOUNT,
  ES_API_KEYS,
  ES_DESKTOP,
  ES_NOTIFICATIONS,
  ES_WORKSPACE,
} from "./account-desktop.ts";
import {
  ES_APPEARANCE_STUDIO,
  ES_BRAND,
  ES_FORMAT_PALETTE_LABELS,
  ES_STUDIO_CATEGORY_LABELS,
} from "./appearance.ts";
import { ES_BOARD } from "./board.ts";
import { ES_CHOOSE } from "./choose.ts";
import {
  ES_CHECKS,
  ES_COMMENTS,
  ES_FACTS,
  ES_MATERIAL,
  ES_NAMES,
} from "./comments-material.ts";
import { ES_DEMO, ES_TOUR } from "./demo.ts";
import { ES_DOCUMENT, ES_MENU, ES_READOUT } from "./document.ts";
import { ES_COPIES, ES_DRAFTS, ES_READER } from "./drafts-reader.ts";
import {
  ES_EDITOR,
  ES_FOCUS_MODE,
  ES_HEADER_FOOTER,
  ES_LAYOUT_SETTINGS,
  ES_SELECTION,
} from "./editor.ts";
import { ES_HISTORY } from "./history.ts";
import {
  ES_GAME_EXPORTS,
  ES_GRAPHICS,
  ES_IMPORT,
  ES_INK,
  ES_KEPT_LABELS,
  ES_UNREAD_LABELS,
} from "./import-games.ts";
import {
  ES_LIBRARY,
  ES_LIBRARY_FILES,
  ES_NEW_PROJECT_CARDS,
  ES_SEARCH,
} from "./library.ts";
import { ES_MESSAGES } from "./messages.ts";
import {
  ES_BESIDE,
  ES_DIALOG,
  ES_FIND,
  ES_KEY_PROBE,
  ES_PLACE,
  ES_SCENES,
  ES_SCENE_MOVE,
  ES_SORTABLE,
} from "./navigation-scenes.ts";
import {
  ES_CLOSE,
  ES_LINKS,
  ES_PALETTE,
  ES_REVIEW,
  ES_STATUS,
  ES_SYNC_CENTRE,
} from "./palette-sync.ts";
import { ES_PREFERENCES } from "./preferences.ts";
import {
  ES_ARCHIVE,
  ES_PRODUCTION,
  ES_PRODUCTION_OUTPUTS,
} from "./production.ts";
import { ES_PROJECT, ES_SERIES } from "./project-series.ts";
import {
  ES_BROADCAST_MOS,
  ES_PROMPTER,
  ES_PROMPTER_CONTROL,
  ES_PROMPTER_FILES,
  ES_PROMPTER_WINDOW,
} from "./prompter.ts";
import { ES_PROMPTER_APPROVAL } from "./prompter-approval.ts";
import {
  ES_PRESENT,
  ES_ROOM,
  ES_ROOM_LOG,
  ES_ROOM_LOG_TAG,
  ES_SEND,
  ES_SHARING,
} from "./room-sharing.ts";
import {
  ES_RUNDOWN_HISTORY,
  ES_RUNDOWN_SEND,
  ES_SHOW_TEMPLATE,
  ES_TIMING,
} from "./rundown-extra.ts";
import { ES_RUNDOWN } from "./rundown.ts";
import { ES_SHOWCASE } from "./showcase.ts";
import {
  ES_ASSIGNMENT,
  ES_OUTLINE,
  ES_SUGGESTIONS,
  ES_WRITING,
  ES_WRITING_TOOLS,
} from "./writing.ts";

export const UI_LOCALE: FullUiLocaleCatalog = Object.freeze({
  account: ES_ACCOUNT,
  apiKeys: ES_API_KEYS,
  appearanceStudio: ES_APPEARANCE_STUDIO,
  archive: ES_ARCHIVE,
  assignment: ES_ASSIGNMENT,
  beside: ES_BESIDE,
  board: ES_BOARD,
  brand: ES_BRAND,
  broadcastMos: ES_BROADCAST_MOS,
  checks: ES_CHECKS,
  choose: ES_CHOOSE,
  close: ES_CLOSE,
  comments: ES_COMMENTS,
  copies: ES_COPIES,
  demo: ES_DEMO,
  desktop: ES_DESKTOP,
  dialog: ES_DIALOG,
  document: ES_DOCUMENT,
  drafts: ES_DRAFTS,
  editor: ES_EDITOR,
  facts: ES_FACTS,
  find: ES_FIND,
  focusMode: ES_FOCUS_MODE,
  formatPaletteLabels: ES_FORMAT_PALETTE_LABELS,
  gameExports: ES_GAME_EXPORTS,
  graphics: ES_GRAPHICS,
  headerFooter: ES_HEADER_FOOTER,
  history: ES_HISTORY,
  import: ES_IMPORT,
  ink: ES_INK,
  keptLabels: ES_KEPT_LABELS,
  keyProbe: ES_KEY_PROBE,
  layoutSettings: ES_LAYOUT_SETTINGS,
  library: ES_LIBRARY,
  libraryFiles: ES_LIBRARY_FILES,
  links: ES_LINKS,
  material: ES_MATERIAL,
  menu: ES_MENU,
  messages: ES_MESSAGES,
  names: ES_NAMES,
  newProjectCards: ES_NEW_PROJECT_CARDS,
  notifications: ES_NOTIFICATIONS,
  outline: ES_OUTLINE,
  palette: ES_PALETTE,
  place: ES_PLACE,
  preferences: ES_PREFERENCES,
  present: ES_PRESENT,
  production: ES_PRODUCTION,
  productionOutputs: ES_PRODUCTION_OUTPUTS,
  project: ES_PROJECT,
  prompter: ES_PROMPTER,
  prompterControl: ES_PROMPTER_CONTROL,
  prompterApproval: ES_PROMPTER_APPROVAL,
  prompterFiles: ES_PROMPTER_FILES,
  prompterWindow: ES_PROMPTER_WINDOW,
  reader: ES_READER,
  readout: ES_READOUT,
  review: ES_REVIEW,
  room: ES_ROOM,
  roomLog: ES_ROOM_LOG,
  roomLogTag: ES_ROOM_LOG_TAG,
  rundown: ES_RUNDOWN,
  rundownHistory: ES_RUNDOWN_HISTORY,
  rundownSend: ES_RUNDOWN_SEND,
  sceneMove: ES_SCENE_MOVE,
  scenes: ES_SCENES,
  search: ES_SEARCH,
  selection: ES_SELECTION,
  send: ES_SEND,
  series: ES_SERIES,
  sharing: ES_SHARING,
  showTemplate: ES_SHOW_TEMPLATE,
  showcase: ES_SHOWCASE,
  sortable: ES_SORTABLE,
  status: ES_STATUS,
  studioCategoryLabels: ES_STUDIO_CATEGORY_LABELS,
  suggestions: ES_SUGGESTIONS,
  syncCentre: ES_SYNC_CENTRE,
  timing: ES_TIMING,
  tour: ES_TOUR,
  unreadLabels: ES_UNREAD_LABELS,
  workspace: ES_WORKSPACE,
  writing: ES_WRITING,
  writingTools: ES_WRITING_TOOLS,
});
