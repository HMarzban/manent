// Automatic prompter sends: 2 s quiet debounce outside the air window and window-end flush.
import { readRundown, readRundownWrites } from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import type { BlockJSON, RundownJSON } from "@manent/schema";
import type { Storage } from "@manent/storage";
import type { AirWindows } from "../rundown/air-window.ts";
import { createStoryLinks } from "../rundown/story-links.ts";
import type { Clock, SyncService } from "../sync/ports.ts";
import type { Room } from "../sync/rooms.ts";
import {
  createRundownSnapshotCache,
  isRowChanged,
  isValidStoryInHome,
  readRundownSnapshot,
  readStoryHeadBlocks,
} from "./projection.ts";
import { createRowStates } from "./row-states.ts";
import type { PrompterSender } from "./send.ts";
import type { PrompterFeedHub } from "./subscribe.ts";
import { changesLink } from "./withdrawal.ts";

/** How long a story must stay quiet before an automatic send fires outside the air window. */
const AUTO_SEND_QUIET_MS = 2_000;

const rowKey = (rundownId: string, rowId: string): string =>
  `${rundownId}:${rowId}`;

function readChangedLinks(
  doc: CrdtDoc,
  update: Uint8Array,
  rundown: RundownJSON,
): { linked: string[]; removed: string[] } {
  let writes;
  try {
    writes = readRundownWrites(doc, update);
  } catch {
    // non-rundown or unreadable updates carry no row-link changes
    return { linked: [], removed: [] };
  }
  const byId = new Map(rundown.rows.map((row) => [row.id, row]));
  const linked: string[] = [];
  const removed: string[] = [];
  for (const rowWrite of writes.rows) {
    if (rowWrite.removed) {
      removed.push(rowWrite.rowId);
      continue;
    }
    if (!changesLink(rowWrite.keys)) continue;
    const live = byId.get(rowWrite.rowId);
    if (!live) continue;
    // The room already holds any later approval in this same commit.
    if (
      rundown.approvalRequired
        ? live.prompter?.sentByUserId === null
        : live.kind === "script" && live.docId !== null
    )
      linked.push(live.id);
  }
  return { linked, removed };
}

export interface AutoSender {
  cancelRow(rundownId: string, rowId: string): void;
  /** Sends every changed row now, unless the rundown is on air or requires approval. */
  flush(rundownId: string): void;
  onStoryCommitted(room: Room): void;
  onRundownCommitted(room: Room, update: Uint8Array): void;
  onSubscribed(docId: string): void;
  onForgotten(room: Room): void;
  pending(id: string): boolean;
  withdrawals(id: string): ReadonlyMap<string, number> | undefined;
  stop(): void;
}

