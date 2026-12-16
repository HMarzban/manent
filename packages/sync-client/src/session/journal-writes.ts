// A desktop relay can replace its document while the node still has edits
// to commit. The new history cannot advance the old outbox if reset refuses.
import type { StoreError } from "../ports/ports.ts";

type Write = Promise<void | StoreError>;
export type SendDelay = (ready: () => void) => void;

export class JournalWrites {
  private readonly pending = new Set<Write>();
  private replacement: Write | null = null;
  blocked = false;
  private readonly delayed = new Set<number>();

  // The slow link delays only transmission. A restart can read the journal.
  hold(seq: number, schedule: SendDelay, send: () => void): void {
    this.delayed.add(seq);
    let queued = false;
    schedule(() => {
      if (this.delayed.delete(seq) && queued) send();
    });
    queued = true;
  }

  firstBlocked(unsettled: ReadonlySet<number>, first = Infinity): number {
    for (const seq of unsettled) if (seq < first) first = seq;
    for (const seq of this.delayed) if (seq < first) first = seq;
    return first;
  }

  constructor(private failed: (error: unknown) => StoreError) {}

  written(): Promise<unknown> {
    return Promise.all(this.pending);
  }

  add(write: () => Promise<void>, replacing: boolean): Write {
    const run = () => write().catch(this.failed);
    const done = this.replacement
      ? this.replacement.then((failure) => failure ?? run())
      : run();
    this.pending.add(done);
    if (replacing) this.replacement = done;
    const finish = () => {
      this.pending.delete(done);
      if (this.replacement === done) this.replacement = null;
    };
    void done.then((failure) => {
      if (replacing && failure !== undefined) this.blocked = true;
      finish();
    }, finish);
    return done;
  }
}
