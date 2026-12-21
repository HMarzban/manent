// Server-computed rundown durations: coalesced per story over 500 ms and written via authorityWrite.
import {
  readRundown,
  readRundownWrites,
  scriptBody,
  writeDurations,
} from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import { durationMs, timeScript } from "@manent/pagination";
import type { TimedBlock } from "@manent/pagination";
import { fillBlockAttrs } from "@manent/schema";
import type { RundownJSON } from "@manent/schema";
import type { Home, Storage } from "@manent/storage";
import { SYSTEM_USER_ID } from "../rebuild/rebuilder.ts";
import type { Clock, SyncHooks, SyncService } from "../sync/ports.ts";
import type { Room } from "../sync/rooms.ts";
import { createStoryLinks, loadStoredDoc } from "./story-links.ts";

/** How long commits to one story coalesce before its linked rows are timed and written. */
const DURATION_COALESCE_MS = 500;
// One timer per rundown until capacity returns. Storage keeps its single retry.
const MAX_RETRY_MS = 4_000;

interface StoryTiming {
  readonly wholeMs: number;
  readonly slugTimes: ReadonlyMap<string, number>;
}

interface PendingRundownRecompute {
  cancel: () => void;
  stories: Set<string>;
  backoffMs: number;
  dueAt: number;
  activityAt: number;
}

const roundToSecondsMs = (ms: number): number => Math.round(ms / 1000) * 1000;

function timedBlocksOf(doc: CrdtDoc): TimedBlock[] {
  const json = scriptBody(doc).materialize();
  const blocks: TimedBlock[] = [];
  for (const section of json.content ?? []) {
    if (section.type !== "section") continue;
    for (const block of section.content ?? []) {
      if (block.type !== "block") continue;
      const attrs = fillBlockAttrs(block.attrs);
      const text = (block.content ?? []).map((run) => run.text).join("");
      blocks.push({
        id: typeof attrs.id === "string" ? attrs.id : "",
        type: typeof attrs.type === "string" ? attrs.type : "action",
        text,
        noTiming: attrs.noTiming === true,
      });
    }
  }
  return blocks;
}

function computeStoryTiming(doc: CrdtDoc, readRate: number): StoryTiming {
  const { total, slugs } = timeScript(timedBlocksOf(doc));
  const wholeMs = roundToSecondsMs(durationMs([total], readRate));
  const slugTimes = new Map<string, number>();
  for (const slug of slugs)
    if (slug.slugId !== null)
      slugTimes.set(
        slug.slugId,
        roundToSecondsMs(durationMs([slug.total], readRate)),
      );
  return { wholeMs, slugTimes };
}

function linkChangedStories(
  doc: CrdtDoc,
  update: Uint8Array,
  rundown: RundownJSON,
): string[] {
  let writes;
  try {
    writes = readRundownWrites(doc, update);
  } catch {
    // malformed or non-rundown bytes cannot carry valid row links
    return [];
  }
  const byId = new Map(rundown.rows.map((row) => [row.id, row]));
  const stories = new Set<string>();
  for (const rowWrite of writes.rows) {
    if (rowWrite.removed) continue;
    const linkTouched =
      rowWrite.keys.includes("docId") ||
      rowWrite.keys.includes("blockId") ||
      rowWrite.keys.includes("kind");
    if (!linkTouched) continue;
    const live = byId.get(rowWrite.rowId);
    if (live !== undefined && live.kind === "script" && live.docId !== null)
      stories.add(live.docId);
  }
  return [...stories];
}

function writeStoriesDurations(
  doc: CrdtDoc,
  timings: ReadonlyMap<string, StoryTiming>,
): { ok: true } {
  const live = readRundown(doc);
  const updates = new Map<string, number | null>();
  for (const row of live.rows) {
    if (row.kind !== "script" || row.docId === null) continue;
    const timing = timings.get(row.docId);
    if (timing === undefined) continue;
    const next =
      row.blockId === null
        ? timing.wholeMs
        : (timing.slugTimes.get(row.blockId) ?? null);
    if (row.durationMs !== next) updates.set(row.id, next);
  }
  if (updates.size > 0) writeDurations(doc, updates);
  return { ok: true };
}

/**
 * Sync hooks that time each story with linked rundown rows in a coalesced 500 ms window
 * per rundown and write `durationMs` for all dirty stories in one `authorityWrite` per rundown.
 * Rooms in `relay` mode write nothing.
 */
