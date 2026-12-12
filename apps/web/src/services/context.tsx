// The tab's environment and the person's services, handed down the tree; the services are rebuilt when the person changes.
import { isCalendarPreference, isLocalePreference } from "@manent/i18n";
import type { CalendarPreference, LocalePreference } from "@manent/i18n";
import { markEnd, markStart } from "@manent/perf";
import {
  I18nProvider,
  applyAppearance,
  createValue,
  useSubscribable,
} from "@manent/ui";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import type { Api } from "../api.ts";
import {
  clearPendingTabLocale,
  mergeLocaleBootWrites,
  readPendingTabLocale,
  writeBootCache,
} from "../boot/boot-cache.ts";
import {
  bindDemoAppearancePin,
  readDemoAppearance,
} from "../boot/demo-appearance.ts";
import { createWebI18nRuntime } from "../boot/i18n-runtime.ts";
import type { WebI18nRuntime } from "../boot/i18n-runtime.ts";
import type { Navigation } from "../handlers/index.ts";
import type { TabPerson } from "../session.ts";
import type { PersonStore } from "../state/person.store.ts";
import { selectors as showcaseSelectors } from "../state/showcase.store.ts";
import { INITIAL_SHELL_STATE } from "./ports.ts";
import type { Environment, PersonServices, ShellState } from "./ports.ts";
import { createPersonServices } from "./services.ts";

const EnvironmentContext = createContext<Environment | null>(null);
const ServicesContext = createContext<PersonServices | null>(null);
const switchingRuntimes = new WeakSet<WebI18nRuntime>();
const settingCalendarRuntimes = new WeakSet<WebI18nRuntime>();

export function EnvironmentProvider(props: {
  environment: Environment;
  children: ReactNode;
}): ReactNode {
  const { environment, children } = props;
  const fallbackI18n = useMemo(
    () =>
      environment.i18n ??
      createWebI18nRuntime({
        languages: () =>
          environment.languages ??
          (environment.language === "" ? [] : [environment.language]),
        root: document.documentElement,
        tabStorage: environment.tabStorage,
        deviceStorage: environment.storage,
        desktop: environment.desktop,
      }),
    [environment],
  );
  const resolvedEnvironment = useMemo<Environment>(
    () =>
      environment.i18n !== undefined
        ? environment
        : { ...environment, i18n: fallbackI18n },
    [environment, fallbackI18n],
  );
  const uiCatalog = useSubscribable(fallbackI18n.uiCatalog);

  useEffect(
    () =>
      fallbackI18n.attachLifecycle({
        offlineReadiness: resolvedEnvironment.offlineReadiness,
        hasServices: () => resolvedEnvironment.personServices.get() !== null,
      }),
    [fallbackI18n, resolvedEnvironment],
  );

  const switchLocale = useCallback(
    (preference: LocalePreference): Promise<boolean> => {
      const active = resolvedEnvironment.personServices.get();
      if (active !== null) {
        if (active.settings.get("appearance.language") !== preference) {
          switchingRuntimes.add(fallbackI18n);
          try {
            active.settings.set("appearance.language", preference);
          } finally {
            switchingRuntimes.delete(fallbackI18n);
          }
        }
        return fallbackI18n.switchLocale(preference);
      }
      return fallbackI18n.switchLocale(preference, { recordPendingTab: true });
    },
    [fallbackI18n, resolvedEnvironment],
  );

  const setCalendarPreference = useCallback(
    (preference: CalendarPreference): void => {
      const active = resolvedEnvironment.personServices.get();
      if (
        active !== null &&
        active.settings.get("appearance.calendar") !== preference
      ) {
        settingCalendarRuntimes.add(fallbackI18n);
        try {
          active.settings.set("appearance.calendar", preference);
        } finally {
          settingCalendarRuntimes.delete(fallbackI18n);
        }
      }
      fallbackI18n.setCalendarPreference(preference);
    },
    [fallbackI18n, resolvedEnvironment],
  );

  return (
    <EnvironmentContext.Provider value={resolvedEnvironment}>
      <I18nProvider
        store={fallbackI18n.store}
        uiCatalog={uiCatalog}
        switchLocale={switchLocale}
        setCalendarPreference={setCalendarPreference}
      >
        {children}
      </I18nProvider>
    </EnvironmentContext.Provider>
  );
}

