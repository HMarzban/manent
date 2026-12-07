// The rows of the demo bar's Timings: this window's performance marks, read as the benchmark reads its samples.
import type { MarkRecord } from "@manent/perf";
import { DEMO_WORDS } from "@manent/ui";
import type { Subscribable, UiWordTables } from "@manent/ui";

type TimingsWords = Pick<
  UiWordTables["demo"],
  "timingRows" | "nothingMeasured" | "stats" | "bytes"
>;

/** The most recent samples of each mark a row is read from. */
export const TIMINGS_WINDOW = 200;
/** How often the open popover reads the marks again. */
export const TIMINGS_REFRESH_MS = 1_000;
/** How often it encodes the document again for Document size: an encoding of a long script costs frames. */
export const DOC_SIZE_REFRESH_MS = 10_000;

/** What Document size is read from: the length of the document's encoded state. */
export interface DocSize {
  liveBytes: number;
}

export interface TimingsRow {
  label: string;
  stats: string;
  /** Median milliseconds when the row measures a latency; null when unmeasured or non-latency. */
  p50Ms: number | null;
}

/** The smallest sample with at least p % of the samples at or below it: the benchmark's nearest rank. */
const nearestRank = (sorted: readonly number[], p: number): number =>
  sorted[Math.max(1, Math.ceil((p * sorted.length) / 100)) - 1]!;

function sortedDurations(
  records: readonly MarkRecord[],
  name: string,
): number[] {
  return records
    .filter((record) => record.name === name)
    .slice(-TIMINGS_WINDOW)
    .map((record) => record.durationMs)
    .toSorted((a, b) => a - b);
}

/** Median keystroke-to-frame time in milliseconds across recent samples; null until a keystroke is measured. */
export function readKeystrokeP50(
  records: readonly MarkRecord[],
): number | null {
  const sorted = sortedDurations(records, "editor.keystroke");
  return sorted.length === 0 ? null : nearestRank(sorted, 50);
}

/**
 * p50, p95 and the count of the mark's last TIMINGS_WINDOW samples. Read here rather than with `timingsOf`: its
 * statistics would join the page's first load, and their intervals would cost the window it measures every second.
 */
function metricOf(
  records: readonly MarkRecord[],
  name: string,
  words: TimingsWords,
): { stats: string; p50Ms: number | null } {
  const sorted = sortedDurations(records, name);
  if (sorted.length === 0) return { stats: words.nothingMeasured, p50Ms: null };
  const p50 = nearestRank(sorted, 50);
  return {
    stats: words.stats(p50, nearestRank(sorted, 95), sorted.length),
    p50Ms: p50,
  };
}

function rowsOf(
  records: readonly MarkRecord[],
  doc: DocSize | null,
  words: TimingsWords,
): TimingsRow[] {
  const [keystrokeLabel, paginationLabel, roundTripLabel, sizeLabel] =
    words.timingRows;
  const keystroke = metricOf(records, "editor.keystroke", words);
  const pagination = metricOf(records, "pagination.engine", words);
  const sync = metricOf(records, "sync.ack", words);
  return [
    {
      label: keystrokeLabel ?? DEMO_WORDS.timingRows[0],
      stats: keystroke.stats,
      p50Ms: keystroke.p50Ms,
    },
    {
      label: paginationLabel ?? DEMO_WORDS.timingRows[1],
      stats: pagination.stats,
      p50Ms: pagination.p50Ms,
    },
    {
      label: roundTripLabel ?? DEMO_WORDS.timingRows[2],
      stats: sync.stats,
      p50Ms: sync.p50Ms,
    },
    {
      label: sizeLabel ?? DEMO_WORDS.timingRows[3],
      stats:
        doc === null
          ? words.nothingMeasured
          : words.bytes(doc.liveBytes / 1000),
      p50Ms: null,
    },
  ];
}

const isSameRows = (a: readonly TimingsRow[], b: readonly TimingsRow[]) =>
  a.length === b.length &&
  a.every(
    (row, i) =>
      row.label === b[i]?.label &&
      row.stats === b[i]?.stats &&
      row.p50Ms === b[i]?.p50Ms,
  );

/**
 * The four rows, read again when at least TIMINGS_REFRESH_MS has passed by `now` since they were last read, and the
 * document's size when DOC_SIZE_REFRESH_MS has; between reads, and while they read the same, the same array, so a
 * component may read it on every render. It tells nobody: whoever draws it draws it again every TIMINGS_REFRESH_MS.
 */
export function createTimingsSource(options: {
  read: () => readonly MarkRecord[];
  doc: () => DocSize | null;
  now: () => number;
  words?: TimingsWords;
}): Subscribable<TimingsRow[]> {
  const words = options.words ?? DEMO_WORDS;
  let readAt = options.now();
  let doc = options.doc();
  let docReadAt = readAt;
  let rows = rowsOf(options.read(), doc, words);
  return {
    get() {
      const now = options.now();
      if (now - readAt < TIMINGS_REFRESH_MS) return rows;
      readAt = now;
      if (now - docReadAt >= DOC_SIZE_REFRESH_MS) {
        docReadAt = now;
        doc = options.doc();
      }
      const next = rowsOf(options.read(), doc, words);
      if (!isSameRows(next, rows)) rows = next;
      return rows;
    },
    subscribe: () => () => {},
  };
}
