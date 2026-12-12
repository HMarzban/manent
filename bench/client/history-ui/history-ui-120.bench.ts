// History UI on a 120-page script with 5,000 versions seeded into the demo's SQLite store:
// opening the History tab, comparing two versions 400 edits apart, and restoring a version.
import { join } from "node:path";
import { loadDoc, mergeUpdates, scriptBody, updateMeta } from "@manent/crdt";
import type { CrdtDoc, ScriptBody } from "@manent/crdt";
import { isSceneHeading, textOf } from "@manent/revisions";
import { canonicalBlock } from "@manent/schema";
import type { BlockJSON } from "@manent/schema";
import { contentAt, thinVersions, writeSnapshot } from "@manent/server-core";
import { openSqliteStorage } from "@manent/storage";
import type { DocFile, VersionRow } from "@manent/storage";
import type { VersionAuthor, VersionContent } from "@manent/sync-protocol";
import { DOCUMENT_WORDS } from "@manent/ui";
import type { Page } from "@playwright/test";
import { NotMeasured, benchMode } from "../../env.ts";
import type { Measurement, Scenario } from "../../harness.ts";
import { inputBlocks, measurement } from "../../measure.ts";
import { T0, spread } from "../../server/history/restore-120.bench.ts";
import { startBenchDemo } from "../driver.ts";
import { waitForServer } from "../people.ts";
import {
  editorHook,
  openCorpusScript,
  settled,
  untilBlocks,
} from "../typing/run-typing.ts";

const PAGES = 120;
const VERSIONS = 5_000;
const DAY_MS = 86_400_000;
const HISTORY_MS = 200 * DAY_MS;
const WRITERS = ["dana", "sam"] as const;
const COMPARE_DRAFT = "Draft 46";
const ITERATIONS = { quick: 1, standard: 5, full: 5 } as const;
const UI_TIMEOUT_MS = 30_000;

interface Replica {
  readonly doc: CrdtDoc;
  readonly body: ScriptBody;
}

function scenesByBlock(blocks: readonly BlockJSON[]): Map<string, string> {
  const scenes = new Map<string, string>();
  let scene = "";
  for (const block of blocks) {
    const id = String(block.attrs?.id);
    if (isSceneHeading(block)) scene = id;
    scenes.set(id, scene);
  }
  return scenes;
}

const typedBlock = (block: BlockJSON): BlockJSON =>
  canonicalBlock({
    ...block,
    content: [{ type: "text", text: "x" }, ...(block.content ?? [])],
  });

function versionRow(
  docId: string,
  n: number,
  generation: number,
  headSeq: number,
): VersionRow {
  const named = n % 100 === 99;
  return {
    id: `v-${String(n).padStart(5, "0")}`,
    docId,
    generation,
    seq: headSeq + n + 1,
    kind: named ? "named" : "auto",
    name: named ? `Draft ${(n + 1) / 100}` : null,
    createdByUserId: WRITERS[n % WRITERS.length]!,
    createdAt: T0 - HISTORY_MS + ((n + 1) * HISTORY_MS) / VERSIONS,
    deviceId: null,
  };
}

interface SeededHistory {
  lastId: string;
  head: string;
  draft: string[];
  draftId: string;
}