export function createRundownDurations(options: {
  clock: Clock;
  storage: Storage;
  sync: () => SyncService;
  readRateOf: (home: Home) => number;
}): SyncHooks {
  const { clock, storage, sync, readRateOf } = options;
  const storyLinks = createStoryLinks(storage);
  const liveScripts = new Map<string, Room>();
  const pending = new Map<string, PendingRundownRecompute>();
  let stopped = false;

  function timeStory(storyDocId: string, home: Home): StoryTiming | null {
    const readRate = readRateOf(home);
    const live = liveScripts.get(storyDocId);
    if (live !== undefined && live.doc !== null)
      return computeStoryTiming(live.doc, readRate);
    const stored = loadStoredDoc(storage, storyDocId);
    if (stored === null) return null;
    try {
      return computeStoryTiming(stored, readRate);
    } finally {
      stored.destroy();
    }
  }

  function scheduleForRundown(
    rundownId: string,
    storyDocId: string,
    backoffMs = 0,
    activityAt = clock.now(),
  ): void {
    if (stopped) return;
    const existing = pending.get(rundownId);
    const stories = existing?.stories ?? new Set<string>();
    stories.add(storyDocId);
    if (existing) {
      existing.activityAt = Math.max(existing.activityAt, activityAt);
      if (backoffMs > 0 || existing.backoffMs === 0) return;
      // New text must not wait behind an earlier burst.
      if (existing.dueAt <= clock.now() + DURATION_COALESCE_MS) {
        existing.backoffMs = 0;
        return;
      }
      existing.cancel();
    }
    const delay = backoffMs || DURATION_COALESCE_MS;
    const entry: PendingRundownRecompute = {
      cancel: () => {},
      stories,
      backoffMs,
      dueAt: clock.now() + delay,
      activityAt,
    };
    pending.set(rundownId, entry);
    entry.cancel = clock.schedule(() => {
      pending.delete(rundownId);
      recomputeRundown(
        rundownId,
        entry.stories,
        entry.backoffMs,
        entry.activityAt,
      );
    }, delay);
  }

  function recomputeRundown(
    rundownId: string,
    stories: ReadonlySet<string>,
    backoffMs: number,
    activityAt: number,
  ): void {
    if (storage.directory.tombstoneOf(rundownId) !== null) return;
    const timings = new Map<string, StoryTiming>();
    for (const storyDocId of stories) {
      if (storage.directory.tombstoneOf(storyDocId) !== null) continue;
      const place = storage.directory.placeOf(storyDocId);
      if (place === null || place.kind !== "script") continue;
      const linked = storyLinks
        .linksOf(storyDocId)
        .some((link) => link.kind === "script" && link.rundownId === rundownId);
      if (!linked) continue;
      const timing = timeStory(storyDocId, place.home);
      if (timing !== null) timings.set(storyDocId, timing);
    }
    if (timings.size === 0) return;
    void sync()
      .authorityWrite(rundownId, {
        userId: SYSTEM_USER_ID,
        activityAt,
        origin: "system",
        edit: (doc) => writeStoriesDurations(doc, timings),
        inTransaction() {},
      })
      .then((result) => {
        if (result.ok) return;
        if (
          result.code === "busy" ||
          (result.code === "commit_failed" && backoffMs === 0)
        )
          for (const storyDocId of timings.keys())
            scheduleForRundown(
              rundownId,
              storyDocId,
              Math.min(MAX_RETRY_MS, 2 * backoffMs || DURATION_COALESCE_MS),
              activityAt,
            );
      })
      .catch(() => {
        // the rundown was removed before the write ran: drop until the next commit
      });
  }

  function scheduleForStory(id: string) {
    for (const link of storyLinks.linksOf(id))
      if (link.kind === "script") scheduleForRundown(link.rundownId, id);
  }

  return {
    adopted(id, home, rundown) {
      if (rundown === null) return scheduleForStory(id);
      storyLinks.refreshRundown(home, id, rundown);
      for (const row of rundown.rows)
        if (row.kind === "script" && row.docId !== null)
          scheduleForRundown(id, row.docId);
    },
    pendingForHandoff: (id) => pending.has(id),
    committed({ room, update }) {
      if (room.kind === "rundown" && room.doc !== null) {
        const rundown = readRundown(room.doc);
        storyLinks.refreshRundown(room.home, room.docId, rundown);
        if (room.mode !== "authority") return;
        for (const storyDocId of linkChangedStories(room.doc, update, rundown))
          scheduleForRundown(room.docId, storyDocId);
        return;
      }
      if (room.kind !== "script" || room.mode !== "authority") return;
      liveScripts.set(room.docId, room);
      scheduleForStory(room.docId);
    },
    forgotten(room) {
      // A reader can leave while a timing is pending. Its input lives in the log.
      liveScripts.delete(room.docId);
    },
    shutdown() {
      stopped = true;
      for (const entry of pending.values()) entry.cancel();
      pending.clear();
      liveScripts.clear();
    },
  };
}
