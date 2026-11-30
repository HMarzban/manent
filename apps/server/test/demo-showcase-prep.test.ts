import { expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  readCommentItems,
  readCommentThreads,
  readRundown,
  scriptBody,
} from "@manent/crdt";
import {
  buildSeed,
  createRng,
  createSeedTime,
  seedDoc,
  seedProject,
} from "@manent/demo";
import { blockText, blocksOf } from "@manent/schema";
import { commentsDocId, projectHome } from "@manent/sync-protocol";
import { createDemoServices } from "../src/demo/services.ts";
import { createSeedDriver } from "../src/seed/driver.ts";
import { createPageMeter } from "../src/seed/page-meter.ts";
import { createSeedServer } from "../src/seed/server.ts";

const NEWS_RUNDOWN_KEY = "medium/lannick-one-news/rundowns/day";
const STORY_07_KEY = "medium/lannick-one-news/stories/07";
const THREE_HOURS_MS = 3 * 60 * 60_000;

test("demo services prepare resolves DEMO_SHOWCASE_CHAPTERS fallback, checks heavy seeding, and idempotently re-arms showcase-news-ready", async () => {
  const dir = mkdtempSync(join(tmpdir(), "manent-showcase-prep-"));
  const rng = createRng(4747);
  const seedAt = Date.UTC(2026, 10, 29, 18, 0, 0);
  const server = await createSeedServer({ dataDir: dir, seedAt, rng });
  let nowAt = seedAt;
  const demo = createDemoServices({
    live: server,
    time: () => createSeedTime({ seedAt: nowAt, zoneOffsetMs: 0 }),
    random: () => rng.next(),
  });
  try {
    const driver = createSeedDriver({
      target: server,
      random: () => rng.next(),
    });
    await buildSeed({
      phase: "foreground",
      driver,
      meter: createPageMeter(),
      seedAt,
      dataDir: dir,
    });
    await driver.writeEdits();

    // 1. Unknown ID still returns unknown; legacy TOUR scenario still works
    expect(await demo.prepare("dana", { scenarioId: "no-such-id" })).toEqual({
      ok: false,
      reason: "unknown",
    });
    expect(
      await demo.prepare("sam", { scenarioId: "write-true-pages" }),
    ).toEqual({ ok: true });

    // 2. Showcase chapters with prepare: null resolve cleanly
    expect(
      await demo.prepare("dana", { scenarioId: "showcase-organise-studio" }),
    ).toEqual({ ok: true });
    expect(
      await demo.prepare("sam", { scenarioId: "showcase-true-pages" }),
    ).toEqual({ ok: true });

    // 3. Heavy chapter reports seeding before heavy workspace is adopted
    expect(
      await demo.prepare("dana", { scenarioId: "showcase-offline-scale" }),
    ).toEqual({ ok: false, reason: "seeding" });

    // An empty heavy workspace index alone (without h33 placed) must still report seeding
    await driver.workspace("dana", "heavy", []);
    expect(
      await demo.prepare("dana", { scenarioId: "showcase-offline-scale" }),
    ).toEqual({ ok: false, reason: "seeding" });

    // Adopting the heavy book document alongside the heavy workspace index lets showcase-offline-scale resolve ok
    const heavyBook = seedDoc("heavy/h33/manuscript");
    await driver.create("dana", {
      docId: heavyBook.docId,
      kind: heavyBook.kind,
      home: projectHome(seedProject("heavy/h33").projectId),
      workspaceId: "heavy",
    });
    expect(
      await demo.prepare("dana", { scenarioId: "showcase-offline-scale" }),
    ).toEqual({ ok: true });

    // 3b. Verify SHOWCASE_POLISH ran cleanly in full foreground seed (S1 + S2)
    const saltSession = await driver.open(
      "dana",
      seedDoc("medium/the-salt-almanac/manuscript").docId,
    );
    try {
      const saltFootnotes = (
        scriptBody(saltSession.doc).materialize().content ?? []
      )
        .flatMap((section) => section.content ?? [])
        .flatMap((block) =>
          (block.content ?? []).flatMap((run) =>
            (run.marks ?? [])
              .filter((m) => m.type === "footnote")
              .map((m) => m.attrs?.id),
          ),
        );
      expect(saltFootnotes).toEqual([
        "fn-salt-ring",
        "fn-salt-kerr",
        "fn-salt-wick",
      ]);
    } finally {
      await saltSession.close();
    }
    const commentsSession = await driver.open(
      "dana",
      commentsDocId(seedDoc("medium/harbour-lights/205").docId),
    );
    try {
      const threads = Object.values(readCommentThreads(commentsSession.doc));
      const items = Object.values(readCommentItems(commentsSession.doc));
      expect(threads.some((t) => t.state.kind === "open")).toBe(true);
      expect(items.map((item) => item.body)).toContain(
        "@dana Keep Finn in the wheelhouse here, or send him down to Pike?",
      );
    } finally {
      await commentsSession.close();
    }

    // 4. showcase-broadcast-prompter (showcase-news-ready):
    //    (a) Initial state is already in-window with story 07 "changed" -> ok
    const rundownDocId = seedDoc(NEWS_RUNDOWN_KEY).docId;
    const story07DocId = seedDoc(STORY_07_KEY).docId;
    expect(
      await demo.prepare("ana", { scenarioId: "showcase-broadcast-prompter" }),
    ).toEqual({ ok: true });

    const readStory07State = async () => {
      const session = await driver.open("ana", rundownDocId);
      try {
        const rundown = readRundown(session.doc);
        const row07 = rundown.rows.find(
          (r) => r.kind === "script" && r.docId === story07DocId,
        );
        return { airAt: rundown.rundown.airAt, row07 };
      } finally {
        await session.close();
      }
    };

    const initial = await readStory07State();
    expect(initial.row07?.prompter?.state).toBe("changed");

    //    (b) Send story 07 to prompter while STILL inside the air window -> state flips to "on"
    await driver.prompter!.send("ana", rundownDocId, initial.row07!.id);
    const afterSend = await readStory07State();
    expect(afterSend.row07?.prompter?.state).toBe("on");

    //    Re-running prepare MUST re-arm story 07 back to "changed" even though still inside air window!
    expect(
      await demo.prepare("ana", { scenarioId: "showcase-broadcast-prompter" }),
    ).toEqual({ ok: true });
    const afterRearmInWindow = await readStory07State();
    expect(afterRearmInWindow.row07?.prompter?.state).toBe("changed");

    //    (c) Advance clock past the air window AND send story 07 again -> prepare updates BOTH airAt and story 07
    await driver.prompter!.send("ana", rundownDocId, initial.row07!.id);
    nowAt = seedAt + THREE_HOURS_MS;
    await driver.setTime(nowAt);
    expect(
      await demo.prepare("ana", { scenarioId: "showcase-broadcast-prompter" }),
    ).toEqual({ ok: true });
    const afterRearmPastWindow = await readStory07State();
    expect(afterRearmPastWindow.airAt).toBe(nowAt + 40 * 60_000);
    expect(afterRearmPastWindow.row07?.prompter?.state).toBe("changed");

    //    (d) Third consecutive replay stays idempotent and keeps final wording intact
    expect(
      await demo.prepare("ana", { scenarioId: "showcase-broadcast-prompter" }),
    ).toEqual({ ok: true });
    const storySession = await driver.open("ana", story07DocId);
    try {
      const storyText = blocksOf(scriptBody(storySession.doc).materialize())
        .map(blockText)
        .join("\n");
      expect(storyText).toContain("leaves Ardle at eight tonight");
      expect(storyText).not.toContain("leaves Ardle at nine");
    } finally {
      await storySession.close();
    }
  } finally {
    await demo.close();
    await server.close();
    rmSync(dir, { recursive: true, force: true });
  }
}, 90_000);
