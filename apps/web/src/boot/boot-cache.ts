// The appearance and locale writes the boot script replays before the first paint, kept in this tab's storage
// and mirrored to localStorage so a cold PWA launch with empty sessionStorage still hydrates without flash.
import {
  isCalendarPreference,
  isLocaleId,
  isLocalePreference,
} from "@manent/i18n";
import type {
  CalendarPreference,
  LocaleId,
  LocalePreference,
} from "@manent/i18n";
import { STUDIO_PALETTE_IDS } from "@manent/settings";
import type { StudioPaletteId } from "@manent/settings";
import type { BootWrite } from "@manent/ui";
import type { TabStorage } from "../session.ts";

export const BOOT_KEY = "manent.boot";
/** Cold-launch and anonymous device fallback locale (never adopted blindly by an already-hydrated tab of another person). */
export const LOCALE_KEY = "manent.locale.v1";
/** Device fallback calendar preference (`"auto"` | `"gregory"` | `"persian"` | `"islamic-umalqura"`). */
export const CALENDAR_KEY = "manent.calendar.v1";
/** Per-tab one-shot pre-sign-in language choice, consumed once on sign-in when the person's preference is still `"default"`. */
export const LOCALE_PENDING_KEY = "manent.locale.pending";
const KEPT_GEMS_KEY = "manent.gems.kept.v1";
const GEM_SOUND_KEY = "manent.gems.sound.v1";
const VALID_GEMS: ReadonlySet<string> = new Set(STUDIO_PALETTE_IDS);

const ROOT_BOOT_ATTRIBUTES = [
  "data-theme",
  "data-palette",
  "data-white-page",
  "data-gems",
  "data-ui-size",
] as const;

function safeLocalStorage(): TabStorage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** Private, device-local list of studio palettes whose Collector Vitrine the writer has opened. */
export function readKeptGems(): readonly StudioPaletteId[] {
  const storage = safeLocalStorage();
  if (storage === null) return [];
  try {
    const raw = storage.getItem(KEPT_GEMS_KEY);
    if (raw === null) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const unique: StudioPaletteId[] = [];
    for (const item of parsed) {
      if (
        typeof item === "string" &&
        VALID_GEMS.has(item) &&
        !unique.includes(item as StudioPaletteId)
      ) {
        unique.push(item as StudioPaletteId);
      }
    }
    return unique;
  } catch {
    return [];
  }
}

/** Records `palette` in the private device-local collector list and returns the updated list. */
export function recordKeptGem(
  palette: StudioPaletteId,
): readonly StudioPaletteId[] {
  const current = readKeptGems();
  if (current.includes(palette)) return current;
  const next = [...current, palette];
  try {
    safeLocalStorage()?.setItem(KEPT_GEMS_KEY, JSON.stringify(next));
  } catch {
    // storage refused: keep for this visit
  }
  return next;
}

/** Private device-local opt-in toggle for Collector Vitrine Web Audio foley (false / muted by default). */
export function readGemSound(): boolean {
  try {
    return safeLocalStorage()?.getItem(GEM_SOUND_KEY) === "on";
  } catch {
    return false;
  }
}

export function writeGemSound(enabled: boolean): void {
  try {
    safeLocalStorage()?.setItem(GEM_SOUND_KEY, enabled ? "on" : "off");
  } catch {
    // storage refused
  }
}

/** Reads the device's cold-launch / anonymous locale preference (`localStorage["manent.locale.v1"]`). */
export function readDeviceLocale(
  storage?: TabStorage | null,
): LocalePreference | null {
  const target = storage !== undefined ? storage : safeLocalStorage();
  if (target === null) return null;
  try {
    const raw = target.getItem(LOCALE_KEY);
    return isLocalePreference(raw) ? raw : null;
  } catch {
    return null;
  }
}

/** Persists the device's cold-launch / anonymous locale preference (`localStorage["manent.locale.v1"]`). */
export function writeDeviceLocale(
  locale: LocalePreference,
  storage?: TabStorage | null,
): void {
  const target = storage !== undefined ? storage : safeLocalStorage();
  if (target === null) return;
  try {
    target.setItem(LOCALE_KEY, locale);
  } catch {
    // storage refused: keep working for this visit
  }
}

/** Reads the device's fallback calendar preference (`localStorage["manent.calendar.v1"]`). */
export function readDeviceCalendar(
  storage?: TabStorage | null,
): CalendarPreference | null {
  const target = storage !== undefined ? storage : safeLocalStorage();
  if (target === null) return null;
  try {
    const raw = target.getItem(CALENDAR_KEY);
    return isCalendarPreference(raw) ? raw : null;
  } catch {
    return null;
  }
}

