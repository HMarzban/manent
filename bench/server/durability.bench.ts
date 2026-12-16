// The real server killed 200 times while three editors type a marker line every 5 ms: after each
// restart a reader on a fresh device looks for every marker acknowledged before the kill.
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRng } from "@manent/demo";
import { blockView } from "@manent/schema";
import type { BlockJSON } from "@manent/schema";
import { createBot, removeTempTree, startTestServer } from "@manent/testkit";
import type { Bot, TestServer } from "@manent/testkit";
import { benchMode } from "../env.ts";
import { FIXTURES, markerLines } from "./power-loss/readout.ts";
import type { Measurement, Scenario } from "../harness.ts";
import { delay, docIdOf, shareScript, until } from "./support.ts";

const KILLS = 200;
const EDITORS = ["dana", "sam", "priya"] as const;
const TYPING_MS = 5;
const SEED = 4747;
const READ_TIMEOUT_MS = 30_000;

/** A later successful read cannot erase a marker missed by an earlier one. */
export function createCrashReport(mode: ReturnType<typeof benchMode>) {
  const lost = new Set<string>();
  const acknowledgedCounts: number[] = [];
  const missingCounts: number[] = [];
  const { linesPerBlock } = FIXTURES[mode];
  return {
    linesPerBlock,
    record(acknowledged: readonly string[], blocks: readonly BlockJSON[]) {
      const held = new Set(
        blocks.flatMap((block) => markerLines(blockView(block), mode)),
      );
      const missing = acknowledged.filter((marker) => !held.has(marker));
      for (const marker of missing) lost.add(marker);
      acknowledgedCounts.push(acknowledged.length);
      missingCounts.push(missing.length);
    },
    measurements(): Measurement[] {
      return [
        { metric: "acked_lost", unit: "count", samples: [lost.size] },
        {
          metric: "marker_lines_per_block",
          unit: "count",
          samples: [linesPerBlock],
        },
        {
          metric: "kill_acknowledged",
          unit: "count",
          samples: acknowledgedCounts,
        },
        { metric: "kill_missing", unit: "count", samples: missingCounts },
      ];
    },
  };
}

async function crashMeasurements(server: TestServer): Promise<Measurement[]> {
  const report = createCrashReport(benchMode());
  const docId = docIdOf(0);
  await shareScript(server, docId, EDITORS.slice(1));
  const bots: Bot[] = [];
  const timers: Timer[] = [];
  let writing = true;
  try {
    for (const userId of EDITORS) {
      const bot = createBot({
        server,
        userId,
        token: await server.token(userId),
      });
      bots.push(bot);
      const handle = await bot.open(docId);
      let typed = 0;
      timers.push(
        setInterval(() => {
          if (writing)
            bot.typeLine(handle, `${userId} ${typed++}`, report.linesPerBlock);
        }, TYPING_MS),
      );
    }
    const rng = createRng(SEED);
    for (let round = 0; round < KILLS; round++) {
      // the kill lands at an arbitrary step of the write path
      writing = true;
      await delay(rng.int(5, 400));
      await server.kill();
      writing = false;
      const acknowledged = bots.flatMap((bot) => bot.ledger.acknowledged());
      await server.start();
      const reader = createBot({
        server,
        userId: "dana",
        token: await server.token("dana"),
      });
      const view = reader.client.view(docId);
      try {
        await until(() => view.status.get().live, READ_TIMEOUT_MS);
        report.record(acknowledged, view.blocks.get());
      } finally {
        view.close();
        await reader.close();
      }
    }
    return report.measurements();
  } finally {
    for (const timer of timers) clearInterval(timer);
    await Promise.all(bots.map((bot) => bot.close()));
  }
}

const scenario: Scenario = {
  id: "server.durability",
  workload: null,
  processes: 1,
  async run(): Promise<Measurement[]> {
    const dataDir = await mkdtemp(join(tmpdir(), "manent-durability-"));
    const server = await startTestServer({ dataDir });
    try {
      return await crashMeasurements(server);
    } finally {
      await server.stop();
      await removeTempTree(dataDir);
    }
  },
};

export default scenario;
