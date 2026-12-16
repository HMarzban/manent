// A version's content: read from its snapshot, or built from the log at its position, and who
// last wrote each of its blocks, carried from version to version.
import {
  ORIGIN_LOAD,
  createDoc,
  loadDoc,
  readRundown,
  scriptBody,
  scriptSettings,
} from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import { blocksIn, idOf } from "@manent/revisions";
import { blocksEqual } from "@manent/schema";
import type { BlockJSON, DocJSON } from "@manent/schema";
import type { DocFile, DocumentRow, VersionRow } from "@manent/storage";
import type {
  VersionAuthor,
  VersionContent,
  VersionPosition,
} from "@manent/sync-protocol";
import { isStorageError } from "../sync/storage-error.ts";
import { corruptError } from "./chunks.ts";
import { carryRundownAuthors } from "./rundown-summary.ts";
import { readSnapshot } from "./snapshot.ts";

/** The author a version gives each block it changed: its summary's one author, else its maker. */
export function soleAuthor(
  authorIds: readonly string[],
  createdByUserId: string,
): string {
  return authorIds.length === 1 && authorIds[0] !== undefined
    ? authorIds[0]
    : createdByUserId;
}

/**
 * The authors of `blocks` (canonical): `previous`'s author for each block whose canonical content
 * it holds unchanged, and `author` for each block it lacks or holds otherwise. A null `author`
 * leaves those blocks out: who wrote them is not known.
 */
export function carryAuthors(
  previous: VersionContent | null,
  blocks: readonly BlockJSON[],
  author: VersionAuthor | null,
): Record<string, VersionAuthor> {
  const before = new Map<string, BlockJSON>();
  for (const block of previous?.blocks ?? []) {
    const id = idOf(block);
    if (id !== null && !before.has(id)) before.set(id, block);
  }
  const known = previous?.authors ?? {};
  // a Map, then own entries: a block id may be "__proto__"
  const authors = new Map<string, VersionAuthor>();
  for (const block of blocks) {
    const id = idOf(block);
    if (id === null || authors.has(id)) continue;
    const prev = before.get(id);
    const unchanged = prev !== undefined && blocksEqual(prev, block);
    if (unchanged && Object.hasOwn(known, id)) authors.set(id, known[id]!);
    if (!unchanged && author !== null) authors.set(id, author);
  }
  return Object.fromEntries(authors);
}

/** `doc`'s content with `row`'s schema and engine versions; `locks` is null, for the caller that knows them to fill. */
export function contentOfDoc(
  doc: CrdtDoc,
  row: DocumentRow,
  authors: Record<string, VersionAuthor>,
): VersionContent {
  if (row.kind === "rundown") {
    return {
      v: 1,
      blocks: [],
      settings: {},
      schemaVersion: row.schemaVersion,
      engineVersion: row.engineVersion,
      locks: null,
      authors,
      rundown: readRundown(doc),
    };
  }
  return scriptVersion(doc, row, authors).content;
}

/** The CRDT reader already returns canonical blocks. Keep the sections for restore planning. */
export function scriptVersion(
  doc: CrdtDoc,
  row: DocumentRow,
  authors: Record<string, VersionAuthor>,
): { current: DocJSON; content: VersionContent } {
  const current = scriptBody(doc).materialize();
  const content: VersionContent = {
    v: 1,
    blocks: blocksIn(current),
    settings: scriptSettings(doc).entries(),
    schemaVersion: row.schemaVersion,
    engineVersion: row.engineVersion,
    locks: null,
    authors,
  };
  return { current, content };
}

/** The last sequence of the generation's log; null when it is unknown or its log was purged. */
function lastSeqOf(
  file: DocFile,
  row: DocumentRow,
  generation: number,
): number | null {
  if (generation === row.generation) return row.headSeq;
  const frozen = file.generations.get(row.id, generation);
  return frozen === null || frozen.finalState === null ? null : frozen.finalSeq;
}

/** Owned by one synchronous maintenance pass. Never shared between callers. */
interface Replay {
  prefix: {
    docId: string;
    generation: number;
    seq: number;
    doc: CrdtDoc;
  } | null;
}

