import { expect, test } from "bun:test";
import { createDoc, scriptBody } from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import { blockText, blocksOf } from "@manent/schema";
import type { BlockJSON, TextAnchor } from "@manent/schema";
import {
  FOG_BELL_SCENE_4,
  KEEPERS_LOGBOOK,
} from "../src/content/medium/game-samples.ts";
import {
  SALT_ALMANAC_FIRST_DRAFT,
  SALT_ALMANAC_REVISED_OPENING,
} from "../src/content/medium/writers-room-showcase.ts";
import { parseSeedText } from "../src/content/markup.ts";
import {
  buildSeed,
  createRng,
  createSeedTime,
  seedDoc,
  seededIdSource,
  toBlockJSON,
} from "../src/index.ts";
import type { SeedComments, SeedDriver, SeedSession } from "../src/index.ts";
import { SEED_STEPS } from "../src/seed/steps/index.ts";
import { SHOWCASE_POLISH } from "../src/seed/steps/showcase-polish.ts";

const BANNED_VISIBLE_WORDS = /\b(generation|rebuild|conflict|error|failed)\b/i;

function makeDoc(blocks: readonly BlockJSON[]): CrdtDoc {
  const doc = createDoc();
  scriptBody(doc).write((w) => {
    w.insertBlocks(null, [...blocks]);
  });
  return doc;
}

function createMockDriver(
  docs: Map<string, CrdtDoc>,
  options?: { comments?: boolean },
): {
  driver: SeedDriver;
  threads: {
    userId: string;
    docId: string;
    anchor: TextAnchor | null;
    body: string;
    mentionedUserIds?: readonly string[];
    at: number;
  }[];
} {
  let currentTime = 0;
  const threads: {
    userId: string;
    docId: string;
    anchor: TextAnchor | null;
    body: string;
    mentionedUserIds?: readonly string[];
    at: number;
  }[] = [];

  const comments: SeedComments | null =
    options?.comments === false
      ? null
      : {
          async startRound() {
            return { roundId: "r1" };
          },
          async rounds() {
            return [];
          },
          async startThread(userId, docId, thread) {
            threads.push({
              userId,
              docId,
              anchor: thread.anchor,
              body: thread.body,
              mentionedUserIds: thread.mentionedUserIds,
              at: currentTime,
            });
            return { threadId: "t1", itemId: "i1" };
          },
          async reply() {
            return { itemId: "i2" };
          },
          async resolve() {},
          async reopen() {},
          async flag() {
            return { flagId: "f1" };
          },
        };

  const driver = {
    capabilities: new Set(comments === null ? ["edit"] : ["edit", "comments"]),
    async setTime(at: number) {
      currentTime = at;
    },
    async open(_userId: string, docId: string): Promise<SeedSession> {
      const doc = docs.get(docId);
      if (doc === undefined) throw new RangeError(`missing mock doc ${docId}`);
      return {
        doc,
        async change(fn) {
          fn(doc);
        },
        async set() {
          return "ok";
        },
        offline() {},
        async online() {
          return { sent: 0 };
        },
        async close() {},
      };
    },
    comments,
  } as unknown as SeedDriver;

  return { driver, threads };
}

test("SHOWCASE_POLISH is appended last in SEED_STEPS and is a zero-RNG no-op when driver is null", async () => {
  expect(SEED_STEPS.at(-1)).toBe(SHOWCASE_POLISH);
  expect(SHOWCASE_POLISH.id).toBe("showcase-polish");
  expect(SHOWCASE_POLISH.workspace).toBe("medium");
  expect(SHOWCASE_POLISH.background).toBe(false);

  let rngTouched = false;
  let idsTouched = false;
  const forbiddenRng = {
    next: () => {
      rngTouched = true;
      throw new RangeError("context.rng must not be drawn");
    },
    int: () => {
      rngTouched = true;
      throw new RangeError("context.rng must not be drawn");
    },
    pick: () => {
      rngTouched = true;
      throw new RangeError("context.rng must not be drawn");
    },
  };
  const entries = await SHOWCASE_POLISH.run({
    rng: forbiddenRng,
    ids: () => {
      idsTouched = true;
      throw new RangeError("context.ids must not be drawn");
    },
    people: [],
    workspace: {
      id: "medium",
      name: "Writers' room",
      memberUserIds: ["dana", "sam"],
      projects: [],
    },
    dataDir: null,
    serverUrl: null,
    driver: null,
    meter: null,
    time: createSeedTime({
      seedAt: Date.UTC(2026, 10, 29, 18, 0, 0),
      zoneOffsetMs: 0,
    }),
    skip: () => {},
    report: () => {},
  });

  expect(entries).toEqual([]);
  expect(rngTouched).toBe(false);
  expect(idsTouched).toBe(false);

  // Manifest output with and without SHOWCASE_POLISH is bit-for-bit identical
  const manifestWith = await buildSeed({ phase: "foreground" });
  const manifestWithout = await buildSeed({
    phase: "foreground",
    steps: SEED_STEPS.filter((s) => s.id !== "showcase-polish"),
  });
  expect(manifestWith).toEqual(manifestWithout);
});

