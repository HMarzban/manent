// Each open of a document its own handle over the client's one, closed once every open of it is closed.
import type {
  DocHandle,
  LinkFacts,
  Subscribable,
  SyncClient,
  SyncClientOptions,
} from "@manent/sync-client";
import type { ControlKind } from "@manent/sync-protocol";
import { both } from "./sync-hooks.ts";
import type { Overlay } from "./sync-hooks.ts";

export type ControlListener = (
  docId: string,
  kind: ControlKind,
  data: Uint8Array,
) => void;

/** One open of a document: the client's handle, with its own `close`. */
function handleView(
  handle: DocHandle,
  overlay: Overlay,
  close: () => Promise<void>,
): DocHandle {
  return {
    docId: handle.docId,
    doc: () => handle.doc(),
    status: overlay.status(handle.docId, handle.status),
    recovered: handle.recovered,
    settings: handle.settings,
    writeSchema: handle.writeSchema,
    readOnly: handle.readOnly,
    upstream: handle.upstream,
    viewers: handle.viewers,
    on: (listener) =>
      both(handle.on(listener), overlay.on(handle.docId, listener)),
    setSetting: (key, value) => handle.setSetting(key, value),
    holdRemote: () => handle.holdRemote(),
    releaseRemote: () => handle.releaseRemote(),
    sendAwareness: (update) => handle.sendAwareness(update),
    onAwareness: (listener) => handle.onAwareness(listener),
    saveVersion: (label) => handle.saveVersion(label),
    nameVersion: (name) => handle.nameVersion(name),
    restoreLocally: (target, scope) => handle.restoreLocally(target, scope),
    deviceVersions: () => handle.deviceVersions(),
    lastServerSeq: () => handle.lastServerSeq(),
    adoptClientIds: (ids) => handle.adoptClientIds(ids),
    reserveClientId: () => handle.reserveClientId(),
    close,
  };
}

/**
 * Resolves once local store writes started on `handle` have settled (or the store refused them), once the shared entry
 * begins closing, or if this tab no longer leads. Only used for server-backed clients, where `status.saved` tracks
 * local store durability directly.
 */
function whenLocallySaved(
  handle: DocHandle,
  link: Subscribable<LinkFacts>,
  released: Set<() => void>,
  isReleased: () => boolean,
): Promise<void> {
  const ready = (): boolean => {
    const status = handle.status.get();
    return (
      isReleased() ||
      status.saved ||
      status.side.includes("not_saved") ||
      !link.get().leader
    );
  };
  if (ready()) return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    const finish = (): void => {
      if (done) return;
      done = true;
      released.delete(finish);
      stopStatus();
      stopLink();
      resolve();
    };
    const check = (): void => {
      if (ready()) finish();
    };
    released.add(finish);
    const stopStatus = handle.status.subscribe(check);
    const stopLink = link.subscribe(check);
    check();
  });
}

/**
 * The client, with each open of a document its own handle: the client's handle closes once every one of them is
 * closed, so the page, the editor and the drain each close only their own. A non-final close still waits for local
 * store writes to settle so immediate page navigation cannot abort an in-flight IndexedDB transaction. While it is
 * open, its CONTROL frames go to `controls`.
 */
export function shareHandles(
  client: SyncClient,
  overlay: Overlay,
  link: Subscribable<LinkFacts>,
  controls: ReadonlySet<ControlListener>,
  via: SyncClientOptions["via"] = "server",
): SyncClient {
  const held = new Map<
    string,
    {
      opens: number;
      handle: Promise<DocHandle>;
      stop: (() => void) | null;
      released: Set<() => void>;
    }
  >();
  const closing = new Map<string, Promise<void>>();
  const hold = async (
    docId: string,
    open: () => Promise<DocHandle>,
  ): Promise<DocHandle> => {
    await closing.get(docId);
    const entry = held.get(docId) ?? {
      opens: 0,
      handle: open(),
      stop: null,
      released: new Set(),
    };
    held.set(docId, entry);
    entry.opens += 1;
    // an open that failed is asked of the client again next time
    const forget = () => held.get(docId) === entry && held.delete(docId);
    void entry.handle.catch(forget);
    const handle = await entry.handle;
    entry.stop ??= handle.on((event) => {
      if (event.type !== "control") return;
      for (const listener of controls) listener(docId, event.kind, event.data);
    });
    let closed = false;
    return handleView(handle, overlay, async () => {
      if (closed) return;
      closed = true;
      entry.opens -= 1;
      if (entry.opens > 0 && held.get(docId) === entry) {
        if (via !== "local_node")
          await whenLocallySaved(
            handle,
            client.link,
            entry.released,
            () => held.get(docId) !== entry,
          );
        await closing.get(docId);
        return;
      }
      if (held.get(docId) !== entry) {
        await closing.get(docId);
        return;
      }
      held.delete(docId);
      entry.stop?.();
      for (const notify of entry.released) notify();
      entry.released.clear();
      const done = handle.close();
      closing.set(docId, done);
      await done;
      if (closing.get(docId) === done) closing.delete(docId);
    });
  };
  return {
    link,
    open: (docId, options) => hold(docId, () => client.open(docId, options)),
    async create(request) {
      const handle = await client.create(request);
      return hold(handle.docId, async () => handle);
    },
    documents: () => client.documents(),
    setOnline: (wanted) => client.setOnline(wanted),
    retryNow: () => client.retryNow(),
    view: (docId) => client.view(docId),
    prompter: (rundownId) => client.prompter(rundownId),
    privateCopy: (docId) => client.privateCopy(docId),
    driver: (docId) => client.driver(docId),
    close: () => {
      for (const entry of held.values()) {
        entry.stop?.();
        for (const notify of entry.released) notify();
        entry.released.clear();
      }
      held.clear();
      return client.close();
    },
  };
}
