import { expect, test } from "bun:test";
import type { UpdateState } from "@manent/sync-protocol";
import { createValue } from "@manent/ui";
import {
  createOfflineWarm,
  isConstrainedConnection,
} from "../src/boot/offline-warm.ts";
import {
  UPDATE_CHECK_DEBOUNCE_MS,
  UPDATE_POLL_INTERVAL_MS,
  startSwLifecycle,
} from "../src/boot/sw-lifecycle.ts";
import type { BroadcastChannelLike } from "../src/boot/sw-lifecycle.ts";
import { createClock } from "./services.fixtures.ts";

class FakeTarget {
  readonly #listeners = new Map<string, Set<(event: unknown) => void>>();
  addEventListener(type: string, listener: (event: unknown) => void): void {
    const set = this.#listeners.get(type) ?? new Set();
    set.add(listener);
    this.#listeners.set(type, set);
  }
  removeEventListener(type: string, listener: (event: unknown) => void): void {
    this.#listeners.get(type)?.delete(listener);
  }
  listenerCount(type: string): number {
    return this.#listeners.get(type)?.size ?? 0;
  }
  dispatch(type: string, event: unknown = {}): void {
    const handlers = this.#listeners.get(type);
    if (handlers === undefined) return;
    for (const fn of Array.from(handlers)) fn(event);
  }
}

class FakeWorker extends FakeTarget {
  state: ServiceWorkerState;
  readonly posted: unknown[] = [];
  constructor(state: ServiceWorkerState = "installed") {
    super();
    this.state = state;
  }
  postMessage(message: unknown): void {
    this.posted.push(message);
  }
}

class FakeRegistration extends FakeTarget {
  installing: FakeWorker | null = null;
  waiting: FakeWorker | null = null;
  active: FakeWorker | null = null;
  updates = 0;
  failNextUpdate = false;
  async update(): Promise<void> {
    this.updates += 1;
    if (this.failNextUpdate) {
      this.failNextUpdate = false;
      throw new TypeError("network down");
    }
  }
}

class FakeContainer extends FakeTarget {
  controller: FakeWorker | null;
  readonly registrations: { url: string; options?: RegistrationOptions }[] = [];
  readonly registration: FakeRegistration;
  readonly ready: Promise<ServiceWorkerRegistration>;
  constructor(controller: FakeWorker | null) {
    super();
    this.controller = controller;
    this.registration = new FakeRegistration();
    this.ready = Promise.resolve(
      this.registration as unknown as ServiceWorkerRegistration,
    );
  }
  async register(
    url: string,
    options?: RegistrationOptions,
  ): Promise<ServiceWorkerRegistration> {
    this.registrations.push({ url, options });
    return this.registration as unknown as ServiceWorkerRegistration;
  }
}

function createChannelBus(): (name: string) => BroadcastChannelLike {
  const peers = new Set<{
    closed: boolean;
    listeners: Set<(event: MessageEvent<unknown>) => void>;
  }>();
  return () => {
    const self = {
      closed: false,
      listeners: new Set<(event: MessageEvent<unknown>) => void>(),
    };
    peers.add(self);
    return {
      postMessage(message: unknown) {
        for (const peer of peers) {
          if (peer === self || peer.closed) continue;
          for (const listener of peer.listeners)
            listener({ data: message } as MessageEvent<unknown>);
        }
      },
      addEventListener(_type, listener) {
        self.listeners.add(listener);
      },
      removeEventListener(_type, listener) {
        self.listeners.delete(listener);
      },
      close() {
        self.closed = true;
        peers.delete(self);
      },
    };
  };
}

