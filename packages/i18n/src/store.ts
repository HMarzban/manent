// Pure subscribable i18n store factory (ADR 0008: zero side effects on import, zero DOM globals).
import { createFormatters } from "./format.ts";
import { EMPTY_CORE_OVERLAY } from "./loader.ts";
import { withCalendar } from "./negotiate.ts";
import { EN_RESOLVED, LOCALE_META, isLocaleId } from "./registry.ts";
import type {
  CalendarPreference,
  CoreLocaleOverlay,
  CorePaletteId,
  I18nState,
  I18nStore,
  LocalePreference,
  PaletteCopy,
  ResolvedLocale,
} from "./types.ts";

export interface CreateI18nStoreOptions {
  readonly preference?: LocalePreference;
  readonly calendarPreference?: CalendarPreference;
  readonly resolved?: ResolvedLocale;
  readonly overlay?: CoreLocaleOverlay;
}

/** Creates an isolated i18n state store suitable for `useSyncExternalStore` and non-React services. */
export function createI18nStore(
  options: CreateI18nStoreOptions = {},
): I18nStore {
  const initialCalPref: CalendarPreference =
    options.calendarPreference ?? "auto";
  const initialResolved = withCalendar(
    options.resolved ?? EN_RESOLVED,
    initialCalPref,
  );
  let state: I18nState = Object.freeze({
    preference: options.preference ?? "system",
    calendarPreference: initialCalPref,
    calendar: initialResolved.calendar,
    resolved: initialResolved,
    formatters: createFormatters(initialResolved),
    overlay: options.overlay ?? EMPTY_CORE_OVERLAY,
    pendingLocale: null,
    loading: false,
  });

  const listeners = new Set<() => void>();
  const notify = (): void => {
    for (const listener of listeners) listener();
  };

  const commit = (next: I18nState): void => {
    state = Object.freeze(next);
    notify();
  };

  return {
    getSnapshot: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    applyLocale: (preference, resolved, overlay, calendarPreference) => {
      const nextCalPref = calendarPreference ?? state.calendarPreference;
      const effectiveResolved = withCalendar(resolved, nextCalPref);
      if (
        state.preference === preference &&
        state.calendarPreference === nextCalPref &&
        state.resolved.id === effectiveResolved.id &&
        state.resolved.calendar === effectiveResolved.calendar &&
        state.resolved.intlTag === effectiveResolved.intlTag &&
        state.resolved.regionalTag === effectiveResolved.regionalTag &&
        state.resolved.weekStart === effectiveResolved.weekStart &&
        state.overlay === overlay &&
        state.pendingLocale === null &&
        !state.loading
      ) {
        return;
      }
      commit({
        preference,
        calendarPreference: nextCalPref,
        calendar: effectiveResolved.calendar,
        resolved: effectiveResolved,
        formatters: createFormatters(effectiveResolved),
        overlay,
        pendingLocale: null,
        loading: false,
      });
    },
    setCalendarPreference: (calendarPreference) => {
      const effectiveResolved = withCalendar(
        state.resolved,
        calendarPreference,
      );
      if (
        state.calendarPreference === calendarPreference &&
        state.resolved.calendar === effectiveResolved.calendar &&
        state.resolved.intlTag === effectiveResolved.intlTag
      ) {
        return;
      }
      commit({
        ...state,
        calendarPreference,
        calendar: effectiveResolved.calendar,
        resolved: effectiveResolved,
        formatters: createFormatters(effectiveResolved),
      });
    },
    setPendingLocale: (pendingLocale) => {
      if (state.pendingLocale === pendingLocale) return;
      commit({ ...state, pendingLocale });
    },
    setLoading: (loading) => {
      if (state.loading === loading) return;
      commit({ ...state, loading });
    },
  };
}

