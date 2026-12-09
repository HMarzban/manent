// The person's sync and what it opens: their private index, the Library read from index documents, and their documents.
import type { KeyValueMap } from "@manent/settings";
import type { DocHandle, DocStatus, SyncClient } from "@manent/sync-client";
import { EMPTY_UI_CATALOG, createValue, resolveWordDomain } from "@manent/ui";
import type { MessageQueue, Subscribable, UiLocaleCatalog } from "@manent/ui";
import type { ConnectionControl } from "../demo/connection-transport.ts";
import { watchHandoffRefusals } from "../desktop/handoff-message.ts";
import { openIndexes } from "./person-indexes.ts";
import type { Indexes, PersonOptions } from "./person-indexes.ts";
import type { DocumentSource } from "./ports.ts";
import type { PersonSync } from "./sync/create-sync.ts";
import { createDeviceMemory } from "./sync/device-memory.ts";
import { createSyncDocumentSource } from "./sync/document-source.ts";
import {
  createLaterLibrary,
  createLaterMap,
  createLaterReview,
} from "./sync/later-index.ts";
import type { LaterMap, PersonReview } from "./sync/later-index.ts";
import type { SyncLibrary } from "./sync/library-index.ts";

/** The person's sync once it has started, with what lets them trust this device; `askPersistence` asks once a session. */
interface Started {
  sync: PersonSync;
  trust: typeof import("./sync/device-trust.ts");
  askPersistence: () => void;
}

/** What the services keep of the person's sync. */
export interface PersonDocuments {
  client: Promise<SyncClient>;
  /** Rejects when the sync cannot start. */
  connection: Promise<ConnectionControl>;
  /** The person's sync says it can reach the network; the browser's word until the sync has started. */
  network: Subscribable<boolean>;
  documents: DocumentSource;
  library: SyncLibrary;
  review: PersonReview;
  /** The private index's maps, holding what is written until it opens. */
  maps: {
    prefs: KeyValueMap;
    keys: KeyValueMap;
    flags: KeyValueMap;
    tour: KeyValueMap;
  };
  /** Settles once the private index has opened and its maps are attached, or the sync could not start. */
  ready: Promise<void>;
  /** True once the person's private index has zero changes waiting and is synced with the server. */
  privateIndexSynced: Subscribable<boolean>;
  /**
   * The page is going: what the maps hold for a private index that has not opened is kept for its next open to carry
   * over, the open marker is removed, and each open document with own changes waiting and no connection saves a
   * version of the session's end.
   */
  leave(): void;
  dispose(): void;
}

/**
 * What an open document keeps current in this tab: its `editedAt`, the open marker, its entry of what this device
 * holds, and the persistence request at the person's first own change; `handles` holds it while it is open.
 */
function openedHook(hook: {
  library: SyncLibrary;
  indexes: Promise<Indexes | null>;
  started: () => Started | null;
  handles: Subscribable<readonly DocHandle[]> & {
    set(handles: readonly DocHandle[]): void;
  };
  deviceId: string;
  messages: MessageQueue;
  now: () => number;
  uiCatalog: () => UiLocaleCatalog | undefined;
}): (docId: string, handle: DocHandle) => () => void {
  const { handles, deviceId, now, uiCatalog } = hook;
  return (docId, handle) => {
    handles.set([...handles.get(), handle]);
    const started = hook.started();
    const mark = started?.trust.markOpen(started.sync, {
      docId,
      messages: hook.messages,
      uiCatalog,
    });
    const stops = [
      hook.library.follow(docId, handle),
      ...(mark === undefined ? [] : [mark]),
      () => handles.set(handles.get().filter((each) => each !== handle)),
    ];
    let stopped = false;
    void hook.indexes.then((opened) => {
      // the indexes open only over a started sync
      const current = hook.started();
      if (stopped || opened === null || current === null) return;
      stops.push(
        opened.keepOnDevice({
          privateIndex: opened.privateIndex,
          title: opened.library.documentTitle(docId),
          docId,
          handle,
          deviceId,
          now,
        }),
        opened.onOwnChange(handle, current.askPersistence),
      );
    });
    return () => {
      stopped = true;
      for (const stop of stops) stop();
    };
  };
}

