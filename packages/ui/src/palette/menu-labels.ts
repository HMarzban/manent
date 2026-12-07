// The palette's word for each menu: the groups it lists while empty, and a command's home.
import type { MenuId } from "@manent/settings";
import type { UiWordTables } from "../i18n-react/catalog.ts";
import { MENU_WORDS } from "../words/document.ts";

/** Builds the menu label lookup for the active locale's menu word table; title and person menus stay null. */
export function menuLabelsFor(
  menuWords: UiWordTables["menu"],
): Readonly<Record<MenuId, string | null>> {
  return Object.freeze({
    app: menuWords.app,
    file: menuWords.file,
    edit: menuWords.edit,
    view: menuWords.view,
    format: menuWords.format,
    script: menuWords.script,
    production: menuWords.production,
    window: menuWords.window,
    help: menuWords.help,
    title: null,
    person: null,
  });
}

/** The canonical English menu labels; prefer `menuLabelsFor(useWords("menu"))` inside React components. */
export const MENU_LABELS: Readonly<Record<MenuId, string | null>> =
  menuLabelsFor(MENU_WORDS);
