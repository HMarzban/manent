// What lets the person trust this device with their work: the open marker that tells a crash, the browser asked to
// keep the data, a cleared browser told what came back, the demo's new seed followed before any store opens, and what
// is kept as the page goes.
import type { DocHandle } from "@manent/sync-client";
import { messageFor } from "@manent/ui";
import type { MessageQueue, UiLocaleCatalog } from "@manent/ui";
import { isCleanWorkspace } from "../../demo/demo-mode.ts";
import {
  followDemoSeed,
  readDemoCached,
  reloadAtHome,
} from "../../demo/use-demo.ts";
import type { Where } from "../../platform.ts";
import type { CommandsOptions } from "../person-commands.ts";
import type { PersonSync } from "./create-sync.ts";
import type { LaterMap } from "./later-index.ts";
import type { checkCleared, keepOnDevice } from "./on-device.ts";
import type { PrivateIndex } from "./private-index.ts";

/**
 * In this tab's leader, marks `docId` open from the store's next local sequence, and removes the mark when it closes.
 * A mark of the same document found already there means the page ended without leaving: the own changes stored since
 * are told as already saved.
 */
export function markOpen(
  sync: PersonSync,
  open: {
    docId: string;
    messages: MessageQueue;
    uiCatalog?: () => UiLocaleCatalog | undefined;
  },
): () => void {
  const { docId } = open;
  const { memory, userId } = sync;
  let closed = false;
  void (async () => {
    if (!sync.link.get().leader) return;
    const before = memory.openMarker(userId);
    const entries = (await sync.store.load(docId))?.entries ?? [];
    if (closed) return;
    const changed = new Set(
      entries.flatMap((entry) =>
        before?.docId === docId &&
        entry.kind === "update" &&
        entry.own &&
        entry.localSeq >= before.fromLocalSeq
          ? entry.elements
          : [],
      ),
    );
    if (changed.size > 0)
      open.messages.push(
        messageFor(
          { kind: "crash_recovered", count: changed.size },
          { words: open.uiCatalog?.() },
        ),
      );
    let last = 0;
    for (const entry of entries)
      if (entry.localSeq > last) last = entry.localSeq;
    memory.setOpenMarker(userId, { docId, fromLocalSeq: last + 1 });
  })();
  return () => {
    closed = true;
    if (memory.openMarker(userId)?.docId === docId)
      memory.setOpenMarker(userId, null);
  };
}

/** In this tab's leader, removes the open marker: the page or the person's sync ends without a crash. */
export function unmarkOpen(sync: PersonSync): void {
  if (sync.link.get().leader) sync.memory.setOpenMarker(sync.userId, null);
}

/**
 * Asks the browser to keep this origin's data, once, at the person's first own change of the session. Firefox would
 * ask the person a question, so there only Preferences asks.
 */
export function askPersistenceOnce(where: Where): () => void {
  let asked = where.browser === "Firefox";
  return () => {
    if (asked) return;
    asked = true;
    void import("@manent/client-web")
      .then(({ requestPersistence }) =>
        requestPersistence("storage" in navigator ? navigator.storage : null),
      )
      .catch(() => {
        // a browser that cannot be asked keeps the data as it decides; Preferences says which
      });
  };
}

interface ClearedIndexes {
  privateIndex: PrivateIndex;
  checkCleared: typeof checkCleared;
  keepOnDevice: typeof keepOnDevice;
}

/**
 * Once the private index has synced, tells what came back to a browser that cleared Manent's data. Returns `indexes`,
 * whose `keepOnDevice` in such a browser writes this device's entries only after that check: the check then reads those
 * earlier sessions left, and a new browser, which left none, is told nothing. A browser that kept its store has nothing
 * to be told, and writes them at once, even while the index cannot sync.
 */
export function tellCleared<T extends ClearedIndexes>(
  sync: PersonSync,
  indexes: T,
  open: {
    deviceId: string;
    messages: MessageQueue;
    uiCatalog?: () => UiLocaleCatalog | undefined;
  },
): T {
  if (sync.hadDatabase !== false) return indexes;
  const checked = (async (): Promise<void> => {
    const { handle } = indexes.privateIndex;
    if (!handle.status.get().synced)
      await new Promise<void>((resolve) => {
        const stop = handle.status.subscribe((status) => {
          if (!status.synced) return;
          stop();
          resolve();
        });
      });
    const event = await indexes.checkCleared({
      hadDatabase: sync.hadDatabase,
      privateIndex: indexes.privateIndex,
      deviceId: open.deviceId,
      documents: () => sync.client.documents(),
    });
    if (event !== null)
      open.messages.push(messageFor(event, { words: open.uiCatalog?.() }));
  })().catch(() => {
    // the server's list could not be read, so nothing can be told; this device's entries are written as before
  });
  return {
    ...indexes,
    keepOnDevice: (keep) => {
      let stop: (() => void) | null = null;
      let stopped = false;
      void checked.then(() => {
        if (!stopped) stop = indexes.keepOnDevice(keep);
      });
      return () => {
        stopped = true;
        stop?.();
      };
    },
  };
}

/** A changed demo seed clears the studio and reloads, leaving the personal desk intact. */
export async function followSeed(
  options: Pick<CommandsOptions, "api" | "storage"> &
    Partial<Pick<CommandsOptions, "where">>,
  beforeClear?: () => Promise<void>,
): Promise<void> {
  if (isCleanWorkspace()) return;
  const device = await import("./device-memory.ts");
  const stores = device.browserStores();
  const personal =
    options.where?.shell === "desktop"
      ? null
      : await import("./personal-desk.ts");
  await followDemoSeed({
    demo: async () => {
      const before = personal?.deskBinding(stores.local);
      const answer = await readDemoCached(options.api);
      if (isCleanWorkspace() || !answer?.seedId?.trim()) return null;
      if (personal && before !== undefined && before !== "") {
        const current = await personal.confirmPersonalSeed(
          stores,
          answer.seedId,
          before,
        );
        if (!current && personal.deskBinding(stores.local) !== "") return null;
      }
      return answer;
    },
    memory: device.createDeviceMemory({
      local: options.storage,
      session: null,
    }),
    clear: async () => {
      await beforeClear?.();
      const web = await import("@manent/client-web");
      if (!personal) return web.clearManentData(stores);
      await web.clearDemoData(stores, "you");
    },
    reload: () => reloadAtHome(location),
  });
}

/** What the person's documents do as the page goes, over the started sync. */
export function leavePage(
  sync: PersonSync,
  maps: { prefs: LaterMap; keys: LaterMap },
  handles: readonly DocHandle[],
): void {
  const { memory, link, userId } = sync;
  memory.keepLegacyMaps(userId, {
    prefs: maps.prefs.held(),
    keys: maps.keys.held(),
  });
  unmarkOpen(sync);
  if (link.get().state === "online") return;
  for (const handle of handles)
    if (handle.status.get().waiting > 0)
      void handle.saveVersion("session_end").catch(() => {
        // best effort: the page is going, and the changes are already saved on the device
      });
}