function updateWithWrite() {
  const container = new FakeContainer(new FakeWorker("activated"));
  const waiting = new FakeWorker("installed");
  container.registration.waiting = waiting;
  const clock = createClock(100_000);
  const device = createValue<"ok" | "saving" | "failing">("ok");
  let reloads = 0;
  let typed: number | null = null;
  const channel = createChannelBus();
  const handle = startSwLifecycle({
    container: container as unknown as ServiceWorkerContainer,
    updateState: createValue<UpdateState | null>(null),
    now: clock.now,
    schedule: clock.schedule,
    online: () => true,
    lastKeyAt: () => typed,
    localSave: device,
    reload: () => {
      reloads += 1;
    },
    win: null,
    doc: null,
    createChannel: channel,
  });
  const peer = channel("manent:sw-update");
  return {
    handle,
    container,
    device,
    waiting,
    clock,
    peerApply: () => {
      // BroadcastChannel.postMessage takes no targetOrigin
      // oxlint-disable-next-line unicorn/require-post-message-target-origin
      peer.postMessage({ type: "UPDATE_APPLYING" });
    },
    reloads: () => reloads,
    key: () => {
      typed = clock.now();
    },
  };
}

test("an update waits for the last local write across activation, controller change and fallback", async () => {
  for (const when of ["before", "during"]) {
    const { handle, container, device, waiting, clock, reloads } =
      updateWithWrite();
    await handle.ready;
    if (when === "before") device.set("saving");
    await handle.controller.apply();
    device.set("saving");
    waiting.state = "activated";
    waiting.dispatch("statechange");
    container.dispatch("controllerchange");
    clock.advance(5_000);
    expect(reloads()).toBe(0);
    device.set("ok");
    expect(reloads()).toBe(1);
    container.dispatch("controllerchange");
    expect(reloads()).toBe(1);
    handle.dispose();
  }
});

test("a refused write after activation waits for recovery and another explicit update", async () => {
  const { handle, container, device, waiting, clock, reloads } =
    updateWithWrite();
  await handle.ready;
  device.set("failing");
  await handle.controller.apply();
  expect(waiting.posted).toEqual([]);
  device.set("ok");
  await handle.controller.apply();
  device.set("saving");
  container.registration.waiting = null;
  container.dispatch("controllerchange");
  device.set("failing");
  device.set("ok");
  clock.advance(5_000);
  expect(reloads()).toBe(0);
  await handle.controller.apply();
  expect(reloads()).toBe(1);
  handle.dispose();
});

test("a write refused before activation cancels the request even if it recovers first", async () => {
  const { handle, container, device, clock, reloads } = updateWithWrite();
  await handle.ready;
  await handle.controller.apply();
  device.set("saving");
  device.set("failing");
  device.set("ok");
  container.registration.waiting = null;
  container.dispatch("controllerchange");
  clock.advance(5_000);
  expect(reloads()).toBe(0);
  await handle.controller.apply();
  expect(reloads()).toBe(1);
  handle.dispose();
});

test("a busy tab can apply after declining a peer's request and missing the waiting worker", async () => {
  const { handle, container, device, peerApply, reloads } = updateWithWrite();
  await handle.ready;
  device.set("saving");
  peerApply();
  container.registration.waiting = null;
  container.dispatch("controllerchange");
  device.set("ok");
  expect(reloads()).toBe(0);
  await handle.controller.apply();
  expect(reloads()).toBe(1);
  handle.dispose();
});

test("a worker that rejects the message leaves no fallback and allows another attempt", async () => {
  const { handle, container, waiting, clock, reloads } = updateWithWrite();
  await handle.ready;
  waiting.postMessage = () => {
    throw new Error("worker replaced");
  };
  await handle.controller.apply();
  clock.advance(5_000);
  expect(reloads()).toBe(0);
  const replacement = new FakeWorker("installed");
  container.registration.waiting = replacement;
  await handle.controller.apply();
  expect(replacement.posted).toEqual([{ type: "SKIP_WAITING" }]);
  container.dispatch("controllerchange");
  expect(reloads()).toBe(1);
  handle.dispose();
});

