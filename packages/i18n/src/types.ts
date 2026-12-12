// Core multilingual types: supported locales, multi-calendar engine, plural forms, formatters, overlays and store contracts.

export const LOCALE_IDS = ["en", "ar", "fr", "es", "fa"] as const;
export type LocaleId = (typeof LOCALE_IDS)[number];
export type LocalePreference = "system" | LocaleId;
export const CALENDAR_IDS = ["gregory", "persian", "islamic-umalqura"] as const;
export type CalendarId = (typeof CALENDAR_IDS)[number];
export type CalendarPreference = "auto" | CalendarId;
export type TextDirection = "ltr" | "rtl";
export type WeekStartDay = 0 | 1 | 6;
export type NumberingSystem = "latn" | "arabext";

export interface CalendarDateParts {
  readonly year: number;
  /** 1-based calendar month (1..12). */
  readonly month: number;
  /** 1-based day of month (1..31). */
  readonly day: number;
}

export interface CalendarGridCell {
  /** Canonical Gregorian ISO-8601 date (`YYYY-MM-DD`) persisted on selection. */
  readonly iso: string;
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly inMonth: boolean;
}

export interface LocaleMeta {
  readonly id: LocaleId;
  /** BCP-47 tag written to `<html lang="...">`. */
  readonly bcp47: string;
  /** Canonical BCP-47 tag with Unicode extensions passed to `Intl.*` formatters for the locale's default calendar. */
  readonly intlTag: string;
  readonly dir: TextDirection;
  /** Native autonym shown in language selectors regardless of the active language. */
  readonly autonym: string;
  /** Canonical English name matching the settings registry and glossary checks. */
  readonly englishName: string;
  /** Default first day of the week (0 = Sunday, 1 = Monday, 6 = Saturday). */
  readonly weekStart: WeekStartDay;
  /** Weekday width used for compact day labels (`"long"` for Arabic so `"الـ"` is never dropped). */
  readonly weekdayStyle: "short" | "long";
  /** Default date format order for this locale. */
  readonly defaultDateFormat: "dmy" | "mdy";
  /** Default UI calendar resolved when `appearance.calendar` is `"auto"`. */
  readonly defaultCalendar: CalendarId;
  /** Numbering system used for UI counts, percentages and dates (`"arabext"` for Persian, `"latn"` elsewhere). */
  readonly numberingSystem: NumberingSystem;
}

export interface ResolvedLocale {
  readonly id: LocaleId;
  readonly dir: TextDirection;
  readonly bcp47: string;
  readonly intlTag: string;
  readonly weekStart: WeekStartDay;
  readonly weekdayStyle: "short" | "long";
  /** Matched regional tag (for example `"ar-AE"` or `"fa-IR"`), or `bcp47` when generic. */
  readonly regionalTag: string;
  /** Active UI calendar (`"gregory"`, `"persian"` or `"islamic-umalqura"`). */
  readonly calendar: CalendarId;
  readonly numberingSystem: NumberingSystem;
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
  readonly twoFolders: string;
  readonly lastFolder: string;
  readonly thisFolder: string;
  readonly copyFolderHint: string;
  readonly olderFolderHint: string;
  readonly openFolder: string;
  readonly copyFolder: string;
  readonly newerStoreTitle: string;
  readonly newerStoreBody: string;
  readonly getLatest: string;
  readonly quit: string;
  readonly newerStoreLine: string;
  readonly aboutMenu: string;
  readonly editMenu: string;
  readonly windowMenu: string;
  readonly aboutWindowTitle: string;
  readonly unavailableStoreTitle: string;
  readonly unavailableStoreBody: string;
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

export interface WhyNotDynamicOverlay {
  readonly waitingChanges?: (count: number) => string;
  readonly driverCaretInSpeech?: (name: string) => string;
}

export interface CoreLocaleOverlay {
  readonly settings: Readonly<Record<string, SettingOverlay>>;
  readonly pointers: Readonly<Record<string, PointerOverlay>>;
  readonly commands: Readonly<Record<string, CommandOverlay>>;
  readonly whyNot: Readonly<Record<string, string>>;
  readonly whyNotDynamic?: WhyNotDynamicOverlay;
  readonly submenus: Readonly<Record<string, string>>;
  readonly palettes: Readonly<Partial<Record<CorePaletteId, PaletteCopy>>>;
  readonly keyLabels: Readonly<Record<string, string>>;
}

export interface I18nFormatters {
  readonly calendar: CalendarId;
  readonly formatCount: (n: number) => string;
  readonly formatNumber: (n: number) => string;
  readonly formatPercent: (n: number) => string;
  readonly formatDay: (at: number) => string;
  readonly formatDate: (at: number) => string;
  readonly formatFullDate: (at: number) => string;
  readonly formatMonthYear: (year: number, month: number) => string;
  readonly formatDayGroup: (at: number, now: number) => string;
  readonly formatAirDate: (isoDate: string, now: number) => string;
  readonly formatAirDateFull: (isoDate: string) => string;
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
  readonly calendarPreference: CalendarPreference;
  readonly calendar: CalendarId;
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
    calendarPreference?: CalendarPreference,
  ) => void;
  readonly setCalendarPreference: (preference: CalendarPreference) => void;
  readonly setPendingLocale: (locale: LocaleId | null) => void;
  readonly setLoading: (loading: boolean) => void;
}
