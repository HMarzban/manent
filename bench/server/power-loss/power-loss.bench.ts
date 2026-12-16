// The real server's data directory copied 50 times mid-write without stopping it, modelling a
// sudden power cut: a fresh server opened on each copy must hold every acknowledged marker.
import { cp, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRng } from "@manent/demo";
import { blockView } from "@manent/schema";
import { withWalReadMarks } from "@manent/storage/testing";
import type { DocHandle } from "@manent/sync-client";
import { createBot, removeTempTree, startTestServer } from "@manent/testkit";
import type { Bot, TestServer } from "@manent/testkit";
import { benchMode } from "../../env.ts";
import type { Measurement, Scenario } from "../../harness.ts";
import { delay, docIdOf, shareScript, until } from "../support.ts";
import { FIXTURES, PROJECT, markerLines } from "./readout.ts";
import { createCutAudit } from "./report.ts";

const EDITORS = ["dana", "sam", "priya"] as const;
const TYPING_MS = 5;
const SEED = 4747;
const READ_TIMEOUT_MS = 30_000;

/** Copies the server's live files into the directory opened by the recovery reader. */
export async function copyCut(
  source: string,
  destination: string,
): Promise<readonly string[]> {
  const copy = () =>
    cp(source, destination, {
      recursive: true,
      // SQLite recreates this volatile WAL index on recovery. Windows locks it while in use.
      filter: (file) => !file.endsWith(".sqlite-shm"),
    });
  // Keep the original unprotected file copy as a separate structural control.
  if (benchMode() === "full") {
    await copy();
    return [];
  }
  return withWalReadMarks(join(source, "data"), copy);
}

/** Opens a fresh server on a snapshot directory and records the first live view. */
async function readCopy(
  copyDir: string,
  docId: string,
  record: (held: ReadonlySet<string>) => void,
): Promise<void> {
  const copyServer = await startTestServer({ dataDir: copyDir });
  let reader: Bot | null = null;
  try {
    reader = createBot({
      server: copyServer,
      userId: "dana",
      token: await copyServer.token("dana"),
    });
    const view = reader.client.view(docId);
    await until(() => view.status.get().live, READ_TIMEOUT_MS);
    const mode = benchMode();
    const held = new Set(
      view.blocks.get().flatMap((block) => markerLines(blockView(block), mode)),
    );
    record(held);
  } finally {
    try {
      await reader?.close();
    } finally {
      await copyServer.stop();
    }
  }
}

/** Keep the writers running across every copy and its fresh-server read. */
async function observeCuts(
  server: TestServer,
  cuts: number,
  linesPerBlock: number,
  docId: string,
  audit: ReturnType<typeof createCutAudit>,
): Promise<number[]> {
  const marks: number[] = [];
  await shareScript(server, docId, EDITORS.slice(1));
  const bots: Bot[] = [];
  const timers: Timer[] = [];
  const handles: DocHandle[] = [];
  const stops: (() => void)[] = [];
  let rejected = 0;
  let recovered = 0;
  try {
    for (const userId of EDITORS) {
      const bot = createBot({
        server,
        userId,
        token: await server.token(userId),
      });
      bots.push(bot);
      const handle = await bot.open(docId);
      handles.push(handle);
      stops.push(
        handle.on((event) => {
          if (event.type === "rejected") rejected++;
          if (event.type === "recovered") recovered += event.items.length;
        }),
      );
      let typed = 0;
      timers.push(
        setInterval(
          () => bot.typeLine(handle, `${userId} ${typed++}`, linesPerBlock),
          TYPING_MS,
        ),
      );
    }
    const rng = createRng(SEED);
    for (let round = 0; round < cuts; round++) {
      // the snapshot lands at an arbitrary step of the write path while the server keeps running
      await delay(rng.int(5, 400));
      const acknowledged = bots.flatMap((bot) => bot.ledger.acknowledged());
      // Sample at the same instant as the ledger. This sequence is a high-water mark,
      // not proof that an individual line received a wire acknowledgement.
      const writers = {
        maxServerSeq: Math.max(
          ...handles.map((handle) => handle.lastServerSeq() ?? 0),
        ),
        rejected,
        recovered,
      };
      const copyDir = await mkdtemp(join(tmpdir(), "manent-power-loss-copy-"));
      try {
        await audit.observe({
          source: server.dataDir,
          target: copyDir,
          acknowledged,
          writers,
          copy: async () => {
            const held = await copyCut(server.dataDir, copyDir);
            if (benchMode() !== "full" && !held.includes(PROJECT))
              throw new Error("the live project WAL had no read mark");
            marks.push(held.length);
          },
          read: (record) => readCopy(copyDir, docId, record),
        });
      } finally {
        await removeTempTree(copyDir);
      }
    }
    return marks;
  } finally {
    for (const timer of timers) clearInterval(timer);
    for (const stop of stops) stop();
    await Promise.all(bots.map((bot) => bot.close()));
  }
}

const scenario: Scenario = {
  id: "server.power-loss",
  workload: null,
  processes: 1,
  async run(): Promise<Measurement[]> {
    const { cuts, linesPerBlock } = FIXTURES[benchMode()];
    const dataDir = await mkdtemp(join(tmpdir(), "manent-power-loss-"));
    const server = await startTestServer({ dataDir });
    const docId = docIdOf(0);
    const audit = createCutAudit(docId, server);
    let result: Measurement[];
    let marks: number[];
    try {
      marks = await observeCuts(server, cuts, linesPerBlock, docId, audit);
    } finally {
      try {
        result = await audit.finish(server);
      } finally {
        await removeTempTree(dataDir);
      }
    }
    return [
      ...result,
      {
        metric: "cut_wal_read_marks",
        unit: "count",
        samples: marks,
      },
      {
        metric: "marker_lines_per_block",
        unit: "count",
        samples: [linesPerBlock],
      },
    ];
  },
};

export default scenario;