test("neither a cancelled timeout nor a superseded worker can trigger the next request", async () => {
  const { handle, container, waiting, clock, device, reloads } =
    updateWithWrite();
  await handle.ready;
  await handle.controller.apply();
  clock.advance(1_000);
  device.set("failing");
  device.set("ok");
  const next = new FakeWorker("installed");
  container.registration.waiting = next;
  await handle.controller.apply();
  waiting.state = "redundant";
  waiting.dispatch("statechange");
  clock.advance(500);
  expect(reloads()).toBe(0);
  container.registration.waiting = null;
  next.state = "activated";
  next.dispatch("statechange");
  expect(reloads()).toBe(1);
  handle.dispose();
});

test("an update from another tab rechecks the current tab for typing and pending writes", async () => {
  for (const reason of ["typing", "saving", "failing"] as const) {
    const { handle, container, device, peerApply, key, clock, reloads } =
      updateWithWrite();
    await handle.ready;
    peerApply();
    if (reason === "typing") key();
    else device.set(reason);
    container.dispatch("controllerchange");
    device.set("ok");
    clock.advance(5_000);
    container.dispatch("controllerchange");
    expect(reloads()).toBe(0);
    await handle.controller.apply();
    expect(reloads()).toBe(1);
    handle.dispose();
  }
});

test("disposing the window cancels a reload waiting on a local write", async () => {
  const { handle, container, device, reloads } = updateWithWrite();
  await handle.ready;
  await handle.controller.apply();
  device.set("saving");
  container.dispatch("controllerchange");
  handle.dispose();
  device.set("ok");
  expect(reloads()).toBe(0);
});

test("first install (controller === null) never reloads on controllerchange", async () => {
  const container = new FakeContainer(null);
  const updateState = createValue<UpdateState | null>(null);
  const clock = createClock(100_000);
  let reloads = 0;
  const handle = startSwLifecycle({
    container: container as unknown as ServiceWorkerContainer,
    updateState,
    now: clock.now,
    schedule: clock.schedule,
    online: () => true,
    lastKeyAt: () => null,
    reload: () => {
      reloads += 1;
    },
    win: new FakeTarget() as unknown as Window,
    doc: Object.assign(new FakeTarget(), {
      visibilityState: "visible" as DocumentVisibilityState,
    }) as unknown as Document,
    createChannel: createChannelBus(),
  });
  await handle.ready;
  expect(container.registrations).toEqual([
    { url: "/sw.js", options: { updateViaCache: "none" } },
  ]);
  container.controller = new FakeWorker("activated");
  container.dispatch("controllerchange");
  expect(reloads).toBe(0);
  // A subsequent update in that same session reloads cleanly once explicitly requested.
  const waiting = new FakeWorker("installed");
  container.registration.waiting = waiting;
  await handle.controller.apply();
  expect(waiting.posted).toEqual([{ type: "SKIP_WAITING" }]);
  container.dispatch("controllerchange");
  expect(reloads).toBe(1);
  handle.dispose();
});