test("SHOWCASE_POLISH adds Sam's Scene 6 thread on 205 and enriches The Salt Almanac using isolated sub-RNG only", async () => {
  const doc205Id = seedDoc("medium/harbour-lights/205").docId;
  const saltId = seedDoc("medium/the-salt-almanac/manuscript").docId;

  // Build 6 scenes in 205 with IDA's Scene 6 dialogue block using valid 16-char block IDs
  const script205Ids = seededIdSource(createRng(77));
  let idaDialogueBlockId = "";
  const script205Blocks: BlockJSON[] = [];
  for (let s = 1; s <= 6; s += 1) {
    script205Blocks.push({
      type: "block",
      attrs: { id: script205Ids(), type: "scene_heading" },
      content: [{ type: "text", text: `INT. WHEELHOUSE - SCENE ${s}` }],
    });
    if (s === 6) {
      idaDialogueBlockId = script205Ids();
      script205Blocks.push(
        {
          type: "block",
          attrs: { id: script205Ids(), type: "character" },
          content: [{ type: "text", text: "IDA" }],
        },
        {
          type: "block",
          attrs: { id: idaDialogueBlockId, type: "dialogue" },
          content: [
            {
              type: "text",
              text: "He stays up here until we hear back from Ardle.",
            },
          ],
        },
      );
    }
  }

  // Build The Salt Almanac matching seedSaltAlmanac's seeded state (including fn-salt-kerr)
  const saltIds = seededIdSource(createRng(99));
  const parsedSalt = parseSeedText(SALT_ALMANAC_FIRST_DRAFT).blocks;
  const saltBlocks: BlockJSON[] = parsedSalt.map((b, i) => {
    const json = toBlockJSON(b, saltIds());
    if (i === 2) {
      return {
        ...json,
        content: [{ type: "text", text: SALT_ALMANAC_REVISED_OPENING }],
      };
    }
    if (b.text.includes("Captain Mara Kerr")) {
      return {
        ...json,
        content: [
          {
            type: "text",
            text: b.text,
            marks: [
              {
                type: "footnote",
                attrs: {
                  id: "fn-salt-kerr",
                  text: "Harbour Pilots' Ledger, Vol. IV, Ardle Quay.",
                },
              },
            ],
          },
        ],
      };
    }
    return json;
  });

  const runOnce = async () => {
    const docs = new Map<string, CrdtDoc>([
      [doc205Id, makeDoc(script205Blocks)],
      [saltId, makeDoc(saltBlocks)],
    ]);
    const { driver, threads } = createMockDriver(docs);
    const seedAt = Date.UTC(2026, 10, 29, 18, 0, 0);
    const time = createSeedTime({ seedAt, zoneOffsetMs: 0 });
    const entries = await SHOWCASE_POLISH.run({
      rng: {
        next: () => {
          throw new RangeError("context.rng must not be drawn");
        },
        int: () => {
          throw new RangeError("context.rng must not be drawn");
        },
        pick: () => {
          throw new RangeError("context.rng must not be drawn");
        },
      },
      ids: () => {
        throw new RangeError("context.ids must not be drawn");
      },
      people: [],
      workspace: {
        id: "medium",
        name: "Writers' room",
        memberUserIds: ["dana", "sam"],
        projects: [],
      },
      dataDir: null,
      serverUrl: null,
      driver,
      meter: null,
      time,
      skip: () => {},
      report: () => {},
    });
    expect(entries).toEqual([]);
    return {
      threads,
      saltDocJson: scriptBody(docs.get(saltId)!).materialize(),
      saltBlocks: blocksOf(scriptBody(docs.get(saltId)!).materialize()),
      expectedThreadAt: time.at("N−1:10"),
    };
  };

  const first = await runOnce();
  const second = await runOnce();

  // S1: Sam's open Scene 6 room thread anchored on Ida's dialogue
  expect(first.threads.length).toBe(1);
  expect(first.threads[0]).toEqual({
    userId: "sam",
    docId: doc205Id,
    anchor: expect.objectContaining({ blockId: idaDialogueBlockId }),
    body: "@dana Keep Finn in the wheelhouse here, or send him down to Pike?",
    mentionedUserIds: ["dana"],
    at: first.expectedThreadAt,
  });

  // S2: 2 appended coastal paragraphs + 3 total archival footnotes in document order
  expect(first.saltBlocks.length).toBe(saltBlocks.length + 2);
  const footnotes = (first.saltDocJson.content ?? [])
    .flatMap((section) => section.content ?? [])
    .flatMap((block) =>
      (block.content ?? []).flatMap((run) =>
        (run.marks ?? [])
          .filter((m) => m.type === "footnote")
          .map((m) => ({
            id: m.attrs?.id,
            text: m.attrs?.text,
            blockId: block.attrs?.id,
          })),
      ),
    );
  expect(footnotes.map((f) => [f.id, f.text])).toEqual([
    ["fn-salt-ring", "Ardle Quay Harbour Book, 1898, fol. 42."],
    ["fn-salt-kerr", "Harbour Pilots' Ledger, Vol. IV, Ardle Quay."],
    ["fn-salt-wick", "Harbour Service Manual, 1928, §4."],
  ]);

  // Determinism across runs and zero banned words
  expect(first.saltBlocks.map((b) => b.attrs.id)).toEqual(
    second.saltBlocks.map((b) => b.attrs.id),
  );
  for (const block of first.saltBlocks) {
    expect(blockText(block)).not.toMatch(BANNED_VISIBLE_WORDS);
  }
});

