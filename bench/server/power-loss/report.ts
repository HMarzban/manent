// Keep the union used by the durability budget, plus anonymous counts in cut order.
// A successful later cut cannot clear an earlier miss.
import type { Measurement } from "../../harness.ts";

export function createCutReport() {
  const lost = new Set<string>();
  const counts: Record<string, number[]> = {};
  function count(metric: string, value: number) {
    (counts[metric] ??= []).push(value);
  }
  return {
    record(
      acknowledged: readonly string[],
      held: ReadonlySet<string>,
      writers: { maxServerSeq: number; rejected: number; recovered: number },
    ) {
      const missing = acknowledged.filter((marker) => !held.has(marker));
      for (const marker of missing) lost.add(marker);
      count("cut_acknowledged", acknowledged.length);
      count("cut_missing", missing.length);
      count("cut_distinct_lines", held.size);
      count("cut_max_server_seq", writers.maxServerSeq);
      count("cut_rejections", writers.rejected);
      count("cut_recovered", writers.recovered);
    },
    measurements(): Measurement[] {
      return [
        { metric: "acked_lost", unit: "count", samples: [lost.size] },
        ...Object.entries(counts).map(([metric, samples]): Measurement => ({
          metric,
          unit: "count",
          samples,
        })),
      ];
    },
  };
}