test("apply() sends SKIP_WAITING, broadcasts UPDATE_APPLYING, and reloads only controlled tabs safely", async () => {
  const bus = createChannelBus();
  const clock = createClock(100_000);

  // Tab A initiates apply()
  const containerA = new FakeContainer(new FakeWorker("activated"));
  const waitingA = new FakeWorker("installed");
  containerA.registration.waiting = waitingA;
  const stateA = createValue<UpdateState | null>(null);
  let reloadsA = 0;
  const tabA = startSwLifecycle({
    container: containerA as unknown as ServiceWorkerContainer,
    updateState: stateA,
    now: clock.now,
    schedule: clock.schedule,
    online: () => true,
    lastKeyAt: () => null,
    reload: () => {
      reloadsA += 1;
    },
    win: new FakeTarget() as unknown as Window,
    doc: Object.assign(new FakeTarget(), {
      visibilityState: "visible" as DocumentVisibilityState,
    }) as unknown as Document,
    createChannel: bus,
  });

  // Tab B is idle and should follow UPDATE_APPLYING
  const containerB = new FakeContainer(new FakeWorker("activated"));
  const stateB = createValue<UpdateState | null>(null);
  let reloadsB = 0;
  const tabB = startSwLifecycle({
    container: containerB as unknown as ServiceWorkerContainer,
    updateState: stateB,
    now: clock.now,
    schedule: clock.schedule,
    online: () => true,
    lastKeyAt: () => clock.now() - 5_000,
    reload: () => {
      reloadsB += 1;
    },
    win: new FakeTarget() as unknown as Window,
    doc: Object.assign(new FakeTarget(), {
      visibilityState: "visible" as DocumentVisibilityState,
    }) as unknown as Document,
    createChannel: bus,
  });

  // Tab C is actively typing and must NOT reload on UPDATE_APPLYING
  const containerC = new FakeContainer(new FakeWorker("activated"));
  const stateC = createValue<UpdateState | null>(null);
  let reloadsC = 0;
  const tabC = startSwLifecycle({
    container: containerC as unknown as ServiceWorkerContainer,
    updateState: stateC,
    now: clock.now,
    schedule: clock.schedule,
    online: () => true,
    lastKeyAt: () => clock.now() - 500,
    reload: () => {
      reloadsC += 1;
    },
    win: new FakeTarget() as unknown as Window,
    doc: Object.assign(new FakeTarget(), {
      visibilityState: "visible" as DocumentVisibilityState,
    }) as unknown as Document,
    createChannel: bus,
  });

  await Promise.all([tabA.ready, tabB.ready, tabC.ready]);
  expect(stateA.get()).toBe("ready");

  // Unsolicited controllerchange does not reload before apply()
  containerA.dispatch("controllerchange");
  expect(reloadsA).toBe(0);

  await tabA.controller.apply();
  expect(waitingA.posted).toEqual([{ type: "SKIP_WAITING" }]);

  containerA.dispatch("controllerchange");
  containerA.dispatch("controllerchange");
  containerB.dispatch("controllerchange");
  containerC.dispatch("controllerchange");
  expect([reloadsA, reloadsB, reloadsC]).toEqual([1, 1, 0]);

  tabA.dispose();
  tabB.dispose();
  tabC.dispose();
});

test("debounced update checks respond to visibility, pageshow, online, 30m poll, and build-id mismatch", async () => {
  const container = new FakeContainer(new FakeWorker("activated"));
  const updateState = createValue<UpdateState | null>(null);
  const clock = createClock(100_000);
  const win = new FakeTarget();
  const doc = Object.assign(new FakeTarget(), {
    visibilityState: "visible" as DocumentVisibilityState,
  });
  let isOnline = true;
  const handle = startSwLifecycle({
    container: container as unknown as ServiceWorkerContainer,
    updateState,
    now: clock.now,
    schedule: clock.schedule,
    online: () => isOnline,
    lastKeyAt: () => null,
    currentBuildId: "build-1",
    win: win as unknown as Window,
    doc: doc as unknown as Document,
    createChannel: createChannelBus(),
  });
  await handle.ready;

  // Matching build id is ignored
  handle.notifyBuildId("build-1");
  await Promise.resolve();
  expect(container.registration.updates).toBe(0);

  // Mismatching build id triggers update
  handle.notifyBuildId("build-2");
  await Promise.resolve();
  expect(container.registration.updates).toBe(1);

  // Debounced within 60s
  doc.dispatch("visibilitychange");
  win.dispatch("pageshow", { persisted: true });
  win.dispatch("online");
  await Promise.resolve();
  expect(container.registration.updates).toBe(1);

  // Offline skips update even after debounce window
  isOnline = false;
  clock.advance(UPDATE_CHECK_DEBOUNCE_MS);
  doc.dispatch("visibilitychange");
  await Promise.resolve();
  expect(container.registration.updates).toBe(1);

  // Online triggers after debounce window
  isOnline = true;
  win.dispatch("online");
  await Promise.resolve();
  expect(container.registration.updates).toBe(2);

  // 30-min interval triggers another check
  clock.advance(UPDATE_POLL_INTERVAL_MS);
  await Promise.resolve();
  expect(container.registration.updates).toBe(3);

  // Explicit check() reports up_to_date or check_failed
  await handle.controller.check();
  expect(updateState.get()).toBe("up_to_date");

  container.registration.failNextUpdate = true;
  await handle.controller.check();
  expect(updateState.get()).toBe("check_failed");

  handle.dispose();
});