/** Throws a TypeError outside an EnvironmentProvider. */
export function useEnvironment(): Environment {
  const environment = useContext(EnvironmentContext);
  if (environment === null)
    throw new TypeError("the environment was read outside its provider");
  return environment;
}

/** Reads the environment when inside an EnvironmentProvider, or null in standalone harnesses. */
export function useOptionalEnvironment(): Environment | null {
  return useContext(EnvironmentContext);
}

export function ServicesProvider(props: {
  services: PersonServices;
  children: ReactNode;
}): ReactNode {
  return (
    <ServicesContext.Provider value={props.services}>
      {props.children}
    </ServicesContext.Provider>
  );
}

/** Throws a TypeError outside a ServicesProvider. */
export function useServices(): PersonServices {
  const services = useContext(ServicesContext);
  if (services === null)
    throw new TypeError("the services were read outside their provider");
  return services;
}

/** Reads the active person's services when inside a ServicesProvider, or null in standalone harnesses. */
export function useOptionalServices(): PersonServices | null {
  return useContext(ServicesContext);
}

/**
 * The services of `person`, null while there is none. A new person's services are built while rendering and their
 * appearance is written before the frame is drawn; the previous person's are disposed in the same task. `demo` may
 * change under the same services: the demo's answer can arrive after the person is drawn.
 */
