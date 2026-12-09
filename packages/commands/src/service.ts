// The one place a command runs, and where its state is read, whatever started it.
import {
  EMPTY_CORE_OVERLAY,
  resolveCommandLabel,
  resolveSettingChoiceLabel,
  resolveSettingLabel,
  resolveWhyNot,
} from "@manent/i18n";
import type { CoreLocaleOverlay } from "@manent/i18n";
import { SETTINGS } from "@manent/settings";
import type { Keys } from "./chord.ts";
import type { CommandContext } from "./context.ts";
import { defineCommands, labelOf } from "./define.ts";
import type { CommandDefinition, SettingWriter } from "./define.ts";

export type RunSource =
  "key" | "menu" | "native_menu" | "control" | "palette" | "tour";
/** `passed`: the caller lets the dialog, the field or the browser have the key. */
export type RunResult = "ran" | "disabled" | "absent" | "passed";

export interface CommandState {
  enabled: boolean;
  visible: boolean;
  checked: boolean | null;
  /** Evaluated for the current context. */
  label: string;
  keys: Keys;
  /** The reason clause while disabled, else null. */
  whyNot: string | null;
}

export interface CommandService {
  run(id: string, source: RunSource): RunResult;
  /** Read afresh from the context, the settings and the bindings. Throws RangeError for an id it does not hold. */
  state(id: string): CommandState;
  /** The listener is called whenever the app says the context or the bindings changed. */
  subscribe(listener: () => void): () => void;
  /** Active core locale overlay for menus and palette metadata (defaults to canonical English when omitted). */
  readonly overlay?: () => CoreLocaleOverlay;
}

const NO_KEYS: Keys = Object.freeze([]);
const DEFAULT_OVERLAY = (): CoreLocaleOverlay => EMPTY_CORE_OVERLAY;
const SETTING_BY_KEY: ReadonlyMap<string, (typeof SETTINGS)["all"][number]> =
  new Map(SETTINGS.all.map((def) => [def.key, def]));

const capitalised = (text: string): string =>
  text.length === 0 ? text : `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

function settingHeading(overlay: CoreLocaleOverlay, key: string): string {
  const settingDef = SETTING_BY_KEY.get(key);
  if (settingDef === undefined) return resolveSettingLabel(overlay, key, key);
  if (settingDef.label === "Show" && settingDef.noun !== null) {
    const noun = overlay.settings[key]?.noun;
    if (noun !== undefined) return capitalised(noun);
    return resolveSettingLabel(overlay, key, capitalised(settingDef.noun));
  }
  return resolveSettingLabel(overlay, key, settingDef.label);
}

function localizeSettingLabel(
  def: CommandDefinition,
  settings: SettingWriter,
  overlay: CoreLocaleOverlay,
  english: string,
): string {
  const { key, value } = def.setting!;
  const active = settings.get(key) === true;
  if (overlay.commands[def.id] !== undefined) {
    return resolveCommandLabel(overlay, def.id, english, active);
  }
  const settingDef = SETTING_BY_KEY.get(key);
  if (value === null) {
    const englishMenu =
      typeof def.menuLabel === "string"
        ? def.menuLabel
        : (settingDef?.label ?? english);
    const localized = resolveSettingLabel(overlay, key, englishMenu);
    const turnOn = overlay.commands["setting._turnOn"]?.label;
    const turnOff = overlay.commands["setting._turnOff"]?.label;
    if (
      localized === englishMenu &&
      turnOn === undefined &&
      turnOff === undefined
    ) {
      return english;
    }
    const suffix = active ? (turnOff ?? "turn off") : (turnOn ?? "turn on");
    return `${localized}: ${suffix}`;
  }
  const choiceEnglish =
    typeof def.menuLabel === "string"
      ? def.menuLabel
      : (settingDef?.type.choices?.find((c) => c.value === value)?.label ??
        String(value));
  const englishHeading =
    settingDef?.label === "Show" && settingDef.noun !== null
      ? capitalised(settingDef.noun)
      : (settingDef?.label ?? key);
  const heading = settingHeading(overlay, key);
  const choiceLabel = resolveSettingChoiceLabel(
    overlay,
    key,
    String(value),
    choiceEnglish,
  );
  if (heading === englishHeading && choiceLabel === choiceEnglish) {
    return english;
  }
  return `${heading}: ${choiceLabel}`;
}

function localizeLabel(
  def: CommandDefinition,
  ctx: CommandContext,
  settings: SettingWriter,
  overlay: CoreLocaleOverlay,
): string {
  const english = labelOf(def, ctx, settings);
  if (overlay === EMPTY_CORE_OVERLAY) return english;
  if (def.setting !== null) {
    return localizeSettingLabel(def, settings, overlay, english);
  }
  if (def.id === "view.scenes" && ctx.format !== null) {
    const specific = overlay.commands[`${def.id}.${ctx.format}`]?.label;
    if (specific !== undefined) return specific;
  }
  if (def.id === "app.preferencesDevice") {
    const specific = overlay.commands[`${def.id}.${ctx.shell}`]?.label;
    if (specific !== undefined) return specific;
  }
  const active = def.checked !== null && def.checked(ctx, settings);
  const localized = resolveCommandLabel(overlay, def.id, english, active);
  if (def.id === "production.issue" && localized.includes("{name}")) {
    const name = ctx.production?.activeName ?? null;
    return name === null
      ? localized.replace(/\s*\{name\}/, "")
      : localized.replace("{name}", name);
  }
  if (def.id === "production.recall" && localized.includes("{name}")) {
    const name = ctx.production?.recallName ?? null;
    return name === null
      ? localized.replace(/\s*\{name\}/, "")
      : localized.replace("{name}", name);
  }
  return localized;
}

/** The reason the command cannot run in this context, or null when it can. */
function whyNotHere(
  def: CommandDefinition,
  ctx: CommandContext,
  overlay: CoreLocaleOverlay,
): string | null {
  if (def.when === null || def.when(ctx)) return null;
  // defineCommands refused every when without a whyNot before the service held it
  const english = def.whyNot!(ctx);
  if (overlay === EMPTY_CORE_OVERLAY) return english;
  if (
    def.id === "room.pitch" &&
    ctx.driver?.name &&
    english === `needs ${ctx.driver.name}'s caret in a speech` &&
    overlay.whyNotDynamic?.driverCaretInSpeech !== undefined
  ) {
    return overlay.whyNotDynamic.driverCaretInSpeech(ctx.driver.name);
  }
  return resolveWhyNot(overlay, english);
}

