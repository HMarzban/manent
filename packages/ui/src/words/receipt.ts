// The receipt of a reconnect: what it synced, what overlaps and what could not be placed.

import { formatCount } from "./format.ts";

export interface ReceiptWords {
  readonly synced: (n: number) => string;
  readonly overlaps: (n: number) => string;
  readonly unplaced: (n: number) => string;
}

export const RECEIPT_WORDS = Object.freeze({
  synced: (n: number): string =>
    n === 1 ? "1 change synced" : `${formatCount(n)} changes synced`,
  overlaps: (n: number): string =>
    n === 1
      ? "1 passage overlaps — review"
      : `${formatCount(n)} passages overlap — review`,
  unplaced: (n: number): string =>
    `${formatCount(n)} could not be placed — kept in Recovered text`,
});

/** The parts of a reconnect joined by " · ", a part of 0 left out. There is no count of anything lost: unplaced text is kept. */
export function receiptText(
  counts: {
    synced: number;
    overlaps: number;
    unplaced: number;
  },
  words: ReceiptWords = RECEIPT_WORDS,
): string {
  const { synced, overlaps, unplaced } = counts;
  const parts: string[] = [];
  if (synced > 0) parts.push(words.synced(synced));
  if (overlaps > 0) parts.push(words.overlaps(overlaps));
  if (unplaced > 0) parts.push(words.unplaced(unplaced));
  return parts.join(" · ");
}
