// Per-tab demo appearance pin, companion-tab cleanup and Chapter 11 audition suspend guard, over injected TabStorage.
import { isCalendarPreference, isLocalePreference } from "@manent/i18n";
import type { CalendarPreference, LocalePreference } from "@manent/i18n";
import { STUDIO_PALETTE_IDS } from "@manent/settings";
import type {
  SettingOrigin,
  SettingsStore,
  StudioPaletteId,
} from "@manent/settings";
import type { TabStorage } from "../session.ts";
import { BOOT_KEY, LOCALE_PENDING_KEY } from "./boot-cache.ts";

export const DEMO_APPEARANCE_KEY = "manent.demo.appearance";

const VALID_THEMES: ReadonlySet<string> = new Set(["light", "dark", "system"]);
const VALID_PALETTES: ReadonlySet<string> = new Set(STUDIO_PALETTE_IDS);

const COMPANION_SESSION_KEYS: readonly string[] = Object.freeze([
  DEMO_APPEARANCE_KEY,
  BOOT_KEY,
  LOCALE_PENDING_KEY,
  "manent.demo.connection",
  "manent.demo.tour.active",
  "manent.demo.collapsed",
]);

interface DemoAppearancePin {
  readonly theme?: "light" | "dark" | "system";
  readonly palette?: StudioPaletteId;
  readonly language?: LocalePreference;
  readonly calendar?: CalendarPreference;
}

function isThemeChoice(value: unknown): value is "light" | "dark" | "system" {
  return typeof value === "string" && VALID_THEMES.has(value);
}

function isPaletteId(value: unknown): value is StudioPaletteId {
  return typeof value === "string" && VALID_PALETTES.has(value);
}

/** Reads this tab's pinned demo theme and palette; null when absent, refusing or invalid. */
export function readDemoAppearance(
  storage: TabStorage | null,
): DemoAppearancePin | null {
  if (storage === null) return null;
  let raw: string | null;
  try {
    raw = storage.getItem(DEMO_APPEARANCE_KEY);
  } catch {
    return null;
  }
  if (raw === null || raw === "") return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) return null;
  const rawTheme: unknown = Reflect.get(parsed, "theme");
  const rawPalette: unknown = Reflect.get(parsed, "palette");
  const rawLanguage: unknown = Reflect.get(parsed, "language");
  const rawCalendar: unknown = Reflect.get(parsed, "calendar");
  const theme = isThemeChoice(rawTheme) ? rawTheme : undefined;
  const palette = isPaletteId(rawPalette) ? rawPalette : undefined;
  const language = isLocalePreference(rawLanguage) ? rawLanguage : undefined;
  const calendar = isCalendarPreference(rawCalendar) ? rawCalendar : undefined;
  if (
    theme === undefined &&
    palette === undefined &&
    language === undefined &&
    calendar === undefined
  )
    return null;
  return {
    ...(theme === undefined ? {} : { theme }),
    ...(palette === undefined ? {} : { palette }),
    ...(language === undefined ? {} : { language }),
    ...(calendar === undefined ? {} : { calendar }),
  };
}

/** Merges `patch` into this tab's pinned demo appearance; ignores invalid fields and storage refusals. */
export function writeDemoAppearance(
  storage: TabStorage | null,
  patch: {
    readonly theme?: "light" | "dark" | "system";
    readonly palette?: string;
    readonly language?: LocalePreference;
    readonly calendar?: CalendarPreference;
  },
): void {
  if (storage === null) return;
  const current = readDemoAppearance(storage) ?? {};
  const theme = isThemeChoice(patch.theme) ? patch.theme : current.theme;
  const palette = isPaletteId(patch.palette) ? patch.palette : current.palette;
  const language = isLocalePreference(patch.language)
    ? patch.language
    : current.language;
  const calendar = isCalendarPreference(patch.calendar)
    ? patch.calendar
    : current.calendar;
  if (
    theme === undefined &&
    palette === undefined &&
    language === undefined &&
    calendar === undefined
  )
    return;
  const next: DemoAppearancePin = {
    ...(theme === undefined ? {} : { theme }),
    ...(palette === undefined ? {} : { palette }),
    ...(language === undefined ? {} : { language }),
    ...(calendar === undefined ? {} : { calendar }),
  };
  try {
    storage.setItem(DEMO_APPEARANCE_KEY, JSON.stringify(next));
  } catch {
    // refusing or full tab storage: keep working for this page load
  }
}

/** Removes this tab's pinned demo appearance. */
export function clearDemoAppearance(storage: TabStorage | null): void {
  if (storage === null) return;
  try {
    storage.removeItem(DEMO_APPEARANCE_KEY);
  } catch {
    // refusing tab storage
  }
}

/** Clears cloned opener tab state when a companion window boots with `?person=<id>&panels=closed`. */
export function clearCompanionTabState(storage: TabStorage | null): void {
  if (typeof document !== "undefined") {
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.removeAttribute("data-palette");
  }
  if (storage === null) return;
  for (const key of COMPANION_SESSION_KEYS) {
    try {
      storage.removeItem(key);
    } catch {
      // refusing tab storage
    }
  }
}

let suspendDepth = 0;

/**
 * Ref-counted guard suspending demo-appearance pin writes during automated auditions (e.g. Chapter 11).
 * The returned disposer is idempotent so double-release can never underflow a nested suspend.
 */
