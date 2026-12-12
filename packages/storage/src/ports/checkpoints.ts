// The checkpoints a document's state is loaded from.
import type { MeasureRow } from "./measures.ts";

export const CHECKPOINT_FORMAT_VERSION = 1;
export const CHECKPOINTS_KEPT = 3;

/** Disposable caches, separate from the log's transaction. */
export interface Checkpoints {
  /**
   * Hashes the state, and keeps of its generation the newest CHECKPOINTS_KEPT, plus, for each pin of the document
   * in that generation, the newest checkpoint at or before the pin's seq. A supplied
   * measure is stored in the same write when adding or replacing the newest checkpoint.
   */
  put(
    docId: string,
    generation: number,
    seq: number,
    state: Uint8Array,
    measure?: Omit<MeasureRow, "seq">,
  ): void;
  /** The newest whose hash verifies; one that fails is deleted and the next older tried. */
  newest(
    docId: string,
    generation: number,
  ): { seq: number; state: Uint8Array } | null;
  /** As `newest`, among those of the generation whose `seq` is at most `seq`. */
  atOrBefore(
    docId: string,
    generation: number,
    seq: number,
  ): { seq: number; state: Uint8Array } | null;
  /** Keeps the newest checkpoint at or before `seq` while the pin stands; pinning a version again moves its pin. */
  pin(versionId: string, docId: string, generation: number, seq: number): void;
  unpin(versionIds: readonly string[]): void;
  /** Deletes every checkpoint and pin of that generation. */
  purge(docId: string, generation: number): void;
}
