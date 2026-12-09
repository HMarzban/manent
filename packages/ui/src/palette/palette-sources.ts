// What the palette lists: a row's shape, a source's shape, and the sources of commands and settings.
import { submenuIdFor, synonymsFor } from "@manent/commands";
import type { CommandDefinition, CommandService } from "@manent/commands";
import {
  EMPTY_CORE_OVERLAY,
  LOCALE_META,
  isLocaleId,
  resolveSettingLabel,
  resolveSubmenuLabel,
} from "@manent/i18n";
import type { CoreLocaleOverlay, CorePaletteId } from "@manent/i18n";
import { SECTION_IDS, SETTINGS } from "@manent/settings";
import type { MenuId, Platform, Scope } from "@manent/settings";
import { keyLabel } from "../commands-react/key-labels.ts";
import { EMPTY_UI_CATALOG, resolveWordDomain } from "../i18n-react/catalog.ts";
import type { UiLocaleCatalog, UiWordTables } from "../i18n-react/catalog.ts";
import { menuLabelsFor } from "./menu-labels.ts";
import {
  matchesPreparedQuery,
  prepareSearchTexts,
  wordsOf,
} from "./palette-rank.ts";
import type { PreparedSearch } from "./palette-rank.ts";

/** One row as the palette draws it; every text is evaluated, and `keys` is the platform's label of the first chord. */
export interface PaletteRow {
  id: string;
  kind: "command" | "setting" | "place" | "document" | "person" | "help";
  label: string;
  /** A switch's current value ("On"); null for every other row. */
  value: string | null;
  /** What a setting applies to ("yours", "this script"); null for a row that is not a setting. */
  scopeWord: string | null;
  /** Where the feature lives ("Details → Script", "File"). */
  home: string | null;
  keys: string | null;
  /** True on a choice or a command that is current, false on one that is not; null where neither applies. */
  checked: boolean | null;
  enabled: boolean;
  whyNot: string | null;
}

/** Answers at once; a slower source answers with more rows on a later call, and they are drawn below. */
export interface PaletteSource {
  kind: PaletteRow["kind"];
  rows(query: string): readonly PaletteRow[];
}

/** Which sources the palette asks: all of them, places alone, or Beside's alone, with no menus. */
export type PaletteFilter = "all" | "places" | "beside";

/** Narrowing filter pills inside the palette while `filter === "all"`. */
export type PaletteScope =
  "all" | "commands" | "settings" | "places" | "documents";

type Shell = "web" | "desktop";

interface SourceOptions {
  commands: readonly CommandDefinition[];
  service: CommandService;
  platform: Platform;
  shell: Shell;
  /** Optional active locale core overlay (defaults to `service.overlay?.()` or English). */
  overlay?: CoreLocaleOverlay;
  /** Optional active UI word catalog (defaults to canonical English). */
  uiCatalog?: UiLocaleCatalog;
  /** Optional extra matcher (e.g. trailing numeric prefill queries like "lines 50"). */
  extraMatch?: (query: string, commandId: string) => boolean;
}

const HOME_PREFERENCES = "homePreferences:";
const SETTING_BY_KEY: ReadonlyMap<string, (typeof SETTINGS)["all"][number]> =
  new Map(SETTINGS.all.map((s) => [s.key, s]));

interface SourceWords {
  readonly overlay: CoreLocaleOverlay;
  readonly menuWords: UiWordTables["menu"];
  readonly prefsWords: UiWordTables["preferences"];
  readonly readoutWords: UiWordTables["readout"];
  readonly menuLabels: Readonly<Record<MenuId, string | null>>;
}

function resolveSourceWords(options: SourceOptions): SourceWords {
  const overlay =
    options.overlay ?? options.service.overlay?.() ?? EMPTY_CORE_OVERLAY;
  const catalog = options.uiCatalog ?? EMPTY_UI_CATALOG;
  const menuWords = resolveWordDomain(catalog, "menu");
  return {
    overlay,
    menuWords,
    prefsWords: resolveWordDomain(catalog, "preferences"),
    readoutWords: resolveWordDomain(catalog, "readout"),
    menuLabels: menuLabelsFor(menuWords),
  };
}

function paneLabel(
  pane: string,
  shell: Shell,
  prefsWords: UiWordTables["preferences"],
): string | null {
  const labels: Readonly<Record<string, string>> = {
    writing: prefsWords.writing,
    appearance: prefsWords.appearance,
    language: prefsWords.language,
    keyboard: prefsWords.keyboard,
    account: prefsWords.account,
    device: prefsWords.device(shell === "desktop"),
  };
  if (pane === "language") return labels.language ?? null;
  const section = SECTION_IDS.find((id) => id === pane);
  return section === undefined ? null : (labels[section] ?? null);
}

