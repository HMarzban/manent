// Zero-dependency leaf tracking the latest local or scripted typing timestamp for ADR 0031 quiet windows.

let lastActivityAt = 0;

/** Records a keystroke or scripted typing beat timestamp (ms from performance.now() by default). */
export function noteTypingActivity(now?: number): void {
  lastActivityAt =
    now ??
    (typeof performance !== "undefined" ? performance.now() : Date.now());
}

/** Latest recorded typing timestamp in ms; 0 before any typing has been noted. */
export function lastTypingActivityAt(): number {
  return lastActivityAt;
}

/** Clears the recorded timestamp for isolated tests. */
export function resetTypingActivity(): void {
  lastActivityAt = 0;
}
