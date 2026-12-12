import { waitingCount } from "@manent/sync-client";
import type { StoredEntry } from "@manent/sync-client";
import { collectEntries, readRecord } from "./idb-tx.ts";
import type { EntryRecord, MetaRecord } from "./idb-tx.ts";

/** Bound both the memory held across writes and the point reads in any one transaction. */
const MAX_WITNESSES = 512;

/** Keep sequence numbers for the last document only. A hint never supplies the
 * count or any line IDs: both come from the current transaction's records. */
export class WaitingSummary {
  private docId = "";
  private witnesses: number[] = [];

  /** Save the edit and maintain its summary in one strict transaction. */
  append(tx: IDBTransaction, entry: EntryRecord): void {
    const { docId, localSeq } = entry;
    const store = tx.objectStore("entries");
    // Queue both reads before put. The meta request below runs after all three.
    const replaced = store.getKey([docId, localSeq]);
    const previous: IDBRequest<EntryRecord | undefined> = store.get([
      docId,
      localSeq - 1,
    ]);
    store.put(entry);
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
      if (before === undefined || replaced.result !== undefined)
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
      this.check(tx, entry, before, count);
    });
  }

  private check(
    tx: IDBTransaction,
    entry: EntryRecord,
    before: number,
    count: (entries: StoredEntry[]) => void,
  ): void {
    const { docId, localSeq } = entry;
    const scan = () => collectEntries(tx, docId, count);
    const keys = this.witnesses;
    // An earlier transaction may have aborted. Never count this insert as
    // evidence about the journal before it.
    if (this.docId !== docId || keys.length === 0 || keys.includes(localSeq))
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
