// 200 bots on fresh devices join a room on the real server holding a 120-page script, at seeded
// moments within 5 seconds, each leaving once synced: the longest any of them took from its join
// until it was synced.
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DEMO_USER_IDS, createRng } from "@manent/demo";
import type { DocStatus, LinkFacts } from "@manent/sync-client";
import { createBot, removeTempTree, startTestServer } from "@manent/testkit";
import type { Bot, TestServer } from "@manent/testkit";
import type { Measurement, Scenario } from "../harness.ts";
import { sampleMs } from "../measure.ts";
import {
  OWNER,
  delay,
  docIdOf,
  scriptOfPages,
  shareScript,
  stateOf,
  until,
} from "./support.ts";

const BOTS = 200;
const STORM_MS = 5_000;
const SYNC_TIMEOUT_MS = 30_000;
const SEED = 4747;

interface Observation {
  status: Pick<
    DocStatus,
    "link" | "docSync" | "waiting" | "neverSynced" | "side"
  >;
  issue: LinkFacts["issue"];
}

/** From a bot's join on a fresh device until it is synced, in ms; it leaves before this resolves. */
async function joinTime(
  server: TestServer,
  docId: string,
  person: { userId: string; token: string },
  observations: Map<unknown, Observation>,
): Promise<number> {
  const joined: Bot[] = [];
  try {
    return await sampleMs(async () => {
      const bot = createBot({ server, ...person });
      joined.push(bot);
      const handle = await bot.open(docId);
      try {
        await until(() => handle.status.get().synced, SYNC_TIMEOUT_MS);
      } catch (cause) {
        // Record before closing the client, which drops the link.
        try {
          observations.set(cause, {
            status: handle.status.get(),
            issue: bot.client.link.get().issue,
          });
        } catch {
          // No observation can replace the original refusal or timeout.
        }
        throw cause;
      }
    });
  } finally {
    await Promise.all(joined.map((bot) => bot.close()));
  }
}

/**
 * Each bot is one of the demo's six people, drawn by the seeded generator, and leaves once synced:
 * the server admits 32 connections per person, fewer than 200 for six people.
 */
async function lastSyncedMs(server: TestServer): Promise<number> {
  const docId = docIdOf(0);
  const editors = DEMO_USER_IDS.filter((userId) => userId !== OWNER);
  await shareScript(server, docId, editors, stateOf(scriptOfPages(120)));
  const people = await Promise.all(
    DEMO_USER_IDS.map(async (userId) => ({
      userId,
      token: await server.token(userId),
    })),
  );
  const rng = createRng(SEED);
  const observations = new Map<unknown, Observation>();
  const joins = Array.from({ length: BOTS }, async () => {
    const person = rng.pick(people);
    await delay(rng.int(0, STORM_MS));
    return joinTime(server, docId, person, observations);
  });
  const settled = await Promise.allSettled(joins);
  return lastSynced(settled, observations);
}

/** All joins count. Include only the first rejected join’s status, in fixture order. */
export function lastSynced(
  settled: readonly PromiseSettledResult<number>[],
  observations: ReadonlyMap<unknown, Observation>,
): number {
  const times: number[] = [];
  for (const outcome of settled) {
    if (outcome.status === "rejected") {
      const cause: unknown = outcome.reason;
      let message = "a bot of the join storm was never synced";
      const observed = observations.get(cause);
      if (observed) {
        const { link, docSync, neverSynced, waiting, side } = observed.status;
        const rejected = settled.filter((s) => s.status === "rejected").length;
        message +=
          " " +
          JSON.stringify({
            rejected,
            link,
            docSync,
            neverSynced,
            waiting,
            side,
            issue: observed.issue,
          });
      }
      throw new Error(message, { cause });
    }
    times.push(outcome.value);
  }
  return Math.max(...times);
}

const scenario: Scenario = {
  id: "server.join-storm",
  workload: null,
  processes: 5,
  async run(): Promise<Measurement[]> {
    const dataDir = await mkdtemp(join(tmpdir(), "manent-join-storm-"));
    const server = await startTestServer({ dataDir });
    try {
      return [
        {
          metric: "last_synced_ms",
          unit: "ms",
          samples: [await lastSyncedMs(server)],
        },
      ];
    } finally {
      await server.stop();
      await removeTempTree(dataDir);
    }
  },
};

export default scenario;