export function beginDemoAppearanceSuspend(): () => void {
  suspendDepth += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    suspendDepth = Math.max(0, suspendDepth - 1);
  };
}

/** True while an automated demo appearance audition holds an active suspend token. */
export function isDemoAppearanceSuspended(): boolean {
  return suspendDepth > 0;
}

/**
 * Keeps this tab's pinned demo theme and palette steady across person switches and remote CRDT updates:
 * applies any active pin before hydration (so held writes beat stale CRDT entries) and again after `ready`,
 * records local user writes into the pin, and re-asserts pinned fields when remote updates arrive.
 */
export type DemoAppearanceField = "theme" | "palette" | "language" | "calendar";

export function bindDemoAppearancePin(
  services: {
    readonly settings: SettingsStore;
    readonly ready: Promise<void>;
  },
  storage: TabStorage | null,
  options?: {
    readonly shouldPinLocal?: (kind: DemoAppearanceField) => boolean;
  },
): () => void {
  const { settings, ready } = services;
  const shouldPinLocal = options?.shouldPinLocal ?? (() => true);
  let active = true;
  let reasserting = false;

  const withReassert = (fn: () => void): void => {
    reasserting = true;
    try {
      fn();
    } finally {
      reasserting = false;
    }
  };

  const applyPin = (onlyIfDifferent: boolean): void => {
    if (!active || isDemoAppearanceSuspended()) return;
    const pin = readDemoAppearance(storage);
    if (pin === null) return;
    withReassert(() => {
      if (
        pin.theme !== undefined &&
        (!onlyIfDifferent || settings.get("appearance.theme") !== pin.theme)
      ) {
        settings.set("appearance.theme", pin.theme);
      }
      if (
        pin.palette !== undefined &&
        (!onlyIfDifferent || settings.get("appearance.palette") !== pin.palette)
      ) {
        settings.set("appearance.palette", pin.palette);
      }
      if (
        pin.language !== undefined &&
        (!onlyIfDifferent ||
          settings.get("appearance.language") !== pin.language)
      ) {
        settings.set("appearance.language", pin.language);
      }
      if (
        pin.calendar !== undefined &&
        (!onlyIfDifferent ||
          settings.get("appearance.calendar") !== pin.calendar)
      ) {
        settings.set("appearance.calendar", pin.calendar);
      }
    });
  };

  const handleChange = (
    kind: "theme" | "palette" | "language" | "calendar",
    origin: SettingOrigin,
  ): void => {
    if (!active || reasserting || isDemoAppearanceSuspended()) return;
    const key =
      kind === "theme"
        ? "appearance.theme"
        : kind === "palette"
          ? "appearance.palette"
          : kind === "language"
            ? "appearance.language"
            : "appearance.calendar";
    if (origin === "local") {
      // Only update the tab pin when this tab is pinned or running the live tour, and this device
      // holds the winning entry (never let a clock-skewed remote entry corrupt the pin or leak across
      // an explicit manual person switch outside the tour).
      if (!shouldPinLocal(kind)) return;
      if ((settings.explain(key).provenance?.on ?? null) !== null) return;
      if (kind === "theme") {
        writeDemoAppearance(storage, {
          theme: settings.get("appearance.theme"),
        });
      } else if (kind === "palette") {
        writeDemoAppearance(storage, {
          palette: settings.get("appearance.palette"),
        });
      } else if (kind === "language") {
        writeDemoAppearance(storage, {
          language: settings.get("appearance.language"),
        });
      } else {
        writeDemoAppearance(storage, {
          calendar: settings.get("appearance.calendar"),
        });
      }
      return;
    }
    const pin = readDemoAppearance(storage);
    if (pin === null) return;
    if (kind === "theme") {
      const pinned = pin.theme;
      if (pinned !== undefined && settings.get("appearance.theme") !== pinned) {
        withReassert(() => {
          settings.set("appearance.theme", pinned);
        });
      }
    } else if (kind === "palette") {
      const pinned = pin.palette;
      if (
        pinned !== undefined &&
        settings.get("appearance.palette") !== pinned
      ) {
        withReassert(() => {
          settings.set("appearance.palette", pinned);
        });
      }
    } else if (kind === "language") {
      // Never write back over a remote CRDT language update: two tabs signed into the same demo
      // persona in different languages would otherwise ping-pong forever; context.tsx keeps this
      // tab's i18n steady on its own demo language pin.
      return;
    } else {
      const pinned = pin.calendar;
      if (
        pinned !== undefined &&
        settings.get("appearance.calendar") !== pinned
      ) {
        withReassert(() => {
          settings.set("appearance.calendar", pinned);
        });
      }
    }
  };

  // Unconditionally write any defined pin fields before hydration so LaterMap.held overrides stale CRDT entries
  // even when the pin matches the unhydrated default ("system" / "studio").
  applyPin(false);

  const stopTheme = settings.subscribe("appearance.theme", (origin) =>
    handleChange("theme", origin),
  );
  const stopPalette = settings.subscribe("appearance.palette", (origin) =>
    handleChange("palette", origin),
  );
  const stopLanguage = settings.subscribe("appearance.language", (origin) =>
    handleChange("language", origin),
  );
  const stopCalendar = settings.subscribe("appearance.calendar", (origin) =>
    handleChange("calendar", origin),
  );

  void ready.then(() => {
    applyPin(true);
  });

  return () => {
    active = false;
    stopTheme();
    stopPalette();
    stopLanguage();
    stopCalendar();
  };
}
