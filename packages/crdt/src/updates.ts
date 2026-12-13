// Updates as bytes: refusing what is not a whole one, merging, and reading what one carries.
import * as Y from "yjs";

/** A Yjs v1 update. */
export type Update = Uint8Array;
export type StateVector = Uint8Array;

/** Bytes that are not a whole update. `cause` is what Yjs threw, when it threw. */
export class CrdtUpdateError extends Error {
  readonly code: "bad_update";

  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "CrdtUpdateError";
    this.code = "bad_update";
  }
}

/**
 * Decodes the whole update before passing it to `fn`, so a cut-off update is
 * refused before anything is applied, and wraps whatever Yjs throws.
 */
export function withWholeUpdate<T>(
  update: Update,
  fn: (decoded: ReturnType<typeof Y.decodeUpdate>) => T,
): T {
  try {
    return fn(Y.decodeUpdate(update));
  } catch (cause) {
    throw new CrdtUpdateError("the bytes are not a whole update", { cause });
  }
}

/** One update with the effect of all of them. */
export function mergeUpdates(updates: readonly Update[]): Update {
  return Y.mergeUpdates([...updates]);
}

/** The clock range, `fromClock` inclusive and `toClock` exclusive, that each client's changes in the update cover. Throws CrdtUpdateError. */
export function updateMeta(
  update: Update,
): { clientId: number; fromClock: number; toClock: number }[] {
  const { from, to } = withWholeUpdate(update, () => Y.parseUpdateMeta(update));
  return [...from].map(([clientId, fromClock]) => ({
    clientId,
    fromClock,
    toClock: to.get(clientId) ?? fromClock,
  }));
}

/**
 * Whether prefix and the remainder of whole make whole byte for byte, including
 * deletions. Compare the raw writes before applying them can collect deleted
 * content. Never merge two overlapping clock ranges to decide which one wins.
 */
export function hasUpdatePrefix(whole: Update, prefix: Update): boolean {
  return withWholeUpdate(prefix, () =>
    withWholeUpdate(whole, () => {
      const { to } = Y.parseUpdateMeta(prefix);
      const suffix = Y.diffUpdate(whole, Y.encodeStateVector(to));
      const rebuilt = Y.mergeUpdates([prefix, suffix]);
      return (
        rebuilt.length === whole.length &&
        rebuilt.every((byte, i) => byte === whole[i])
      );
    }),
  );
}