/** Resolves a localized palette entry from `overlay`, returning `null` when English canon should be used. */
export function resolvePaletteCopy(
  overlay: CoreLocaleOverlay,
  id: CorePaletteId,
): PaletteCopy | null {
  return overlay.palettes[id] ?? null;
}

/** Resolves a localized setting label from `overlay`, falling back to `english`. */
export function resolveSettingLabel(
  overlay: CoreLocaleOverlay,
  key: string,
  english: string,
): string {
  return overlay.settings[key]?.label ?? english;
}

/** Resolves a localized setting description from `overlay`, falling back to `english`. */
export function resolveSettingDescription(
  overlay: CoreLocaleOverlay,
  key: string,
  english: string | null,
): string | null {
  if (english === null) return null;
  return overlay.settings[key]?.description ?? english;
}

/** Resolves a localized setting choice label (deriving `appearance.palette` and `appearance.language` choices from canonical tables). */
export function resolveSettingChoiceLabel(
  overlay: CoreLocaleOverlay,
  key: string,
  value: string,
  english: string,
): string {
  if (key === "appearance.language" && isLocaleId(value)) {
    return LOCALE_META[value].autonym;
  }
  if (key === "appearance.palette") {
    const palette = overlay.palettes[value as CorePaletteId];
    if (palette !== undefined) return palette.name;
  }
  return overlay.settings[key]?.choices?.[value] ?? english;
}

/** Resolves a localized command label (`active` selects `labelActive` for toggleable commands when supplied). */
export function resolveCommandLabel(
  overlay: CoreLocaleOverlay,
  id: string,
  english: string,
  active = false,
): string {
  const entry = overlay.commands[id];
  if (entry === undefined) return english;
  return active
    ? (entry.labelActive ?? entry.label ?? english)
    : (entry.label ?? english);
}

const NBSP_CHARS = /[\u00a0\u202f]/g;
const SPACE_BEFORE_PERCENT = / (?=%)/g;
// Built with new RegExp because the patterns hold an apostrophe (boundary-scanner rule).
const WAITING_CHANGES_RE = new RegExp(
  "^needs this device's ([0-9,]+) waiting changes? synced first$",
);
const DRIVER_CARET_RE = new RegExp("^needs (.+)'s caret in a speech$");

/** Resolves a localized command `whyNot` reason, normalising NBSP vs space and dynamic clauses, falling back to `english`. */
export function resolveWhyNot(
  overlay: CoreLocaleOverlay,
  english: string,
): string {
  const direct = overlay.whyNot[english];
  if (direct !== undefined) return direct;
  const asciiSpaces = english.replace(NBSP_CHARS, " ");
  if (asciiSpaces !== english) {
    const asciiHit = overlay.whyNot[asciiSpaces];
    if (asciiHit !== undefined) return asciiHit;
  }
  const nbspPercent = asciiSpaces.replace(SPACE_BEFORE_PERCENT, "\u00a0");
  if (nbspPercent !== english) {
    const nbspHit = overlay.whyNot[nbspPercent];
    if (nbspHit !== undefined) return nbspHit;
  }
  const dynamic = overlay.whyNotDynamic;
  if (dynamic?.waitingChanges !== undefined) {
    const match = WAITING_CHANGES_RE.exec(asciiSpaces);
    if (match !== null) {
      const count = Number(match[1]!.replaceAll(",", ""));
      if (Number.isFinite(count)) return dynamic.waitingChanges(count);
    }
  }
  if (dynamic?.driverCaretInSpeech !== undefined) {
    const match = DRIVER_CARET_RE.exec(asciiSpaces);
    if (match !== null && match[1] !== "the driver") {
      return dynamic.driverCaretInSpeech(match[1]!);
    }
  }
  return english;
}

/** Resolves a localized submenu heading by stable `submenuId`, falling back to `english`. */
export function resolveSubmenuLabel(
  overlay: CoreLocaleOverlay,
  submenuId: string,
  english: string,
): string {
  return overlay.submenus[submenuId] ?? english;
}