/** Seed the complete script. Its first log row can contain just the blank opening block. */
function seedVersions(
  file: DocFile,
  docId: string,
  expectedBlocks: number,
): SeededHistory {
  const head = file.log.get(docId);
  if (head === null) throw new NotMeasured("the script has no log");
  const { generation, headSeq } = head;
  const base = contentAt(file, docId, { generation, seq: headSeq });
  if (base?.blocks.length !== expectedBlocks)
    throw new NotMeasured("the script was incomplete before seeding history");
  const checkpoint = file.checkpoints.newest(docId, generation);
  const tail = file.log.tail(docId, generation, checkpoint?.seq ?? 0, {
    quarantine: false,
  });
  const state = mergeUpdates([
    ...(checkpoint ? [checkpoint.state] : []),
    ...tail.rows.map(({ update }) => update),
  ]);
  const replicas: Replica[] = WRITERS.map((_, i) => {
    const doc = loadDoc(state, { clientId: 2001 + i });
    return { doc, body: scriptBody(doc) };
  });
  const blocks = [...base.blocks];
  const at = new Map(blocks.map((block, i) => [String(block.attrs?.id), i]));
  const scenes = scenesByBlock(blocks);
  const authors: Record<string, VersionAuthor> = {};
  const rows = Array.from({ length: VERSIONS }, (_, n) =>
    versionRow(docId, n, generation, headSeq),
  );
  const kept = new Set(thinVersions(rows, T0).keep);
  const edited = spread([...at.keys()], VERSIONS);

  const target = rows.find((row) => row.name === COMPARE_DRAFT)!;
  let draft: string[] = [];
  file.transaction(() => {
    rows.forEach((row, n) => {
      const blockId = edited[n]!;
      const replica = replicas[n % WRITERS.length]!;
      const made: Uint8Array[] = [];
      const stop = replica.doc.subscribe((update) => made.push(update));
      replica.body.write((w) => w.insertText(blockId, 0, "x"));
      stop();
      const [update] = made;
      if (update === undefined) throw new Error(`nothing typed in ${blockId}`);
      const clocks = updateMeta(update).map(({ clientId, toClock }) => ({
        clientId,
        clock: toClock,
      }));
      file.log.append({
        docId,
        generation,
        update,
        userId: row.createdByUserId,
        origin: "edit",
        clocks,
      });
      const index = at.get(blockId)!;
      blocks[index] = typedBlock(blocks[index]!);
      authors[blockId] = { userId: row.createdByUserId, at: row.createdAt };
      file.versions.add(row);
      file.history.setSummary(row.id, {
        authorIds: [row.createdByUserId],
        blockIds: [blockId],
        sceneIds: [scenes.get(blockId)!],
      });
      if (row === target) draft = blocks.map(textOf);
      const aged = kept.has(row.id) && T0 - row.createdAt >= DAY_MS;
      if (row.kind !== "named" && !aged) {
        file.checkpoints.pin(row.id, docId, generation, row.seq!);
        return;
      }
      const content: VersionContent = { ...base, blocks, authors };
      const ref = writeSnapshot(file, content);
      file.history.setSnapshot(row.id, ref, content.engineVersion);
    });
  });
  for (const replica of replicas) replica.doc.destroy();
  const last = blocks.at(-1)!;
  return {
    lastId: String(last.attrs?.id),
    head: textOf(last),
    draft,
    draftId: target.id,
  };
}

/** The block count alone cannot distinguish the pre-seed cache from the current script. */
async function waitForLastBlock(
  page: Page,
  blockId: string,
  expected: string,
): Promise<void> {
  await page.waitForFunction(
    ({ id, text }) =>
      document.querySelector(`[data-editor-host] [data-id="${id}"]`)
        ?.textContent === text,
    { id: blockId, text: expected },
    { timeout: UI_TIMEOUT_MS },
  );
}

async function measureListMs(page: Page): Promise<number> {
  const history = page
    .locator("[data-region='side_panel']")
    .getByRole("region", { name: "History" });
  const start = performance.now();
  await page.keyboard.press("ControlOrMeta+Shift+h");
  try {
    await history
      .getByRole("listitem")
      .first()
      .waitFor({ state: "visible", timeout: UI_TIMEOUT_MS });
  } catch {
    throw new NotMeasured("the History tab did not show a version row");
  }
  await settled(page);
  return performance.now() - start;
}

async function measureCompareMs(page: Page): Promise<number> {
  const history = page
    .locator("[data-region='side_panel']")
    .getByRole("region", { name: "History" });
  const trigger = history.locator("[data-changes-since]").first();
  try {
    await trigger.waitFor({ state: "visible", timeout: UI_TIMEOUT_MS });
  } catch {
    throw new NotMeasured("the History compare picker was not visible");
  }
  await trigger.click();
  const option = page.getByRole("menuitem", {
    name: COMPARE_DRAFT,
    exact: true,
  });
  try {
    await option.waitFor({ state: "visible", timeout: UI_TIMEOUT_MS });
  } catch {
    throw new NotMeasured(`the History compare menu lacked ${COMPARE_DRAFT}`);
  }
  const start = performance.now();
  await option.click();
  try {
    await page
      .locator("[data-history-canvas]")
      .getByRole("insertion")
      .first()
      .waitFor({ state: "visible", timeout: UI_TIMEOUT_MS });
  } catch {
    throw new NotMeasured("History comparison did not paint any change mark");
  }
  await settled(page);
  const elapsed = performance.now() - start;
  const inserted = await page
    .locator("[data-history-canvas]")
    .getByRole("insertion")
    .allTextContents();
  if (inserted.join("") !== "x".repeat(400))
    throw new Error("The comparison did not show all 400 edits");
  return elapsed;
}

