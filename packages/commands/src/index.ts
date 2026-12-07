// The command registry: definitions, context, key bindings and the service.
export { ELEMENT_COMMAND_SLOTS } from "./element-slots.ts";
export {
  LEFT_TABS,
  PANEL_IDS,
  SCREEN_IDS,
  SIDE_TABS,
  SUBMENU_IDS,
  SURFACE_IDS,
  submenuIdFor,
} from "./ids.ts";
export type {
  LeftTab,
  PanelId,
  ScreenId,
  SideTab,
  SubmenuId,
  SurfaceId,
} from "./ids.ts";
export { breaksLayoutRules, isChord } from "./chord.ts";
export type { Chord, Keys, PlatformKeys } from "./chord.ts";
export type { CommandContext } from "./context.ts";
export { CommandsError, defineCommands } from "./define.ts";
export type {
  CommandDefinition,
  CommandScope,
  MenuPlacement,
  SettingReader,
  SettingWriter,
} from "./define.ts";
export { createCommandService } from "./service.ts";
export type {
  CommandService,
  CommandState,
  RunResult,
  RunSource,
} from "./service.ts";
export { menuModel } from "./menu.ts";
export type { MenuItemModel, MenuModel } from "./menu.ts";
export { BROWSER_ZOOM_KEYS, resolveBindings } from "./bindings.ts";
export type { CustomBinding, Findings, Resolved } from "./bindings.ts";
export { checkCapture } from "./capture.ts";
export type { CaptureVerdict } from "./capture.ts";
export { probeChords } from "./key-probe.ts";
export type { ProbedKey } from "./key-probe.ts";
export { RESERVED_KEYS } from "./reserved-keys.ts";
export type { ReservedKey } from "./reserved-keys.ts";
export { settingCommands } from "./settings-commands.ts";
export { COMMANDS } from "./definitions/index.ts";
export type { CommandHandlers, CommandId } from "./definitions/index.ts";
export {
  EDITOR_COMMANDS,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_PRESETS,
} from "./definitions/editor.ts";
export { waitingReason } from "./definitions/production.ts";
export type { EditorCommandId } from "./definitions/editor.ts";
export {
  MAX_USAGE_ENTRIES,
  PALETTE_SYNONYMS,
  frecencyScore,
  recordUsage,
  synonymsFor,
} from "./recommend-data.ts";
export type { CommandUsage } from "./recommend-data.ts";
export {
  DEFAULT_QUICK_SETTINGS_LIMIT,
  DEFAULT_RECENT_LIMIT,
  DEFAULT_SUGGESTED_LIMIT,
  contextBoost,
  recommendPalette,
} from "./recommend.ts";
export type {
  CommandAvailability,
  PaletteRecommendations,
  RecommendationSignals,
} from "./recommend.ts";
