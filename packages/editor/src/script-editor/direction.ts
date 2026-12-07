// Script writing direction (`script.direction`) and non-content i18n refresh meta shared across editor plugins.
import type { EditorView } from "prosemirror-view";
import type { PageScaffold } from "../page/scaffold.ts";
import { setPagination } from "../pagination/plugin.ts";
import type { SettingsReader } from "./ports.ts";

/** Valid values for the `script.direction` setting. */
export type ScriptDirection = "ltr" | "rtl" | "auto";

/** Transaction meta key set to `true` when the active UI locale changes so plain-DOM editor decorations refresh once. */
export const I18N_REFRESH_META = "i18n_refresh";

/** Normalises a raw `script.direction` setting value into `"ltr" | "rtl" | "auto"`. */
export function readScriptDirection(value: unknown): ScriptDirection {
  return value === "rtl" || value === "auto" ? value : "ltr";
}

/** Dispatches one non-content transaction carrying `i18n_refresh` so plain-DOM editor decorations refresh in place. */
export function dispatchI18nRefresh(view: EditorView): void {
  if (view.isDestroyed) return;
  view.dispatch(
    view.state.tr
      .setMeta(I18N_REFRESH_META, true)
      .setMeta("addToHistory", false),
  );
}

/** Syncs `script.direction` onto the page scaffold and pagination plugin without repaginating or adding an undo step. */
export function syncScriptDirection(
  script: SettingsReader,
  view: EditorView,
  scaffold: PageScaffold | null,
): void {
  const direction = readScriptDirection(script.get("script.direction"));
  scaffold?.setScriptDirection(direction);
  if (view.isDestroyed) return;
  view.dispatch(
    setPagination(view.state.tr, { direction }).setMeta("addToHistory", false),
  );
}
