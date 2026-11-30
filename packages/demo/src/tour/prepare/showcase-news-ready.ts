// As Ana, idempotently ensures Lannick One News day D is inside its air window AND story 07 is "changed" for Ch. 08.
import { readRundown, scriptBody, setRundownFields } from "@manent/crdt";
import { blockText, blocksOf } from "@manent/schema";
import type { RundownJSON } from "@manent/schema";
import { seedDoc } from "../../seed/catalogue.ts";
import { SeedDriverError } from "../../seed/driver.ts";
import type { SeedDriver } from "../../seed/driver.ts";
import { replaceBlockText } from "../../seed/steps/replace-block-text.ts";
import { drainUntil } from "../../seed/steps/the-late-desk-rundowns.ts";
import type { TourPreparation } from "./index.ts";
import { READY } from "./seeded-doc.ts";

const ANA = "ana";
const RUNDOWN_KEY = "medium/lannick-one-news/rundowns/day";
const STORY_07_KEY = "medium/lannick-one-news/stories/07";
const FORTY_MINUTES_MS = 40 * 60_000;
const EARLIER_PHRASE = "leaves Ardle at nine";
const FINAL_PHRASE = "leaves Ardle at eight tonight";

function isInsideAirWindow(rundown: RundownJSON, now: number): boolean {
  const { airAt, targetMs, windowLeadMs } = rundown.rundown;
  if (airAt === null) return false;
  let totalMs = 0;
  for (const row of rundown.rows) {
    if (row.kind === "header") continue;
    const typed = row.cells.dur?.value;
    const durMs = typeof typed === "number" ? typed : row.durationMs;
    totalMs += durMs ?? 0;
  }
  return (
    now >= airAt - windowLeadMs &&
    now <= airAt + Math.max(targetMs ?? 0, totalMs)
  );
}

async function rewriteStoryPhrase(
  driver: SeedDriver,
  storyDocId: string,
  fromPhrase: string,
  toPhrase: string,
): Promise<boolean> {
  const session = await driver.open(ANA, storyDocId);
  try {
    const blocks = blocksOf(scriptBody(session.doc).materialize());
    const target = blocks.find((block) =>
      blockText(block).includes(fromPhrase),
    );
    const blockId = target?.attrs.id ?? null;
    if (target === undefined || blockId === null) return false;
    const currentText = blockText(target);
    const nextText = currentText.replace(fromPhrase, toPhrase);
    await session.change((doc) =>
      replaceBlockText(doc, blockId, currentText, nextText),
    );
    return true;
  } finally {
    await session.close();
  }
}

export const SHOWCASE_NEWS_READY: TourPreparation = {
  id: "showcase-news-ready",
  async run(driver, time) {
    const now = time.seedAt;
    const rundownDocId = seedDoc(RUNDOWN_KEY).docId;
    const storyDocId = seedDoc(STORY_07_KEY).docId;

    const rundownSession = await driver.open(ANA, rundownDocId);
    try {
      const rundown = readRundown(rundownSession.doc);
      const row07 = rundown.rows.find(
        (row) => row.kind === "script" && row.docId === storyDocId,
      );
      if (row07 === undefined) {
        throw new SeedDriverError(
          "unavailable",
          `${RUNDOWN_KEY} has no row for ${STORY_07_KEY}`,
        );
      }
      const row07Id = row07.id;
      const inWindow = isInsideAirWindow(rundown, now);
      const initiallyChanged = row07.prompter?.state === "changed";
      if (inWindow && initiallyChanged) return READY;

      if (!inWindow) {
        await rundownSession.change((doc) =>
          setRundownFields(doc, { airAt: now + FORTY_MINUTES_MS }),
        );
      }

      const currentState = readRundown(rundownSession.doc).rows.find(
        (row) => row.id === row07Id,
      )?.prompter?.state;
      if (currentState !== "changed") {
        if (driver.prompter === null) {
          throw new SeedDriverError(
            "unavailable",
            "the server has no prompter",
          );
        }
        await rewriteStoryPhrase(
          driver,
          storyDocId,
          FINAL_PHRASE,
          EARLIER_PHRASE,
        );
        await driver.prompter.send(ANA, rundownDocId, row07Id);
        const restored = await rewriteStoryPhrase(
          driver,
          storyDocId,
          EARLIER_PHRASE,
          FINAL_PHRASE,
        );
        if (restored) {
          await drainUntil(
            rundownSession.doc,
            (doc) =>
              readRundown(doc).rows.find((row) => row.id === row07Id)?.prompter
                ?.state === "changed",
          );
        }
      }
      return READY;
    } finally {
      await rundownSession.close();
    }
  },
};
