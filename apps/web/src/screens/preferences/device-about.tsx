// About: the version, the layout engine, no usage data and the AI pledge.
import { ENGINE_VERSION } from "@manent/pagination";
import type { UpdateState } from "@manent/sync-protocol";
import {
  BusyButton,
  Button,
  HiddenGemIcon,
  useStudioPalettes,
  useSubscribable,
  useWords,
} from "@manent/ui";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useCleanWorkspace } from "../../demo/demo-mode.ts";
import { useEnvironment, useServices } from "../../services/context.tsx";
import type { DesktopDevice } from "./desktop-device.tsx";
import { Fact, Group } from "./device-group.tsx";

// the build's define; absent outside a build
declare const MANENT_VERSION: string | undefined;
// every manifest in the repository starts at this version
const UNVERSIONED = "0.0.0";

/** Checks the registered service worker for an update on the web, returning the resulting update state. */
async function checkWebUpdate(): Promise<UpdateState> {
  if (
    !("serviceWorker" in navigator) ||
    typeof navigator.serviceWorker?.getRegistration !== "function"
  )
    return "up_to_date";
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) return "up_to_date";
    if (registration.waiting) return "ready";
    await registration.update();
    if (registration.waiting) return "ready";
    const installing = registration.installing;
    if (installing) {
      return await new Promise<UpdateState>((resolve) => {
        const onStateChange = (): void => {
          if (installing.state === "installed") {
            installing.removeEventListener("statechange", onStateChange);
            resolve(
              navigator.serviceWorker.controller ? "ready" : "up_to_date",
            );
          } else if (installing.state === "redundant") {
            installing.removeEventListener("statechange", onStateChange);
            resolve("check_failed");
          }
        };
        installing.addEventListener("statechange", onStateChange);
      });
    }
    return "up_to_date";
  } catch {
    return "check_failed";
  }
}

/** The web build's version and Check for updates, with a calm Reload to update action once ready. */
function WebVersion(props: { versionLine: string }): ReactNode {
  const prefsWords = useWords("preferences");
  const { dom, updateState, webUpdate } = useEnvironment();
  const { commands } = useServices();
  const update = useSubscribable(updateState);
  const line =
    update === null || update === "checking"
      ? null
      : update === "up_to_date"
        ? prefsWords.upToDate
        : update === "ready"
          ? prefsWords.webUpdateReady
          : prefsWords.updateCheckFailed;
  const said = useRef(line);
  useEffect(() => {
    if (line !== null && line !== said.current) dom.announce(line);
    said.current = line;
  }, [line, dom]);
  const checkForUpdates = useCallback(() => {
    if (webUpdate !== undefined) {
      void webUpdate.check();
      return;
    }
    updateState.set("checking");
    void checkWebUpdate().then((result) => updateState.set(result));
  }, [updateState, webUpdate]);
  const reload = useCallback(() => {
    void commands.run("app.reloadToUpdate", "control");
  }, [commands]);
  return (
    <>
      <p className="text-ui">{props.versionLine}</p>
      <div>
        <BusyButton
          variant="outline"
          size="sm"
          label={prefsWords.checkForUpdates}
          busyLabel={
            update === "checking" ? prefsWords.checkingForUpdates : null
          }
          onClick={checkForUpdates}
        />
      </div>
      {line === null ? null : <p className="text-ui">{line}</p>}
      {update === "ready" ? (
        <div>
          <Button variant="outline" size="sm" onClick={reload}>
            {prefsWords.reloadToUpdate}
          </Button>
        </div>
      ) : null}
    </>
  );
}

/** The version, its channel and Check for updates, with Restart to update once ready. */
function DesktopVersion(props: { device: DesktopDevice }): ReactNode {
  const desktopWords = useWords("desktop");
  const prefsWords = useWords("preferences");
  const { rows, updateReady, checkForUpdates, restartToUpdate } = props.device;
  return (
    <>
      <p className="text-ui">{rows.version}</p>
      <Fact label={desktopWords.channelRow} value={rows.channel} />
      <Fact
        label={desktopWords.fileTypesRow}
        value={desktopWords.fileTypesValue}
      />
      <div className="flex flex-wrap items-center gap-2">
        <BusyButton
          variant="outline"
          size="sm"
          label={prefsWords.checkForUpdates}
          busyLabel={rows.update.busy ? prefsWords.checkingForUpdates : null}
          onClick={checkForUpdates}
        />
        {updateReady ? (
          <Button variant="default" size="sm" onClick={restartToUpdate}>
            {desktopWords.restartToUpdate}
          </Button>
        ) : null}
      </div>
      {rows.update.line === null ? null : (
        <p className="text-ui">{rows.update.line}</p>
      )}
      <p className="text-meta text-fg-muted">{desktopWords.updatesSchedule}</p>
    </>
  );
}

/** On the web the version is the build's; in the desktop app it is the app's, with its channel and update check. */
export function About(props: { desktop: DesktopDevice | null }): ReactNode {
  const studioWords = useWords("appearanceStudio");
  const brandWords = useWords("brand");
  const prefsWords = useWords("preferences");
  const palettes = useStudioPalettes();
  const [pledgeOpen, setPledgeOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const pledgeId = useId();
  const creditsId = useId();
  const cleanWorkspace = useCleanWorkspace();
  const version =
    typeof MANENT_VERSION === "undefined" ? UNVERSIONED : MANENT_VERSION;
  const versionLine =
    version === UNVERSIONED
      ? cleanWorkspace
        ? brandWords.name
        : prefsWords.unversioned
      : prefsWords.version(version);
  return (
    <Group heading={prefsWords.about}>
      {props.desktop === null ? (
        <WebVersion versionLine={versionLine} />
      ) : (
        <DesktopVersion device={props.desktop} />
      )}
      <p className="text-ui">{prefsWords.layoutEngine(ENGINE_VERSION)}</p>
      <p className="text-ui">{prefsWords.noUsageData}</p>
      <p className="text-meta text-fg-muted">
        {studioWords.paginationGuarantee}
      </p>
      <div className="flex flex-col gap-1">
        <p className="text-ui">{prefsWords.aiPledge}</p>
        <div>
          <Button
            variant="link"
            className="h-auto p-0"
            aria-expanded={pledgeOpen}
            aria-controls={pledgeId}
            onClick={() => setPledgeOpen((open) => !open)}
          >
            {prefsWords.readAiPledge}
          </Button>
        </div>
        <div id={pledgeId}>
          {pledgeOpen ? (
            <p className="text-ui">{prefsWords.aiPledgeFull}</p>
          ) : null}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-ui">{studioWords.iconCreditsLead}</p>
        <div>
          <Button
            variant="link"
            className="h-auto p-0"
            aria-expanded={creditsOpen}
            aria-controls={creditsId}
            onClick={() => setCreditsOpen((open) => !open)}
          >
            {studioWords.iconCreditsToggle}
          </Button>
        </div>
        <div id={creditsId}>
          {creditsOpen ? (
            <ul className="mt-1 divide-y divide-line rounded-surface border border-line bg-raised">
              {palettes.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-2 px-3 py-1.5 text-meta"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <HiddenGemIcon
                      palette={entry.id}
                      className="size-icon shrink-0 text-fg-accent"
                    />
                    <span className="truncate font-medium text-fg">
                      {entry.name}
                    </span>
                    <span className="truncate text-fg-muted">
                      {entry.iconName}
                    </span>
                  </span>
                  <span className="shrink-0 text-fg-muted">
                    {entry.iconAuthor}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </Group>
  );
}
