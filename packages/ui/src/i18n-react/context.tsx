// React i18n context, Base UI DirectionProvider bridge, `useI18n`, `useWords` and `useStudioPalettes` hooks.
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { EMPTY_CORE_OVERLAY, EN_RESOLVED, enFormatters } from "@manent/i18n";
import type {
  CalendarId,
  CalendarPreference,
  CoreLocaleOverlay,
  I18nFormatters,
  I18nStore,
  LocaleId,
  LocalePreference,
  ResolvedLocale,
  TextDirection,
} from "@manent/i18n";
import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";
import { mergeStudioPalettes } from "../words/appearance.ts";
import type { StudioPaletteEntry } from "../words/appearance.ts";
import { EMPTY_UI_CATALOG, resolveWordDomain } from "./catalog.ts";
import type { UiLocaleCatalog, UiWordDomain, UiWordTables } from "./catalog.ts";

export { DirectionProvider };

export interface I18nContextValue {
  readonly preference: LocalePreference;
  readonly locale: LocaleId;
  readonly dir: TextDirection;
  readonly calendarPreference: CalendarPreference;
  readonly calendar: CalendarId;
  readonly resolved: ResolvedLocale;
  readonly formatters: I18nFormatters;
  readonly overlay: CoreLocaleOverlay;
  readonly uiCatalog: UiLocaleCatalog;
  readonly pendingLocale: LocaleId | null;
  readonly loading: boolean;
  readonly switchLocale: (preference: LocalePreference) => Promise<boolean>;
  readonly setCalendarPreference: (preference: CalendarPreference) => void;
}

const noopSwitch = (): Promise<boolean> => Promise.resolve(true);
const noopSetCalendar = (): void => {};

let defaultContext: I18nContextValue | null = null;

function getDefaultContext(): I18nContextValue {
  if (defaultContext === null) {
    defaultContext = Object.freeze({
      preference: "system",
      locale: EN_RESOLVED.id,
      dir: EN_RESOLVED.dir,
      calendarPreference: "auto",
      calendar: EN_RESOLVED.calendar,
      resolved: EN_RESOLVED,
      formatters: enFormatters(),
      overlay: EMPTY_CORE_OVERLAY,
      uiCatalog: EMPTY_UI_CATALOG,
      pendingLocale: null,
      loading: false,
      switchLocale: noopSwitch,
      setCalendarPreference: noopSetCalendar,
    });
  }
  return defaultContext;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export interface I18nProviderProps {
  readonly store: I18nStore;
  readonly uiCatalog?: UiLocaleCatalog;
  readonly switchLocale?: (preference: LocalePreference) => Promise<boolean>;
  readonly setCalendarPreference?: (preference: CalendarPreference) => void;
  readonly children: ReactNode;
}

/** Provides reactive locale state, formatters, overlays and `@base-ui/react`'s `DirectionProvider` to the subtree. */
export function I18nProvider({
  store,
  uiCatalog = EMPTY_UI_CATALOG,
  switchLocale = noopSwitch,
  setCalendarPreference,
  children,
}: I18nProviderProps) {
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );
  const calendarHandler = setCalendarPreference ?? store.setCalendarPreference;
  const value = useMemo<I18nContextValue>(
    () =>
      Object.freeze({
        preference: snapshot.preference,
        locale: snapshot.resolved.id,
        dir: snapshot.resolved.dir,
        calendarPreference: snapshot.calendarPreference,
        calendar: snapshot.calendar,
        resolved: snapshot.resolved,
        formatters: snapshot.formatters,
        overlay: snapshot.overlay,
        uiCatalog,
        pendingLocale: snapshot.pendingLocale,
        loading: snapshot.loading,
        switchLocale,
        setCalendarPreference: calendarHandler,
      }),
    [calendarHandler, snapshot, switchLocale, uiCatalog],
  );
  return (
    <I18nContext.Provider value={value}>
      <DirectionProvider direction={snapshot.resolved.dir}>
        {children}
      </DirectionProvider>
    </I18nContext.Provider>
  );
}

/** Reads the active i18n context (falls back cleanly to canonical English outside `<I18nProvider>`). */
export function useI18n(): I18nContextValue {
  return useContext(I18nContext) ?? getDefaultContext();
}

/** Reads the active locale's typed word table for `domain`, falling back per key to canonical English. */
export function useWords<K extends UiWordDomain>(domain: K): UiWordTables[K] {
  const { uiCatalog } = useI18n();
  return useMemo(
    () => resolveWordDomain(uiCatalog, domain),
    [uiCatalog, domain],
  );
}

/** Reads the 24 studio themes merged from invariant `STUDIO_PALETTE_META` and the active locale's single palette overlay. */
export function useStudioPalettes(): readonly StudioPaletteEntry[] {
  const { overlay } = useI18n();
  return useMemo(
    () => mergeStudioPalettes(overlay.palettes),
    [overlay.palettes],
  );
}
