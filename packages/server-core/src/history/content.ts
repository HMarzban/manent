// Version content as exposed to readers and uploaders, including the lock state at its position.
import { canonicalBlocksOf } from "@manent/revisions";
import type { DocJSON } from "@manent/schema";
import type { DocFile, VersionRow } from "@manent/storage";
import type {
  LockAnchorRecord,
  VersionContent,
  VersionPosition,
} from "@manent/sync-protocol";
import { contentAt, materializeVersion } from "./version-replay.ts";

export {
  carryAuthors,
  contentAt,
  contentOfDoc,
  materializeVersion,
  soleAuthor,
} from "./version-replay.ts";

/** The lock table open at a position; null: page numbers were not locked. */
export type LocksAt = (
  file: DocFile,
  docId: string,
  at: VersionPosition,
) => LockAnchorRecord[] | null;

/** A version's content as it is opened: a log version's locks are those open at its position. */
export function openVersion(
  file: DocFile,
  version: VersionRow,
  locksAt: LocksAt,
): VersionContent | null {
  const content = materializeVersion(file, version);
  const { docId, generation, seq } = version;
  if (content === null || generation === null || seq === null) return content;
  if (file.history.snapshotOf(version.id) !== null) return content;
  return { ...content, locks: locksAt(file, docId, { generation, seq }) };
}

/**
 * What a device's version is kept as: its blocks, canonical, with the document's settings and
 * engine version and the locks open now, and the schema version it was written with. Its authors
 * are carried when it is recorded. Null for a document the file does not hold.
 */
export function uploadedContent(
  file: DocFile,
  docId: string,
  uploaded: { content: DocJSON; schemaVersion: number },
  locksAt: LocksAt,
): VersionContent | null {
  const row = file.log.get(docId);
  if (row === null) return null;
  const head = { generation: row.generation, seq: row.headSeq };
  const current = contentAt(file, docId, head);
  if (current === null) return null;
  return {
    v: 1,
    blocks: canonicalBlocksOf(uploaded.content),
    settings: current.settings,
    schemaVersion: uploaded.schemaVersion,
    engineVersion: row.engineVersion,
    locks: locksAt(file, docId, head),
    authors: {},
  };
}