function localizedSubmenu(
  submenu: string | null,
  overlay: CoreLocaleOverlay,
): string | null {
  if (submenu === null) return null;
  const id = submenuIdFor(submenu);
  if (id === null) return overlay.submenus[submenu] ?? submenu;
  const direct = overlay.submenus[id];
  if (direct !== undefined) return direct;
  if (id === "theme") {
    return resolveSettingLabel(overlay, "appearance.theme", submenu);
  }
  if (id === "interface_size") {
    return resolveSettingLabel(overlay, "device.interfaceSize", submenu);
  }
  return resolveSubmenuLabel(overlay, id, submenu);
}

/** The first menu of `def`'s that the palette has a word for, with its submenu ("View → Zoom"); null when none. */
function menuHome(def: CommandDefinition, words: SourceWords): string | null {
  for (const { menu, submenu } of def.menus) {
    const label = words.menuLabels[menu];
    if (label !== null) {
      return words.menuWords.homeMenu(
        label,
        localizedSubmenu(submenu, words.overlay),
      );
    }
  }
  return null;
}

/** The words of a command's home: Script settings, a Preferences pane, where revisions start, or else the menu that holds it. */
function homeText(
  def: CommandDefinition,
  shell: Shell,
  words: SourceWords,
): string | null {
  const { home } = def;
  if (home === "homeScriptSettings") return words.menuWords.homeScriptSettings;
  if (home === "homeBeforeLock") return words.menuWords.homeBeforeLock;
  if (home === null || !home.startsWith(HOME_PREFERENCES)) {
    return menuHome(def, words);
  }
  const label = paneLabel(
    home.slice(HOME_PREFERENCES.length),
    shell,
    words.prefsWords,
  );
  return label === null ? null : words.menuWords.homePreferences(label);
}

/** The commands of one kind the palette may list now: not hidden from it, and visible in this context. */
function listed(
  options: SourceOptions,
  kind: "command" | "setting",
): { def: CommandDefinition; keywords: readonly string[] }[] {
  return options.commands.flatMap((def) =>
    "hidden" in def.palette ||
    (def.setting === null) !== (kind === "command") ||
    !options.service.state(def.id).visible
      ? []
      : [{ def, keywords: def.palette.keywords }],
  );
}

function baseRow(
  def: CommandDefinition,
  options: SourceOptions,
  words: SourceWords,
): Pick<PaletteRow, "id" | "home" | "keys" | "checked" | "enabled" | "whyNot"> {
  const state = options.service.state(def.id);
  const [chord] = state.keys;
  return {
    id: def.id,
    home: homeText(def, options.shell, words),
    keys:
      chord === undefined
        ? null
        : keyLabel(chord, options.platform, words.overlay.keyLabels),
    checked: state.checked,
    enabled: state.enabled,
    whyNot: state.whyNot,
  };
}

/** Static bilingual (localized + English fallback + autonym) search tokens cached per `(commands, overlay)`. */
function staticTokensFor(
  def: CommandDefinition,
  keywords: readonly string[],
  overlay: CoreLocaleOverlay,
): PreparedSearch {
  const texts: string[] = [];
  if (typeof def.label === "string") texts.push(def.label);
  if (typeof def.menuLabel === "string") texts.push(def.menuLabel);
  texts.push(...keywords, ...synonymsFor(def.id));
  const cmdOverlay = overlay.commands[def.id];
  if (cmdOverlay?.label !== undefined) texts.push(cmdOverlay.label);
  if (cmdOverlay?.labelActive !== undefined) texts.push(cmdOverlay.labelActive);
  if (cmdOverlay?.keywords !== undefined) texts.push(...cmdOverlay.keywords);
  if (def.setting !== null) {
    const setting = SETTING_BY_KEY.get(def.setting.key);
    if (setting !== undefined) {
      texts.push(setting.label, ...setting.keywords);
    }
    const settingOverlay = overlay.settings[def.setting.key];
    if (settingOverlay?.label !== undefined) texts.push(settingOverlay.label);
    if (settingOverlay?.keywords !== undefined) {
      texts.push(...settingOverlay.keywords);
    }
    if (def.setting.value !== null) {
      const rawValue = String(def.setting.value);
      if (def.setting.key === "appearance.language" && isLocaleId(rawValue)) {
        const meta = LOCALE_META[rawValue];
        texts.push(meta.autonym, meta.englishName);
      }
      if (def.setting.key === "appearance.palette") {
        const palette = overlay.palettes[rawValue as CorePaletteId];
        if (palette !== undefined) {
          texts.push(palette.name, palette.badge, palette.tagline);
        }
      }
    }
  }
  return prepareSearchTexts(texts);
}

