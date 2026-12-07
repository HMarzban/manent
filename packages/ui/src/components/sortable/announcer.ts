// The sentences of one drag: one as it starts, one each time the place it would land changes, one as it ends.
import { SORTABLE_WORDS } from "../../words/sortable.ts";
import type { EntryList, Place } from "./landing.ts";
import {
  countAt,
  entryAt,
  isSamePlace,
  landingOf,
  placeOf,
} from "./landing.ts";

/** Each method returns the sentence to say, or null when nothing changed. */
export interface Announcer {
  start(itemId: string | null): string | null;
  over(targetId: string | null): string | null;
  /** A drop on no target puts the item back. */
  end(targetId: string | null, canceled: boolean): string | null;
}

interface Drag {
  label: string;
  from: Place;
  last: Place;
}

export interface SortableWords {
  readonly instructions: string;
  readonly pickedUp: (label: string, position: number, count: number) => string;
  readonly moved: (label: string, position: number, count: number) => string;
  readonly movedToList: (
    label: string,
    position: number,
    count: number,
    listLabel: string,
  ) => string;
  readonly dropped: (label: string, position: number, count: number) => string;
  readonly droppedInList: (
    label: string,
    position: number,
    count: number,
    listLabel: string,
  ) => string;
  readonly cancelled: (
    label: string,
    position: number,
    count: number,
  ) => string;
}

interface AnnouncerOptions {
  /** The lists as they are now; read at each event, since a drag outlives a render. */
  lists(): readonly EntryList[];
  /** Current locale's sortable announcements; read at each event so live language switches take effect immediately. */
  words?(): SortableWords;
}

export function createAnnouncer({
  lists,
  words = () => SORTABLE_WORDS,
}: AnnouncerOptions): Announcer {
  let drag: Drag | null = null;
  return {
    start(itemId) {
      const now = lists();
      const from = itemId === null ? null : placeOf(now, itemId);
      const entry = from === null ? null : entryAt(now, from);
      drag =
        from === null || entry === null
          ? null
          : { label: entry.label, from, last: from };
      if (drag === null) return null;
      const count = countAt(now, drag.from, drag.from);
      return words().pickedUp(drag.label, drag.from.index + 1, count);
    },
    over(targetId) {
      if (drag === null || targetId === null) return null;
      const now = lists();
      const to = landingOf(now, drag.from, targetId);
      if (to === null || isSamePlace(to, drag.last)) return null;
      drag.last = to;
      const count = countAt(now, drag.from, to);
      const targetList = now.find((candidate) => candidate.id === to.listId);
      const w = words();
      return to.listId !== drag.from.listId && targetList?.label !== undefined
        ? w.movedToList(drag.label, to.index + 1, count, targetList.label)
        : w.moved(drag.label, to.index + 1, count);
    },
    end(targetId, canceled) {
      const ended = drag;
      drag = null;
      if (ended === null) return null;
      const now = lists();
      const { label, from } = ended;
      const to =
        canceled || targetId === null ? null : landingOf(now, from, targetId);
      const w = words();
      if (to === null) {
        return w.cancelled(label, from.index + 1, countAt(now, from, from));
      }
      const count = countAt(now, from, to);
      const targetList = now.find((candidate) => candidate.id === to.listId);
      return to.listId !== from.listId && targetList?.label !== undefined
        ? w.droppedInList(label, to.index + 1, count, targetList.label)
        : w.dropped(label, to.index + 1, count);
    },
  };
}