test("SHOWCASE_POLISH skips comments cleanly when driver.comments is null", async () => {
  const doc205Id = seedDoc("medium/harbour-lights/205").docId;
  const saltId = seedDoc("medium/the-salt-almanac/manuscript").docId;
  const saltIds = seededIdSource(createRng(99));
  const saltBlocks = parseSeedText(SALT_ALMANAC_FIRST_DRAFT).blocks.map((b) =>
    toBlockJSON(b, saltIds()),
  );
  const docs = new Map<string, CrdtDoc>([
    [doc205Id, makeDoc([])],
    [saltId, makeDoc(saltBlocks)],
  ]);
  const { driver } = createMockDriver(docs, { comments: false });
  const skipped: string[] = [];

  await SHOWCASE_POLISH.run({
    rng: createRng(1),
    ids: seededIdSource(createRng(1)),
    people: [],
    workspace: {
      id: "medium",
      name: "Writers' room",
      memberUserIds: ["dana", "sam"],
      projects: [],
    },
    dataDir: null,
    serverUrl: null,
    driver,
    meter: null,
    time: createSeedTime({
      seedAt: Date.UTC(2026, 10, 29, 18, 0, 0),
      zoneOffsetMs: 0,
    }),
    skip: (capability, what) => skipped.push(`${capability}:${what}`),
    report: () => {},
  });

  expect(skipped.length).toBe(1);
  expect(skipped[0]).toContain("comments:");
});

test("game-samples.ts replaces banned wording while keeping line 24 intact", () => {
  const logbookLines = KEEPERS_LOGBOOK.split("\n")
    .filter((line) => line.startsWith("ink_line"))
    .map((line) => line.slice("ink_line".length + 1));
  const fogBellBlocks = parseSeedText(FOG_BELL_SCENE_4).blocks;

  for (const text of logbookLines) {
    expect(text).not.toMatch(BANNED_VISIBLE_WORDS);
  }
  for (const block of fogBellBlocks) {
    expect(block.text).not.toMatch(BANNED_VISIBLE_WORDS);
  }
  expect(logbookLines[22]).toContain("Motor stalled 02:10.");
  expect(logbookLines[23]).toContain("Four hours of turning a handle");
});
