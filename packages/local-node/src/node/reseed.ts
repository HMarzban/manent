// Serialised demo reseed handling and upstream session recovery: removes rooms, closes upstream clients, wipes storage, clears stale tokens and refreshes search.
import { ConnectError } from "@manent/sync-client";
import type { SyncService } from "@manent/server-core";
import type { Storage } from "@manent/storage";
import type { NodeRecords, Person } from "../records/ports.ts";
import { privateSource } from "../records/seed.ts";
import type { RelayBridge } from "../relay/bridge.ts";
import type { CloudApi, UpstreamFactory } from "./ports.ts";

export interface ReseedCloudSessions {
  chosen(person: Person): void;
  reauthenticate(userId: string): Promise<string | null>;
  invalidate(): void;
}

export interface ReseedController {
  readonly active: boolean;
  readonly protected: boolean;
  beforeSend(placing?: boolean): Promise<void>;
  wait(): Promise<void>;
  run(seedId: string): Promise<void>;
  check(): Promise<void>;
  reauthenticate(userId: string): Promise<string | null>;
}

/** Wraps `upstream` to notify `onConnected` on each online transition, report reachability, and re-authenticate on `sign_in`. */
export function watchUpstream(options: {
  upstream: UpstreamFactory;
  records: Pick<NodeRecords, "person">;
  reauthenticate: (userId: string) => Promise<string | null>;
  onConnected: (userId: string) => void;
  beforeSend?: () => Promise<void>;
  onReachability?: (reachable: boolean) => void;
}): UpstreamFactory {
  return {
    create(userId, token) {
      const client = options.upstream.create(userId, token, options.beforeSend);
      let online = false;
      let tried = false;
      let needsSignIn = false;
      client.link.subscribe((facts) => {
        const now = facts.state === "online";
        if (now) {
          options.onReachability?.(true);
          if (!online) options.onConnected(userId);
        } else if (
          facts.state === "connecting" ||
          facts.state === "authenticating"
        ) {
          tried = true;
        } else if (
          facts.state === "offline" &&
          facts.issue === "none" &&
          (online || tried)
        ) {
          tried = false;
          options.onReachability?.(false);
        }
        online = now;
        const signIn = facts.issue === "sign_in";
        if (
          signIn &&
          !needsSignIn &&
          options.records.person(userId)?.wantsCloud
        ) {
          void options.reauthenticate(userId).then((fresh) => {
            if (fresh !== null) client.retryNow();
          });
        }
        needsSignIn = signIn;
      });
      return client;
    },
    store: (userId) => options.upstream.store(userId),
  };
}

