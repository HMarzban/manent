// A burst of room loads may defer an on-air status change. A retry is a
// fresh read of the current row and its latest send, never a further send.
import { readRundown, writePrompterState } from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import type { Storage } from "@manent/storage";
import { SYSTEM_USER_ID } from "../rebuild/rebuilder.ts";
import type { Clock, SyncService } from "../sync/ports.ts";
import {
  isRowChanged,
  readRundownSnapshot,
  readStoryHeadBlocks,
} from "./projection.ts";
import type { PrompterSender } from "./send.ts";

// One refill period for the room-load bucket.
const RETRY_MS = 1_000;
const MAX_RETRY_MS = 4_000;

export function createRowStates(options: {
  storage: Storage;
  clock: Clock;
  sync(): SyncService;
  sender(): PrompterSender;
  liveDocOf(id: string): CrdtDoc | null;
}) {
  const { storage, clock, sync, sender, liveDocOf } = options;
  const pending = new Map<
    string,
    { rows: Set<string>; at: number; cancel(): void }
  >();
  let stopped = false;
  function deferRefresh(
    id: string,
    ids: Iterable<string>,
    at: number,
    delay: number,
  ) {
    const queued = pending.get(id);
    if (queued) {
      for (const row of ids) queued.rows.add(row);
      queued.at = Math.max(queued.at, at);
      return;
    }
    // Keep one wake-up per rundown even if all rooms remain occupied
    // longer than an idle period. Re-read the latest send before writing.
    const cancel = clock.schedule(() => {
      const entry = pending.get(id);
      pending.delete(id);
      if (entry && !stopped)
        syncRowStates(
          id,
          [...entry.rows],
          entry.at,
          Math.min(MAX_RETRY_MS, delay * 2),
        );
    }, delay);
    pending.set(id, { cancel, at, rows: new Set(ids) });
  }
  function syncRowStates(
    rundownId: string,
    rowIds: readonly string[],
    activityAt = clock.now(),
    delay = RETRY_MS,
  ): void {
    void sender()
      .inChain(rundownId, async () => {
        if (stopped) return;
        const snap = readRundownSnapshot(storage, rundownId, null);
        if (snap === null) return;
        const file = storage.open(snap.home);
        const byId = new Map(snap.rundown.rows.map((row) => [row.id, row]));
        const wanted = new Map<string, "on" | "changed">();
        for (const rowId of rowIds) {
          const row = byId.get(rowId);
          if (row === undefined || row.kind !== "script" || row.docId === null)
            continue;
          if (row.prompter === null) continue;
          const headBlocks = readStoryHeadBlocks(
            storage,
            snap.home,
            row.docId,
            liveDocOf(row.docId),
          );
          if (headBlocks === null) continue;
          const nextState = isRowChanged(
            storage,
            snap.home,
            file,
            rundownId,
            row,
            headBlocks,
          )
            ? "changed"
            : "on";
          if (row.prompter.state !== nextState) wanted.set(rowId, nextState);
        }
        if (wanted.size === 0) return;
        const answer = await sync().authorityWrite(rundownId, {
          activityAt,
          userId: SYSTEM_USER_ID,
          origin: "system",
          edit(doc) {
            const liveRows = new Map(
              readRundown(doc).rows.map((row) => [row.id, row]),
            );
            for (const [rowId, nextState] of wanted) {
              const live = liveRows.get(rowId);
              const expected = byId.get(rowId);
              if (
                !expected ||
                !live?.prompter ||
                live.docId !== expected.docId ||
                live.blockId !== expected.blockId ||
                live.prompter.sentAt !== expected.prompter?.sentAt
              )
                continue;
              if (live.prompter.state === nextState) continue;
              writePrompterState(doc, rowId, {
                ...live.prompter,
                state: nextState,
              });
            }
            return { ok: true };
          },
          inTransaction() {},
        });
        if (!stopped && !answer.ok && answer.code === "busy")
          deferRefresh(rundownId, wanted.keys(), activityAt, delay);
      })
      .catch(() => {
        // the rundown was removed before the state update ran
      });
  }

  return {
    syncRowStates,
    pending: (id: string) => pending.has(id),
    stop() {
      stopped = true;
      for (const value of pending.values()) value.cancel();
      pending.clear();
    },
  };
}
