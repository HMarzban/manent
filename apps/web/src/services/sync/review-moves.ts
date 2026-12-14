// The hand-over of what the device filed for review: into the person's private index, and only then out of the store.
import type { DocHandle, RecoveredItem } from "@manent/sync-client";
import type { PersonSync } from "./create-sync.ts";
import type { PrivateIndex } from "./private-index.ts";
import { entryOf, readEntry } from "./review-entries.ts";

/** Settled entries are deleted this long after they were filed. */
const SETTLED_KEPT_MS = 30 * 86_400_000;

/** Resolves once the handle's pending local writes have committed to the device store. */
function savedHandle(handle: Pick<DocHandle, "status">): Promise<void> {
  return new Promise((resolve) => {
    const { status } = handle;
    if (status.get().saved) return resolve();
    const stop = status.subscribe((next) => {
      if (!next.saved) return;
      stop();
      resolve();
    });
  });
}

/** Errors of a hand-over are passed over: the store keeps its items, and the next connection or filing moves them. */
export function quietly(work: Promise<void>): void {
  void work.catch(() => {
    // what was not moved stays filed on the device
  });
}

/**
 * Moves, in the leader tab only, each item the device filed for a script into the review map, then has the store
 * forget it once that write is saved; `moved` is told each entry it writes. `moveAll` does so for every script the
 * store holds items of, after deleting the settled entries kept long enough.
 */
export function createReviewMoves(options: {
  privateIndex: PrivateIndex;
  sync: PersonSync;
  names: (
    docId: string,
    clientIds: readonly number[],
  ) => Promise<readonly string[]>;
  now: () => number;
  moved: (docId: string) => void;
}): {
  move(
    docId: string,
    handle?: Pick<DocHandle, "recovered" | "status"> | null,
  ): Promise<void>;
  moveAll(): Promise<void>;
} {
  const { privateIndex, sync } = options;
  const { review } = privateIndex;
  const inFlight = new Map<string, Promise<void>>();
  const queued = new Map<
    string,
    Pick<DocHandle, "recovered" | "status"> | null
  >();
  const dismissed = new Set<string>();

  const writersOf = async (item: RecoveredItem): Promise<string[]> => {
    if (item.otherClientIds.length === 0) return [];
    const ids = await options
      .names(item.docId, item.otherClientIds)
      .catch(() => []);
    // a change made on the person's other device was made elsewhere, by nobody else
    return [...new Set(ids)].filter((id) => id !== sync.userId);
  };

  const runMove = async (
    docId: string,
    handle?: Pick<DocHandle, "recovered" | "status"> | null,
  ): Promise<void> => {
    if (!sync.link.get().leader) return;
    // Merge persisted and in-memory handle items so a handle.recovered notification racing ahead of markApplied never misses an item.
    const byId = new Map<string, RecoveredItem>();
    for (const item of await sync.store.recovered(docId))
      byId.set(item.id, item);
    for (const item of handle?.recovered.get() ?? [])
      if (!byId.has(item.id) && !dismissed.has(item.id))
        byId.set(item.id, item);
    for (const item of byId.values()) {
      const writers =
        review.get(item.id) === null ? await writersOf(item) : null;
      // Another tab can take the lead or settle this item during the lookup.
      if (!sync.link.get().leader) return;
      if (writers !== null && review.get(item.id) === null) {
        review.set(item.id, entryOf(item, writers));
        options.moved(docId);
      }
      await savedHandle(privateIndex.handle);
      if (handle != null) await savedHandle(handle);
      if (!sync.link.get().leader) return;
      await sync.store.dismissRecovered(item.id);
      dismissed.add(item.id);
    }
  };

  const move = (
    docId: string,
    handle?: Pick<DocHandle, "recovered" | "status"> | null,
  ): Promise<void> => {
    const active = inFlight.get(docId);
    if (active !== undefined) {
      queued.set(docId, handle ?? queued.get(docId) ?? null);
      return active;
    }
    const work = (async () => {
      let current = handle ?? null;
      try {
        for (;;) {
          await runMove(docId, current);
          if (!queued.has(docId)) break;
          current = queued.get(docId) ?? null;
          queued.delete(docId);
        }
      } finally {
        inFlight.delete(docId);
      }
    })();
    inFlight.set(docId, work);
    return work;
  };

  return {
    move,
    async moveAll() {
      if (!sync.link.get().leader) return;
      const at = options.now();
      for (const [id, value] of Object.entries(review.entries())) {
        const entry = readEntry(value);
        if (entry?.settled === true && at - entry.at > SETTLED_KEPT_MS)
          review.delete(id);
      }
      for (const { docId, recovered } of await sync.client.documents())
        if (recovered > 0) await move(docId);
    },
  };
}