export function usePersonServices(options: {
  person: TabPerson | null;
  demo: boolean;
  api: Api;
  usePerson: PersonStore;
  router: Navigation;
}): PersonServices | null {
  const environment = useEnvironment();
  const { person, demo, api, usePerson, router } = options;
  const userId = person?.userId ?? null;
  const token = person?.token ?? null;
  const [demoValue] = useState(() => createValue(demo));
  useLayoutEffect(() => demoValue.set(demo), [demoValue, demo]);
  const built = useMemo(() => {
    if (person === null) return null;
    // Start each person's services with a neutral shellState until layout commit so a cross-route person switch
    // never opens the outgoing route's document under the incoming person before AppShell publishes the new route.
    const shellState = createValue<ShellState>(INITIAL_SHELL_STATE);
    // A background request can outlive its session, even for the same person.
    const current = () => {
      const active = usePerson.getState().person;
      return active?.userId === person.userId && active.token === person.token;
    };
    const scopedApi: Api = {
      ...api,
      role: (id) => (current() ? api.role(id) : Promise.resolve(null)),
      runningWriters(docId) {
        if (!current() || environment.shellState.get().docId !== docId) {
          return Promise.resolve({
            asked: 0,
            count: 0,
            names: [],
            endsAt: null,
            placement: null,
          });
        }
        return api.runningWriters(docId);
      },
    };
    return {
      startedAt: markStart(),
      shellState,
      services: createPersonServices({
        ...environment,
        shellState,
        person,
        demo: demoValue,
        api: scopedApi,
        usePerson,
        router,
      }),
    };
    // signing in starts the person's services again with the token; a new name keeps them, and the store is read for it
  }, [userId, token, demoValue, environment, api, usePerson, router]);
  // Runs BEFORE applyAppearance so a pinned demo theme/palette/language is written onto services.settings prior to first paint,
  // and reacts if `demo` arrives asynchronously without disposing services.
  useLayoutEffect(() => {
    if (built === null || !demo) return;
    return bindDemoAppearancePin(built.services, environment.tabStorage, {
      shouldPinLocal: (kind) => {
        if (
          showcaseSelectors.isActive() ||
          showcaseSelectors.get().pendingLaunchChapter !== null
        ) {
          return true;
        }
        const pin = readDemoAppearance(environment.tabStorage);
        if (pin === null) return false;
        if (kind === "language") return pin.language !== undefined;
        if (kind === "calendar") return pin.calendar !== undefined;
        return pin.theme !== undefined || pin.palette !== undefined;
      },
    });
  }, [built, demo, environment.tabStorage]);
  useLayoutEffect(() => {
    if (built === null) return;
    const { services, startedAt, shellState } = built;
    const { i18n, tabStorage } = environment;
    let disposed = false;
    let settled = false;

    shellState.set(environment.shellState.get());
    const stopShellState = environment.shellState.subscribe((next) => {
      if (usePerson.getState().person?.userId !== services.userId) return;
      shellState.set(next);
    });
    const stop = applyAppearance({
      store: services.settings,
      root: document.documentElement,
      frame: environment.frame,
      onBootWrites(writes) {
        const merged = mergeLocaleBootWrites(writes, document.documentElement, {
          preserveExisting:
            !settled || (i18n?.shouldPreserveBootLocale() ?? false),
          storage: tabStorage,
          fallback: environment.storage,
        });
        writeBootCache(tabStorage, merged);
        environment.desktop?.firstPaint(merged);
      },
    });

    // Hold active locale until LaterMap attaches (`services.ready`), avoiding premature `"system"` flash
    // or clobbering `manent.boot`. Once settled: Demo tab pin -> synced `"own"` -> adopt pending tab pick (or active tab locale for `"you"`) -> `"system"`.
    const stopLanguage =
      i18n === undefined
        ? null
        : services.settings.subscribe("appearance.language", (origin) => {
            if (
              disposed ||
              switchingRuntimes.has(i18n) ||
              (!settled && origin !== "local")
            )
              return;
            if (
              origin !== "local" &&
              demoValue.get() &&
              readDemoAppearance(tabStorage)?.language !== undefined
            ) {
              return;
            }
            const raw = services.settings.get("appearance.language");
            if (isLocalePreference(raw)) {
              void i18n.switchLocale(raw);
            }
          });
    const stopCalendar =
      i18n === undefined
        ? null
        : services.settings.subscribe("appearance.calendar", (origin) => {
            if (
              disposed ||
              settingCalendarRuntimes.has(i18n) ||
              (!settled && origin !== "local")
            )
              return;
            if (
              origin !== "local" &&
              demoValue.get() &&
              readDemoAppearance(tabStorage)?.calendar !== undefined
            ) {
              return;
            }
            const raw = services.settings.get("appearance.calendar");
            if (isCalendarPreference(raw)) {
              i18n.setCalendarPreference(raw);
            }
          });

    if (i18n !== undefined) {
      void services.ready.then(() => {
        if (disposed) return;
        settled = true;
        const demoAppearance = demoValue.get()
          ? readDemoAppearance(tabStorage)
          : null;
        if (demoAppearance?.calendar !== undefined) {
          i18n.setCalendarPreference(demoAppearance.calendar);
        } else {
          const calExplained = services.settings.explain("appearance.calendar");
          if (calExplained.source === "own") {
            const ownCal = services.settings.get("appearance.calendar");
            i18n.setCalendarPreference(
              isCalendarPreference(ownCal) ? ownCal : "auto",
            );
          } else {
            i18n.setCalendarPreference("auto", { persistDevice: false });
          }
        }
        const demoPin = demoAppearance?.language;
        if (demoPin !== undefined) {
          clearPendingTabLocale(tabStorage);
          void i18n.switchLocale(demoPin);
          return;
        }
        const explained = services.settings.explain("appearance.language");
        if (explained.source === "own") {
          clearPendingTabLocale(tabStorage);
          const own = services.settings.get("appearance.language");
          void i18n.switchLocale(isLocalePreference(own) ? own : "system");
          return;
        }
        const pending = readPendingTabLocale(tabStorage);
        if (pending !== null) {
          switchingRuntimes.add(i18n);
          try {
            services.settings.set("appearance.language", pending);
          } finally {
            switchingRuntimes.delete(i18n);
          }
          clearPendingTabLocale(tabStorage);
          void i18n.switchLocale(pending);
          return;
        }
        if (services.userId === "you") {
          const active = i18n.store.getSnapshot().preference;
          if (active !== "system") {
            services.settings.set("appearance.language", active);
            return;
          }
        }
        void i18n.switchLocale("system");
      });
    }

    markEnd("ui.switch.person", startedAt);
    environment.personServices.set(services);
    return () => {
      disposed = true;
      stopCalendar?.();
      stopLanguage?.();
      stopShellState();
      stop();
      environment.personServices.set(null);
      services.dispose();
    };
  }, [built, demoValue, environment, usePerson]);
  return built?.services ?? null;
}
