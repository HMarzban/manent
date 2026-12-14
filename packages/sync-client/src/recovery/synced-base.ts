// What this device knows the server holds of a document: the synced base the store gave, with
// every server update received since and every own update the server acknowledged.
import { createDoc, loadDoc, mergeUpdates, scriptBody } from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import type { DocJSON } from "@manent/schema";
import type { LoadedDocument, StoredUpdate } from "../ports/ports.ts";
import { applyForOverlaps } from "../review/overlaps.ts";
import type { Leftover } from "./recover.ts";

/** A heal push sent and not yet answered. */
interface Heal {
  clientSeq: number;
  update: Uint8Array;
}

/**
 * What the store holds of the server's document: its synced base, if a
 * checkpoint has made one, with every update stored since that the server
 * holds, which a checkpoint takes into the synced base only while nothing
 * waits. Null when it holds none, or when its only checkpoint was made while
 * changes waited.
 */
export function storedBase(loaded: LoadedDocument | null): Uint8Array | null {
  if (loaded === null) return null;
  const { syncedBase, checkpoint, entries } = loaded;
  if (syncedBase === null && checkpoint !== null) return null;
  const held = entries.flatMap((e) =>
    e.kind === "update" && e.acked ? [e.update] : [],
  );
  const parts = syncedBase === null ? held : [syncedBase, ...held];
  return parts.length === 0 ? null : mergeUpdates(parts);
}

/**
 * The common ancestor a recovery and a reconnect merge this device's changes
 * and the server's against. The document is loaded at first use, so a session
 * that takes nothing never holds a second copy.
 */
export class SyncedBase {
  /** The heal push in flight; null when none is. */
  heal: Heal | null = null;
  private doc: CrdtDoc | null = null;

  /** `start`: the store's synced base; null when there is none. */
  constructor(private start: Uint8Array | null) {}

  /** The base with everything it took; null when nothing was ever synced. */
  state(): Uint8Array | null {
    return this.doc?.encodeState() ?? this.start;
  }

  /** The base it started from, the store's or the last whole state a recovery or a move loaded, without what it took since. */
  startState(): Uint8Array | null {
    return this.start;
  }

  /** The script the base holds; an empty one when nothing was ever synced. */
  content(): DocJSON {
    return scriptBody(this.loaded()).materialize();
  }

  /** The base's state vector; null when nothing was ever synced. */
  vector(): Uint8Array | null {
    if (this.doc === null && this.start === null) return null;
    return this.loaded().encodeStateVector();
  }

  /** A server update. */
  take(update: Uint8Array): void {
    this.loaded().applyUpdate(update);
  }

  /** The server's step 2 of a reconnect, which the base takes: the overlaps it makes with `mine`, the content before it; none without mine. */
  stepTwo(
    update: Uint8Array,
    mine: DocJSON | null,
    own: readonly number[],
  ): Leftover[] {
    if (mine !== null && this.doc !== null && !this.doc.hasPendingStructs())
      return applyForOverlaps(this.doc, update, mine, own);

    const state = mine === null ? null : this.state();
    if (state === null || mine === null) {
      this.take(update);
      return [];
    }
    // Keep the independent snapshot when the base still awaits a dependency
    // (including a deletion), or we have only the original stored bytes.
    const scratch = loadDoc(state);
    try {
      const found = applyForOverlaps(scratch, update, mine, own);
      this.take(update);
      return found;
    } finally {
      scratch.destroy();
    }
  }

  /** The requests through `clientSeq` are acknowledged: the heal push and the own updates of `waiting` they cover join the base. */
  acknowledged(clientSeq: number, waiting: readonly StoredUpdate[]): void {
    const { heal } = this;
    if (heal !== null && clientSeq >= heal.clientSeq) {
      this.heal = null;
      this.take(heal.update);
    }
    for (const e of waiting) if (e.localSeq <= clientSeq) this.take(e.update);
  }

  /** The server's whole state, as a recovery or a move loads it, is the base from now on. */
  reset(state: Uint8Array): void {
    this.doc?.destroy();
    this.doc = null;
    this.start = state;
    this.heal = null;
  }

  private loaded(): CrdtDoc {
    this.doc ??= this.start === null ? createDoc() : loadDoc(this.start);
    return this.doc;
  }
}
