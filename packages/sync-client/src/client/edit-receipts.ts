import { mergeUpdates } from "@manent/crdt";
import { isSameValue } from "../outbox/subscribable.ts";
import type { LoadedDocument } from "../ports/ports.ts";
import type { Session } from "../session/session.ts";
import type { TabBody, TabMessage } from "../tabs/messages.ts";

type Edit = Extract<TabMessage, { t: "edit" }>;
type State = "writing" | "refused" | "committed";
interface Author {
  through: number;
  pending: Map<number, State>;
}

/** An older leader can acknowledge a duplicate before its original append.
 * Match the update itself, including deletion-only edits with no new clocks. */
export function holdsEdit(loaded: LoadedDocument, update: Uint8Array): boolean {
  if (
    loaded.entries.some(
      (e) => e.kind === "update" && e.own && isSameValue(e.update, update),
    )
  )
    return true;
  const state = loaded.checkpoint?.state;
  return (
    state !== undefined && isSameValue(mergeUpdates([state, update]), state)
  );
}

/** Start each append immediately. Version one receipts promise that every edit
 * through n is durable, so publish successes in order even if writes finish out
 * of order. Refusals stay in the queue until this session confirms a retry. */
export function editReceipts(session: Session, post: (body: TabBody) => void) {
  const { docId, status } = session.handle;
  const authors = new Map<string, Author>();
  const saved = (to: string, n: number): void =>
    post({ t: "saved", docId, to, n, refused: false });
  const flush = (to: string, author: Author): void => {
    for (const [n, state] of author.pending) {
      if (state !== "committed") break;
      author.pending.delete(n);
      author.through = n;
      saved(to, n);
    }
  };
  let stop: (() => void) | null = null;
  const retry = (): void => {
    if (!status.get().saved) return;
    stop?.();
    stop = null;
    for (const [to, author] of authors) {
      for (const [n, state] of author.pending)
        if (state === "refused") author.pending.set(n, "committed");
      flush(to, author);
    }
  };
  return {
    append(edit: Edit) {
      const { from, n } = edit;
      const author = authors.get(from) ?? {
        through: 0,
        pending: new Map<number, State>(),
      };
      if (n <= author.through) return saved(from, n);
      if (author.pending.has(n)) return;
      authors.set(from, author);
      author.pending.set(n, "writing");
      void session.edit(edit, edit.generation).then((refused) => {
        if (authors.get(from) !== author) return;
        if (refused && !status.get().saved) {
          author.pending.set(n, "refused");
          stop ??= status.subscribe(retry);
          // Status already carries not_saved. Older followers discard a
          // numbered edit even if its receipt says the write was refused.
          return;
        }
        author.pending.set(n, "committed");
        flush(from, author);
      });
    },
    forget(tabId: string) {
      authors.delete(tabId);
    },
    dispose() {
      authors.clear();
      stop?.();
    },
  };
}
