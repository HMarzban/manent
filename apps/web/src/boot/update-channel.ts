// Messages between tabs and the service worker preparing to activate a web update.
const APPLY_RELOAD_FALLBACK_MS = 1_500;

export interface BroadcastChannelLike {
  postMessage(message: unknown): void;
  addEventListener(
    type: "message",
    listener: (event: MessageEvent<unknown>) => void,
  ): void;
  removeEventListener(
    type: "message",
    listener: (event: MessageEvent<unknown>) => void,
  ): void;
  close(): void;
}

export function defaultChannel(name: string): BroadcastChannelLike | null {
  if (typeof BroadcastChannel !== "function") return null;
  try {
    return new BroadcastChannel(name);
  } catch {
    return null;
  }
}

export function isApplyingMessage(data: unknown): boolean {
  return (
    typeof data === "object" &&
    data !== null &&
    Reflect.get(data, "type") === "UPDATE_APPLYING"
  );
}

/** WebKit can promote a waiting worker without either event. Stop both ways
 * of detecting activation when the request is withdrawn or superseded. */
export function watchActivation(
  worker: ServiceWorker,
  schedule: (fn: () => void, delayMs: number) => () => void,
  ready: () => void,
): () => void {
  const changed = (): void => {
    if (worker.state === "activated" || worker.state === "redundant") ready();
  };
  worker.addEventListener("statechange", changed);
  const cancel = schedule(ready, APPLY_RELOAD_FALLBACK_MS);
  return () => {
    worker.removeEventListener("statechange", changed);
    cancel();
  };
}
