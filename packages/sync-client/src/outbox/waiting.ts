import type { StoredEntry } from "../ports/ports.ts";

/** A setting or an own update still to send, including one with no element IDs. */
export function isWaiting(entry: StoredEntry): boolean {
  return !entry.acked && (entry.kind === "set" || entry.own);
}

/** The journal appends in order and acknowledges a prefix. Only the last edit
 * of each line can remove that line from the count when it is acknowledged. */
export class WaitingChanges {
  private readonly lastEdit = new Map<string, number>();
  private settings = 0;

  get count(): number {
    return this.lastEdit.size + this.settings;
  }

  add(entry: StoredEntry): void {
    if (!isWaiting(entry)) return;
    if (entry.kind === "set") this.settings += 1;
    else for (const id of entry.elements) this.lastEdit.set(id, entry.localSeq);
  }

  remove(entry: StoredEntry): void {
    if (!isWaiting(entry)) return;
    if (entry.kind === "set") this.settings -= 1;
    else
      for (const id of entry.elements)
        if (this.lastEdit.get(id) === entry.localSeq) this.lastEdit.delete(id);
  }

  keepSettings(): void {
    this.lastEdit.clear();
  }
}
