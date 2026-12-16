// A relay can send typing to the cloud while its own disk is full. After a
// restart the cloud's replacement can already hold part of a window's replay.
import {
  ORIGIN_LOAD,
  applyInspecting,
  findTyped,
  loadDoc,
  readStateVector,
  scriptBody,
} from "@manent/crdt";
import type { TypedText } from "@manent/crdt";
import { canonicalBlock, canonicalDoc } from "@manent/schema";
import type { BlockJSON, DocJSON } from "@manent/schema";
import type { Room } from "../sync/rooms.ts";

const blocks = (doc: DocJSON) =>
  (doc.content ?? []).flatMap((section) => section.content ?? []);
const same = (left: DocJSON, right: DocJSON) =>
  JSON.stringify(canonicalDoc(left)) === JSON.stringify(canonicalDoc(right));

/** Only a complete prefix, with the same writer in every character position,
 * can serve as the new base. Replaying at the cloud can renumber its clocks. */
export function followedPrefix(
  room: Room,
  checked: {
    frozen: readonly Uint8Array[];
    followed: readonly Uint8Array[] | null;
    writers: readonly number[];
    mine: DocJSON;
  },
  target: DocJSON,
): Map<string, TypedText> | null {
  const { doc: current } = room;
  const { followed: updates, frozen, writers, mine } = checked;
  if (
    !updates ||
    !current ||
    room.mode !== "relay" ||
    room.kind !== "script" ||
    room.row.headSeq !== 1 ||
    frozen.length !== 1
  )
    return null;
  const start = frozen[0]!;
  const id = writers[0];
  if (
    id === undefined ||
    writers.some((writer) => writer !== id) ||
    updates.length < 2 ||
    !readStateVector(current.encodeStateVector()).has(id)
  )
    return null;
  const trial = loadDoc(start);
  try {
    const from = readStateVector(trial.encodeStateVector()).get(id);
    if (from === undefined) return null;
    // Compare only changed blocks until every one matches. Then verify the entire script once.
    const expected = new Map<string, string>();
    for (const block of blocks(target)) {
      const key = block.attrs?.id;
      // The writer map can distinguish only the first occurrence of an ID.
      if (typeof key !== "string" || expected.has(key)) return null;
      expected.set(key, JSON.stringify(canonicalBlock(block)));
    }
    const different = new Set(expected.keys());
    const check = (block: BlockJSON) => {
      const key = block.attrs?.id;
      if (typeof key !== "string") return;
      if (expected.get(key) === JSON.stringify(canonicalBlock(block)))
        different.delete(key);
      else different.add(key);
    };
    for (const block of blocks(scriptBody(trial).materialize())) check(block);
    if (!different.size) return null;
    for (let i = 0; i < updates.length - 1; i++) {
      const change = applyInspecting(trial, updates[i]!, ORIGIN_LOAD);
      if (!change) continue;
      if (change.maps.length || trial.hasPendingStructs()) return null;
      for (const removed of change.removed)
        if (expected.has(removed)) different.add(removed);
        else different.delete(removed);
      for (const { block } of change.inserted) check(block);
      for (const block of change.changed) check(block);
      if (different.size) continue;
      const all = new Map([[id, 0]]);
      if (
        !same(scriptBody(trial).materialize(), target) ||
        !findTyped(trial, new Map([[id, from]])).size ||
        JSON.stringify([...findTyped(trial, all)]) !==
          JSON.stringify([...findTyped(current, all)])
      )
        return null;
      const since = readStateVector(trial.encodeStateVector());
      for (const rest of updates.slice(i + 1))
        trial.applyUpdate(rest, ORIGIN_LOAD);
      return !trial.hasPendingStructs() &&
        same(scriptBody(trial).materialize(), mine)
        ? findTyped(trial, since)
        : null;
    }
    return null;
  } finally {
    trial.destroy();
  }
}
