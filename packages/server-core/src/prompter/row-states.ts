// What each row says about the prompter, kept in step with its story and its link.
import { readRundown, writePrompterState } from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import type { PrompterStateJSON } from "@manent/schema";
import type { Storage } from "@manent/storage";
import { SYSTEM_USER_ID } from "../rebuild/rebuilder.ts";
import type { SyncService } from "../sync/ports.ts";
import {
  isRowChanged,
  readRundownSnapshot,
  readStoryHeadBlocks,
} from "./projection.ts";
import type { PrompterSender } from "./send.ts";
import type { PrompterFeedHub } from "./subscribe.ts";

interface RowStates {
  /** Marks each sent row of `rowIds` on the prompter, or changed since it was sent. */
  sync(rundownId: string, rowIds: readonly string[]): void;
  /** Takes the approval of each row of `rowIds` back, then publishes the feed. */
  withdraw(rundownId: string, rowIds: readonly string[]): void;
}

export function createRowStates(options: {
  storage: Storage;
  sync: () => SyncService;
  feed: PrompterFeedHub;
  sender: () => PrompterSender;
  liveDocOf(storyId: string): CrdtDoc | null;
}): RowStates {
  const { storage, sync, feed, sender, liveDocOf } = options;

  /** Rewrites the state of each listed row that still has one. */
  async function rewrite(
    rundownId: string,
    rowIds: readonly string[],
    next: (rowId: string, held: PrompterStateJSON) => PrompterStateJSON | null,
  ): Promise<void> {
    await sync().authorityWrite(rundownId, {
      userId: SYSTEM_USER_ID,
      origin: "system",
      edit(doc) {
        const rows = new Map(
          readRundown(doc).rows.map((row) => [row.id, row.prompter]),
        );
        for (const rowId of rowIds) {
          const held = rows.get(rowId) ?? null;
          if (held === null) continue;
          const state = next(rowId, held);
          if (state?.state !== held.state)
            writePrompterState(doc, rowId, state);
        }
        return { ok: true };
      },
      inTransaction() {},
    });
  }

  function inChain(rundownId: string, run: () => Promise<void>): void {
    void sender()
      .inChain(rundownId, run)
      .catch(() => {
        // the rundown was removed before the state update ran
      });
  }

  return {
    sync(rundownId, rowIds) {
      inChain(rundownId, async () => {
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
          const state = isRowChanged(
            storage,
            snap.home,
            file,
            rundownId,
            snap.rundown,
            row,
            headBlocks,
          )
            ? "changed"
            : "on";
          if (row.prompter.state !== state) wanted.set(rowId, state);
        }
        if (wanted.size === 0) return;
        await rewrite(rundownId, [...wanted.keys()], (rowId, held) => ({
          ...held,
          state: wanted.get(rowId) ?? held.state,
        }));
      });
    },
    withdraw(rundownId, rowIds) {
      inChain(rundownId, async () => {
        const rows = readRundownSnapshot(storage, rundownId, null)?.rundown
          .rows;
        const approved = rows?.some(
          (row) => row.prompter !== null && rowIds.includes(row.id),
        );
        if (approved === true) await rewrite(rundownId, rowIds, () => null);
        feed.publish(rundownId);
      });
    },
  };
}