function createTokenCache(
  commands: readonly CommandDefinition[],
): (overlay: CoreLocaleOverlay) => ReadonlyMap<string, PreparedSearch> {
  let cachedOverlay: CoreLocaleOverlay | null = null;
  let cachedMap: ReadonlyMap<string, PreparedSearch> = new Map();
  return (overlay) => {
    if (cachedOverlay === overlay) return cachedMap;
    const next = new Map<string, PreparedSearch>();
    for (const def of commands) {
      if ("hidden" in def.palette) continue;
      next.set(def.id, staticTokensFor(def, def.palette.keywords, overlay));
    }
    cachedOverlay = overlay;
    cachedMap = next;
    return next;
  };
}

/** Every command but the settings', found by its active label, English fallback, localized keywords and synonyms. */
export function createCommandSource(options: SourceOptions): PaletteSource {
  const tokenCache = createTokenCache(options.commands);
  return {
    kind: "command",
    rows: (query) => {
      const words = resolveSourceWords(options);
      const queryWords = wordsOf(query);
      const tokens = tokenCache(words.overlay);
      return listed(options, "command").flatMap(({ def }) => {
        const label = options.service.state(def.id).label;
        if (queryWords.length > 0) {
          const liveWords = wordsOf(label);
          const liveInitials =
            liveWords.length >= 2
              ? liveWords.map((w) => w[0] ?? "").join("")
              : "";
          const prepared = tokens.get(def.id) ?? prepareSearchTexts([label]);
          if (
            !matchesPreparedQuery(
              queryWords,
              prepared,
              liveWords,
              liveInitials,
            ) &&
            options.extraMatch?.(query, def.id) !== true
          ) {
            return [];
          }
        }
        const row: PaletteRow = {
          ...baseRow(def, options, words),
          kind: "command",
          label,
          value: null,
          scopeWord: null,
        };
        return [row];
      });
    },
  };
}

/**
 * Every setting command: a choice is one row per value ("Theme: Dark"), a switch one row with its value
 * ("Same-speaker (CONT'D)", "On"). Each carries the word for what its setting applies to; `scopeWords.device`
 * is "this device" on desktop and "this browser" on the web.
 */
export function createSettingSource(
  options: SourceOptions & {
    settings: { get(key: string): unknown };
    scopeWords: Readonly<Record<Scope, string>>;
  },
): PaletteSource {
  const tokenCache = createTokenCache(options.commands);
  return {
    kind: "setting",
    rows: (query) => {
      const words = resolveSourceWords(options);
      const queryWords = wordsOf(query);
      const tokens = tokenCache(words.overlay);
      return listed(options, "setting").flatMap(({ def }) => {
        const target = def.setting;
        const setting =
          target === null ? undefined : SETTING_BY_KEY.get(target.key);
        if (target === null || setting === undefined) return [];
        const commandLabel = options.service.state(def.id).label;
        const isSwitch = target.value === null;
        const current = options.settings.get(target.key);
        const on = current === true;
        const value = on
          ? words.readoutWords.valueOn
          : words.readoutWords.valueOff;
        const rowLabel = isSwitch
          ? resolveSettingLabel(words.overlay, setting.key, setting.label)
          : commandLabel;
        if (queryWords.length > 0) {
          const liveWords = [
            ...wordsOf(rowLabel),
            ...wordsOf(commandLabel),
            ...(isSwitch ? wordsOf(value) : []),
          ];
          const labelWords = wordsOf(rowLabel);
          const liveInitials =
            labelWords.length >= 2
              ? labelWords.map((w) => w[0] ?? "").join("")
              : "";
          const prepared =
            tokens.get(def.id) ?? prepareSearchTexts([rowLabel, commandLabel]);
          if (
            !matchesPreparedQuery(queryWords, prepared, liveWords, liveInitials)
          ) {
            return [];
          }
        }
        const row: PaletteRow = {
          ...baseRow(def, options, words),
          kind: "setting",
          label: rowLabel,
          value: isSwitch ? value : null,
          scopeWord: options.scopeWords[setting.scope],
          // read from the store the value is read from, which is the open script's; a switch says its value in words
          checked: isSwitch ? null : current === target.value,
        };
        return [row];
      });
    },
  };
}
