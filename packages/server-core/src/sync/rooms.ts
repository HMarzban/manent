// Rooms: one per document someone has open, holding the live document while anyone edits it.
import { ORIGIN_LOAD, createDoc, discardPending, loadDoc } from "@manent/crdt";
import type { CrdtDoc, DocOptions } from "@manent/crdt";
import type { DocFile, DocumentRow, Home, Storage } from "@manent/storage";
import type { DocKind } from "@manent/sync-protocol";
import { createTokenBucket } from "../limits/bucket.ts";
import type { Access } from "./access.ts";
import { clientIdOf } from "./client-ids.ts";
import type {
  Checkpointer,
  Clock,
  Peer,
  SyncLimits,
  WriteMode,
} from "./ports.ts";

export interface Subscription {
  peer: Peer;
  mode: "edit" | "view";
  access: Access;
  /** A push was refused for good: later pushes and settings are dropped until the next SUBSCRIBE. */
  stalled: boolean;
}

export interface Room {
  readonly docId: string;
  readonly home: Home;
  readonly file: DocFile;
  readonly kind: DocKind;
  /** Asked when the room is created, and again when the service is told the mode changed. */
  mode: WriteMode;
  /** Read again on load and after each commit. */
  row: DocumentRow;
  /** Null while nobody is editing. */
  doc: CrdtDoc | null;
  /** An estimate of the encoded document: the loaded state plus every update applied since. */
  sizeBytes: number;
  /** Updates committed since the last checkpoint was asked for. */
  sinceCheckpoint: number;
  readonly editors: Map<Peer, Subscription>;
  readonly viewers: Map<Peer, Subscription>;
  /** Yjs client id → userId, from the ledger; the service adds what it registers. */
  readonly owners: Map<number, string>;
  /** userId → colour index, from the log; the service adds what it registers. */
  readonly colors: Map<string, number>;
}

export interface Rooms {
  /** The room object, loaded or not; created on first use. RangeError for a document the log does not hold. */
  room(docId: string, home: Home, kind: DocKind): Room;
  /** As room, but null when creation stopped between placement and the log. */
  roomIfPresent(docId: string, home: Home, kind: DocKind): Room | null;
  find(docId: string): Room | null;
  /** Nothing to do when the room is loaded already. */
  load(room: Room): { ok: true } | { ok: false; code: "busy" };
  /** Discards the document and builds it again from the log. */
  reload(room: Room): void;
  /** Reloads the first import without loading a room held only by readers. */
  adopted(room: Room): void;
  /** The log's row and the document it builds, without what the room holds uncommitted; the room is not touched, and the caller destroys the document. */
  committed(room: Room): { row: DocumentRow; doc: CrdtDoc };
  /** Forgets the documents and the rooms; telling their subscribers is the caller's job. */
  drop(rooms: readonly Room[]): void;
  /** The whole document, encoded once per change and reused for every joiner. RangeError for a room not loaded. */
  fullState(room: Room): Uint8Array;
  /** After a commit: the cached state, the size, the row and the checkpoint counter move on. */
  changed(room: Room, updateBytes: number): void;
  /** A subscriber left: the idle timer starts when no editor remains; a room nobody holds and nobody edits is forgotten. */
  left(room: Room): void;
  /** Keep the room loaded until this authority write has finished. */
  writing(room: Room): (activityAt?: number) => void;
  stats(): { rooms: number; loaded: number };
  /** Asks for a checkpoint of every room that changed since its last one, then forgets them all. */
  closeAll(): void;
}

interface Built {
  doc: CrdtDoc;
  sizeBytes: number;
  sinceCheckpoint: number;
}

/**
 * The newest checkpoint that verifies, then the tail after it. A corrupt row is quarantined by the
 * read; structs that waited for it are dropped, and the document is flagged healing at the
 * checkpoint unless the quarantine flagged it already.
 */
