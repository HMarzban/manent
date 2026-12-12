import { BACKOFF_BASE_MS } from "../ports/defaults.ts";
import type { Clock } from "../ports/ports.ts";

/** A former leader's last announcement can arrive after a handover. Ask
 * again immediately, then at most once per backoff interval while two
 * holders of a changing lease still answer the same broadcast. */
export function leaderProbe(clock: Clock, ask: () => void) {
  let current: string | null = null;
  let next = -Infinity;
  let cancel: (() => void) | null = null;
  const probe = (): void => {
    cancel = null;
    current = null;
    next = clock.now() + BACKOFF_BASE_MS;
    ask();
  };
  return {
    current: () => current,
    accept(from: string): boolean {
      if (current === null || current === from) {
        current = from;
        return true;
      }
      const remaining = next - clock.now();
      if (remaining > 0) cancel ??= clock.schedule(probe, remaining);
      else if (!cancel) probe();
      return false;
    },
    reset() {
      cancel?.();
      cancel = null;
      current = null;
      next = -Infinity;
    },
  };
}
