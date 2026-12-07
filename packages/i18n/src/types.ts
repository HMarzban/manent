// Core multilingual types: supported locales, resolved metadata, plural forms, formatters, overlays and store contracts.

export const LOCALE_IDS = ["en", "ar", "fr", "es"] as const;
export type LocaleId = (typeof LOCALE_IDS)[number];
export type LocalePreference = "system" | LocaleId;
export type TextDirection = "ltr" | "rtl";
export type WeekStartDay = 0 | 1;

export interface LocaleMeta {
  readonly id: LocaleId;
  /** BCP-47 tag written to `<html lang="...">`. */
  readonly bcp47: string;
  /** Canonical BCP-47 tag with Unicode extensions passed to `Intl.*` formatters. */
  readonly intlTag: string;
  readonly dir: TextDirection;
  /** Native autonym shown in language selectors regardless of the active language. */
  readonly autonym: string;
  /** Canonical English name matching the settings registry and glossary checks. */
  readonly englishName: string;
  /** Default first day of the week (0 = Sunday, 1 = Monday). */
  readonly weekStart: WeekStartDay;
  /** Weekday width used for compact day labels (`"long"` for Arabic so `"الـ"` is never dropped). */
  readonly weekdayStyle: "short" | "long";
  /** Default date format order for this locale. */
  readonly defaultDateFormat: "dmy" | "mdy";
}

export interface ResolvedLocale {
  readonly id: LocaleId;
  readonly dir: TextDirection;
  readonly bcp47: string;
  readonly intlTag: string;
  readonly weekStart: WeekStartDay;
  readonly weekdayStyle: "short" | "long";
  /** Matched regional tag (for example `"ar-AE"`), or `bcp47` when generic. */
  readonly regionalTag: string;
}

export type PluralForm = string | ((count: string) => string);

export interface PluralForms {
  readonly zero?: PluralForm;
  readonly one: PluralForm;
  readonly two?: PluralForm;
  readonly few?: PluralForm;
  readonly many?: PluralForm;
  readonly other: PluralForm;
}

/** Compile-time exhaustive 6-form CLDR plural record required for Arabic catalogs. */
export type ArabicPluralForms = Required<PluralForms>;

export interface DesktopWords {
  readonly newerStoreTitle: string;
  readonly newerStoreBody: string;
  readonly getLatest: string;
  readonly quit: string;
  readonly newerStoreLine: string;
  readonly aboutMenu: string;
  readonly editMenu: string;
  readonly windowMenu: string;
  readonly aboutWindowTitle: string;
}

export const CORE_PALETTE_IDS = [
  "studio",
  "hyperdrive",
  "starfleet",
  "celluloid",
  "nightwire",
  "viridian",
  "marquee",
  "newsdesk",
  "breakingdesk",
  "broadsheet",
  "telegraph",
  "sylvan",
  "clothbound",
  "ambercourt",
  "seaandink",
  "copperplate",
  "proscenium",
  "globetimber",
  "velvetbox",
  "soundbooth",
  "reeltoreel",
  "nightfreq",
  "chiaroscuro",
  "nocturne",
] as const;

export type CorePaletteId = (typeof CORE_PALETTE_IDS)[number];

export interface PaletteCopy {
  readonly name: string;
  readonly badge: string;
  readonly tagline: string;
  readonly whisper: string;
}

export interface SettingOverlay {
  readonly label?: string;
  readonly description?: string;
  readonly noun?: string;
  readonly choices?: Readonly<Record<string, string>>;
  readonly keywords?: readonly string[];
}

export interface PointerOverlay {
  readonly label?: string;
  readonly says?: string | { readonly desktop: string; readonly web: string };
  readonly keywords?: readonly string[];
}

export interface CommandOverlay {
  readonly label?: string;
  readonly labelActive?: string;
  readonly keywords?: readonly string[];
}

export interface CoreLocaleOverlay {
  readonly settings: Readonly<Record<string, SettingOverlay>>;
  readonly pointers: Readonly<Record<string, PointerOverlay>>;
  readonly commands: Readonly<Record<string, CommandOverlay>>;
  readonly whyNot: Readonly<Record<string, string>>;
  readonly submenus: Readonly<Record<string, string>>;
  readonly palettes: Readonly<Partial<Record<CorePaletteId, PaletteCopy>>>;
  readonly keyLabels: Readonly<Record<string, string>>;
}

export interface I18nFormatters {
  readonly formatCount: (n: number) => string;
  readonly formatPercent: (n: number) => string;
  readonly formatDay: (at: number) => string;
  readonly formatDate: (at: number) => string;
  readonly formatFullDate: (at: number) => string;
  readonly formatTime: (at: number) => string;
  readonly formatClockTime: (at: number) => string;
  readonly formatDuration: (ms: number) => string;
  readonly dayNumber: (at: number) => number;
  readonly formatDayTime: (at: number, now: number) => string;
  readonly formatWhen: (at: number, now: number) => string;
  readonly formatPosition: (i: number, n: number) => string;
  readonly joinNames: (names: readonly string[]) => string;
  readonly compareText: (a: string, b: string) => number;
}

export interface I18nState {
  readonly preference: LocalePreference;
  readonly resolved: ResolvedLocale;
  readonly formatters: I18nFormatters;
  readonly overlay: CoreLocaleOverlay;
  readonly pendingLocale: LocaleId | null;
  readonly loading: boolean;
}

export interface I18nStore {
  readonly getSnapshot: () => I18nState;
  readonly subscribe: (listener: () => void) => () => void;
  readonly applyLocale: (
    preference: LocalePreference,
    resolved: ResolvedLocale,
    overlay: CoreLocaleOverlay,
  ) => void;
  readonly setPendingLocale: (locale: LocaleId | null) => void;
  readonly setLoading: (loading: boolean) => void;
}
