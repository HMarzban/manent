// Complete French core locale overlay (settings, pointers, commands, whyNot, submenus, 24 studio palettes, key labels).
import type { CoreLocaleOverlay } from "../../types.ts";
import { FR_COMMANDS_CORE } from "./commands-core.ts";
import { FR_COMMANDS_STUDIO } from "./commands-studio.ts";
import { FR_PALETTES } from "./palettes.ts";
import { FR_POINTERS } from "./pointers.ts";
import { FR_SETTINGS } from "./settings.ts";
import {
  FR_KEY_LABELS,
  FR_SUBMENUS,
  FR_WHY_NOT,
  FR_WHY_NOT_DYNAMIC,
} from "./why-not.ts";

export const CORE_OVERLAY: CoreLocaleOverlay = Object.freeze({
  settings: FR_SETTINGS,
  pointers: FR_POINTERS,
  commands: Object.freeze({
    ...FR_COMMANDS_CORE,
    ...FR_COMMANDS_STUDIO,
  }),
  whyNot: FR_WHY_NOT,
  whyNotDynamic: FR_WHY_NOT_DYNAMIC,
  submenus: FR_SUBMENUS,
  palettes: FR_PALETTES,
  keyLabels: FR_KEY_LABELS,
});
