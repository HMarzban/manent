// The words one open script's editor shows: element names and placeholders by format, project kind and act break.
import type { EditorWords } from "@manent/editor";
import { EMPTY_UI_CATALOG, resolveWordDomain } from "@manent/ui";
import type { UiLocaleCatalog } from "@manent/ui";
import type { WebI18nRuntime } from "../boot/i18n-runtime.ts";
import type { ProjectKind } from "../services/ports.ts";

/** `table`'s entry for `key`; undefined when it has none. */
const lookUp = (
  table: Readonly<Record<string, string>>,
  key: string | null,
): string | undefined =>
  key !== null && Object.hasOwn(table, key) ? table[key] : undefined;

const defaultCatalog = (): UiLocaleCatalog => EMPTY_UI_CATALOG;

/** A stage play's own names first, then a podcast's, then the act break's kind, then the element's own; anything unknown is General. */
export function editorWords(
  kind: ProjectKind | null,
  readCatalog: () => UiLocaleCatalog = defaultCatalog,
): EditorWords {
  const podcast = kind === "podcast";
  const words = () => resolveWordDomain(readCatalog(), "editor");
  const graphics = () => resolveWordDomain(readCatalog(), "graphics");
  return {
    element: (format, type, breakKind) => {
      const editor = words();
      return (
        (type === "graphic" ? graphics().graphic : undefined) ??
        (format === "stage_play"
          ? lookUp(editor.stagePlay, type)
          : undefined) ??
        (podcast ? lookUp(editor.podcast, type) : undefined) ??
        (type === "act_break"
          ? lookUp(editor.actBreaks, breakKind)
          : undefined) ??
        lookUp(editor.elements, type) ??
        editor.elements.general
      );
    },
    placeholder(format, type, breakKind) {
      if (type === "page_break" || type === "graphic") return null;
      const editor = words();
      const general =
        format === "game"
          ? editor.gameGeneralPlaceholder
          : editor.placeholders.general;
      return (
        (format === "stage_play"
          ? lookUp(editor.stagePlayPlaceholders, type)
          : undefined) ??
        (podcast ? lookUp(editor.podcastPlaceholders, type) : undefined) ??
        (type === "act_break"
          ? lookUp(editor.actBreakPlaceholders, breakKind)
          : undefined) ??
        (type === "general" ? general : lookUp(editor.placeholders, type)) ??
        general
      );
    },
    get picker() {
      return words().picker;
    },
    get offFontNote() {
      return words().offFontNote;
    },
  };
}

/** Subscribes to locale changes and calls `refresh` once per resolved locale change (zero keystroke work). */
export function followEditorLocale(
  i18n: Pick<WebI18nRuntime, "store" | "uiCatalog"> | undefined,
  refresh: () => void,
): () => void {
  if (i18n === undefined) return () => {};
  let lastLocale = i18n.store.getSnapshot().resolved.id;
  return i18n.store.subscribe(() => {
    const nextLocale = i18n.store.getSnapshot().resolved.id;
    if (nextLocale === lastLocale) return;
    lastLocale = nextLocale;
    refresh();
  });
}