test("createOfflineWarm waits for idle + visible, pauses on saveData/2g, and warmNow overrides", async () => {
  expect([
    isConstrainedConnection({ saveData: true }),
    isConstrainedConnection({ effectiveType: "2g" }),
    isConstrainedConnection({ effectiveType: "slow-2g" }),
    isConstrainedConnection({ effectiveType: "4g", saveData: false }),
    isConstrainedConnection(null),
  ]).toEqual([true, true, true, false, false]);

  const container = new FakeContainer(new FakeWorker("activated"));
  const active = new FakeWorker("activated");
  container.registration.active = active;
  const clock = createClock(10_000);
  let lastKey: number | null = 9_500;
  const frames: (() => void)[] = [];
  const win = new FakeTarget();
  const doc = Object.assign(new FakeTarget(), {
    readyState: "complete" as DocumentReadyState,
    visibilityState: "visible" as DocumentVisibilityState,
  });

  const warm = createOfflineWarm({
    container: container as unknown as ServiceWorkerContainer,
    now: clock.now,
    schedule: clock.schedule,
    frame: (fn) => {
      frames.push(fn);
      return () => {};
    },
    lastKeyAt: () => lastKey,
    connection: () => ({ saveData: false, effectiveType: "4g" }),
    win: win as unknown as Window,
    doc: doc as unknown as Document,
  });

  // Run first frame; still typing within 2s so not warmed yet
  frames.shift()?.();
  await Promise.resolve();
  await Promise.resolve();
  expect(active.posted).toEqual([]);

  // Advance past 2s typing idle
  clock.advance(2_000);
  await Promise.resolve();
  expect(active.posted).toEqual([{ type: "WARM_OFFLINE_TOOLS" }]);

  // Mirror SW readiness message
  container.dispatch("message", {
    data: {
      type: "OFFLINE_READINESS_STATE",
      status: "ready",
      cached: 3,
      total: 3,
    },
  });
  expect(warm.readiness.get()).toEqual({
    status: "ready",
    cached: 3,
    total: 3,
  });
  warm.dispose();

  // Constrained connection pauses auto-warm until warmNow() is called
  const active2 = new FakeWorker("activated");
  const container2 = new FakeContainer(active2);
  container2.registration.active = active2;
  const frames2: (() => void)[] = [];
  const paused = createOfflineWarm({
    container: container2 as unknown as ServiceWorkerContainer,
    now: clock.now,
    schedule: clock.schedule,
    frame: (fn) => {
      frames2.push(fn);
      return () => {};
    },
    lastKeyAt: () => null,
    connection: () => ({ saveData: true, effectiveType: "4g" }),
    win: win as unknown as Window,
    doc: doc as unknown as Document,
  });
  frames2.shift()?.();
  await Promise.resolve();
  await Promise.resolve();
  expect(paused.readiness.get().status).toBe("paused_save_data");
  expect(active2.posted).toEqual([{ type: "OFFLINE_READINESS" }]);

  paused.readiness.warmNow();
  await Promise.resolve();
  expect(active2.posted).toEqual([
    { type: "OFFLINE_READINESS" },
    { type: "WARM_OFFLINE_TOOLS" },
  ]);
  paused.dispose();
});

