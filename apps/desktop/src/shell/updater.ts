// Updates: one an earlier run staged is applied at launch, before the node starts; while the app runs,
// checks download the next one, which waits for the next launch or an explicit restart request.
import type { ShellMessage, UpdateState } from "@manent/sync-protocol";
import {
  LAUNCH_UPDATE_WAIT_MS,
  PERIODIC_UPDATE_CHECK_MS,
  applyPreparedUpdate,
  checkAndDownload,
  createPeriodicUpdateScheduler,
  mayApplyUpdate,
  nextUpdateState,
} from "../update-policy.ts";
import type { UpdateMoment } from "../update-policy.ts";
import { Updater } from "./sdk.ts";

export interface RunningUpdates {
  check(): void;
  /** Starts quiet 6-hour periodic background update checks while the app stays open. */
  startPeriodic(): void;
  /** Stops periodic update checks during shutdown. */
  stop(): void;
  /** Applies a staged update immediately when the person explicitly asks to restart. */
  applyNow(): Promise<boolean>;
}

/** While running, an update waits for an explicit restart or the next launch. */
async function applyStaged(moment: UpdateMoment): Promise<boolean> {
  return mayApplyUpdate(moment) && applyPreparedUpdate(Updater);
}

/**
 * Checks for an update, waiting at most `LAUNCH_UPDATE_WAIT_MS`, and applies one an earlier run
 * downloaded. True when the apply began, and the launch must stop there; false, and the launch goes on,
 * when the check is slow, offline or finds nothing staged.
 */
export async function updateAtLaunch(): Promise<boolean> {
  const answered = await Promise.race([
    Updater.checkForUpdate().then(
      (found) => found.error === "" && found.updateReady,
      () => false,
    ),
    Bun.sleep(LAUNCH_UPDATE_WAIT_MS).then(() => false),
  ]);
  return answered && (await applyStaged("launch"));
}

/**
 * The checks while the app runs. Each `check` sends `update_state`: `checking`, then the answer.
 * A check while one runs, or once an update is ready, sends the current state and starts nothing.
 */
export function createRunningUpdates(
  send: (message: ShellMessage) => void,
  beforeApply?: () => Promise<void>,
  isOnline: () => boolean = () => true,
): RunningUpdates {
  let state: UpdateState | null = null;
  let applying = false;
  const tell = (event: Parameters<typeof nextUpdateState>[1]): boolean => {
    const next = nextUpdateState(state, event);
    const kept = next === state;
    state = next;
    send({ v: 1, t: "update_state", state });
    return kept;
  };
  const check = (): void => {
    if (tell("check")) return;
    void checkAndDownload(Updater).then(async (answer) => {
      tell(answer);
      await applyStaged("running");
    });
  };
  const periodic = createPeriodicUpdateScheduler({
    schedule(fn, delayMs) {
      const timer = setTimeout(fn, delayMs);
      return () => clearTimeout(timer);
    },
    intervalMs: PERIODIC_UPDATE_CHECK_MS,
    canCheck: () => state !== "ready" && state !== "checking" && isOnline(),
    check,
  });
  return {
    check,
    startPeriodic: periodic.start,
    stop: periodic.stop,
    async applyNow() {
      if (applying) return false;
      applying = true;
      try {
        return await applyPreparedUpdate(Updater, beforeApply);
      } finally {
        applying = false;
      }
    },
  };
}