/**
 * The service over `commands`; throws CommandsError for a list defineCommands refuses. `notify` is the app's: it calls it when
 * the context, the bindings or the active language change, never per keystroke. A disabled run calls `onDisabled` with the evaluated label and the reason clause.
 */
export function createCommandService(options: {
  commands: readonly CommandDefinition[];
  handlers: Readonly<Record<string, () => void>>;
  context: () => CommandContext;
  settings: SettingWriter;
  bindings: () => ReadonlyMap<string, Keys>;
  onDisabled: (label: string, reason: string) => void;
  overlay?: () => CoreLocaleOverlay;
}): CommandService & { notify(): void } {
  const { handlers, context, settings, bindings, onDisabled } = options;
  const readOverlay = options.overlay ?? DEFAULT_OVERLAY;
  const byId: ReadonlyMap<string, CommandDefinition> = new Map(
    defineCommands(options.commands).map((def) => [def.id, def]),
  );
  const listeners = new Set<() => void>();

  const perform = (def: CommandDefinition): void => {
    if (def.setting !== null) {
      const { key, value } = def.setting;
      settings.set(key, value === null ? settings.get(key) !== true : value);
      return;
    }
    const handler = handlers[def.id];
    if (handler === undefined)
      throw new RangeError(`no handler is registered for ${def.id}`);
    handler();
  };

  return {
    run(id: string): RunResult {
      const def = byId.get(id);
      const ctx = context();
      if (def === undefined || (def.visible !== null && !def.visible(ctx)))
        return "absent";
      if (
        ctx.focus === "dialog" ||
        (def.passThrough !== null && def.passThrough(ctx))
      )
        return "passed";
      const overlay = readOverlay();
      const reason = whyNotHere(def, ctx, overlay);
      if (reason !== null) {
        onDisabled(localizeLabel(def, ctx, settings, overlay), reason);
        return "disabled";
      }
      perform(def);
      return "ran";
    },
    state(id: string): CommandState {
      const def = byId.get(id);
      if (def === undefined)
        throw new RangeError(`no command is registered as ${id}`);
      const ctx = context();
      const overlay = readOverlay();
      const whyNot = whyNotHere(def, ctx, overlay);
      return {
        enabled: whyNot === null,
        visible: def.visible === null || def.visible(ctx),
        checked: def.checked === null ? null : def.checked(ctx, settings),
        label: localizeLabel(def, ctx, settings, overlay),
        keys: bindings().get(id) ?? NO_KEYS,
        whyNot,
      };
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    overlay: readOverlay,
    notify(): void {
      for (const listener of listeners) listener();
    },
  };
}
