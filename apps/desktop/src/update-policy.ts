// When an update may be applied, and what the page is told while the app looks for one.
import type { UpdateState } from "@manent/sync-protocol";

/** At launch, the longest wait for the update check before the node starts. */
export const LAUNCH_UPDATE_WAIT_MS = 1000;

/** Quiet periodic background check interval while the desktop app stays open (6 hours). */
export const PERIODIC_UPDATE_CHECK_MS = 6 * 60 * 60 * 1000;

export type UpdateMoment = "launch" | "running";

/** Applying quits the app and opens the new version, so it happens only before the node starts. */
export function mayApplyUpdate(moment: UpdateMoment): boolean {
  return moment === "launch";
}

interface Release {
  version: string;
  hash: string;
}

interface Offer extends Release {
  updateAvailable: boolean;
  updateReady: boolean;
  error: string;
}

interface UpdaterPort {
  getLocalInfo(): Promise<Release>;
  checkForUpdate(): Promise<Offer>;
  updateInfo(): Offer;
  downloadUpdate(): Promise<void>;
  applyUpdate(): Promise<void>;
  getStatusHistory(): readonly { status: string }[];
}

/** Stable and canary have separate channels. Each carries the same three decimal components as the release tag. */
function releaseParts(version: string): string[] | null {
  const parts = version.split(".");
  return parts.length === 3 &&
    parts.every((part) => /^(?:0|[1-9]\d*)$/.test(part))
    ? parts
    : null;
}

/** A different hash can also be an older public build or another build of the same version. */
function offerFor(local: Release, offered: Offer): "newer" | "none" | "failed" {
  if (offered.error !== "") return "failed";
  const current = releaseParts(local.version);
  const next = releaseParts(offered.version);
  if (current === null || next === null) return "failed";
  if (!offered.updateAvailable || offered.hash === local.hash) return "none";
  for (const [i, part] of next.entries()) {
    const previous = current[i]!;
    if (part === previous) continue;
    // Compare decimal digits without rounding long components through Number.
    const greater =
      part.length === previous.length
        ? part > previous
        : part.length > previous.length;
    return greater ? "newer" : "none";
  }
  return "none";
}

function stillPrepared(updater: UpdaterPort, expected: Release): boolean {
  const prepared = updater.updateInfo();
  return (
    prepared.error === "" &&
    prepared.updateReady &&
    prepared.updateAvailable &&
    prepared.version === expected.version &&
    prepared.hash === expected.hash
  );
}

/** Download only a later release. Check its identity again after the SDK prepares it. */
export async function checkAndDownload(
  updater: UpdaterPort,
): Promise<"none" | "downloaded" | "failed"> {
  try {
    const local = await updater.getLocalInfo();
    const offered = { ...(await updater.checkForUpdate()) };
    const decision = offerFor(local, offered);
    if (decision !== "newer") return decision;
    if (!offered.updateReady) await updater.downloadUpdate();
    return stillPrepared(updater, offered) ? "downloaded" : "failed";
  } catch {
    return "failed";
  }
}

/** A previous run may already have staged an older release. Check before flushing, then again before applying. */
export async function applyPreparedUpdate(
  updater: UpdaterPort,
  beforeApply?: () => Promise<void>,
): Promise<boolean> {
  try {
    const local = await updater.getLocalInfo();
    const offered = { ...updater.updateInfo() };
    if (!offered.updateReady || offerFor(local, offered) !== "newer")
      return false;
    await beforeApply?.();
    if (!stillPrepared(updater, offered)) return false;
    await updater.applyUpdate();
    // The SDK can resolve even when the restart was declined.
    return (
      updater.getStatusHistory().at(-1)?.status === "launching-new-version"
    );
  } catch {
    return false;
  }
}

/**
 * Repeats `check()` every `intervalMs` while running, skipping ticks when `canCheck()` is false
 * (for example while offline or after an update is already staged). Calling `stop()` clears any
 * pending timer immediately.
 */
export function createPeriodicUpdateScheduler(options: {
  schedule(fn: () => void, delayMs: number): () => void;
  intervalMs?: number;
  canCheck(): boolean;
  check(): void;
}): { start(): void; stop(): void } {
  const intervalMs = options.intervalMs ?? PERIODIC_UPDATE_CHECK_MS;
  let cancel: (() => void) | null = null;
  let active = false;
  const arm = (): void => {
    if (!active) return;
    cancel = options.schedule(() => {
      cancel = null;
      if (!active) return;
      if (options.canCheck()) options.check();
      arm();
    }, intervalMs);
  };
  return {
    start() {
      if (active) return;
      active = true;
      arm();
    },
    stop() {
      active = false;
      cancel?.();
      cancel = null;
    },
  };
}

/** A check while one runs, or once an update is ready, keeps the state: it starts nothing. */
export function nextUpdateState(
  current: UpdateState | null,
  event: "check" | "none" | "downloaded" | "failed",
): UpdateState {
  switch (event) {
    case "check":
      return current === "checking" || current === "ready"
        ? current
        : "checking";
    case "none":
      return "up_to_date";
    case "downloaded":
      return "ready";
    case "failed":
      return "check_failed";
  }
}
