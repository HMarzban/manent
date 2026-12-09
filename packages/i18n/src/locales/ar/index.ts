// Complete GCC Arabic core locale overlay (settings, pointers, commands, submenus, whyNot, keyLabels and 24 studio themes).
import type { CoreLocaleOverlay } from "../../types.ts";
import { AR_COMMANDS_APP } from "./commands-app.ts";
import { AR_COMMANDS_EDITOR } from "./commands-editor.ts";
import {
  AR_COMMANDS_PRODUCTION,
  AR_KEY_LABELS,
  AR_SUBMENUS,
  AR_WHY_NOT,
  AR_WHY_NOT_DYNAMIC,
} from "./commands-production.ts";
import { AR_PALETTES } from "./palettes.ts";
import { AR_POINTERS } from "./pointers.ts";
import { AR_SETTINGS } from "./settings.ts";

export const CORE_OVERLAY: CoreLocaleOverlay = Object.freeze({
  settings: AR_SETTINGS,
  pointers: AR_POINTERS,
  commands: Object.freeze({
    ...AR_COMMANDS_APP,
    ...AR_COMMANDS_EDITOR,
    ...AR_COMMANDS_PRODUCTION,
  }),
  whyNot: AR_WHY_NOT,
  whyNotDynamic: AR_WHY_NOT_DYNAMIC,
  submenus: AR_SUBMENUS,
  palettes: AR_PALETTES,
  keyLabels: AR_KEY_LABELS,
});
