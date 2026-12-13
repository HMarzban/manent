// Preferences → This device (This browser on the web): Interface size, what comes from the system, what is stored here, Install and About.
import {
  Button,
  SettingRow,
  Skeleton,
  createValue,
  useSubscribable,
  useWords,
} from "@manent/ui";
import type { Subscribable } from "@manent/ui";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";
import { reportBackupResult } from "../../archive/backup-projects.ts";
import { installHint, isStandalone } from "../../platform.ts";
import type { InstallHint } from "../../platform.ts";
import { backupEverythingInBrowser } from "../../pwa/export-all.ts";
import { useEnvironment, useServices } from "../../services/context.tsx";
import type { Environment } from "../../services/ports.ts";
import { personalDeskHeld } from "../../session.ts";
import { SettingsCard } from "../../settings-shell/settings-card.tsx";
import { DesktopGroups } from "./desktop-device.tsx";
import { DemoRestoreGroup } from "./demo-restore-group.tsx";
import { About } from "./device-about.tsx";
import { Fact, Group, ProjectExport } from "./device-group.tsx";
import { InstallGroup } from "./device-install.tsx";

export const FORCED_COLOURS = "(forced-colors: active)";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const MORE_CONTRAST = "(prefers-contrast: more)";
const NO_OFFLINE_SOURCE: Subscribable<unknown> = createValue(null);

type OfflineStatus = "ready" | "preparing" | "save_data" | "online_only";

function offlineLabelFor(
  status: OfflineStatus,
  words: ReturnType<typeof useWords<"preferences">>,
): string {
  switch (status) {
    case "ready":
      return words.offlineReady;
    case "preparing":
      return words.offlinePreparing;
    case "save_data":
      return words.offlineDataSaver;
    case "online_only":
      return words.offlineOnlineOnly;
  }
}

function readEnvironmentOfflineSource(
  environment: Environment,
): Subscribable<unknown> {
  return environment.offlineReadiness ?? NO_OFFLINE_SOURCE;
}

function normaliseOfflineStatus(raw: unknown): OfflineStatus | null {
  const status =
    typeof raw === "string"
      ? raw
      : typeof raw === "object" && raw !== null && "status" in raw
        ? Reflect.get(raw, "status")
        : null;
  if (typeof status !== "string" || status === "idle") return null;
  if (status === "ready") return "ready";
  if (
    status === "preparing" ||
    status === "installing" ||
    status === "warming" ||
    status === "shell_only"
  )
    return "preparing";
  if (
    status === "save_data" ||
    status === "paused_data_saver" ||
    status === "paused_save_data"
  )
    return "save_data";
  return "online_only";
}

function detectFallbackOfflineStatus(): OfflineStatus {
  if ("serviceWorker" in navigator && navigator.serviceWorker?.controller)
    return "ready";
  const connection = Reflect.get(navigator, "connection") as
    { readonly saveData?: boolean } | undefined;
  if (connection?.saveData === true) return "save_data";
  return "online_only";
}

function useOfflineStatus(): OfflineStatus {
  const environment = useEnvironment();
  const wired = useSubscribable(readEnvironmentOfflineSource(environment));
  const [fallback, setFallback] = useState<OfflineStatus>(
    detectFallbackOfflineStatus,
  );
  useEffect(() => {
    if (wired !== null) return;
    if (
      !("serviceWorker" in navigator) ||
      typeof navigator.serviceWorker?.getRegistration !== "function"
    )
      return;
    let live = true;
    void navigator.serviceWorker
      .getRegistration()
      .then((registration) => {
        if (!live) return;
        if (navigator.serviceWorker.controller || registration?.active)
          setFallback("ready");
        else if (registration?.installing || registration?.waiting)
          setFallback("preparing");
        else setFallback(detectFallbackOfflineStatus());
      })
      .catch(() => {
        if (live) setFallback(detectFallbackOfflineStatus());
      });
    return () => {
      live = false;
    };
  }, [wired]);
  return normaliseOfflineStatus(wired) ?? fallback;
}

/** Whether the system matches `query` now, read again when it changes. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (listener: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", listener);
      return () => list.removeEventListener("change", listener);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
  );
}

function FromYourSystem(): ReactNode {
  const words = useWords("preferences");
  const reduced = useMediaQuery(REDUCED_MOTION);
  const more = useMediaQuery(MORE_CONTRAST);
  const forced = useMediaQuery(FORCED_COLOURS);
  const contrast = forced
    ? words.contrastForced
    : more
      ? words.contrastMore
      : words.contrastStandard;
  return (
    <Group heading={words.fromSystem}>
      <Fact
        label={words.motion}
        value={reduced ? words.motionReduced : words.motionFull}
      />
      <Fact label={words.contrast} value={contrast} />
      <p className="text-meta text-fg-muted">{words.changeInSystem}</p>
    </Group>
  );
}

/** The browser's own storage manager; absent where the browser has none. */
const storageManager = (): StorageManager | null =>
  "storage" in navigator ? (navigator.storage ?? null) : null;

