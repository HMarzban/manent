// What a search in Preferences finds: preferences by their words, pointers to what lives elsewhere, and commands.
import { COMMANDS } from "@manent/commands";
import type { CommandDefinition, CommandId } from "@manent/commands";
import {
  LOCALE_IDS,
  LOCALE_META,
  normalizeSearchText,
  resolveCommandLabel,
  resolveSettingChoiceLabel,
  resolveSettingDescription,
  resolveSettingLabel,
} from "@manent/i18n";
import type { CoreLocaleOverlay } from "@manent/i18n";
import type { SETTINGS, SearchPointer, SettingKey } from "@manent/settings";

export type SearchResult =
  | { kind: "preference"; key: SettingKey }
  | { kind: "command"; id: CommandId }
  | { kind: "pointer"; pointer: SearchPointer };

const LANGUAGE_AUTONYMS: readonly string[] = Object.freeze(
  LOCALE_IDS.map((id) => LOCALE_META[id].autonym),
);

/** Arabic/diacritic-folded lower case with collapsed spaces. */
const normalise = (text: string): string =>
  normalizeSearchText(text).replace(/\s+/g, " ");

export const isCommandId = (id: string): id is CommandId =>
  COMMANDS.some((def) => def.id === id);

const isFound = (query: string, words: readonly string[]): boolean =>
  words.some((word) => word !== "" && normalise(word).includes(query));

/** The commands a person may look for by name; a setting's own commands and Preferences pane jumps are found as preferences. */
const isSearchedCommand = (def: CommandDefinition): boolean =>
  def.setting === null &&
  "keywords" in def.palette &&
  !def.id.startsWith("app.preferences");

/**
 * What `query` finds, each list in registry order: the preferences whose label, help text, values or synonyms hold it
 * (matching both localized copy and English fallback, plus native language autonyms); the pointers; and the commands.
 * An empty query finds nothing.
 */
export function searchPreferences(
  query: string,
  options: {
    registry: typeof SETTINGS;
    commands: readonly CommandDefinition[];
    overlay?: CoreLocaleOverlay;
  },
): {
  preferences: readonly SettingKey[];
  elsewhere: readonly SearchPointer[];
  answers: readonly SearchPointer[];
  commands: readonly CommandId[];
} {
  const q = normalise(query);
  if (q === "")
    return { preferences: [], elsewhere: [], answers: [], commands: [] };
  const { registry, commands, overlay } = options;
  const pointers = registry.pointers.filter((pointer) => {
    const localized = overlay?.pointers[pointer.label];
    return isFound(q, [
      pointer.label,
      ...pointer.keywords,
      ...(localized?.label ? [localized.label] : []),
      ...(localized?.keywords ?? []),
    ]);
  });
  return {
    preferences: registry.all
      .filter((def) => def.surfaces.some((s) => s.in === "preferences"))
      .filter((def) => {
        const localized = overlay?.settings[def.key];
        const choices = def.type.choices ?? [];
        return isFound(q, [
          def.label,
          def.description ?? "",
          ...choices.map((choice) => choice.label),
          ...def.keywords,
          ...(overlay
            ? [
                resolveSettingLabel(overlay, def.key, def.label),
                resolveSettingDescription(overlay, def.key, def.description) ??
                  "",
                ...choices.map((choice) =>
                  resolveSettingChoiceLabel(
                    overlay,
                    def.key,
                    choice.value,
                    choice.label,
                  ),
                ),
                ...(localized?.keywords ?? []),
              ]
            : []),
          ...(def.key === "appearance.language" ? LANGUAGE_AUTONYMS : []),
        ]);
      })
      .map((def) => def.key),
    elsewhere: pointers.filter((pointer) => pointer.kind === "elsewhere"),
    answers: pointers.filter((pointer) => pointer.kind === "answer"),
    commands: commands
      .filter(isSearchedCommand)
      .filter((def) => {
        const localized = overlay?.commands[def.id];
        const enLabel = typeof def.label === "string" ? def.label : "";
        return isFound(q, [
          enLabel,
          ...("keywords" in def.palette ? def.palette.keywords : []),
          ...(overlay
            ? [
                resolveCommandLabel(overlay, def.id, enLabel),
                ...(localized?.keywords ?? []),
              ]
            : []),
        ]);
      })
      .map((def) => def.id)
      .filter(isCommandId),
  };
}