function build(file: DocFile, row: DocumentRow, options: DocOptions): Built {
  const { id, generation } = row;
  const checkpoint = file.checkpoints.newest(id, generation);
  const doc =
    checkpoint === null
      ? createDoc(options)
      : loadDoc(checkpoint.state, options);
  const from = checkpoint?.seq ?? 0;
  const tail = file.log.tail(id, generation, from);
  let sizeBytes = checkpoint?.state.byteLength ?? 0;
  for (const { update } of tail.rows) {
    doc.applyUpdate(update, ORIGIN_LOAD);
    sizeBytes += update.byteLength;
  }
  if (discardPending(doc) && file.log.healing(id) === null)
    file.log.flagHealing(id, "quarantine", from);
  return { doc, sizeBytes, sinceCheckpoint: tail.rows.length };
}

function readPeople(room: Room): void {
  for (const [clientId, { userId }] of room.file.log.ledger(room.docId))
    room.owners.set(clientId, userId);
  for (const [userId, color] of room.file.log.colors(room.docId))
    room.colors.set(userId, color);
}

/**
 * `mode` defaults to "authority" for every document. Each document a room builds takes a new client
 * id drawn from `ids`, so that a seeded source gives seeded bytes; without `ids`, Yjs draws it.
 * `forgotten` is told of each room once it is forgotten.
 */
