// Keep the union used by the durability budget, plus anonymous counts in cut order.
// A successful later cut cannot clear an earlier miss.
import { createTempTrees } from "@manent/testkit";
import type { TestServer } from "@manent/testkit";
import type { Measurement } from "../../harness.ts";
import { cloneProject, compareJournals, sampleHeaders } from "./readout.ts";

interface Writers {
  maxServerSeq: number;
  rejected: number;
  recovered: number;
}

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
      writers: Writers,
    ) {
      const missing = acknowledged.filter((marker) => !held.has(marker));
      for (const marker of missing) lost.add(marker);
      count("cut_acknowledged", acknowledged.length);
      count("cut_missing", missing.length);
      count("cut_distinct_lines", held.size);
      count("cut_max_server_seq", writers.maxServerSeq);
      count("cut_rejections", writers.rejected);
      count("cut_recovered", writers.recovered);
      return missing;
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

interface Cut {
  source: string;
  target: string;
  acknowledged: readonly string[];
  writers: Writers;
  copy(): Promise<void>;
  read(record: (held: ReadonlySet<string>) => void): Promise<void>;
}

type Phase = "copy" | "reader" | "closing" | "complete";
interface Incident {
  phase: Phase;
  counts: Record<string, number | null>;
  dir: string | null;
  check: readonly string[];
}

export function createCutAudit(docId: string, source: Pick<TestServer, "pid">) {
  let writerPid: number | null = null;
  const report = createCutReport();
  const incidents: Incident[] = [];
  const scratch = createTempTrees("manent-cut-report-");
  let index = 0;

  return {
    async observe(cut: Cut) {
      // Sharing the script restarts the setup server before the first observation.
      if (index === 0) writerPid = source.pid;
      const before = sampleHeaders(cut.source);
      const counts: Incident["counts"] = {
        cut: ++index,
        acknowledged: cut.acknowledged.length,
        max_server_seq: cut.writers.maxServerSeq,
        rejected: cut.writers.rejected,
        recovered: cut.writers.recovered,
        missing: null,
        pages_before: before.pages,
        pages_copy: null,
        pages_after: null,
        wal_changed: null,
        wal_matches_after: null,
      };
      // Reopening an unchanged folder can look perfect after the writer exits.
      const requireWriter = () => {
        if (writerPid !== null && source.pid === writerPid) return;
        counts.writer_running = 0;
        throw new Error(`the original writer stopped during cut ${index}`);
      };
      let check = cut.acknowledged;
      let phase: Phase = "copy";
      try {
        requireWriter();
        await cut.copy();
        const after = sampleHeaders(cut.source);
        const copied = sampleHeaders(cut.target);
        counts.pages_copy = copied.pages;
        counts.pages_after = after.pages;
        if (after.salt && before.salt)
          counts.wal_changed = Number(after.salt !== before.salt);
        if (after.salt && copied.salt)
          counts.wal_matches_after = Number(copied.salt === after.salt);
        phase = "reader";
        await cut.read((held) => {
          check = report.record(cut.acknowledged, held, cut.writers);
          counts.missing = check.length;
          phase = "closing";
        });
        requireWriter();
        phase = "complete";
      } finally {
        // Save the first miss, plus the cut that stopped the run if different.
        if (phase !== "complete" || (check.length > 0 && !incidents.length)) {
          const dir =
            phase === "copy" ? null : await cloneProject(scratch, cut.target);
          incidents.push({ phase, counts, dir, check });
        }
      }
    },
    async finish(
      writer: Pick<TestServer, "dataDir" | "stop">,
      tell: (line: string) => void = console.error,
    ): Promise<Measurement[]> {
      const result = report.measurements();
      try {
        await writer.stop();
        if (!incidents.length) return result;
        const closed = await cloneProject(scratch, writer.dataDir);
        const recorded = result.find((m) => m.metric === "acked_lost")
          ?.samples[0];
        for (const { phase, counts, dir, check } of incidents) {
          Object.assign(counts, compareJournals(docId, dir, closed, check));
          // On interruption the harness retains stderr in place of measurements.
          if (phase !== "complete" || incidents.length > 1) {
            tell(
              JSON.stringify({ phase, ...counts, recorded_union: recorded }),
            );
            continue;
          }
          for (const [name, value] of Object.entries(counts)) {
            if (value !== null)
              result.push({
                metric: "first_miss_" + name,
                unit: "count",
                samples: [value],
              });
          }
        }
      } finally {
        await scratch
          .removeAll()
          .catch(() => tell("power-loss diagnostic cleanup unavailable"));
      }
      return result;
    },
  };
}
