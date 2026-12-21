// Initial metadata and server entry helpers for a document journal.
import { commentsDocId } from "@manent/sync-protocol";
import type { DocMeta, StoredEntry, StoredSetting } from "../ports/ports.ts";

export function settingEntry(
  localSeq: number,
  key: string,
  value: string,
): StoredSetting {
  return { kind: "set", localSeq, key, value, acked: false };
}

export function openingMeta(
  docId: string,
  create: DocMeta["create"],
  stored?: DocMeta,
): DocMeta {
  if (stored) {
    if (!stored.neverSynced || create === null) return stored;
    if (stored.create === null) return { ...stored, create };
    // An earlier tab reader lost the parent. Repair only that field on the
    // matching, still-local comments document when the script reopens it.
    if (
      stored.create.kind === "comments" &&
      stored.create.scriptDocId === undefined &&
      create.kind === "comments" &&
      stored.create.home === create.home &&
      create.scriptDocId &&
      commentsDocId(create.scriptDocId) === docId
    )
      return {
        ...stored,
        create: { ...stored.create, scriptDocId: create.scriptDocId },
      };
    return stored;
  }
  return freshMeta(docId, create);
}

export function freshMeta(docId: string, create: DocMeta["create"]): DocMeta {
  return {
    docId,
    generation: 0,
    lastServerSeq: 0,
    clientIds: [],
    ackedClocks: {},
    neverSynced: true,
    create,
    parked: null,
    recovering: null,
    lastDeviceVersionAt: 0,
    lastSyncedAt: null,
    moving: null,
  };
}

export function serverEntry(
  localSeq: number,
  update: Uint8Array,
  applied: boolean,
): StoredEntry {
  return {
    kind: "update",
    localSeq,
    update,
    own: false,
    acked: true,
    applied,
    elements: [],
  };
}
