// Service worker registration, debounced update discovery, and coordinated multi-tab reloads.
import type { UpdateState } from "@manent/sync-protocol";
import type { StatusFacts, Subscribable } from "@manent/ui";
import {
  defaultChannel,
  isApplyingMessage,
  watchActivation,
} from "./update-channel.ts";
import type { BroadcastChannelLike } from "./update-channel.ts";
export type { BroadcastChannelLike } from "./update-channel.ts";

export const SW_UPDATE_CHANNEL = "manent:sw-update";
export const UPDATE_CHECK_DEBOUNCE_MS = 60_000;
export const UPDATE_POLL_INTERVAL_MS = 30 * 60 * 1_000;
const TYPING_IDLE_MS = 2_000;

export interface WebUpdateController {
  check(): Promise<void>;
  apply(): Promise<void>;
  isReady(): boolean;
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
  readonly localSave?: Subscribable<StatusFacts["device"]>;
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
  let request: "self" | "peer" | "declined" | null = null;
  let activated = false;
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
      (options.localSave?.get() ?? "ok") === "ok"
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

  // Another tab can begin typing after the broadcast. An explicit update also
  // has to wait for any local write begun while the new worker was taking over.
  let stopWatching: (() => void) | null = null;
  const cancelRequest = (): void => {
    stopWatching?.();
    stopWatching = null;
    request = null;
  };
  cleanups.push(cancelRequest);
  const triggerReload = (): void => {
    if (disposed || reloading || !request) return;
    hadController = true;
    activated = true;
    const device = options.localSave?.get();
    if (
      request === "declined" ||
      (request === "peer" && !canInterrupt()) ||
      device === "failing"
    )
      return cancelRequest();
    if (device === "saving") return;
    cancelRequest();
    reloading = true;
    reload();
  };
  if (options.localSave)
    cleanups.push(
      options.localSave.subscribe((state) => {
        if (!request) return;
        if (state === "failing" || request === "peer") {
          cancelRequest();
          if (!activated) request = "declined";
        } else if (activated && state === "ok") triggerReload();
      }),
    );

  const onControllerChange = (): void => {
    if (disposed || reloading) return;
    if (request) {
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
      if (
        !disposed &&
        !request &&
        hadController &&
        isApplyingMessage(event.data)
      )
        request = canInterrupt() ? "peer" : "declined";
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
    if (
      disposed ||
      reloading ||
      request === "self" ||
      options.localSave?.get() === "failing"
    )
      return;
    request = "self";
    if (activated) return triggerReload();
    const reg = registration ?? (await ready);
    if (disposed || request !== "self") return;
    const waiting = reg?.waiting ?? null;
    if (waiting === null) {
      // A busy peer may have declined the broadcast while the worker took over.
      if (updateState.get() === "ready") return triggerReload();
      request = null;
      return;
    }
    try {
      // ServiceWorker.postMessage takes no targetOrigin
      // oxlint-disable-next-line unicorn/require-post-message-target-origin
      waiting.postMessage({ type: "SKIP_WAITING" });
    } catch {
      request = null;
      return;
    }
    if (waiting.state === "activated") return triggerReload();
    stopWatching = watchActivation(waiting, schedule, triggerReload);
    try {
      // BroadcastChannel.postMessage takes no targetOrigin
      // oxlint-disable-next-line unicorn/require-post-message-target-origin
      channel?.postMessage({ type: "UPDATE_APPLYING" });
    } catch {
      // ignore closed or blocked channel
    }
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