/** `source`, writing Continue as a document is asked for, even when it is left before its handle has opened. */
function continuedSource(
  source: DocumentSource,
  library: SyncLibrary,
): DocumentSource {
  const marked = new Map<string, () => void>();
  return {
    open(docId) {
      if (!marked.has(docId)) marked.set(docId, library.markOpened(docId));
      return source.open(docId);
    },
    close(docId) {
      marked.get(docId)?.();
      marked.delete(docId);
      source.close(docId);
    },
  };
}

/**
 * The documents the person opens over `sync`, each in `handles` while it is open; `stopRefusals` stops telling of the
 * handoffs the desktop app's node refuses.
 */
function openDocuments(
  options: PersonOptions,
  parts: {
    sync: Promise<PersonSync>;
    started: () => Started | null;
    indexes: Promise<Indexes | null>;
    library: SyncLibrary;
    review: PersonReview;
    deviceId: string;
    messages: MessageQueue;
  },
): {
  documents: DocumentSource;
  handles: Subscribable<readonly DocHandle[]>;
  stopRefusals: () => void;
} {
  const { sync, library, messages } = parts;
  const handles = createValue<readonly DocHandle[]>([]);
  const uiCatalog = (): UiLocaleCatalog =>
    options.i18n?.uiCatalog.get() ?? EMPTY_UI_CATALOG;
  const titles = (docId: string): string =>
    library.documentTitle(docId).get() ??
    resolveWordDomain(uiCatalog(), "library").untitledScript;
  // only the desktop app's node sends an upstream status: on the web this says nothing
  const stopRefusals = watchHandoffRefusals({
    handles: handles.get,
    handlesChanged: handles.subscribe,
    title: titles,
    queue: messages,
    readWords: () => resolveWordDomain(uiCatalog(), "desktop"),
  });
  const source = createSyncDocumentSource({
    sync,
    signedIn: options.person.token !== null,
    shell: options.where.shell,
    review: parts.review,
    titles,
    messages,
    now: options.now,
    schedule: options.schedule,
    removedInfo: async (docId) =>
      (await sync).throughConnection(() => options.api.removedDoc(docId)),
    opened: openedHook({ ...parts, handles, now: options.now, uiCatalog }),
    formatters: () => options.i18n?.store.getSnapshot().formatters,
    uiCatalog,
  });
  return { documents: continuedSource(source, library), handles, stopRefusals };
}

/** The private index's maps, each holding what is written until the index opens; `ready` settles once they are attached. */
function laterMaps(indexes: Promise<Indexes | null>): {
  maps: { prefs: LaterMap; keys: LaterMap; flags: LaterMap; tour: LaterMap };
  ready: Promise<void>;
} {
  const maps = {
    prefs: createLaterMap(),
    keys: createLaterMap(),
    flags: createLaterMap(),
    tour: createLaterMap(),
  };
  const ready = indexes.then((opened) => {
    if (opened === null) return;
    maps.prefs.attach(opened.privateIndex.prefs);
    maps.keys.attach(opened.privateIndex.keys);
    maps.flags.attach(opened.privateIndex.flags);
    maps.tour.attach(opened.privateIndex.tour);
  });
  return { maps, ready };
}

const BOOT_SEED_TIMEOUT_MS = 2_500;

const withBootSeedTimeout = (options: PersonOptions): PersonOptions => ({
  ...options,
  api: {
    ...options.api,
    demo: (req) =>
      options.api.demo({ timeoutMs: req?.timeoutMs ?? BOOT_SEED_TIMEOUT_MS }),
  },
});

