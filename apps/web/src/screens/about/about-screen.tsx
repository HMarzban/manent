// Studio-grade About Manent screen: opened in a compact, theme-matched desktop window from Manent → About Manent.
import { ENGINE_VERSION } from "@manent/pagination";
import type { UpdateState } from "@manent/sync-protocol";
import {
  BusyButton,
  Button,
  ManentMark,
  TimingProvider,
  useSubscribable,
  useWords,
} from "@manent/ui";
import { ShieldCheckIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useEnvironment } from "../../services/context.tsx";
import { SettingsCard } from "../../settings-shell/settings-card.tsx";

declare const MANENT_VERSION: string | undefined;

const UNVERSIONED = "0.0.0";
const COPIED_RESET_MS = 1_500;

function updateLineFor(
  state: UpdateState,
  words: ReturnType<typeof useWords<"preferences">>,
): string | null {
  switch (state) {
    case "checking":
      return null;
    case "up_to_date":
      return words.upToDate;
    case "ready":
      return words.updateReady;
    case "check_failed":
      return words.updateCheckFailed;
  }
}

function systemName(
  platform: "mac" | "windows" | "linux",
  words: ReturnType<typeof useWords<"desktop">>,
): string {
  if (platform === "mac") return words.systemMac;
  if (platform === "windows") return words.systemWindows;
  return words.systemLinux;
}

function InfoRow(props: {
  readonly label: string;
  readonly value: string;
  readonly ltrValue?: boolean;
  readonly action?: ReactNode;
}): ReactNode {
  return (
    <div className="flex min-h-8 items-center justify-between gap-3 px-3 py-1 text-meta">
      <span className="text-fg-muted">{props.label}</span>
      <div className="flex min-w-0 items-center gap-1.5">
        <span
          dir={props.ltrValue ? "ltr" : undefined}
          className="truncate font-medium text-fg"
        >
          {props.value}
        </span>
        {props.action}
      </div>
    </div>
  );
}

export function AboutScreen(): ReactNode {
  const { desktop, now, schedule, updateState, where } = useEnvironment();
  const brandWords = useWords("brand");
  const desktopWords = useWords("desktop");
  const prefWords = useWords("preferences");
  const timing = useMemo(() => ({ now, schedule }), [now, schedule]);
  const update = useSubscribable(updateState);
  const [copied, setCopied] = useState(false);
  const mounted = useRef(true);
  const cancelCopy = useRef<(() => void) | null>(null);

  useEffect(() => {
    mounted.current = true;
    document.title = desktopWords.aboutTitle;
    return () => {
      mounted.current = false;
      cancelCopy.current?.();
      cancelCopy.current = null;
    };
  }, [desktopWords.aboutTitle]);

  useEffect(() => {
    if (desktop === null) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      desktop.send({
        v: 1,
        t: "window_action",
        action: "close",
        windowKey: "about",
      });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [desktop]);

  const version =
    desktop?.version ??
    (typeof MANENT_VERSION === "undefined" ? UNVERSIONED : MANENT_VERSION);
  const channel =
    desktop === null
      ? null
      : desktop.channel === "stable"
        ? prefWords.channelStable
        : prefWords.channelCanary;
  const platform = desktop?.platform ?? where.platform;
  const system = systemName(platform, desktopWords);
  const infoText = desktopWords.aboutVersionInfo(
    version,
    channel ?? prefWords.channelStable,
    ENGINE_VERSION,
    system,
  );

  const copyInfo = useCallback(() => {
    const clipboard = navigator.clipboard;
    if (typeof clipboard?.writeText !== "function") return;
    void clipboard.writeText(infoText).then(
      () => {
        if (!mounted.current) return;
        setCopied(true);
        cancelCopy.current?.();
        cancelCopy.current = schedule(() => {
          if (mounted.current) setCopied(false);
        }, COPIED_RESET_MS);
      },
      () => {
        // clipboard unavailable
      },
    );
  }, [infoText, schedule]);

  const checkForUpdates = useCallback(() => {
    if (desktop === null) return;
    updateState.set("checking");
    desktop.send({ v: 1, t: "check_for_updates" });
  }, [desktop, updateState]);

  const restartToUpdate = useCallback(() => {
    desktop?.send({ v: 1, t: "restart_to_update" });
  }, [desktop]);

  const updateLine = update === null ? null : updateLineFor(update, prefWords);

  return (
    <TimingProvider timing={timing}>
      <div className="flex flex-1 flex-col items-center justify-between gap-3 px-4 pt-2 pb-4 select-none">
        <div className="flex w-full flex-col items-center gap-3">
          <div className="flex flex-col items-center gap-1.5 text-center">
            <div className="flex size-16 items-center justify-center rounded-surface border border-line bg-raised shadow-raised">
              <ManentMark className="size-10" decorative />
            </div>
            <div className="flex items-center gap-1.5 pt-0.5">
              <h1
                dir="ltr"
                className="text-title font-semibold tracking-tight text-fg"
              >
                {brandWords.name}
              </h1>
              {channel === null ? null : (
                <span className="mn-tag">{channel}</span>
              )}
            </div>
            <p className="text-meta text-fg-muted">{brandWords.tagline}</p>
          </div>

          <SettingsCard divided className="w-full">
            <InfoRow
              label={desktopWords.versionRow}
              value={version}
              ltrValue
              action={
                <Button variant="ghost" size="xs" onClick={copyInfo}>
                  {copied
                    ? desktopWords.copiedPath
                    : desktopWords.copyVersionInfo}
                </Button>
              }
            />
            <InfoRow
              label={desktopWords.layoutEngineRow}
              value={String(ENGINE_VERSION)}
              ltrValue
            />
            <InfoRow label={desktopWords.systemRow} value={system} />
            <InfoRow
              label={desktopWords.fileTypesRow}
              value={desktopWords.fileTypesValue}
              ltrValue
            />
          </SettingsCard>

          {desktop === null ? null : (
            <div className="flex w-full flex-col items-center gap-1.5">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <BusyButton
                  variant="outline"
                  size="sm"
                  label={prefWords.checkForUpdates}
                  busyLabel={
                    update === "checking" ? prefWords.checkingForUpdates : null
                  }
                  onClick={checkForUpdates}
                />
                {update === "ready" ? (
                  <Button variant="default" size="sm" onClick={restartToUpdate}>
                    {desktopWords.restartToUpdate}
                  </Button>
                ) : null}
              </div>
              <p className="text-center text-micro text-fg-muted">
                {updateLine ?? desktopWords.updatesSchedule}
              </p>
            </div>
          )}
        </div>

        <div className="flex w-full flex-col items-center gap-1.5 text-center">
          <div className="flex items-start gap-2 rounded-surface border border-line bg-subtle px-2.5 py-2 text-start">
            <ShieldCheckIcon
              aria-hidden="true"
              className="mt-0.5 size-icon shrink-0 text-fg-accent"
            />
            <p className="text-micro text-fg-muted">{prefWords.aiPledge}</p>
          </div>
          <p className="text-micro text-fg-muted">{prefWords.noUsageData}</p>
        </div>
      </div>
    </TimingProvider>
  );
}