export function createAutoSender(options: {
  storage: Storage;
  sync: () => SyncService;
  clock: Clock;
  airWindows: Pick<AirWindows, "windowOf" | "isInside">;
  feed: PrompterFeedHub;
  sender: () => PrompterSender;
}): AutoSender {
  const { storage, sync, clock, airWindows, feed, sender } = options;
  const storyLinks = createStoryLinks(storage);
  let stopped = false;
  const liveScripts = new Map<string, Room>();
  const rundownCache = createRundownSnapshotCache(storage);
  const autoTimers = new Map<string, () => void>();
  const windowEndTimers = new Map<string, () => void>();
  const insideWindow = new Set<string>();

  const liveDocOf = (storyId: string): CrdtDoc | null =>
    liveScripts.get(storyId)?.doc ?? null;

  const rowStates = createRowStates({
    clock,
    storage,
    sync,
    feed,
    sender,
    liveDocOf,
  });

  function cancelRow(rundownId: string, rowId: string): void {
    const key = rowKey(rundownId, rowId);
    autoTimers.get(key)?.();
    autoTimers.delete(key);
  }

  function cancelAllRows(rundownId: string): void {
    const prefix = `${rundownId}:`;
    for (const [key, cancel] of autoTimers) {
      if (!key.startsWith(prefix)) continue;
      cancel();
      autoTimers.delete(key);
    }
  }

  function runAutoSend(
    rundownId: string,
    rowId: string,
    storyId: string,
    isRetry: boolean,
    activityAt = clock.now(),
  ): void {
    void sender()
      .sendAutomatic(rundownId, rowId, liveDocOf(storyId), activityAt)
      .then((outcome) => {
        if (stopped) return;
        if (outcome === "inside_window") syncWindowEnd(rundownId);
        else if (outcome === "retry" && !isRetry)
          scheduleAutoSend(rundownId, rowId, storyId, true, activityAt);
      })
      .catch(() => {
        // the rundown was removed before the automatic send ran
      });
  }

  function flushChangedRows(rundownId: string): void {
    if (airWindows.isInside(rundownId, clock.now())) {
      syncWindowEnd(rundownId);
      return;
    }
    const snap = readRundownSnapshot(storage, rundownId, null);
    if (snap === null || snap.rundown.approvalRequired === true) return;
    const file = storage.open(snap.home);
    for (const row of snap.rundown.rows) {
      if (row.kind !== "script" || row.docId === null) continue;
      const headBlocks = readStoryHeadBlocks(
        storage,
        snap.home,
        row.docId,
        liveDocOf(row.docId),
      );
      if (headBlocks === null) continue;
      if (
        !isRowChanged(
          storage,
          snap.home,
          file,
          rundownId,
          snap.rundown,
          row,
          headBlocks,
        )
      )
        continue;
      cancelRow(rundownId, row.id);
      runAutoSend(rundownId, row.id, row.docId, false);
    }
  }

  function syncWindowEnd(rundownId: string): void {
    const now = clock.now();
    const win = airWindows.windowOf(rundownId);
    if (win !== null && airWindows.isInside(rundownId, now)) {
      insideWindow.add(rundownId);
      cancelAllRows(rundownId);
      windowEndTimers.get(rundownId)?.();
      const delayMs = Math.max(1, win.endsAt - now + 1);
      windowEndTimers.set(
        rundownId,
        clock.schedule(() => {
          windowEndTimers.delete(rundownId);
          const firedAt = clock.now();
          if (airWindows.isInside(rundownId, firedAt)) {
            syncWindowEnd(rundownId);
            return;
          }
          const currentWin = airWindows.windowOf(rundownId);
          if (currentWin !== null && firedAt < currentWin.startsAt) {
            insideWindow.delete(rundownId);
            return;
          }
          insideWindow.delete(rundownId);
          flushChangedRows(rundownId);
        }, delayMs),
      );
      return;
    }
    windowEndTimers.get(rundownId)?.();
    windowEndTimers.delete(rundownId);
    if (insideWindow.delete(rundownId)) flushChangedRows(rundownId);
  }

  function scheduleAutoSend(
    rundownId: string,
    rowId: string,
    storyId: string,
    isRetry: boolean,
    activityAt = clock.now(),
  ): void {
    if (airWindows.isInside(rundownId, clock.now())) {
      cancelRow(rundownId, rowId);
      syncWindowEnd(rundownId);
      return;
    }
    cancelRow(rundownId, rowId);
    const key = rowKey(rundownId, rowId);
    autoTimers.set(
      key,
      clock.schedule(() => {
        autoTimers.delete(key);
        if (airWindows.isInside(rundownId, clock.now())) {
          syncWindowEnd(rundownId);
          return;
        }
        runAutoSend(rundownId, rowId, storyId, isRetry, activityAt);
      }, AUTO_SEND_QUIET_MS),
    );
  }

  return {
    cancelRow,
    flush: flushChangedRows,
    withdrawals: rowStates.withdrawals,
    pending: (id) =>
      rowStates.pending(id) ||
      [...autoTimers.keys()].some((key) => key.startsWith(id + ":")),
    onStoryCommitted(room) {
      if (room.mode !== "authority") return;
      liveScripts.set(room.docId, room);
      const links = storyLinks
        .linksOf(room.docId)
        .filter((link) => link.kind === "script");
      if (links.length === 0) return;
      const byRundown = new Map<string, string[]>();
      for (const link of links)
        byRundown.set(link.rundownId, [
          ...(byRundown.get(link.rundownId) ?? []),
          link.rowId,
        ]);
      for (const [rundownId, rowIds] of byRundown) {
        const snap = rundownCache.get(rundownId);
        if (snap === null) continue;
        const file = storage.open(snap.home);
        const rowsById = new Map(snap.rundown.rows.map((row) => [row.id, row]));
        const changedIds: string[] = [];
        const prompterRowIds: string[] = [];
        let headBlocks: BlockJSON[] | null | undefined = undefined;
        const readHead = (): BlockJSON[] | null => {
          if (headBlocks === undefined)
            headBlocks = readStoryHeadBlocks(
              storage,
              snap.home,
              room.docId,
              room.doc,
            );
          return headBlocks;
        };
        for (const rowId of rowIds) {
          const row = rowsById.get(rowId);
          if (row === undefined) continue;
          if (row.prompter !== null) prompterRowIds.push(rowId);
          const latest = file.prompter.latest(rundownId, row.id);
          if (latest === null || latest.storyId !== row.docId) {
            changedIds.push(rowId);
            continue;
          }
          const blocks = readHead();
          if (blocks === null) continue;
          if (
            isRowChanged(
              storage,
              snap.home,
              file,
              rundownId,
              snap.rundown,
              row,
              blocks,
            )
          )
            changedIds.push(rowId);
          else cancelRow(rundownId, rowId);
        }
        if (prompterRowIds.length > 0)
          rowStates.sync(rundownId, prompterRowIds);
        if (snap.rundown.approvalRequired === true) continue;
        if (airWindows.isInside(rundownId, clock.now())) {
          for (const rowId of rowIds) cancelRow(rundownId, rowId);
          syncWindowEnd(rundownId);
        } else {
          for (const rowId of changedIds)
            scheduleAutoSend(rundownId, rowId, room.docId, false);
        }
      }
    },
    onRundownCommitted(room, update) {
      if (room.doc === null) return;
      const rundown = readRundown(room.doc);
      rundownCache.put(room.docId, {
        home: room.home,
        rundown,
        generation: room.row.generation,
        headSeq: room.row.headSeq,
      });
      storyLinks.refreshRundown(room.home, room.docId, rundown);
      const { linked, removed } = readChangedLinks(room.doc, update, rundown);
      const relinked = rundown.approvalRequired === true && linked.length > 0;
      // a row linked elsewhere loses its approval first, so the feed waits for that write
      if (!relinked) feed.publish(room.docId, room.doc);
      if (room.mode !== "authority") return;
      syncWindowEnd(room.docId);
      for (const rowId of removed) {
        cancelRow(room.docId, rowId);
        sender().dropRow(room.docId, rowId);
      }
      if (relinked) rowStates.withdraw(room.docId, linked, rundown);
      if (relinked || linked.length === 0) return;
      const byId = new Map(rundown.rows.map((row) => [row.id, row]));
      const changed: { rowId: string; storyId: string }[] = [];
      for (const rowId of linked) {
        const row = byId.get(rowId);
        if (row === undefined || row.docId === null) continue;
        if (!isValidStoryInHome(storage, room.home, row.docId)) continue;
        const headBlocks = readStoryHeadBlocks(
          storage,
          room.home,
          row.docId,
          liveDocOf(row.docId),
        );
        if (headBlocks === null) continue;
        if (
          isRowChanged(
            storage,
            room.home,
            room.file,
            room.docId,
            rundown,
            row,
            headBlocks,
          )
        )
          changed.push({ rowId, storyId: row.docId });
      }
      if (changed.length === 0) return;
      rowStates.sync(
        room.docId,
        changed.map((c) => c.rowId),
      );
      if (airWindows.isInside(room.docId, clock.now())) {
        syncWindowEnd(room.docId);
        return;
      }
      for (const item of changed)
        scheduleAutoSend(room.docId, item.rowId, item.storyId, false);
    },
    onSubscribed(docId) {
      if (storage.directory.placeOf(docId)?.kind !== "rundown") return;
      syncWindowEnd(docId);
      // A restart can leave an unapproved marker waiting for its status write.
      if (rowStates.withdrawals(docId)) return;
      const rundown = rundownCache.get(docId)?.rundown;
      if (!rundown?.approvalRequired) return;
      const pending = rundown.rows.flatMap((row) =>
        row.prompter?.sentByUserId === null ? [row.id] : [],
      );
      if (pending.length) rowStates.withdraw(docId, pending, rundown);
    },
    onForgotten(room) {
      liveScripts.delete(room.docId);
    },
    stop() {
      stopped = true;
      rowStates.stop();
      for (const cancel of autoTimers.values()) cancel();
      autoTimers.clear();
      for (const cancel of windowEndTimers.values()) cancel();
      windowEndTimers.clear();
      insideWindow.clear();
      liveScripts.clear();
      rundownCache.clear();
    },
  };
}
