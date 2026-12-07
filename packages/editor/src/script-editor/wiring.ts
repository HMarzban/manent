// Subscription and script-layout reading helpers extracted from script-editor/create.ts.
import { LAYOUT_SETTING_KEYS, readLayoutSettings } from "@manent/pagination";
import type { EditorView } from "prosemirror-view";
import type { ScriptEditorOptions } from "./create.ts";

function hasStoredSceneNumbers(script: ScriptEditorOptions["script"]): boolean {
  const explain: unknown = Reflect.get(script, "explain");
  if (typeof explain !== "function") return true;
  const info: unknown = explain.call(script, "script.sceneNumbers");
  return (
    typeof info === "object" &&
    info !== null &&
    Reflect.get(info, "modified") === true
  );
}

/** Reads layout settings from a script store, leaving unset `script.sceneNumbers` as undefined. */
export const readScriptLayout = (script: ScriptEditorOptions["script"]) =>
  readLayoutSettings((key) =>
    key === "script.sceneNumbers" && !hasStoredSceneNumbers(script)
      ? undefined
      : script.get(key),
  );

/** The settings and title the editor follows, and the undo steps; returns each unsubscribe. */
export function subscribeEditor(
  options: ScriptEditorOptions,
  view: EditorView,
  relayout: () => void,
  onFurniture: () => void,
  onDirection: () => void,
): (() => void)[] {
  const reread = (): void =>
    view.dispatch(view.state.tr.setMeta("addToHistory", false));
  const refreshTitle = (): void => {
    reread();
    onFurniture();
  };
  return [
    ...LAYOUT_SETTING_KEYS.map((key) =>
      options.script.subscribe(key, relayout),
    ),
    options.script.subscribe("script.engineVersion", relayout),
    options.script.subscribe("script.direction", onDirection),
    options.script.subscribe("script.header", onFurniture),
    options.script.subscribe("script.footer", onFurniture),
    options.script.subscribe("script.dateFormat", onFurniture),
    options.personal.subscribe("writing.checkSpelling", reread),
    options.title.subscribe(refreshTitle),
    options.binding.history.onStep(options.onUndoStep),
  ];
}
