import { waitingCount } from "@manent/sync-client";
import type { StoredEntry } from "@manent/sync-client";
import { collectEntries, readRecord, transact } from "./idb-tx.ts";
import type { EntryRecord, MetaRecord } from "./idb-tx.ts";

/** Bound both the memory held across writes and the point reads in any one transaction. */
const MAX_WITNESSES = 512;
const MAX_BURST = 32;
const MAX_BYTES = 1024 * 1024;

interface Burst {
  bytes: number;
  readonly rows: EntryRecord[];
  readonly done: Promise<void>;
}

/** Keep sequence numbers for the last document only. A hint never supplies the
 * count or any line IDs: both come from the current transaction's records. */
export class WaitingSummary {
  private docId = "";
  private witnesses: number[] = [];
  private burst: Burst | null = null;

  /** A read of the journal or another write must see edits in call order. */
  seal(): void {
    this.burst = null;
  }

  /** Start the strict write immediately. While its first read is queued, let
   * contiguous edits to the very same line share that commit and its outcome. */
  append(
    entry: EntryRecord,
    webLock: boolean,
    write: (body: (tx: IDBTransaction) => void) => Promise<void>,
  ): Promise<void> {
    const open = this.burst;
    const first = open?.rows[0];
    if (
      open &&
      first?.kind === "update" &&
      entry.kind === "update" &&
      open.bytes + entry.update.byteLength <= MAX_BYTES &&
      first.docId === entry.docId &&
      open.rows.length < MAX_BURST &&
      first.localSeq + open.rows.length === entry.localSeq &&
      first.elements.length === 1 &&
      entry.elements.length === 1 &&
      first.elements[0] === entry.elements[0]
    ) {
      open.bytes += entry.update.byteLength;
      open.rows.push(entry);
      return open.done;
    }
    const rows = [entry];
    const seal = () => {
      if (this.burst?.rows === rows) this.seal();
    };
    const done = write((tx) => this.save(tx, entry, rows, seal));
    if (!webLock || entry.kind !== "update" || entry.elements.length !== 1)
      return done;
    this.burst = { rows, done, bytes: entry.update.byteLength };
    void done.then(seal, seal);
    return done;
  }

  private save(
    tx: IDBTransaction,
    entry: EntryRecord,
    rows: EntryRecord[],
    seal: () => void,
  ): void {
    const { docId, localSeq } = entry;
    const store = tx.objectStore("entries");
    const keys = [store.getKey([docId, localSeq])];
    const previous: IDBRequest<EntryRecord | undefined> = store.get([
      docId,
      localSeq - 1,
    ]);
    store.put(entry);
    keys[0]!.addEventListener("success", () => {
      seal();
      for (const row of rows.slice(1)) {
        keys.push(store.getKey([docId, row.localSeq]));
        store.put(row);
      }
      this.summarize(tx, entry, keys, previous);
    });
  }

  private summarize(
    tx: IDBTransaction,
    entry: EntryRecord,
    keys: IDBRequest<IDBValidKey | undefined>[],
    previous: IDBRequest<EntryRecord | undefined>,
  ): void {
    const { docId } = entry;
    readRecord<MetaRecord>(tx, "meta", docId, (found) => {
      if (found === null) return;
      const saveCount = (count: number): void => {
        if (found.waitingCount !== count)
          tx.objectStore("meta").put({ ...found, waitingCount: count });
      };
      const count = (entries: StoredEntry[]): void => {
        const witnesses: number[] = [];
        const pending = waitingCount(entries, (seq) => {
          if (witnesses.length <= MAX_WITNESSES) witnesses.push(seq);
        });
        this.docId = docId;
        this.witnesses = witnesses.length > MAX_WITNESSES ? [] : witnesses;
        saveCount(pending);
      };
      const prior = previous.result;
      const before = found.waitingCount;
      if (before === undefined || keys.some((key) => key.result !== undefined))
        return collectEntries(tx, docId, count);
      if (before === 0) return count([entry]);
      if (entry.kind === "set") return saveCount(before + 1);
      if (entry.elements.length === 0) return;
      if (
        prior?.kind === "update" &&
        prior.own &&
        !prior.acked &&
        entry.elements.length === 1 &&
        prior.elements.includes(entry.elements[0]!)
      )
        return;
      this.check(tx, entry, before, count, keys.length);
    });
  }

  private check(
    tx: IDBTransaction,
    entry: EntryRecord,
    before: number,
    count: (entries: StoredEntry[]) => void,
    length: number,
  ): void {
    const { docId, localSeq } = entry;
    const scan = () => collectEntries(tx, docId, count);
    const keys = this.witnesses;
    // An earlier transaction may have aborted. Never count this insert as
    // evidence about the journal before it.
    if (
      this.docId !== docId ||
      keys.length === 0 ||
      keys.some((seq) => seq >= localSeq && seq < localSeq + length)
    )
      return scan();
    const rows: StoredEntry[] = [];
    let left = keys.length;
    for (const seq of keys) {
      readRecord<EntryRecord>(tx, "entries", [docId, seq], (row) => {
        if (row !== null) rows.push(row);
        if (--left > 0) return;
        // These rows form a subset of the journal before this insert. It
        // covers every distinct pending line and setting when the counts agree,
        // even after another writer replaced a row or acknowledged a prefix.
        if (waitingCount(rows) !== before) return scan();
        rows.push(entry);
        count(rows);
      });
    }
  }
}

export function legacyCounts(
  db: IDBDatabase,
  records: readonly MetaRecord[],
): Promise<Map<string, number>> {
  return transact(db, ["entries"], "readonly", (tx) => {
    const counts = new Map<string, number>();
    for (const { docId } of records)
      collectEntries(tx, docId, (entries) =>
        counts.set(docId, waitingCount(entries)),
      );
    return () => counts;
  });
}
