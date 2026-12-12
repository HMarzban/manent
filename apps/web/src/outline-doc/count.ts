// The empty-script prompt and the number of beats available to copy, kept from the blocks a change touched.
import { observeScript } from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import type { BlockJSON } from "@manent/schema";
import type { DocHandle } from "@manent/sync-client";
import { useEffect, useState } from "react";
import {
  liveEditor,
  subscribeLiveEditors,
} from "../editor-host/live-editor.ts";
import { useServices } from "../services/context.tsx";
import { blocksOf, hasContent, isBeat } from "./beats.ts";

type Matches = (block: BlockJSON) => boolean;

// Missing or repeated ids make a change ambiguous. Read the actual blocks again until ids are unique.
function watchCount(
  doc: CrdtDoc,
  matches: Matches,
  publish: (count: number) => void,
): () => void {
  let count = 0;
  let known: Map<string, boolean> | null = null;
  const readAll = (): void => {
    count = 0;
    known = new Map();
    for (const block of blocksOf(doc)) {
      const id = block.attrs?.id;
      const hit = matches(block);
      if (hit) count++;
      if (typeof id !== "string" || known?.has(id)) known = null;
      else known?.set(id, hit);
    }
    publish(count);
  };
  readAll();
  return observeScript(doc, ({ removed, changed, inserted }) => {
    if (known === null) return readAll();
    const before = count;
    for (const id of removed) {
      if (known.get(id)) count--;
      if (!known.delete(id)) return readAll();
    }
    for (const block of changed) {
      const id = block.attrs?.id;
      if (typeof id !== "string" || !known.has(id)) return readAll();
      const hit = matches(block);
      if (hit !== known.get(id)) count += hit ? 1 : -1;
      known.set(id, hit);
    }
    for (const { block } of inserted) {
      const id = block.attrs?.id;
      if (typeof id !== "string" || known.has(id)) return readAll();
      const hit = matches(block);
      if (hit) count++;
      known.set(id, hit);
    }
    if (before !== count) publish(count);
  });
}

/** One subscription even when the live editor and its sync handle both supply the document. */
function useOutlineValue<T extends number | boolean>(
  docId: string | null,
  matches: Matches,
  valueOf: (count: number) => T,
): T | null {
  const services = useServices();
  const [seen, setSeen] = useState<{ id: string; value: T } | null>(null);
  useEffect(() => {
    if (docId === null) {
      setSeen(null);
      return;
    }
    let stopped = false;
    let handle: DocHandle | null = null;
    let watched: CrdtDoc | null = null;
    let stopDoc: (() => void) | undefined;
    let stopReplaced: (() => void) | undefined;
    const follow = (): void => {
      // A read-only session can show a separate copy of the handle's document.
      const doc = liveEditor(docId)?.doc ?? handle?.doc() ?? null;
      if (watched === doc) return;
      stopDoc?.();
      watched = doc;
      if (doc === null) {
        stopDoc = undefined;
        setSeen(null);
        return;
      }
      let last: T | null = null;
      stopDoc = watchCount(doc, matches, (count) => {
        const value = valueOf(count);
        if (value === last) return;
        last = value;
        setSeen({ id: docId, value });
      });
    };
    follow();
    const stopLive = subscribeLiveEditors(follow);
    void services.openHandle(docId).then(
      (opened) => {
        if (stopped) {
          void opened.close();
          return;
        }
        handle = opened;
        stopReplaced = opened.on((event) => {
          if (event.type === "replaced") follow();
        });
        follow();
      },
      () => {
        // Still follow the editor when sync is unavailable.
      },
    );
    return () => {
      stopped = true;
      stopLive();
      stopDoc?.();
      stopReplaced?.();
      void handle?.close();
    };
  }, [services, docId, matches, valueOf]);
  return seen?.id === docId ? seen.value : null;
}

const isEmpty = (count: number) => count === 0;
const exact = (count: number) => count;

/** True once the document is known to hold neither text nor a synopsis. */
export const useOutlineEmpty = (docId: string | null) =>
  useOutlineValue(docId, hasContent, isEmpty) ?? false;

/** How many scene headings the outline can supply to a new script. */
export const useBeatCount = (docId: string | null) =>
  useOutlineValue(docId, isBeat, exact) ?? 0;
