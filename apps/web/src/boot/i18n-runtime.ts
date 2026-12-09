// Web & desktop i18n runtime: synchronous English cold boot, bounded 4 s non-English fallback,
// offline recovery on online / SW readiness, and cross-window storage sync for anonymous / About WebViews.
import {
  EMPTY_CORE_OVERLAY,
  EN_RESOLVED,
  createI18nStore,
  isLocaleId,
  negotiateLocale,
  resolveLocale,
} from "@manent/i18n";
import type {
  CalendarPreference,
  I18nStore,
  LocaleId,
  LocalePreference,
} from "@manent/i18n";
import { EMPTY_UI_CATALOG, createValue, loadLocaleSafe } from "@manent/ui";
import type {
  BootWrite,
  LoadLocaleSafeOptions,
  LoadedLocaleBundle,
  Subscribable,
  UiLocaleCatalog,
} from "@manent/ui";
import type { TabStorage } from "../session.ts";
import {
  BOOT_KEY,
  CALENDAR_KEY,
  LOCALE_KEY,
  clearPendingTabLocale,
  collectRootBootWrites,
  readBootWrites,
  readDeviceCalendar,
  readDeviceLocale,
  writeBootCache,
  writeDeviceCalendar,
  writeDeviceLocale,
  writePendingTabLocale,
} from "./boot-cache.ts";
import type { OfflineReadinessPort } from "./offline-warm.ts";
import { getActiveWebUpdate } from "./sw-lifecycle.ts";

const COLD_BOOT_TIMEOUT_MS = 4_000;

export interface SwitchLocaleOptions {
  readonly timeoutMs?: number;
  readonly persistBoot?: boolean;
  readonly persistDevice?: boolean;
  readonly recordPendingTab?: boolean;
  readonly isColdBoot?: boolean;
}

export interface AttachLifecycleOptions {
  readonly offlineReadiness?: OfflineReadinessPort;
  readonly hasServices: () => boolean;
}

export interface WebI18nRuntime {
  readonly store: I18nStore;
  readonly uiCatalog: Subscribable<UiLocaleCatalog>;
  readonly initialPreference: () => LocalePreference;
  /** Synchronously applies English or returns a bounded cold-boot Promise for non-English locales. */
  readonly preloadInitial: () => Promise<void> | void;
  readonly switchLocale: (
    preference: LocalePreference,
    options?: SwitchLocaleOptions,
  ) => Promise<boolean>;
  readonly setCalendarPreference: (
    preference: CalendarPreference,
    options?: { readonly persistDevice?: boolean },
  ) => void;
  readonly attachLifecycle: (options: AttachLifecycleOptions) => () => void;
  readonly syncFromStorage: () => Promise<boolean>;
  readonly shouldPreserveBootLocale: () => boolean;
}

export interface CreateWebI18nRuntimeOptions {
  readonly languages: () => readonly string[];
  readonly root: HTMLElement;
  readonly tabStorage: TabStorage | null;
  readonly deviceStorage?: TabStorage | null;
  readonly desktop?: { firstPaint(writes: readonly BootWrite[]): void } | null;
  readonly timeoutMs?: number;
  readonly loadLocale?: (
    locale: LocaleId,
    options?: LoadLocaleSafeOptions,
  ) => Promise<LoadedLocaleBundle>;
  readonly onChunkUnavailable?: () => void;
  readonly win?: Pick<
    Window,
    "addEventListener" | "removeEventListener"
  > | null;
}

function readBootLang(
  tabStorage: TabStorage | null,
  deviceStorage?: TabStorage | null,
): string | null {
  const writes = readBootWrites(tabStorage, deviceStorage);
  for (const [, name, value] of writes) {
    if (name === "lang" && typeof value === "string" && value !== "") {
      return value;
    }
  }
  return null;
}

/**
 * Builds the runtime that drives `<I18nProvider>` and `document.documentElement[lang dir]`.
 * All storage reads/writes delegate exclusively to `boot-cache.ts` (zero direct storage globals).
 */