/** Deduplicates and serialises demo reseeds so concurrent subscribes and mirrors wait for an active wipe to finish. */
export function createReseed(options: {
  storage: Storage;
  records: NodeRecords;
  cloud: Pick<CloudApi, "demo">;
  relay: Pick<RelayBridge, "close">;
  service: Pick<SyncService, "removed">;
  sessions: ReseedCloudSessions;
  wipe: () => Promise<void>;
  onWiped: () => void;
  safety?: {
    hasDeviceWork(): boolean;
    hasOutbox(check: "binding" | "reset"): Promise<boolean>;
    pause(): void;
  };
}): ReseedController {
  const { storage, records, cloud, relay, service, sessions } = options;
  let inFlight: Promise<void> | null = null;
  let queuedSeed: string | null = null;
  let protectedWork = false;

  function preserve(): void {
    protectedWork = true;
    options.safety?.pause();
    sessions.invalidate();
  }

  // Earlier desktops could forget their only seed on leaving the demo.
  // Read this once at launch. A new desk can still send its first local draft.
  const earlier = records.sourceSeed() === null ? records.people() : [];
  const uncertain =
    (earlier.length > 0 && records.hasHandoff()) ||
    earlier.some(({ userId }) => records.docsOf(userId).length > 0);
  let inspected: Promise<boolean> | undefined;
  function priorAssociation(): Promise<boolean> {
    if (uncertain || !options.safety) return Promise.resolve(uncertain);
    // The directory may be missing even though a prior transfer still has an outbox.
    inspected ??= options.safety.hasOutbox("binding").catch(() => true);
    return inspected;
  }

  async function beforeSend(placing = false): Promise<void> {
    if (earlier.length && !protectedWork && (await priorAssociation()))
      preserve();
    if (protectedWork) throw new ConnectError("unreachable");
    const before = records.sourceSeed();
    if (before === null && !placing) return;
    await wait();
    const identity = await cloud.demo();
    const seedId = identity.seedId ?? identity.unseeded;
    if (inFlight !== null || protectedWork)
      throw new ConnectError("unreachable");
    if (!seedId?.trim()) {
      preserve();
      throw new ConnectError("unreachable");
    }
    if (before === null) {
      const found = records.sourceSeed();
      if (found === null) records.setSeedId(seedId);
      if (found === null || found === seedId) return;
      throw new ConnectError("unreachable");
    }
    if (seedId !== before && (privateSource(seedId) || privateSource(before))) {
      preserve();
      throw new ConnectError("unreachable");
    }
    if (seedId !== before) {
      // An empty directory can still have a pending outbox.
      if (storage.directory.homes().length === 0 && !(await needsProtection()))
        return;
      if (!records.demoDismissed() && records.sourceSeed() === before)
        await run(seedId);
      throw new ConnectError("unreachable");
    }
    if (protectedWork || records.sourceSeed() !== before || inFlight !== null)
      throw new ConnectError("unreachable");
  }

  async function needsProtection(): Promise<boolean> {
    if (!options.safety) return storage.directory.homes().length !== 0;
    try {
      return (
        (await options.safety.hasOutbox("reset")) ||
        options.safety.hasDeviceWork()
      );
    } catch {
      // Unreadable records cannot establish that the device holds only demo data.
      return true;
    }
  }

  async function perform(seedId: string): Promise<void> {
    if (protectedWork || records.demoDismissed() || records.seedId() === seedId)
      return;
    if (await needsProtection()) return preserve();
    if (records.demoDismissed()) return;
    const { directory } = storage;
    const docIds: string[] = [];
    for (const home of directory.homes())
      for (const docId of directory.documentsIn(home)) {
        docIds.push(docId);
        service.removed(docId);
      }
    await relay.close();
    if (await needsProtection()) return preserve();
    if (records.demoDismissed()) return;
    await options.wipe();
    for (const docId of docIds) records.removeDoc(docId);
    sessions.invalidate();
    records.setSeedId(seedId);
    const current = records.current();
    const person = current === null ? null : records.person(current.userId);
    if (person !== null) sessions.chosen(person);
    options.onWiped();
  }

  function run(seedId: string): Promise<void> {
    if (inFlight !== null) {
      queuedSeed = seedId;
      return inFlight;
    }
    const work = (async () => {
      let next: string | null = seedId;
      while (next !== null) {
        const target: string = next;
        queuedSeed = null;
        await perform(target);
        const queued: string | null = queuedSeed;
        next = queued !== null && queued !== target ? queued : null;
      }
    })();
    const tracked = work.finally(() => {
      if (inFlight === tracked) inFlight = null;
    });
    inFlight = tracked;
    return tracked;
  }

  async function wait(): Promise<void> {
    if (inFlight === null) return;
    await inFlight.catch(() => {
      // a reseed that could not finish cleared inFlight; callers continue with current state
    });
  }

  async function check(): Promise<void> {
    await wait();
    if (records.demoDismissed()) return;
    let identity;
    try {
      identity = await cloud.demo();
    } catch {
      // the cloud went away again: its seed is read at the next connection
      return;
    }
    if (records.demoDismissed() || protectedWork) return;
    const stored = records.sourceSeed();
    const seedId = identity.seedId ?? identity.unseeded;
    if (!seedId?.trim()) {
      if (stored !== null) preserve();
      return;
    }
    if (seedId === stored) return;
    if (
      (earlier.length > 0 && (await priorAssociation())) ||
      (stored !== null && (privateSource(stored) || privateSource(seedId)))
    )
      return preserve();
    if (
      privateSource(seedId) ||
      protectedWork ||
      records.demoDismissed() ||
      records.sourceSeed() !== stored
    )
      return;
    if (stored === null) return records.setSeedId(seedId);
    await run(seedId);
  }

  return {
    beforeSend,
    get protected() {
      return protectedWork;
    },
    get active() {
      return inFlight !== null;
    },
    wait,
    run,
    check,
    async reauthenticate(userId) {
      await check();
      return sessions.reauthenticate(userId);
    },
  };
}