async function measureRestoreMs(
  page: Page,
  seeded: SeededHistory,
): Promise<number> {
  const history = page
    .locator("[data-region='side_panel']")
    .getByRole("region", { name: "History" });
  const draftsOnly = history.getByRole("button", {
    name: "Drafts only",
    exact: true,
  });
  if ((await draftsOnly.getAttribute("aria-pressed")) !== "true") {
    await draftsOnly.click();
    await settled(page);
  }
  await history
    .getByRole("button", {
      name: DOCUMENT_WORDS.rowMenuName(COMPARE_DRAFT),
      exact: true,
    })
    .click();
  const restore = page.getByRole("menuitem", { name: "Restore", exact: true });
  await restore.waitFor({ state: "visible", timeout: UI_TIMEOUT_MS });
  const restoredResponse = page.waitForResponse(
    (res) =>
      res.request().method() === "POST" &&
      res.url().includes("/api/versions/restore") &&
      res.status() === 200,
    { timeout: UI_TIMEOUT_MS },
  );
  const start = performance.now();
  await restore.click();
  const confirm = page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Restore", exact: true });
  if (
    await confirm.waitFor({ state: "visible", timeout: 500 }).then(
      () => true,
      () => false,
    )
  )
    await confirm.click();
  try {
    await restoredResponse;
    // The comparison is a read-only snapshot. The restore updates Working beneath it.
    await waitForLastBlock(page, seeded.lastId, seeded.draft.at(-1)!);
    await page
      .locator("[data-editor-host]")
      .getByRole("insertion")
      .first()
      .waitFor({ state: "hidden", timeout: UI_TIMEOUT_MS });
  } catch {
    throw new NotMeasured("History restore did not complete on the page");
  }
  await settled(page);
  const elapsed = performance.now() - start;
  const body: unknown = (await restoredResponse).request().postDataJSON();
  if (Reflect.get(Object(body), "versionId") !== seeded.draftId)
    throw new Error("Restore chose a different version");
  // Outside the timer, return to the editable page and check every line of Draft 46.
  await page.getByRole("button", { name: /Back to script/ }).click();
  await page
    .locator("[data-editor-host] [contenteditable=true]")
    .first()
    .waitFor({ state: "visible", timeout: UI_TIMEOUT_MS });
  const restored = await editorHook(page, ["blocks"]);
  if (
    !Array.isArray(restored) ||
    restored.length !== seeded.draft.length ||
    restored.some(
      (block: unknown, i) =>
        Reflect.get(Object(block), "text") !== seeded.draft[i],
    )
  )
    throw new Error("Working did not match the restored draft");
  return elapsed;
}

const scenario: Scenario = {
  id: "history-ui-120",
  workload: "W1",
  processes: 5,
  async run(): Promise<Measurement[]> {
    const demo = await startBenchDemo();
    try {
      const listSamples: number[] = [];
      const compareSamples: number[] = [];
      const restoreSamples: number[] = [];
      let blocks = 0;
      // Restore consumes the 400 edits. Each sample needs its own copy of the full history.
      for (let i = 0; i < ITERATIONS[benchMode()]; i++) {
        const p = await demo.openPage({ userId: "dana" });
        try {
          const { d, docId } = await openCorpusScript(p.page, PAGES);
          await waitForServer(demo, {
            userId: "dana",
            docId,
            blocks: d.blocks,
          });
          blocks = d.blocks;
          let seeded!: SeededHistory;
          await demo.whileStopped(async (dataDir) => {
            const storage = openSqliteStorage({
              dir: join(dataDir, "data"),
              now: () => T0,
            });
            try {
              const place = storage.directory.placeOf(docId);
              if (place === null)
                throw new NotMeasured(
                  "the script was not found in demo storage",
                );
              seeded = seedVersions(storage.open(place.home), docId, d.blocks);
            } finally {
              storage.close();
            }
          });

          await p.page.goto(`${demo.url}/s/${docId}`);
          await untilBlocks(p.page, d.blocks);
          await waitForLastBlock(p.page, seeded.lastId, seeded.head);
          listSamples.push(await measureListMs(p.page));
          compareSamples.push(await measureCompareMs(p.page));
          restoreSamples.push(await measureRestoreMs(p.page, seeded));
        } finally {
          await p.close();
        }
      }
      return [
        measurement("list_ms", "ms", listSamples),
        measurement("compare_ms", "ms", compareSamples),
        measurement("restore_ms", "ms", restoreSamples),
        inputBlocks(blocks),
      ];
    } finally {
      await demo.stop();
    }
  },
};

export default scenario;