/** The person's sync, started once the demo's seed has been followed, and their indexes opened over it. */
function startPersonSync(
  options: PersonOptions,
  deviceId: string,
  messages: MessageQueue,
): {
  sync: Promise<PersonSync>;
  /** Null until the sync has started. */
  started: () => Started | null;
  network: Subscribable<boolean>;
  client: Promise<SyncClient>;
  connection: Promise<ConnectionControl>;
  /** Null when the sync or the indexes could not start. */
  indexes: Promise<Indexes | null>;
} {
  const trust = import("./sync/device-trust.ts").then((module) => ({
    trust: module,
    askPersistence: module.askPersistenceOnce(options.where),
  }));
  const seedOptions = withBootSeedTimeout(options);
  // On a clean browser (no remembered seed), start sync immediately in parallel with followSeed.
  // When a seed is remembered, wait for followSeed first so stale demo edits can never push to a reset server.
  const rememberedSeed = createDeviceMemory({
    local: options.storage,
    session: null,
  }).seed();
  let sync: Promise<PersonSync>;
  if (rememberedSeed === null) {
    sync = options.startSync(options.person, deviceId);
    void trust.then((t) =>
      t.trust.followSeed(seedOptions, async () => {
        // sync never started: nothing to dispose before clearing
        await sync.then(
          (s) => s.dispose(),
          () => {},
        );
      }),
    );
  } else {
    sync = trust
      .then((t) => t.trust.followSeed(seedOptions))
      .then(() => options.startSync(options.person, deviceId));
  }
  let started: Started | null = null;
  const network = createValue(options.online());
  const client = Promise.all([sync, trust]).then(([s, t]) => {
    started = { sync: s, ...t };
    network.set(s.network.get());
    s.network.subscribe((online) => network.set(online));
    return s.client;
  });
  void client.catch(() => {
    // each document's status says that the sync cannot start
  });
  const connection = sync.then((s) => s.connection);
  void connection.catch(() => {
    // the demo bar draws no Connection for a sync that cannot start
  });
  const indexes = sync
    .then(async (s) => {
      const [opened, t] = await Promise.all([
        openIndexes(s, options, messages),
        trust,
      ]);
      return t.trust.tellCleared(s, opened, {
        deviceId,
        messages,
        uiCatalog: () => options.i18n?.uiCatalog.get(),
      });
    })
    .catch(() => {
      // the maps hold what is written for this session, and the Library stays empty
      return null;
    });
  return {
    sync,
    started: () => started,
    network,
    client,
    connection,
    indexes,
  };
}

/**
 * The person's sync, started here on `deviceId`; their preference maps, held until the private index opens; the
 * documents it opens; and the Library. `dispose` disposes the sync.
 */
export function createPersonDocuments(
  options: PersonOptions,
  deviceId: string,
  messages: MessageQueue,
): PersonDocuments {
  const { sync, started, network, client, connection, indexes } =
    startPersonSync(options, deviceId, messages);
  const { maps, ready } = laterMaps(indexes);
  const privateIndexSynced = createValue(false);
  const updatePrivateSynced = (current: DocStatus): void =>
    privateIndexSynced.set(current.synced && current.waiting === 0);
  let stopPrivateStatus: (() => void) | null = null;
  let stopAssetDrain: (() => void) | null = null;
  let disposed = false;
  if (options.person.token !== null) {
    void sync.then(
      (s) => {
        if (disposed) return;
        void import("../editor-host/asset-pool.ts").then((pool) => {
          if (disposed) return;
          stopAssetDrain = pool.startPendingAssetDrain({
            userId: options.person.userId,
            messages,
            network: s.network,
          });
        });
      },
      () => {},
    );
  }
  void indexes.then((opened) => {
    if (disposed || opened === null) return;
    const { status } = opened.privateIndex.handle;
    updatePrivateSynced(status.get());
    stopPrivateStatus = status.subscribe(updatePrivateSynced);
  });
  const library = createLaterLibrary({
    library: indexes.then((opened) => opened?.library ?? null),
    newId: options.randomId,
  });
  const review = createLaterReview({
    store: indexes.then((opened) => opened?.review ?? null),
  });
  const { documents, handles, stopRefusals } = openDocuments(options, {
    sync,
    started,
    indexes,
    library,
    review,
    deviceId,
    messages,
  });
  return {
    client,
    connection,
    network,
    documents,
    library,
    review,
    maps,
    ready,
    privateIndexSynced,
    leave() {
      const going = started();
      if (going !== null) {
        going.trust.leavePage(going.sync, maps, handles.get());
        return;
      }
      // keep held preference/key writes even when pagehide arrives before trust/sync finishes starting
      createDeviceMemory({
        local: options.storage,
        session: null,
      }).keepLegacyMaps(options.person.userId, {
        prefs: maps.prefs.held(),
        keys: maps.keys.held(),
      });
    },
    dispose() {
      disposed = true;
      stopPrivateStatus?.();
      stopAssetDrain?.();
      stopRefusals();
      // a sync replaced at sign-in, or left for another person, ended without a crash
      const going = started();
      if (going !== null) going.trust.unmarkOpen(going.sync);
      review.dispose();
      void indexes.then((opened) => opened?.stopAsking());
      void sync.then(
        (s) => s.dispose(),
        // a sync that never started holds nothing to dispose
        () => {},
      );
    },
  };
}