/** The newest checkpoint at or before `position`, then the rows after it up to it; null past the head or once purged. */
function docAt(
  file: DocFile,
  row: DocumentRow,
  position: VersionPosition,
  requireComplete: boolean,
  replay?: Replay,
): CrdtDoc | null {
  const { generation, seq } = position;
  const last = lastSeqOf(file, row, generation);
  if (last === null || seq > last) return null;
  const checkpoint = file.checkpoints.atOrBefore(row.id, generation, seq);
  const prefix = replay?.prefix;
  const prior =
    prefix &&
    prefix.docId === row.id &&
    prefix.generation === generation &&
    prefix.seq <= seq &&
    prefix.seq >= (checkpoint?.seq ?? 0)
      ? prefix
      : null;
  const after = prior?.seq ?? checkpoint?.seq ?? 0;
  const tail = file.log.tail(row.id, generation, after, {
    quarantine: false,
    throughSeq: seq,
  });
  if (tail.corrupt.length > 0) throw corruptError();
  // An earlier quarantine can leave a hole even though all remaining rows verify.
  if (
    requireComplete &&
    (tail.rows.length !== seq - after ||
      tail.rows.some((entry, i) => entry.seq !== after + i + 1))
  )
    return null;
  const doc =
    prior?.doc ??
    (checkpoint === null ? createDoc() : loadDoc(checkpoint.state));
  if (replay) {
    if (prior === null) replay.prefix?.doc.destroy();
    replay.prefix = { docId: row.id, generation, seq, doc };
  }
  for (const { update } of tail.rows) doc.applyUpdate(update, ORIGIN_LOAD);
  return doc;
}

/** The content of the newest version at or before `position` that has a snapshot; null when that one does not read. */
function snapshotBefore(
  file: DocFile,
  docId: string,
  position: VersionPosition,
): VersionContent | null {
  const newest = file.history.latestSnapshotAtOrBefore(docId, position);
  if (newest === null) return null;
  try {
    return readSnapshot(file, newest.ref);
  } catch (error) {
    // a damaged earlier snapshot leaves who wrote each block unknown, not this content unread
    if (isStorageError(error) && error.code === "corrupt") return null;
    throw error;
  }
}

function contentFromLog(
  file: DocFile,
  docId: string,
  position: VersionPosition,
  author: VersionAuthor | null,
  requireComplete = true,
  replay?: Replay,
): VersionContent | null {
  const row = file.log.get(docId);
  if (row === null) return null;
  const doc = docAt(file, row, position, requireComplete, replay);
  if (doc === null) return null;
  try {
    if (requireComplete && doc.hasPendingStructs()) {
      if (replay) replay.prefix = null;
      return null;
    }
    const content = contentOfDoc(doc, row, {});
    const previous = snapshotBefore(file, docId, position);
    const authors =
      content.rundown !== undefined
        ? carryRundownAuthors(content.rundown, previous, author)
        : carryAuthors(previous, content.blocks, author);
    return { ...content, authors };
  } finally {
    if (replay?.prefix?.doc !== doc) doc.destroy();
  }
}

/**
 * The document at `position`; null past the head, for a missing dependency or after a log gap. Its
 * authors are those of the newest snapshot before it, for the blocks it holds unchanged; none
 * when that snapshot does not read.
 * Throws StorageError("corrupt") (`corruptError`) for a row in reach that does not verify.
 */
export function contentAt(
  file: DocFile,
  docId: string,
  position: VersionPosition,
): VersionContent | null {
  return contentFromLog(file, docId, position, null);
}

/**
 * A snapshot version from its chunks; a log version from its position, each block it changed
 * written by its summary's one author, else by its maker, at its time. Null for a version that
 * has neither, or whose position `contentAt` cannot reach. The copy before healing records
 * the remaining readable state by design. Every other version needs the complete log.
 */
export function materializeVersion(
  file: DocFile,
  version: VersionRow,
): VersionContent | null {
  return materialize(file, version);
}

/** Keep only the current complete prefix while fixing versions in log order.
 * Each next version reads the snapshot and author information committed by its predecessor. */
export function* readForMaintenance(
  file: DocFile,
  entries: readonly { version: VersionRow; at: VersionPosition }[],
) {
  const replay: Replay = { prefix: null };
  try {
    for (const { version, at } of entries)
      yield { version, at, content: materialize(file, version, replay) };
  } finally {
    replay.prefix?.doc.destroy();
  }
}

function materialize(
  file: DocFile,
  version: VersionRow,
  replay?: Replay,
): VersionContent | null {
  const snapshot = file.history.snapshotOf(version.id);
  if (snapshot !== null) return readSnapshot(file, snapshot.ref);
  const { docId, generation, seq } = version;
  if (generation === null || seq === null) return null;
  const authorIds = file.history.summary(version.id)?.authorIds ?? [];
  const userId = soleAuthor(authorIds, version.createdByUserId);
  return contentFromLog(
    file,
    docId,
    { generation, seq },
    { userId, at: version.createdAt },
    version.kind !== "pre_heal",
    version.kind === "pre_heal" ? undefined : replay,
  );
}
