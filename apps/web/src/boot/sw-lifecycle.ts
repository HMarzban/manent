// Service worker registration, debounced update discovery, and coordinated multi-tab reloads.
import type { UpdateState } from "@manent/sync-protocol";
import type { Subscribable } from "@manent/ui";

export const SW_UPDATE_CHANNEL = "manent:sw-update";
export const UPDATE_CHECK_DEBOUNCE_MS = 60_000;
export const UPDATE_POLL_INTERVAL_MS = 30 * 60 * 1_000;
const TYPING_IDLE_MS = 2_000;
const APPLY_RELOAD_FALLBACK_MS = 1_500;

export interface WebUpdateController {
  check(): Promise<void>;
  apply(): Promise<void>;
  isReady(): boolean;
}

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

export type SwInstallPhase =
  "installing" | "activated" | "redundant" | "unavailable";

export interface SwLifecycleOptions {
  readonly container: ServiceWorkerContainer | null;
  readonly updateState: Subscribable<UpdateState | null> & {
    set(state: UpdateState | null): void;
  };
  readonly now: () => number;
  readonly schedule: (fn: () => void, delayMs: number) => () => void;
  readonly online: () => boolean;
  readonly lastKeyAt: () => number | null;
  readonly hasBlockingSave?: () => boolean;
  readonly currentBuildId?: string | null;
  readonly reload?: () => void;
  readonly onInstallPhase?: (phase: SwInstallPhase) => void;
  readonly win?: Pick<
    Window,
    "addEventListener" | "removeEventListener"
  > | null;
  readonly doc?: Pick<
    Document,
    "visibilityState" | "addEventListener" | "removeEventListener"
  > | null;
  readonly createChannel?: (name: string) => BroadcastChannelLike | null;
}

export interface SwLifecycleHandle {
  readonly controller: WebUpdateController;
  readonly ready: Promise<ServiceWorkerRegistration | null>;
  notifyBuildId(serverBuildId: string | null): void;
  dispose(): void;
}

let activeWebUpdate: WebUpdateController | null = null;

/** Registers the active web update controller for route-level stale-chunk recovery; null clears it. */
export function setActiveWebUpdate(
  controller: WebUpdateController | null,
): void {
  activeWebUpdate = controller;
}

/** The active web update controller on web; null on desktop or before lifecycle startup. */
export function getActiveWebUpdate(): WebUpdateController | null {
  return activeWebUpdate;
}

/** Reads the build id embedded in `<meta name="manent-build" content="...">`; null when absent. */
export function readMetaBuildId(
  doc: Pick<Document, "querySelector"> | null = typeof document === "undefined"
    ? null
    : document,
): string | null {
  const content = doc
    ?.querySelector('meta[name="manent-build"]')
    ?.getAttribute("content")
    ?.trim();
  return content && content.length > 0 ? content : null;
}

function defaultChannel(name: string): BroadcastChannelLike | null {
  if (typeof BroadcastChannel !== "function") return null;
  try {
    return new BroadcastChannel(name);
  } catch {
    return null;
  }
}

function isApplyingMessage(data: unknown): boolean {
  return (
    typeof data === "object" &&
    data !== null &&
    Reflect.get(data, "type") === "UPDATE_APPLYING"
  );
}

/**
 * Registers `/sw.js` with `updateViaCache: "none"`, tracks waiting workers in `updateState`,
 * checks for updates on visibility/pageshow/online/30m interval/build-id mismatch (debounced >= 60s),
 * and reloads on `controllerchange` ONLY when a previous controller existed AND an update was requested.
 */