test("offlineWarm tracks install phases, stays quiet on returning ready visits, reports online_only without SW, and resumes on online", async () => {
  const clock = createClock(50_000);
  const noSw = createOfflineWarm({
    container: null,
    now: clock.now,
    schedule: clock.schedule,
    frame: (fn) => {
      fn();
      return () => {};
    },
    lastKeyAt: () => null,
  });
  expect(noSw.readiness.get()).toEqual({
    status: "online_only",
    cached: 0,
    total: 0,
  });
  expect(noSw.readiness.wasActiveInSession?.()).toBe(false);
  noSw.dispose();

  // Returning visit: controller already active and SW replies ready directly -> wasActiveInSession stays false
  const returningContainer = new FakeContainer(new FakeWorker("activated"));
  const returningWarm = createOfflineWarm({
    container: returningContainer as unknown as ServiceWorkerContainer,
    now: clock.now,
    schedule: clock.schedule,
    frame: () => () => {},
    lastKeyAt: () => null,
    win: new FakeTarget() as unknown as Window,
    doc: Object.assign(new FakeTarget(), {
      readyState: "complete" as DocumentReadyState,
      visibilityState: "visible" as DocumentVisibilityState,
    }) as unknown as Document,
  });
  returningContainer.dispatch("message", {
    data: {
      type: "OFFLINE_READINESS_STATE",
      status: "ready",
      cached: 5,
      total: 5,
    },
  });
  expect(returningWarm.readiness.get().status).toBe("ready");
  expect(returningWarm.readiness.wasActiveInSession?.()).toBe(false);
  returningWarm.dispose();

  // First install + mid-warm drop + online resume
  const firstContainer = new FakeContainer(null);
  const activeWorker = new FakeWorker("activated");
  firstContainer.registration.active = activeWorker;
  const win = new FakeTarget();
  const doc = Object.assign(new FakeTarget(), {
    readyState: "complete" as DocumentReadyState,
    visibilityState: "visible" as DocumentVisibilityState,
  });
  const firstWarm = createOfflineWarm({
    container: firstContainer as unknown as ServiceWorkerContainer,
    now: clock.now,
    schedule: clock.schedule,
    frame: () => () => {},
    lastKeyAt: () => null,
    win: win as unknown as Window,
    doc: doc as unknown as Document,
  });
  const updateState = createValue<UpdateState | null>(null);
  const installingWorker = new FakeWorker("installing");
  firstContainer.registration.installing = installingWorker;
  const lifecycle = startSwLifecycle({
    container: firstContainer as unknown as ServiceWorkerContainer,
    updateState,
    now: clock.now,
    schedule: clock.schedule,
    online: () => true,
    lastKeyAt: () => null,
    onInstallPhase: firstWarm.notifyInstallPhase,
    win: win as unknown as Window,
    doc: doc as unknown as Document,
    createChannel: createChannelBus(),
  });
  await lifecycle.ready;
  expect(firstWarm.readiness.get().status).toBe("installing");
  expect(firstWarm.readiness.wasActiveInSession?.()).toBe(true);

  // Mid-warm drop to shell_only resumes when browser fires online
  firstContainer.dispatch("message", {
    data: {
      type: "OFFLINE_READINESS_STATE",
      status: "warming",
      cached: 2,
      total: 5,
    },
  });
  firstContainer.dispatch("message", {
    data: {
      type: "OFFLINE_READINESS_STATE",
      status: "shell_only",
      cached: 2,
      total: 5,
    },
  });
  activeWorker.posted.length = 0;
  win.dispatch("online");
  await Promise.resolve();
  expect(activeWorker.posted).toEqual([{ type: "WARM_OFFLINE_TOOLS" }]);

  lifecycle.dispose();
  firstWarm.dispose();
});