/** Whether the browser has agreed to keep Manent's data, offline readiness, space used and 1-click browser backup. */
function StoredHere(props: {
  standalone: boolean;
  hint: InstallHint;
}): ReactNode {
  const { now } = useEnvironment();
  const services = useServices();
  const words = useWords("preferences");
  const offlineStatus = useOfflineStatus();
  const [kept, setKept] = useState<boolean | null>(() => {
    const manager = storageManager();
    return typeof manager?.persisted !== "function" ? false : null;
  });
  const [usageBytes, setUsageBytes] = useState<number | null>(null);
  const [backupState, setBackupState] = useState<{
    readonly busy: boolean;
    readonly count: number | null;
  }>({ busy: false, count: null });
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    const manager = storageManager();
    if (typeof manager?.persisted !== "function") {
      setKept(false);
    } else {
      let live = true;
      manager
        .persisted()
        .then((answer) => {
          if (live) setKept(answer);
        })
        .catch(() => {
          // a browser that cannot answer keeps the first sentence and the button
          if (live) setKept(false);
        });
      return () => {
        live = false;
      };
    }
    return undefined;
  }, []);
  useEffect(() => {
    const manager = storageManager();
    if (typeof manager?.estimate !== "function") return;
    let live = true;
    manager
      .estimate()
      .then((estimate) => {
        if (
          live &&
          typeof estimate.usage === "number" &&
          Number.isFinite(estimate.usage)
        )
          setUsageBytes(estimate.usage);
      })
      .catch(() => {
        // leave the Space used row absent when estimate is unavailable
      });
    return () => {
      live = false;
    };
  }, []);
  const ask = (): void => {
    const manager = storageManager();
    if (typeof manager?.persist !== "function") return;
    manager
      .persist()
      .then(setKept)
      .catch(() => {
        // a request that fails is a refusal: the sentence and the button stay
      });
  };
  const runBackup = useCallback(() => {
    if (backupState.busy) return;
    setBackupState({ busy: true, count: null });
    void backupEverythingInBrowser({
      services,
      now,
      onCount(count) {
        if (mounted.current) setBackupState({ busy: true, count });
      },
    }).then((outcome) => {
      if (mounted.current) setBackupState({ busy: false, count: null });
      reportBackupResult(services.messages, words, outcome);
      if (outcome.kind === "exported") {
        services.messages.push({
          id: "backup_browser",
          text: words.backupBrowserDone(outcome.count),
          actions: [],
          lifetime: "brief",
          ownWork: false,
        });
      } else if (outcome.kind === "empty") {
        services.messages.push({
          id: "backup_browser_empty",
          text: words.backupBrowserEmpty,
          actions: [],
          lifetime: "brief",
          ownWork: false,
        });
      }
    });
  }, [backupState.busy, now, services, words]);
  const backupBusyLabel = !backupState.busy
    ? null
    : backupState.count === null
      ? words.offlinePreparing
      : words.exportingProjects(backupState.count);
  return (
    <Group heading={words.storedHere}>
      {kept === null ? (
        <div aria-busy="true" className="flex flex-col gap-2 py-1">
          <Skeleton aria-hidden="true" className="h-4 w-64" />
          <Skeleton aria-hidden="true" className="h-control w-44" />
        </div>
      ) : (
        <>
          <p className="text-ui">
            {kept ? words.browserKeeps : words.browserMayClear}
          </p>
          {kept ? null : (
            <div>
              <Button variant="outline" onClick={ask}>
                {words.askToKeep}
              </Button>
            </div>
          )}
        </>
      )}
      <Fact
        label={words.offlineRow}
        value={offlineLabelFor(offlineStatus, words)}
      />
      {usageBytes === null ? null : (
        <Fact
          label={words.spaceUsedRow}
          value={words.spaceUsedValue(usageBytes)}
        />
      )}
      {props.hint !== "none" && !props.standalone ? (
        <p className="text-meta text-fg-muted">{words.safariEvictionNote}</p>
      ) : null}
      {services.userId === "you" && personalDeskHeld() ? (
        <p role="status" className="text-ui">
          {words.personalRecovery}
        </p>
      ) : null}
      <ProjectExport
        label={words.backupBrowser}
        busyLabel={backupBusyLabel}
        disabled={backupState.busy}
        onClick={runBackup}
      />
    </Group>
  );
}

export function DevicePane(props: {
  deviceName: string | null;
  persisted: boolean;
}): ReactNode {
  const { desktop } = useEnvironment();
  const standalone = isStandalone();
  const hint = installHint();
  return (
    <>
      <SettingsCard divided>
        <SettingRow
          cardRow
          settingKey="device.interfaceSize"
          deviceName={props.deviceName}
          persisted={props.persisted}
        />
      </SettingsCard>
      <FromYourSystem />
      {desktop === null ? (
        <>
          <StoredHere standalone={standalone} hint={hint} />
          <InstallGroup standalone={standalone} hint={hint} />
          <DemoRestoreGroup />
          <About desktop={null} />
        </>
      ) : (
        <DesktopGroups host={desktop} />
      )}
    </>
  );
}
