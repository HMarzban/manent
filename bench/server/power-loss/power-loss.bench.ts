// The real server's data directory copied 50 times mid-write without stopping it, modelling a
// sudden power cut: a fresh server opened on each copy must hold every acknowledged marker.
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRng } from "@manent/demo";
import { blockText, blockView } from "@manent/schema";
import type { DocHandle } from "@manent/sync-client";
import { createBot, startTestServer } from "@manent/testkit";
import type { Bot, TestServer } from "@manent/testkit";
import { benchMode } from "../../env.ts";
import type { Measurement, Scenario } from "../../harness.ts";
import { delay, docIdOf, shareScript, until } from "../support.ts";
import { createCutReport } from "./report.ts";

const CUTS_BY_MODE = { quick: 5, standard: 50, full: 50 } as const;
const EDITORS = ["dana", "sam", "priya"] as const;
const TYPING_MS = 5;
const SEED = 4747;
const READ_TIMEOUT_MS = 30_000;

/** Copies the server's live files into the directory opened by the recovery reader. */
export async function copyCut(
  source: string,
  destination: string,
): Promise<void> {
  await cp(source, destination, {
    recursive: true,
    // SQLite recreates this volatile WAL index on recovery. Windows locks it while in use.
    filter: (file) => !file.endsWith(".sqlite-shm"),
  });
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
    const held = new Set(
      view.blocks.get().map((block) => blockText(blockView(block))),
    );
    record(held);
  } finally {
    await reader?.close();
    await copyServer.stop();
  }
}

/** Every marker acknowledged before a live data-directory copy that a fresh server on the copy does not find. */
async function lostAcrossCuts(
  server: TestServer,
  cuts: number,
): Promise<Measurement[]> {
  const docId = docIdOf(0);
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
          () => bot.typeLine(handle, `${userId} ${typed++}`),
          TYPING_MS,
        ),
      );
    }
    const rng = createRng(SEED);
    const report = createCutReport();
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
        await copyCut(server.dataDir, copyDir);
        await readCopy(copyDir, docId, (held) =>
          report.record(acknowledged, held, writers),
        );
      } finally {
        await removeCutTree(copyDir);
      }
    }
    return report.measurements();
  } finally {
    for (const timer of timers) clearInterval(timer);
    for (const stop of stops) stop();
    await Promise.all(bots.map((bot) => bot.close()));
  }
}

/** Windows can briefly retain an open directory after the reader exits. Never repeat a cut. */
export async function removeCutTree(dir: string, remove = rm): Promise<void> {
  for (let retry = 0; ; retry++) {
    try {
      await remove(dir, { recursive: true, force: true });
      return;
    } catch (cause) {
      if (
        retry >= 10 ||
        !(cause instanceof Error) ||
        !("code" in cause) ||
        cause.code !== "EBUSY"
      )
        throw cause;
      await delay(100);
    }
  }
}

const scenario: Scenario = {
  id: "server.power-loss",
  workload: null,
  processes: 1,
  async run(): Promise<Measurement[]> {
    const cuts = CUTS_BY_MODE[benchMode()];
    const dataDir = await mkdtemp(join(tmpdir(), "manent-power-loss-"));
    const server = await startTestServer({ dataDir });
    try {
      return await lostAcrossCuts(server, cuts);
    } finally {
      await server.stop();
      await removeCutTree(dataDir);
    }
  },
};

export default scenario;