test("explicit apply() reloads even if initial controllerchange was missed or WebKit activates without controllerchange", async () => {
  // Case 1: initial controller was null and never dispatched controllerchange before apply()
  const containerA = new FakeContainer(null);
  const updateStateA = createValue<UpdateState | null>(null);
  const clockA = createClock(100_000);
  let reloadsA = 0;
  const handleA = startSwLifecycle({
    container: containerA as unknown as ServiceWorkerContainer,
    updateState: updateStateA,
    now: clockA.now,
    schedule: clockA.schedule,
    online: () => true,
    lastKeyAt: () => null,
    reload: () => {
      reloadsA += 1;
    },
    win: new FakeTarget() as unknown as Window,
    doc: Object.assign(new FakeTarget(), {
      visibilityState: "visible" as DocumentVisibilityState,
    }) as unknown as Document,
    createChannel: createChannelBus(),
  });
  await handleA.ready;
  const waitingA = new FakeWorker("installed");
  containerA.registration.waiting = waitingA;
  await handleA.controller.apply();
  containerA.dispatch("controllerchange");
  expect(reloadsA).toBe(1);
  handleA.dispose();

  // Case 2: waiting worker reaches activated state without firing controllerchange (WebKit quirk)
  const containerB = new FakeContainer(new FakeWorker("activated"));
  const updateStateB = createValue<UpdateState | null>(null);
  const clockB = createClock(100_000);
  let reloadsB = 0;
  const handleB = startSwLifecycle({
    container: containerB as unknown as ServiceWorkerContainer,
    updateState: updateStateB,
    now: clockB.now,
    schedule: clockB.schedule,
    online: () => true,
    lastKeyAt: () => null,
    reload: () => {
      reloadsB += 1;
    },
    win: new FakeTarget() as unknown as Window,
    doc: Object.assign(new FakeTarget(), {
      visibilityState: "visible" as DocumentVisibilityState,
    }) as unknown as Document,
    createChannel: createChannelBus(),
  });
  await handleB.ready;
  const waitingB = new FakeWorker("installed");
  containerB.registration.waiting = waitingB;
  await handleB.controller.apply();
  waitingB.state = "activated";
  waitingB.dispatch("statechange");
  // Subsequent controllerchange must not reload a second time
  containerB.dispatch("controllerchange");
  expect(reloadsB).toBe(1);
  handleB.dispose();
});

test("watchInstalling handles an already-installed worker and apply() reloads via fallback if WebKit drops waiting silently", async () => {
  const container = new FakeContainer(new FakeWorker("activated"));
  const alreadyInstalled = new FakeWorker("installed");
  container.registration.installing = alreadyInstalled;
  const updateState = createValue<UpdateState | null>(null);
  const clock = createClock(100_000);
  let reloads = 0;
  const handle = startSwLifecycle({
    container: container as unknown as ServiceWorkerContainer,
    updateState,
    now: clock.now,
    schedule: clock.schedule,
    online: () => true,
    lastKeyAt: () => null,
    reload: () => {
      reloads += 1;
    },
    win: new FakeTarget() as unknown as Window,
    doc: Object.assign(new FakeTarget(), {
      visibilityState: "visible" as DocumentVisibilityState,
    }) as unknown as Document,
    createChannel: createChannelBus(),
  });
  await handle.ready;
  expect(updateState.get()).toBe("ready");

  const waiting = new FakeWorker("installed");
  container.registration.waiting = waiting;
  await handle.controller.apply();
  // WebKit GTK can promote waiting without dispatching controllerchange or statechange
  container.registration.waiting = null;
  clock.advance(1_500);
  expect(reloads).toBe(1);
  container.dispatch("controllerchange");
  expect(reloads).toBe(1);
  handle.dispose();
});

