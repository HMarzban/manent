// What This device shows in the desktop app: what the node stores and where, the version and channel, and the update check.
import type { UpdateState } from "@manent/sync-protocol";
import { DESKTOP_WORDS, PREFERENCES_WORDS } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import type { DesktopHost } from "./host.ts";

export interface DesktopDeviceRows {
  /** Null until the node answers. */
  stored: { scripts: string; folder: string } | null;
  version: string;
  channel: string;
  update: { busy: boolean; line: string | null };
}

function updateLineFor(
  update: UpdateState,
  prefsWords: UiWordTables["preferences"],
): string | null {
  switch (update) {
    case "checking":
      return null;
    case "up_to_date":
      return prefsWords.upToDate;
    case "ready":
      return prefsWords.updateReady;
    case "check_failed":
      return prefsWords.updateCheckFailed;
  }
}

/** `update` is the shell's last answer to Check for updates in this window; null before the first. */
export function desktopDeviceRows(input: {
  host: Pick<DesktopHost, "version" | "channel" | "dataDir">;
  usage: { scripts: number; bytes: number } | null;
  update: UpdateState | null;
  desktopWords?: UiWordTables["desktop"];
  preferencesWords?: UiWordTables["preferences"];
}): DesktopDeviceRows {
  const {
    host,
    usage,
    update,
    desktopWords = DESKTOP_WORDS,
    preferencesWords = PREFERENCES_WORDS,
  } = input;
  return {
    stored:
      usage === null
        ? null
        : {
            scripts: preferencesWords.scriptsStored(
              usage.scripts,
              desktopWords.storedSize(usage.bytes),
            ),
            folder: host.dataDir,
          },
    version: preferencesWords.version(host.version),
    channel:
      host.channel === "stable"
        ? preferencesWords.channelStable
        : preferencesWords.channelCanary,
    update: {
      busy: update === "checking",
      line: update === null ? null : updateLineFor(update, preferencesWords),
    },
  };
}
