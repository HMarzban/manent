// A second local editor checks the original writer's durable position before
// reconciling their own copy. No other person's contents are used as a draft.
import { ConnectError } from "@manent/sync-client";
import type { DocMeta, DocHandle } from "@manent/sync-client";
import { readStateVector } from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import { keepPausedTyping } from "./paused-typing.ts";
import type { Storage } from "@manent/storage";
import type { NodeRecords } from "../records/ports.ts";
import type { UpstreamFactory } from "../node/ports.ts";
import type { RelayPause } from "../upstream/stored-shapes.ts";

/** One room can have several local editors. Their copies of its first pause must agree. */
function samePause(a: RelayPause, b: RelayPause): boolean {
  return (
    a.userId === b.userId &&
    a.generation === b.generation &&
    a.seq === b.seq &&
    Object.keys(a.clocks).length === Object.keys(b.clocks).length &&
    Object.entries(a.clocks).every(([id, clock]) => b.clocks[id] === clock)
  );
}

export function createPausedRooms(ports: {
  records: NodeRecords;
  storage: Storage;
  upstream: UpstreamFactory;
  clock: { now(): number };
  ownerOf(docId: string, clientId: number): string | null;
  openPrevious(userId: string, docId: string): Promise<void>;
}) {
  const { storage, records, upstream } = ports;
  const active = new Map<string, RelayPause>();

  function current(docId: string) {
    const place = storage.directory.placeOf(docId);
    if (place?.kind !== "script") return null;
    const file = storage.open(place.home);
    const row = file.log.get(docId);
    return row && { file, row };
  }

  function valid(docId: string, pause: RelayPause): boolean {
    const held = current(docId);
    if (held === null || held.row.generation > pause.generation) return false;
    if (
      held.row.generation !== pause.generation ||
      held.row.headSeq < pause.seq
    )
      throw new ConnectError("unreachable");
    return true;
  }

  return {
    /** Keep the first boundary if the cloud moves again during the pause. */
    capture(docId: string, userId: string) {
      const anchor = records.docState(docId);
      if (!anchor) return;
      let pause = active.get(docId);
      if (!pause) {
        const held = current(docId);
        if (!held) return;
        const { generation, headSeq: seq } = held.row;
        const clocks = Object.fromEntries(
          [...held.file.log.ledger(docId)].map(([clientId, entry]) => [
            clientId,
            entry.ackedClock,
          ]),
        );
        pause = { userId, generation, seq, clocks };
        active.set(docId, pause);
      }
      return pause;
    },
    stored(docId: string, meta?: DocMeta): boolean {
      const expected = active.get(docId);
      const saved = meta?.relayPause;
      return !expected || (saved !== undefined && samePause(saved, expected));
    },
    async resume(
      docId: string,
      userId: string,
      meta: DocMeta,
    ): Promise<RelayPause | null> {
      const anchor = records.docState(docId);
      if (!anchor || !current(docId)) return null;
      let pause: RelayPause | undefined;
      let writerPresent = false;
      for (const { userId: actor } of storage.directory.rolesOf(docId)) {
        if (!records.person(actor)) continue;
        const saved =
          actor === userId
            ? meta
            : (await upstream.store(actor).documents()).find(
                (row) => row.docId === docId,
              );
        const mark = saved?.relayPause;
        if (!mark || !valid(docId, mark)) continue;
        if (pause && !samePause(mark, pause))
          throw new ConnectError("unreachable");
        writerPresent ||= mark.userId === actor;
        pause = mark;
      }
      if (!pause) return null;
      if (!writerPresent || meta.generation < anchor.generation)
        throw new ConnectError("unreachable");
      if (pause.userId === userId) {
        active.set(docId, pause);
        return pause;
      }
      const prior = records.person(pause.userId);
      const role = storage.directory.roleOf(docId, pause.userId)?.role;
      if (
        !prior?.cloudToken ||
        !prior.wantsCloud ||
        (role !== "edit" && role !== "owner")
      )
        throw new ConnectError("unreachable");
      await ports.openPrevious(pause.userId, docId);
      if (valid(docId, pause)) throw new ConnectError("unreachable");
      return null;
    },
    async interrupted(
      userId: string,
      handle: DocHandle,
      meta: DocMeta,
      readNode: () => CrdtDoc | null,
    ): Promise<boolean> {
      const { docId } = handle;
      const pause = await this.resume(docId, userId, meta);
      const node = readNode();
      if (node === null) return false;
      try {
        const nodeVector = readStateVector(node.encodeStateVector());
        const upstreamVector = readStateVector(
          handle.doc().encodeStateVector(),
        );
        // With no durable marker, the pre-existing same-history test is
        // sufficient only for a fresh client the node never issued.
        const missed = meta.clientIds.some(
          (id) =>
            (upstreamVector.get(id) ?? 0) > 0 &&
            !nodeVector.has(id) &&
            ports.ownerOf(docId, id) === null,
        );
        if (pause)
          keepPausedTyping({
            node,
            handle,
            nodeVector,
            upstreamVector,
            clocks: pause.clocks,
            meta,
            ownerOf: ports.ownerOf,
            records,
            now: ports.clock.now(),
          });
        return pause !== null || missed;
      } finally {
        node.destroy();
      }
    },
    finished(docId: string) {
      active.delete(docId);
    },
  };
}