/** Persists the device's fallback calendar preference (`localStorage["manent.calendar.v1"]`). */
export function writeDeviceCalendar(
  calendar: CalendarPreference,
  storage?: TabStorage | null,
): void {
  const target = storage !== undefined ? storage : safeLocalStorage();
  if (target === null) return;
  try {
    target.setItem(CALENDAR_KEY, calendar);
  } catch {
    // storage refused: keep working for this visit
  }
}

/** Reads this tab's one-shot pre-sign-in locale pick (`sessionStorage["manent.locale.pending"]`). */
export function readPendingTabLocale(
  storage: TabStorage | null,
): LocaleId | null {
  if (storage === null) return null;
  try {
    const raw = storage.getItem(LOCALE_PENDING_KEY);
    return isLocaleId(raw) ? raw : null;
  } catch {
    return null;
  }
}

/** Records this tab's explicit pre-sign-in locale pick for one-shot adoption on sign-in. */
export function writePendingTabLocale(
  storage: TabStorage | null,
  locale: LocaleId,
): void {
  if (storage === null) return;
  try {
    storage.setItem(LOCALE_PENDING_KEY, locale);
  } catch {
    // storage refused
  }
}

/** Clears this tab's one-shot pre-sign-in locale pick after consumption or sign-out. */
export function clearPendingTabLocale(storage: TabStorage | null): void {
  if (storage === null) return;
  try {
    storage.removeItem(LOCALE_PENDING_KEY);
  } catch {
    // storage refused
  }
}

/**
 * Reads all boot-cached attributes currently on `root` (including `lang` and `dir` unless `includeLocale` is false)
 * so pre-sign-in theme and language toggles never clobber one another's `manent.boot` payload.
 */
export function collectRootBootWrites(
  root: HTMLElement,
  options: { readonly includeLocale?: boolean } = {},
): readonly BootWrite[] {
  const writes: BootWrite[] = ROOT_BOOT_ATTRIBUTES.map((name): BootWrite => [
    "a",
    name,
    root.getAttribute(name),
  ]);
  if (options.includeLocale !== false) {
    writes.push(
      ["a", "lang", root.getAttribute("lang")],
      ["a", "dir", root.getAttribute("dir")],
    );
  }
  return writes;
}

/** Appends `lang` and `dir` from `root` (or preserves cached `lang`/`dir` when `preserveLocale` is true) onto `writes`. */
export function mergeLocaleBootWrites(
  writes: readonly BootWrite[],
  root: HTMLElement,
  options: {
    readonly preserveExisting?: boolean;
    readonly storage?: TabStorage | null;
    readonly fallback?: TabStorage | null;
  } = {},
): readonly BootWrite[] {
  const filtered = writes.filter(
    ([, name]) => name !== "lang" && name !== "dir",
  );
  if (options.preserveExisting) {
    const existing = readBootWrites(options.storage ?? null, options.fallback);
    const saved = existing.filter(
      ([, name]) => name === "lang" || name === "dir",
    );
    return [...filtered, ...saved];
  }
  return [
    ...filtered,
    ["a", "lang", root.getAttribute("lang")],
    ["a", "dir", root.getAttribute("dir")],
  ];
}

/** Reads the cached `BootWrite` tuples from `storage` (or `localStorage` fallback), returning `[]` when absent or malformed. */
export function readBootWrites(
  storage: TabStorage | null,
  fallback?: TabStorage | null,
): readonly BootWrite[] {
  const sources = [
    storage,
    fallback !== undefined ? fallback : safeLocalStorage(),
  ];
  for (const source of sources) {
    if (source === null) continue;
    try {
      const raw = source.getItem(BOOT_KEY);
      if (raw === null) continue;
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) continue;
      return parsed.filter(
        (entry): entry is BootWrite =>
          Array.isArray(entry) &&
          entry.length === 3 &&
          entry[0] === "a" &&
          typeof entry[1] === "string" &&
          (entry[2] === null || typeof entry[2] === "string"),
      );
    } catch {
      // malformed cache: fall through
    }
  }
  return [];
}

/** Keeps `writes` for the next load of this tab (and mirrors to `fallback` / `localStorage` for cold PWA launch). */
export function writeBootCache(
  storage: TabStorage | null,
  writes: readonly BootWrite[],
  fallback?: TabStorage | null,
): void {
  const serialized = JSON.stringify(writes);
  try {
    storage?.setItem(BOOT_KEY, serialized);
  } catch {
    // a full or refused storage: the next load starts in the system's appearance, then the app writes the root
  }
  const mirror = fallback !== undefined ? fallback : safeLocalStorage();
  if (mirror !== null && mirror !== storage) {
    try {
      mirror.setItem(BOOT_KEY, serialized);
    } catch {
      // mirror is best effort
    }
  }
}
