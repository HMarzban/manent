// Value formatting, provenance lines and validated writes shared by SettingRow.
import {
  EMPTY_CORE_OVERLAY,
  LOCALE_META,
  enFormatters,
  isLocaleId,
  resolveSettingChoiceLabel,
} from "@manent/i18n";
import type { CoreLocaleOverlay, I18nFormatters } from "@manent/i18n";
import { SETTINGS } from "@manent/settings";
import type {
  Choice,
  Explained,
  SettingKey,
  SettingValue,
  SettingsStore,
} from "@manent/settings";
import type { UiWordTables } from "../i18n-react/catalog.ts";
import { READOUT_WORDS } from "../words/document.ts";
import { PREFERENCES_WORDS } from "../words/preferences.ts";
import { PROJECT_WORDS } from "../words/project.ts";
import { TIMING_WORDS } from "../words/timing.ts";

/** Optional locale context for formatting setting values and provenance lines. */
export interface SettingFormatContext {
  readonly overlay?: CoreLocaleOverlay;
  readonly formatters?: I18nFormatters;
  readonly readoutWords?: UiWordTables["readout"];
  readonly prefsWords?: UiWordTables["preferences"];
  readonly timingWords?: UiWordTables["timing"];
  readonly projectWords?: UiWordTables["project"];
}

/** How a number setting with a unit names its value, and its null. */
export interface NumberWords {
  none: string;
  count(n: number): string;
}

export const NUMBER_WORDS: Readonly<Record<string, NumberWords>> =
  Object.freeze({
    "project.targetPages": {
      none: PROJECT_WORDS.targetNone,
      count: PROJECT_WORDS.targetPages,
    },
    "project.readRate": { none: "", count: TIMING_WORDS.readRateValue },
  });

/** The placeholder shown when a nullable number setting holds no value. */
export function settingPlaceholder(
  key: SettingKey,
  projectWords: UiWordTables["project"] = PROJECT_WORDS,
): string | undefined {
  if (key === "project.targetPages") return projectWords.targetNone;
  return NUMBER_WORDS[key]?.none;
}

export function choiceLabel(
  choices: readonly Choice<string>[],
  value: unknown,
  key?: SettingKey,
  overlay: CoreLocaleOverlay = EMPTY_CORE_OVERLAY,
): string {
  const english = choices.find((choice) => choice.value === value)?.label ?? "";
  if (key === undefined || english === "") return english;
  const raw = String(value);
  if (key === "appearance.language" && isLocaleId(raw)) {
    return LOCALE_META[raw].autonym;
  }
  return resolveSettingChoiceLabel(overlay, key, raw, english);
}

export interface LocalizedSelectChoice {
  readonly value: string;
  readonly label: string;
  readonly lang?: string;
}

/** Builds localized `<Select>` choices, rendering language choices as autonyms with BCP-47 `lang` tags. */
export function selectChoicesFor(
  settingKey: SettingKey,
  choices: readonly Choice<string>[],
  options: {
    readonly overlay: CoreLocaleOverlay;
    readonly resolvedLocaleId: keyof typeof LOCALE_META;
    readonly systemNow: (label: string) => string;
  },
): readonly LocalizedSelectChoice[] {
  const isLanguage = settingKey === "appearance.language";
  return choices.map((choice) => {
    if (isLanguage) {
      if (choice.value === "system") {
        return {
          value: choice.value,
          label: options.systemNow(
            LOCALE_META[options.resolvedLocaleId].autonym,
          ),
        };
      }
      if (isLocaleId(choice.value)) {
        const meta = LOCALE_META[choice.value];
        return { value: choice.value, label: meta.autonym, lang: meta.bcp47 };
      }
    }
    return {
      value: choice.value,
      label: resolveSettingChoiceLabel(
        options.overlay,
        settingKey,
        choice.value,
        choice.label,
      ),
    };
  });
}

/**
 * How a setting's value is named in a row: a choice by its label, a switch "On" or "Off", a number by its digits and
 * unit, a text as typed; "" for a value only its own row names.
 */
export function formatSettingValue(
  key: SettingKey,
  value: unknown,
  context: SettingFormatContext = {},
): string {
  const overlay = context.overlay ?? EMPTY_CORE_OVERLAY;
  const formatters = context.formatters ?? enFormatters();
  const readoutWords = context.readoutWords ?? READOUT_WORDS;
  const timingWords = context.timingWords ?? TIMING_WORDS;
  const projectWords = context.projectWords ?? PROJECT_WORDS;
  const { kind, choices } = SETTINGS.get(key).type;
  if (choices !== null) return choiceLabel(choices, value, key, overlay);
  if (kind === "boolean")
    return value === true ? readoutWords.valueOn : readoutWords.valueOff;
  if (key === "project.readRate") {
    return typeof value === "number" ? timingWords.readRateValue(value) : "";
  }
  if (key === "project.targetPages") {
    return typeof value === "number"
      ? projectWords.targetPages(value)
      : projectWords.targetNone;
  }
  const words = NUMBER_WORDS[key];
  if (kind === "number" && words !== undefined) {
    return typeof value === "number" ? words.count(value) : words.none;
  }
  if (typeof value === "number") return formatters.formatCount(value);
  return typeof value === "string" ? value : "";
}

/** Writes what a control reports, once the setting's own type accepts it. */
export function setFrom(
  store: SettingsStore,
  key: SettingKey,
  input: unknown,
): void {
  const parsed = SETTINGS.get(key).type.parse(input);
  if (parsed.ok) store.set(key, parsed.value);
}

/** The line under the control: when you set it, with its default; or the default alone. */
export function defaultLine(
  key: SettingKey,
  explained: Explained<SettingValue<SettingKey>>,
  deviceName: string | null,
  context: SettingFormatContext = {},
): string {
  const prefsWords = context.prefsWords ?? PREFERENCES_WORDS;
  const formatters = context.formatters ?? enFormatters();
  const defaultLabel = formatSettingValue(
    key,
    SETTINGS.get(key).default,
    context,
  );
  const { modified, provenance } = explained;
  // a value set by someone else is never said to be yours, and the row has no way to name them
  if (
    !modified ||
    provenance === null ||
    provenance.at === null ||
    provenance.byUserId !== null
  )
    return prefsWords.defaultIs(defaultLabel);
  const { on } = provenance;
  // "" is a device that never said its name
  const from = on === null || on === "" || on === deviceName ? null : on;
  return prefsWords.setByYou(
    formatters.formatDate(provenance.at),
    defaultLabel,
    from,
  );
}