export function createWebI18nRuntime(
  options: CreateWebI18nRuntimeOptions,
): WebI18nRuntime {
  const {
    languages,
    root,
    tabStorage,
    deviceStorage,
    desktop = null,
    timeoutMs = COLD_BOOT_TIMEOUT_MS,
    loadLocale = loadLocaleSafe,
    onChunkUnavailable = () => void getActiveWebUpdate()?.check(),
    win = typeof window === "undefined" ? null : window,
  } = options;

  const store = createI18nStore({
    calendarPreference: readDeviceCalendar(deviceStorage) ?? "auto",
  });
  const uiCatalog = createValue<UiLocaleCatalog>(EMPTY_UI_CATALOG);
  let switchSeq = 0;
  let mountedOnce = false;
  let pendingPreference: LocalePreference | null = null;

  const writeRootAttributes = (bcp47: string, dir: "ltr" | "rtl"): void => {
    if (root.getAttribute("lang") !== bcp47) root.setAttribute("lang", bcp47);
    if (root.getAttribute("dir") !== dir) root.setAttribute("dir", dir);
  };

  const persistBoot = (): void => {
    const writes = collectRootBootWrites(root);
    writeBootCache(tabStorage, writes, deviceStorage);
    desktop?.firstPaint(writes);
  };

  const initialPreference = (): LocalePreference => {
    const bootLang = readBootLang(tabStorage, deviceStorage);
    const devicePref = readDeviceLocale(deviceStorage);
    if (bootLang !== null) {
      const bootId = negotiateLocale([bootLang]);
      if (
        devicePref !== null &&
        resolveLocale(devicePref, languages()).id === bootId
      ) {
        return devicePref;
      }
      return bootId;
    }
    return devicePref ?? "system";
  };

  const recordPendingTabIfRequested = (
    preference: LocalePreference,
    requested: boolean | undefined,
  ): void => {
    if (!requested) return;
    if (isLocaleId(preference)) writePendingTabLocale(tabStorage, preference);
    else clearPendingTabLocale(tabStorage);
  };

  const switchLocale = async (
    preference: LocalePreference,
    switchOptions: SwitchLocaleOptions = {},
  ): Promise<boolean> => {
    const ticket = ++switchSeq;
    pendingPreference = null;
    const target = resolveLocale(preference, languages());
    const persistBootFlag = switchOptions.persistBoot !== false;
    const persistDeviceFlag = switchOptions.persistDevice !== false;

    if (target.id === "en") {
      writeRootAttributes(target.bcp47, target.dir);
      uiCatalog.set(EMPTY_UI_CATALOG);
      store.applyLocale(preference, target, EMPTY_CORE_OVERLAY);
      mountedOnce = true;
      if (persistBootFlag) persistBoot();
      if (persistDeviceFlag) writeDeviceLocale(preference, deviceStorage);
      recordPendingTabIfRequested(preference, switchOptions.recordPendingTab);
      return true;
    }

    store.setLoading(true);
    const bundle = await loadLocale(target.id, {
      timeoutMs: switchOptions.timeoutMs ?? timeoutMs,
    });
    if (ticket !== switchSeq) return false;

    if (bundle.ok) {
      writeRootAttributes(target.bcp47, target.dir);
      uiCatalog.set(bundle.ui);
      store.applyLocale(preference, target, bundle.core);
      mountedOnce = true;
      if (persistBootFlag) persistBoot();
      if (persistDeviceFlag) writeDeviceLocale(preference, deviceStorage);
      recordPendingTabIfRequested(preference, switchOptions.recordPendingTab);
      return true;
    }

    if (bundle.reason === "unavailable") {
      onChunkUnavailable();
    }

    pendingPreference = preference;
    if (switchOptions.isColdBoot === true || !mountedOnce) {
      // Cold boot offline/timeout miss: mount English synchronously, align html[lang dir] to English,
      // preserve saved lang/dir in manent.boot, and retain pendingLocale for automatic retry.
      writeRootAttributes(EN_RESOLVED.bcp47, EN_RESOLVED.dir);
      uiCatalog.set(EMPTY_UI_CATALOG);
      store.applyLocale(preference, EN_RESOLVED, EMPTY_CORE_OVERLAY);
      store.setPendingLocale(target.id);
      mountedOnce = true;
    } else {
      store.setLoading(false);
      store.setPendingLocale(target.id);
    }
    return false;
  };

  const preloadInitial = (): Promise<void> | void => {
    const preference = initialPreference();
    const target = resolveLocale(preference, languages());
    if (target.id === "en") {
      pendingPreference = null;
      writeRootAttributes(target.bcp47, target.dir);
      uiCatalog.set(EMPTY_UI_CATALOG);
      store.applyLocale(preference, target, EMPTY_CORE_OVERLAY);
      mountedOnce = true;
      return;
    }
    return switchLocale(preference, {
      timeoutMs,
      persistBoot: false,
      persistDevice: false,
      isColdBoot: true,
    }).then(() => undefined);
  };

  const setCalendarPreference = (
    preference: CalendarPreference,
    calendarOptions: { readonly persistDevice?: boolean } = {},
  ): void => {
    store.setCalendarPreference(preference);
    if (calendarOptions.persistDevice !== false) {
      writeDeviceCalendar(preference, deviceStorage);
    }
  };

  const syncFromStorage = (): Promise<boolean> => {
    const deviceCalendar = readDeviceCalendar(deviceStorage) ?? "auto";
    store.setCalendarPreference(deviceCalendar);
    const preference = initialPreference();
    const current = store.getSnapshot();
    const target = resolveLocale(preference, languages());
    if (
      current.preference === preference &&
      current.resolved.id === target.id &&
      current.pendingLocale === null
    ) {
      return Promise.resolve(true);
    }
    return switchLocale(preference, {
      persistBoot: false,
      persistDevice: false,
    });
  };

  const attachLifecycle = (
    lifecycleOptions: AttachLifecycleOptions,
  ): (() => void) => {
    let lastPending: LocaleId | null = store.getSnapshot().pendingLocale;
    let retriedOnline = false;
    let retriedOfflineReady = false;

    const resetRetryFlags = (): void => {
      const nextPending = store.getSnapshot().pendingLocale;
      if (nextPending !== lastPending) {
        lastPending = nextPending;
        retriedOnline = false;
        retriedOfflineReady = false;
      }
    };

    const stopStore = store.subscribe(resetRetryFlags);

    const retryPending = (source: "online" | "offline_ready"): void => {
      const snap = store.getSnapshot();
      if (snap.pendingLocale === null || snap.loading) return;
      if (source === "online") {
        if (retriedOnline) return;
        retriedOnline = true;
      } else {
        if (retriedOfflineReady) return;
        retriedOfflineReady = true;
      }
      const nextPreference = pendingPreference ?? snap.pendingLocale;
      void switchLocale(nextPreference, {
        isColdBoot: false,
        persistBoot: true,
        persistDevice: false,
      });
    };

    const onOnline = (): void => retryPending("online");
    const onStorage = (event: StorageEvent): void => {
      if (lifecycleOptions.hasServices()) return;
      if (
        event.key !== null &&
        event.key !== LOCALE_KEY &&
        event.key !== CALENDAR_KEY &&
        event.key !== BOOT_KEY
      ) {
        return;
      }
      void syncFromStorage();
    };

    win?.addEventListener("online", onOnline);
    win?.addEventListener("storage", onStorage);

    const stopReadiness =
      lifecycleOptions.offlineReadiness?.subscribe((state) => {
        if (state.status === "ready") retryPending("offline_ready");
      }) ?? null;

    return () => {
      stopStore();
      win?.removeEventListener("online", onOnline);
      win?.removeEventListener("storage", onStorage);
      stopReadiness?.();
    };
  };

  return {
    store,
    uiCatalog,
    initialPreference,
    preloadInitial,
    switchLocale,
    setCalendarPreference,
    attachLifecycle,
    syncFromStorage,
    shouldPreserveBootLocale: () => store.getSnapshot().pendingLocale !== null,
  };
}