test("first install never reports an update ready even when waiting is transiently populated or clientsClaim races statechange", async () => {
  // Case 1: reg.waiting is transiently present before reg.active exists on a brand-new context
  const containerA = new FakeContainer(null);
  containerA.registration.waiting = new FakeWorker("installed");
  const updateStateA = createValue<UpdateState | null>(null);
  const clockA = createClock(100_000);
  const handleA = startSwLifecycle({
    container: containerA as unknown as ServiceWorkerContainer,
    updateState: updateStateA,
    now: clockA.now,
    schedule: clockA.schedule,
    online: () => true,
    lastKeyAt: () => null,
    win: new FakeTarget() as unknown as Window,
    doc: Object.assign(new FakeTarget(), {
      visibilityState: "visible" as DocumentVisibilityState,
    }) as unknown as Document,
    createChannel: createChannelBus(),
  });
  await handleA.ready;
  expect(updateStateA.get()).toBeNull();
  expect(handleA.controller.isReady()).toBe(false);
  await handleA.controller.check();
  expect(updateStateA.get()).toBe("up_to_date");
  expect(handleA.controller.isReady()).toBe(false);
  handleA.dispose();

  // Case 2: initial installing worker triggers statechange("installed") after controller is already populated
  const containerB = new FakeContainer(null);
  const initialWorker = new FakeWorker("installing");
  containerB.registration.installing = initialWorker;
  const updateStateB = createValue<UpdateState | null>(null);
  const clockB = createClock(100_000);
  const handleB = startSwLifecycle({
    container: containerB as unknown as ServiceWorkerContainer,
    updateState: updateStateB,
    now: clockB.now,
    schedule: clockB.schedule,
    online: () => true,
    lastKeyAt: () => null,
    win: new FakeTarget() as unknown as Window,
    doc: Object.assign(new FakeTarget(), {
      visibilityState: "visible" as DocumentVisibilityState,
    }) as unknown as Document,
    createChannel: createChannelBus(),
  });
  await handleB.ready;
  containerB.controller = initialWorker;
  initialWorker.state = "installed";
  initialWorker.dispatch("statechange");
  expect(updateStateB.get()).toBeNull();
  // Once the initial worker claims the page, a subsequent real update DOES mark ready
  containerB.registration.active = initialWorker;
  containerB.dispatch("controllerchange");
  const nextWorker = new FakeWorker("installing");
  containerB.registration.installing = nextWorker;
  containerB.registration.dispatch("updatefound");
  nextWorker.state = "installed";
  nextWorker.dispatch("statechange");
  expect(updateStateB.get()).toBe("ready");
  handleB.dispose();
});

test("hard refresh (controller === null with existing reg.active) still surfaces update toast and deduplicates worker listeners", async () => {
  const container = new FakeContainer(null);
  container.registration.active = new FakeWorker("activated");
  const installing = new FakeWorker("installing");
  container.registration.installing = installing;
  const updateState = createValue<UpdateState | null>(null);
  const phases: string[] = [];
  const clock = createClock(100_000);

  const handle = startSwLifecycle({
    container: container as unknown as ServiceWorkerContainer,
    updateState,
    now: clock.now,
    schedule: clock.schedule,
    online: () => true,
    lastKeyAt: () => null,
    onInstallPhase: (phase) => phases.push(phase),
    win: new FakeTarget() as unknown as Window,
    doc: Object.assign(new FakeTarget(), {
      visibilityState: "visible" as DocumentVisibilityState,
    }) as unknown as Document,
    createChannel: createChannelBus(),
  });
  await handle.ready;

  // Duplicate updatefound and manual check while the same installing worker is active must attach only one listener
  container.registration.dispatch("updatefound");
  await handle.controller.check();
  expect(installing.listenerCount("statechange")).toBe(1);
  expect(phases).toEqual(["installing"]);

  // Finishing install marks update ready even though hard refresh had controller === null
  installing.state = "installed";
  installing.dispatch("statechange");
  expect(updateState.get()).toBe("ready");

  // Calling apply() twice on the same waiting worker attaches statechange once and posts SKIP_WAITING once
  container.registration.installing = null;
  container.registration.waiting = installing;
  await handle.controller.apply();
  await handle.controller.apply();
  expect(installing.posted).toEqual([{ type: "SKIP_WAITING" }]);
  expect(installing.listenerCount("statechange")).toBe(2);

  handle.dispose();
  expect(installing.listenerCount("statechange")).toBe(0);
});
