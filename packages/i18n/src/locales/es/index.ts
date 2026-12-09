// Catálogo principal completo en español (`CoreLocaleOverlay`): ajustes, punteros, comandos, motivos, submenús, 24 temas y teclas.
import type { CoreLocaleOverlay } from "../../types.ts";
import { ES_COMMANDS_BROADCAST } from "./commands-broadcast.ts";
import { ES_COMMANDS_CORE } from "./commands-core.ts";
import { ES_COMMANDS_STUDIO } from "./commands-studio.ts";
import { ES_PALETTES } from "./palettes.ts";
import { ES_POINTERS } from "./pointers.ts";
import { ES_SETTINGS } from "./settings.ts";
import {
  ES_KEY_LABELS,
  ES_SUBMENUS,
  ES_WHY_NOT,
  ES_WHY_NOT_DYNAMIC,
} from "./why-not.ts";

export const CORE_OVERLAY: CoreLocaleOverlay = Object.freeze({
  settings: ES_SETTINGS,
  pointers: ES_POINTERS,
  commands: Object.freeze({
    ...ES_COMMANDS_CORE,
    ...ES_COMMANDS_STUDIO,
    ...ES_COMMANDS_BROADCAST,
  }),
  whyNot: ES_WHY_NOT,
  whyNotDynamic: ES_WHY_NOT_DYNAMIC,
  submenus: ES_SUBMENUS,
  palettes: ES_PALETTES,
  keyLabels: ES_KEY_LABELS,
});