export function createRooms(ports: {
  storage: Storage;
  clock: Clock;
  limits: SyncLimits;
  checkpointer: Checkpointer;
  mode?: (docId: string) => WriteMode;
  ids?: () => string;
  forgotten?: (room: Room) => void;
  retainUntil?: (room: Room) => number;
  pending?: (id: string) => boolean;
}): Rooms {
  const { storage, clock, limits, checkpointer, ids } = ports;
  const modeOf = ports.mode ?? (() => "authority");
  const docOptions = (): DocOptions =>
    ids === undefined ? {} : { clientId: clientIdOf(ids()) };
  const rooms = new Map<string, Room>();
  const encoded = new Map<Room, Uint8Array>();
  const idle = new Map<Room, { at: number; cancel(): void }>();
  const writes = new WeakMap<Room, number>();
  const busy = (room: Room) => writes.has(room) || ports.pending?.(room.docId);
  // a counter, not the clock, so that rooms touched in one instant keep their order
  const touched = new Map<Room, number>();
  let touches = 0;
  const loads = createTokenBucket({
    perSecond: limits.roomLoadsPerSecond,
    burst: limits.roomLoadsPerSecond,
    now: clock.now,
  });

  const touch = (room: Room): void => {
    touched.set(room, ++touches);
  };

  const stopIdle = (room: Room): void => {
    idle.get(room)?.cancel();
    idle.delete(room);
  };

  const forget = (room: Room): void => {
    stopIdle(room);
    encoded.delete(room);
    touched.delete(room);
    if (rooms.get(room.docId) !== room) return;
    rooms.delete(room.docId);
    ports.forgotten?.(room);
  };

  const checkpoint = (room: Room): void => {
    if (room.sinceCheckpoint === 0) return;
    checkpointer.request({ home: room.home, docId: room.docId });
    room.sinceCheckpoint = 0;
  };

  const discard = (room: Room): void => {
    room.doc?.destroy();
    room.doc = null;
    encoded.delete(room);
  };

  // The document can go cold while a live prompter still owns its controls.
  const release = (room: Room): void => {
    if (room.viewers.size > 0) return;
    const until = ports.retainUntil?.(room) ?? 0;
    if (until <= clock.now()) return forget(room);
    const cancel = clock.schedule(() => {
      idle.delete(room);
      if (room.doc === null && room.editors.size === 0) release(room);
    }, until - clock.now());
    idle.set(room, { at: 0, cancel });
  };

  const unload = (room: Room): void => {
    checkpoint(room);
    discard(room);
    stopIdle(room);
    release(room);
  };

  function left(room: Room, activityAt = clock.now()): void {
    if (room.editors.size > 0 || rooms.get(room.docId) !== room) return;
    const at = Math.max(idle.get(room)?.at ?? activityAt, activityAt);
    stopIdle(room);
    if (room.doc === null) return release(room);
    const cancel = clock.schedule(
      () => {
        if (room.editors.size > 0) return stopIdle(room);
        // A later release will schedule from the most recent activity.
        if (writes.has(room)) return;
        if (ports.pending?.(room.docId)) return left(room);
        unload(room);
      },
      Math.max(1, at + limits.roomIdleMs - clock.now()),
    );
    idle.set(room, { at, cancel });
  }

  const rebuild = (room: Room): void => {
    room.row = room.file.log.get(room.docId) ?? room.row;
    const built = build(room.file, room.row, docOptions());
    discard(room);
    room.doc = built.doc;
    room.sizeBytes = built.sizeBytes;
    room.sinceCheckpoint = built.sinceCheckpoint;
    readPeople(room);
    touch(room);
  };

  /** The idlest loaded room without an editor; null when every loaded room has one. */
  const evictable = (): Room | null => {
    let idlest: Room | null = null;
    for (const room of rooms.values()) {
      if (room.doc === null || room.editors.size > 0 || busy(room)) continue;
      if (
        idlest === null ||
        (touched.get(room) ?? 0) < (touched.get(idlest) ?? 0)
      )
        idlest = room;
    }
    return idlest;
  };

  const loadedCount = (): number =>
    [...rooms.values()].filter((room) => room.doc !== null).length;

  const roomIfPresent: Rooms["roomIfPresent"] = (docId, home, kind) => {
    const existing = rooms.get(docId);
    if (existing !== undefined) return existing;
    const file = storage.open(home);
    const row = file.log.get(docId);
    if (row === null) return null;
    const created: Room = {
      docId,
      home: { ...home },
      file,
      kind,
      mode: modeOf(docId),
      row,
      doc: null,
      sizeBytes: 0,
      sinceCheckpoint: 0,
      editors: new Map(),
      viewers: new Map(),
      owners: new Map(),
      colors: new Map(),
    };
    readPeople(created);
    rooms.set(docId, created);
    return created;
  };

  return {
    room(docId, home, kind) {
      const room = roomIfPresent(docId, home, kind);
      if (room === null)
        throw new RangeError(
          `the log of ${home.kind}:${home.id} has no document ${docId}`,
        );
      return room;
    },
    roomIfPresent,
    find: (docId) => rooms.get(docId) ?? null,
    load(room) {
      if (room.doc !== null) return { ok: true };
      const full = loadedCount() >= limits.maxLoadedRooms;
      const victim = full ? evictable() : null;
      if (full && victim === null) return { ok: false, code: "busy" };
      if (!loads.take(1).ok) return { ok: false, code: "busy" };
      if (victim !== null) unload(victim);
      rebuild(room);
      rooms.set(room.docId, room);
      return { ok: true };
    },
    reload: rebuild,
    adopted(room) {
      if (room.doc !== null) return rebuild(room);
      room.row = room.file.log.get(room.docId) ?? room.row;
      readPeople(room);
    },
    committed(room) {
      const row = room.file.log.get(room.docId) ?? room.row;
      return { row, doc: build(room.file, row, docOptions()).doc };
    },
    drop(dropped) {
      for (const room of dropped) {
        discard(room);
        room.editors.clear();
        room.viewers.clear();
        forget(room);
      }
    },
    fullState(room) {
      if (room.doc === null)
        throw new RangeError(`the room of ${room.docId} is not loaded`);
      touch(room);
      const cached = encoded.get(room);
      if (cached !== undefined) return cached;
      const state = room.doc.encodeState();
      encoded.set(room, state);
      return state;
    },
    changed(room, updateBytes) {
      encoded.delete(room);
      room.row = room.file.log.get(room.docId) ?? room.row;
      room.sizeBytes += updateBytes;
      room.sinceCheckpoint += 1;
      touch(room);
      if (room.sinceCheckpoint >= limits.checkpointEvery) checkpoint(room);
    },
    left,
    writing(room) {
      writes.set(room, (writes.get(room) ?? 0) + 1);
      return (activityAt) => {
        const remaining = (writes.get(room) ?? 1) - 1;
        if (remaining === 0) writes.delete(room);
        else writes.set(room, remaining);
        left(room, activityAt);
      };
    },
    stats: () => ({ rooms: rooms.size, loaded: loadedCount() }),
    closeAll() {
      for (const room of rooms.values()) {
        checkpoint(room);
        discard(room);
        forget(room);
      }
    },
  };
}
