// What stands in for every screen while the demo resets, its live progress bar, and the home reload that ends it.
import { useWords } from "@manent/ui";
import { RotateCcwIcon } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import type { ControlState } from "../api.ts";
import { focusHeading } from "../focus.ts";
import { useEnvironment } from "../services/context.tsx";
import { tabLocalSave } from "../services/sync/close-guard.ts";
import { reloadAtHome } from "./use-demo.ts";

export { reloadAtHome };

const TICK_MS = 250;
const BASE_PERCENT = 8;
const MAX_PENDING_PERCENT = 92;
const HALF_LIFE_MS = 12_000;
const idle = () => () => {};

/** Eased progress percentage (8–92 while resetting, 100 once the new seed has answered). */
export function resetProgressPercent(
  elapsedMs: number,
  reseeded: boolean,
): number {
  if (reseeded) return 100;
  const elapsed = Math.max(0, elapsedMs);
  const gained =
    (MAX_PENDING_PERCENT - BASE_PERCENT) *
    (1 - Math.exp(-elapsed / HALF_LIFE_MS));
  return Math.min(MAX_PENDING_PERCENT, Math.round(BASE_PERCENT + gained));
}

/**
 * The control and the demo are polled independently. The first seed of this visit is the one to replace,
 * even when the new seed arrives before the control reports a reset or the control misses it altogether.
 * Reload at `/` so the usual seed check runs before the old document can open again.
 */
export function useResetting(
  state: ControlState | null,
  seedId: string | null,
  onReload: () => void = () => reloadAtHome(window.location),
): { resetting: boolean; reseeded: boolean } {
  const seed = typeof seedId === "string" && seedId.trim() ? seedId : null;
  const [original, setOriginal] = useState(seed);
  if (original === null && seed !== null) setOriginal(seed);
  const [waiting, setWaiting] = useState(false);
  const replacing =
    state === "failed" || state === "unreachable" || state === null
      ? false
      : waiting || (state === "resetting" && original !== null);
  if (replacing !== waiting) setWaiting(replacing);
  const changed =
    (state === "running" || state === "resetting") &&
    original !== null &&
    seed !== null &&
    seed !== original;
  // Keep the editor and its recovery choices until every local write has
  // committed. Outside a reset, typing must not redraw the whole shell.
  const save = tabLocalSave(useEnvironment().personServices);
  const pending = replacing || changed;
  const safe = useSyncExternalStore(
    pending ? save.subscribe : idle,
    () => !pending || save.get() === "ok",
  );
  const reseeded = changed && safe;
  const requested = useRef(false);
  useEffect(() => {
    if (!reseeded || requested.current || save.get() !== "ok") return;
    requested.current = true;
    onReload();
  }, [reseeded, save, onReload]);
  return { resetting: pending && safe, reseeded };
}

/** Centred hero card with focused heading and smooth progress bar while the demo reseeds. */
export function ResettingScreen(props: { reseeded?: boolean }): ReactNode {
  const { reseeded = false } = props;
  const { now, schedule } = useEnvironment();
  const demoWords = useWords("demo");
  const [startedAt] = useState(() => now());
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    focusHeading(document);
  }, []);

  useEffect(() => {
    if (reseeded) return;
    let cancel: (() => void) | null = null;
    const tick = (): void => {
      setElapsedMs(now() - startedAt);
      cancel = schedule(tick, TICK_MS);
    };
    cancel = schedule(tick, TICK_MS);
    return () => cancel?.();
  }, [now, schedule, startedAt, reseeded]);

  const percent = resetProgressPercent(elapsedMs, reseeded);

  return (
    <div className="flex min-h-0 flex-1 overflow-y-auto p-6">
      <div className="flex min-h-full w-full flex-col items-center justify-center">
        <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-surface border border-line bg-raised p-8 text-center">
          <span
            aria-hidden="true"
            className="flex size-12 shrink-0 items-center justify-center rounded-full border border-line bg-subtle text-fg-muted"
          >
            <RotateCcwIcon className="size-5" />
          </span>
          <div className="flex flex-col items-center gap-1.5">
            <h1
              tabIndex={-1}
              className="text-title font-medium text-fg outline-none"
            >
              {demoWords.resetting}
            </h1>
            <p className="text-ui text-fg-muted">{demoWords.resettingBody}</p>
          </div>
          <div
            role="progressbar"
            aria-label={demoWords.resetting}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="mn-progress-track mt-1 w-full"
          >
            <div
              className="mn-progress-fill"
              style={{ transform: `scaleX(${percent / 100})` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
