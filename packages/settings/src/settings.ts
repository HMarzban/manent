// Every setting of this release, declared once, and the closed list of preferences.
import { APPEARANCE_SETTINGS } from "./definitions/appearance.ts";
import { DEVICE_SETTINGS } from "./definitions/device.ts";
import { POINTERS } from "./definitions/pointers.ts";
import { SCRIPT_SETTINGS } from "./definitions/script.ts";
import { WRITING_SETTINGS } from "./definitions/writing.ts";
import { PROJECT_SETTINGS } from "./definitions/project.ts";
import { SCRIPT_HEADER_FOOTER_SETTINGS } from "./definitions/script-header-footer.ts";
import { PROJECT_TIMING_SETTINGS } from "./definitions/project-timing.ts";
import { SCRIPT_LAYOUT_SETTINGS } from "./definitions/script-layout.ts";
import { createRegistry } from "./registry.ts";
import type { SettingKey } from "./store.ts";

/** Keys an earlier release declared, which are never declared again; empty in this release. */
export const RETIRED_KEYS: readonly string[] = Object.freeze([]);

export const SETTINGS = createRegistry(
  Object.freeze([
    ...WRITING_SETTINGS,
    ...APPEARANCE_SETTINGS,
    ...DEVICE_SETTINGS,
    ...SCRIPT_SETTINGS,
    ...SCRIPT_LAYOUT_SETTINGS,
    ...PROJECT_SETTINGS,
    ...SCRIPT_HEADER_FOOTER_SETTINGS,
    ...PROJECT_TIMING_SETTINGS,
  ] as const),
  RETIRED_KEYS,
  POINTERS,
);

/**
 * The sixteen preferences, in the order of the Preferences panes; the list is closed, so another fails the tests
 * until it is added here. `keyboard.shortcuts` is the map of keys, not a registry entry.
 */
export const PREFERENCE_LIST: readonly (SettingKey | "keyboard.shortcuts")[] =
  Object.freeze([
    "writing.enterAfterDialogue",
    "writing.typewriterScrolling",
    "writing.checkSpelling",
    "writing.showCursors",
    "writing.announce",
    "appearance.theme",
    "appearance.palette",
    "appearance.whitePage",
    "appearance.gems",
    "appearance.autoByFormat",
    "appearance.formatPalettes",
    "appearance.projectPalettes",
    "appearance.language",
    "appearance.calendar",
    "keyboard.shortcuts",
    "device.interfaceSize",
  ]);
