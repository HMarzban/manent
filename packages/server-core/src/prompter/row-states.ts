// Re-read status on a busy retry. A withdrawal only applies to the particular
// approval that was present when the link changed.
import { readRundown, writePrompterState } from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import type { RundownJSON } from "@manent/schema";
import type { Storage } from "@manent/storage";
import { SYSTEM_USER_ID } from "../rebuild/rebuilder.ts";
import type { Clock, SyncService } from "../sync/ports.ts";
import {
  isRowChanged,
  readRundownSnapshot,
  readStoryHeadBlocks,
} from "./projection.ts";
import type { PrompterSender } from "./send.ts";
import type { PrompterFeedHub } from "./subscribe.ts";

const RETRY_MS = 1_000;
const MAX_RETRY_MS = 4_000;

interface Work {
  rows: Set<string>;
  withdraw: Map<string, number>;
  at: number;
}

export function createRowStates(options: {
  storage: Storage;
  clock: Clock;
  sync(): SyncService;
  feed: PrompterFeedHub;
  sender(): PrompterSender;
  liveDocOf(id: string): CrdtDoc | null;
}) {
  const { storage, clock, sync, sender, liveDocOf, feed } = options;
  const pending = new Map<string, Work & { cancel(): void }>();
  // Withhold a send immediately, even when a busy write leaves its old
  // marker in the document and the row is linked back before the retry.
  const withdrawn = new Map<string, Map<string, number>>();
  let stopped = false;

  function defer(id: string, work: Work, delay: number): void {
    const queued = pending.get(id);
    if (queued) {
      for (const row of work.rows) queued.rows.add(row);
      for (const [row, sentAt] of work.withdraw)
        queued.withdraw.set(row, sentAt);
      queued.at = Math.max(queued.at, work.at);
      return;
    }
    const cancel = clock.schedule(() => {
      const entry = pending.get(id);
      pending.delete(id);
      if (entry && !stopped)
        refresh(id, entry, Math.min(MAX_RETRY_MS, delay * 2));
    }, delay);
    pending.set(id, { ...work, cancel });
  }

  function refresh(id: string, work: Work, delay = RETRY_MS): void {
    void sender()
      .inChain(id, async () => {
        if (stopped) return;
        const snap = readRundownSnapshot(storage, id, null);
        if (snap === null) {
          withdrawn.delete(id);
          return;
        }
        const file = storage.open(snap.home);
        const expected = new Map(snap.rundown.rows.map((row) => [row.id, row]));
        const wanted = new Map<string, "on" | "changed" | null>();
        for (const rowId of work.rows) {
          const row = expected.get(rowId);
          if (!row?.prompter) continue;
          if (work.withdraw.get(rowId) === row.prompter.sentAt) {
            wanted.set(rowId, null);
            continue;
          }
          if (row.kind !== "script" || row.docId === null) continue;
          const blocks = readStoryHeadBlocks(
            storage,
            snap.home,
            row.docId,
            liveDocOf(row.docId),
          );
          if (blocks === null) continue;
          const state = isRowChanged(
            storage,
            snap.home,
            file,
            id,
            snap.rundown,
            row,
            blocks,
          )
            ? "changed"
            : "on";
          if (row.prompter.state !== state) wanted.set(rowId, state);
        }
        if (wanted.size > 0) {
          const answer = await sync().authorityWrite(id, {
            activityAt: work.at,
            userId: SYSTEM_USER_ID,
            origin: "system",
            edit(doc) {
              const rows = new Map(
                readRundown(doc).rows.map((row) => [row.id, row]),
              );
              for (const [rowId, state] of wanted) {
                const live = rows.get(rowId);
                const prior = expected.get(rowId);
                if (
                  !prior ||
                  !live?.prompter ||
                  live.docId !== prior.docId ||
                  live.blockId !== prior.blockId ||
                  live.prompter.sentAt !== prior.prompter?.sentAt
                )
                  continue;
                if (state !== live.prompter.state)
                  writePrompterState(
                    doc,
                    rowId,
                    state === null ? null : { ...live.prompter, state },
                  );
              }
              return { ok: true };
            },
            inTransaction() {},
          });
          if (!answer.ok) {
            if (
              !stopped &&
              (answer.code === "busy" ||
                (work.withdraw.size > 0 && answer.code === "commit_failed"))
            )
              defer(id, work, delay);
            return;
          }
        }
        const held = withdrawn.get(id);
        if (held && work.withdraw.size > 0) {
          for (const [row, time] of work.withdraw)
            if (held.get(row) === time) held.delete(row);
          if (!held.size) withdrawn.delete(id);
          if (!stopped) feed.publish(id);
        }
      })
      .catch(() => {
        // The rundown may have been removed before the update ran.
      });
  }

  return {
    sync(id: string, rowIds: readonly string[]) {
      refresh(id, {
        rows: new Set(rowIds),
        withdraw: new Map(),
        at: clock.now(),
      });
    },
    withdraw(id: string, rowIds: readonly string[], rundown: RundownJSON) {
      const rows = new Set(rowIds);
      const withdraw = new Map<string, number>();
      for (const row of rundown.rows)
        if (rows.has(row.id) && row.prompter)
          withdraw.set(row.id, row.prompter.sentAt);
      if (withdraw.size) {
        const held = withdrawn.get(id) ?? new Map<string, number>();
        for (const [row, time] of withdraw) held.set(row, time);
        withdrawn.set(id, held);
        refresh(id, { rows, withdraw, at: clock.now() });
      }
      feed.publish(id);
    },
    withdrawals: (id: string) => withdrawn.get(id),
    pending: (id: string) => pending.has(id) || withdrawn.has(id),
    stop() {
      stopped = true;
      for (const entry of pending.values()) entry.cancel();
      pending.clear();
      withdrawn.clear();
    },
  };
}