export function startSwLifecycle(
  options: SwLifecycleOptions,
): SwLifecycleHandle {
  const { container, updateState, now, schedule, online, lastKeyAt } = options;
  const currentBuildId = options.currentBuildId ?? readMetaBuildId();
  const reload =
    options.reload ??
    (() => {
      if (typeof window !== "undefined") window.location.reload();
    });
  const win =
    options.win === undefined
      ? typeof window === "undefined"
        ? null
        : window
      : options.win;
  const doc =
    options.doc === undefined
      ? typeof document === "undefined"
        ? null
        : document
      : options.doc;

  if (container === null) {
    options.onInstallPhase?.("unavailable");
    const noop: WebUpdateController = {
      check: async () => {},
      apply: async () => {},
      isReady: () => false,
    };
    return {
      controller: noop,
      ready: Promise.resolve(null),
      notifyBuildId: () => {},
      dispose: () => {},
    };
  }

  // Capture BEFORE register() so first-install clientsClaim() never reloads the page;
  // once that initial claim fires controllerchange, flip hadController so a later update reloads cleanly.
  let hadController = container.controller !== null;
  let updateRequested = false;
  let applying = false;
  let reloading = false;
  let disposed = false;
  let lastCheckAt = -Infinity;
  let registration: ServiceWorkerRegistration | null = null;
  let cancelPoll: (() => void) | null = null;
  const watchedWorkers = new WeakSet<ServiceWorker>();
  const cleanups: (() => void)[] = [];

  const listen = <T extends string, L>(
    target: {
      addEventListener(type: T, listener: L): void;
      removeEventListener(type: T, listener: L): void;
    },
    type: T,
    handler: L,
  ): void => {
    target.addEventListener(type, handler);
    cleanups.push(() => target.removeEventListener(type, handler));
  };

  const canInterrupt = (): boolean => {
    const at = lastKeyAt();
    return (
      (at === null || now() - at > TYPING_IDLE_MS) &&
      options.hasBlockingSave?.() !== true
    );
  };

  // A worker waiting on first install (before any active/controlling worker exists) is not an update.
  const hasPriorWorker = (reg: ServiceWorkerRegistration): boolean =>
    hadController || container.controller !== null || reg.active !== null;

  const watchInstalling = (
    worker: ServiceWorker | null,
    reg: ServiceWorkerRegistration,
  ): void => {
    if (worker === null || watchedWorkers.has(worker)) return;
    watchedWorkers.add(worker);
    const isUpdate = hasPriorWorker(reg);
    const isUncontrolled = !hadController;
    if (isUncontrolled) options.onInstallPhase?.("installing");
    const onStateChange = (): void => {
      if (disposed) return;
      if (isUpdate && worker.state === "installed") updateState.set("ready");
      else if (isUncontrolled && worker.state === "activated")
        options.onInstallPhase?.("activated");
      else if (isUncontrolled && worker.state === "redundant")
        options.onInstallPhase?.("redundant");
    };
    listen(worker, "statechange", onStateChange);
    if (worker.state !== "installing") onStateChange();
  };

  const watchRegistration = (reg: ServiceWorkerRegistration): void => {
    if (disposed) return;
    registration = reg;
    if (reg.waiting !== null && hasPriorWorker(reg)) updateState.set("ready");
    if (reg.installing !== null) watchInstalling(reg.installing, reg);
    listen(reg, "updatefound", () => watchInstalling(reg.installing, reg));
  };

  const triggerReload = (): void => {
    if (disposed || reloading) return;
    hadController = true;
    reloading = true;
    reload();
  };

  const onControllerChange = (): void => {
    if (disposed || reloading) return;
    if (updateRequested) {
      triggerReload();
      return;
    }
    if (!hadController) {
      hadController = true;
      options.onInstallPhase?.("activated");
    }
  };
  listen(container, "controllerchange", onControllerChange);

  const channel = (options.createChannel ?? defaultChannel)(SW_UPDATE_CHANNEL);
  if (channel !== null) {
    listen(channel, "message", (event: MessageEvent<unknown>) => {
      if (!disposed && isApplyingMessage(event.data) && canInterrupt())
        updateRequested = true;
    });
    cleanups.push(() => channel.close());
  }

  const ready = container
    .register("/sw.js", { updateViaCache: "none" })
    .then((reg) => {
      watchRegistration(reg);
      return reg;
    })
    .catch(() => {
      if (!disposed) options.onInstallPhase?.("unavailable");
      return null;
    });

  const markCheckFailed = (manual: boolean): void => {
    if (!disposed && manual && updateState.get() !== "ready")
      updateState.set("check_failed");
  };

  const runCheck = async (manual: boolean): Promise<void> => {
    if (disposed) return;
    if (!online()) {
      markCheckFailed(manual);
      return;
    }
    if (!manual && now() - lastCheckAt < UPDATE_CHECK_DEBOUNCE_MS) return;
    lastCheckAt = now();
    const reg = registration ?? (await ready);
    if (disposed) return;
    if (reg === null) {
      markCheckFailed(manual);
      return;
    }
    if (manual && updateState.get() !== "ready") updateState.set("checking");
    try {
      await reg.update();
    } catch {
      markCheckFailed(manual);
      return;
    }
    if (disposed) return;
    if (reg.waiting !== null && hasPriorWorker(reg)) {
      updateState.set("ready");
      return;
    }
    if (reg.installing !== null) {
      watchInstalling(reg.installing, reg);
      return;
    }
    if (manual && updateState.get() !== "ready") updateState.set("up_to_date");
  };

  const apply = async (): Promise<void> => {
    if (disposed || reloading || applying || options.hasBlockingSave?.())
      return;
    applying = true;
    const reg = registration ?? (await ready);
    const waiting = disposed ? null : (reg?.waiting ?? null);
    if (waiting === null) {
      applying = false;
      return;
    }
    updateRequested = true;
    // WebKit can activate or promote a skipped-waiting worker without firing controllerchange; watch state and fall back cleanly.
    const onWaitingState = (): void => {
      if (disposed || reloading || !updateRequested) return;
      if (waiting.state === "activated" || waiting.state === "redundant")
        triggerReload();
    };
    listen(waiting, "statechange", onWaitingState);
    if (waiting.state === "activated") {
      triggerReload();
      return;
    }
    cleanups.push(
      schedule(() => {
        if (!disposed && !reloading && updateRequested) triggerReload();
      }, APPLY_RELOAD_FALLBACK_MS),
    );
    try {
      // BroadcastChannel.postMessage takes no targetOrigin
      // oxlint-disable-next-line unicorn/require-post-message-target-origin
      channel?.postMessage({ type: "UPDATE_APPLYING" });
    } catch {
      // ignore closed or blocked channel
    }
    // ServiceWorker.postMessage takes no targetOrigin
    // oxlint-disable-next-line unicorn/require-post-message-target-origin
    waiting.postMessage({ type: "SKIP_WAITING" });
  };

  const schedulePoll = (): void => {
    if (disposed) return;
    cancelPoll = schedule(() => {
      cancelPoll = null;
      void runCheck(false);
      schedulePoll();
    }, UPDATE_POLL_INTERVAL_MS);
  };
  schedulePoll();

  if (doc !== null)
    listen(doc, "visibilitychange", () => {
      if (doc.visibilityState === "visible") void runCheck(false);
    });

  if (win !== null) {
    listen(win, "pageshow", (event: Event) => {
      if ("persisted" in event && event.persisted === true)
        void runCheck(false);
    });
    listen(win, "online", () => void runCheck(false));
  }

  const controller: WebUpdateController = {
    check: () => runCheck(true),
    apply,
    isReady: () =>
      updateState.get() === "ready" ||
      (registration !== null &&
        registration.waiting !== null &&
        hasPriorWorker(registration)),
  };

  return {
    controller,
    ready,
    notifyBuildId(serverBuildId) {
      if (
        disposed ||
        !currentBuildId ||
        !serverBuildId ||
        serverBuildId === currentBuildId
      )
        return;
      void runCheck(false);
    },
    dispose() {
      disposed = true;
      cancelPoll?.();
      cancelPoll = null;
      for (const stop of cleanups.splice(0)) stop();
    },
  };
}
