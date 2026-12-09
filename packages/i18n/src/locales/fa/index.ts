// Complete native Persian (fa) core locale overlay (settings, pointers, commands, submenus, whyNot, keyLabels and 24 studio themes).
import type { CoreLocaleOverlay } from "../../types.ts";
import { FA_COMMANDS_APP } from "./commands-app.ts";
import { FA_COMMANDS_EDITOR } from "./commands-editor.ts";
import {
  FA_COMMANDS_PRODUCTION,
  FA_KEY_LABELS,
  FA_SUBMENUS,
  FA_WHY_NOT,
  FA_WHY_NOT_DYNAMIC,
} from "./commands-production.ts";
import { FA_PALETTES } from "./palettes.ts";
import { FA_POINTERS } from "./pointers.ts";
import { FA_SETTINGS } from "./settings.ts";

export const CORE_OVERLAY: CoreLocaleOverlay = Object.freeze({
  settings: FA_SETTINGS,
  pointers: FA_POINTERS,
  commands: Object.freeze({
    ...FA_COMMANDS_APP,
    ...FA_COMMANDS_EDITOR,
    ...FA_COMMANDS_PRODUCTION,
  }),
  whyNot: FA_WHY_NOT,
  whyNotDynamic: FA_WHY_NOT_DYNAMIC,
  submenus: FA_SUBMENUS,
  palettes: FA_PALETTES,
  keyLabels: FA_KEY_LABELS,
});
