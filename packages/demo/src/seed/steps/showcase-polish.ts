// Append-only foreground polish for the live Demo Tour: Sam's Scene 6 thread on 205 and Salt Almanac spreads/footnotes.
import { scriptBody } from "@manent/crdt";
import { blockText, blocksOf, textAnchorAt } from "@manent/schema";
import type { BlockJSON, FlatBlock } from "@manent/schema";
import { seedDoc } from "../catalogue.ts";
import { createRng, seededIdSource } from "../rng.ts";
import type { SeedContext, SeedStep } from "../seed.ts";

const POLISH_SEED = 0x53484f57;
const SLACK_WATER_KEY = "medium/harbour-lights/205";
const SALT_ALMANAC_KEY = "medium/the-salt-almanac/manuscript";
const ANCHOR_SPAN_CHARS = 48;

const SCENE_6_THREAD_BODY =
  "@dana Keep Finn in the wheelhouse here, or send him down to Pike?";

const SALT_CH1_PARAGRAPH =
  "At low water the iron mooring ring below the ninth granite step shows a pale collar of barnacles that marks the dry autumn neaps. Harbourmen still read that narrow band beside the gauge before ordering ballast for the evening coaster, trusting stone and shell over any printed table.";

const SALT_CH2_PARAGRAPH =
  "Her sounder lines were knotted in brass wire rather than hemp so winter salt would never shrink the fathom marks. On quiet afternoons after the mail boat cleared the bell buoy, apprentice pilots rowed out with her slate to compare their own casts against the narrow red figures along the gutter.";

function sceneSlice(
  blocks: readonly FlatBlock[],
  sceneNumber: number,
): readonly FlatBlock[] {
  let seen = 0;
  const start = blocks.findIndex(
    (b) => b.attrs.type === "scene_heading" && ++seen === sceneNumber,
  );
  if (start === -1) throw new RangeError(`script has no scene ${sceneNumber}`);
  const end = blocks.findIndex(
    (b, i) => i > start && b.attrs.type === "scene_heading",
  );
  return blocks.slice(start, end === -1 ? blocks.length : end);
}

async function seedSlackWaterScene6Thread(context: SeedContext): Promise<void> {
  const { driver, time } = context;
  if (driver === null) return;
  if (driver.comments === null) {
    context.skip("comments", "205 Slack Water scene 6 room thread");
    return;
  }
  const docId = seedDoc(SLACK_WATER_KEY).docId;
  const session = await driver.open("sam", docId);
  let target: { id: string; text: string } | null = null;
  try {
    const blocks = blocksOf(scriptBody(session.doc).materialize());
    const scene6 = sceneSlice(blocks, 6);
    const idaIdx = scene6.findIndex(
      (b, i) =>
        b.attrs.type === "character" &&
        blockText(b).trim() === "IDA" &&
        scene6[i + 1]?.attrs.type === "dialogue",
    );
    const idaSpeech =
      (idaIdx >= 0 ? scene6[idaIdx + 1] : undefined) ??
      scene6.find((b) => b.attrs.type === "dialogue");
    if (idaSpeech?.attrs.id !== null && idaSpeech?.attrs.id !== undefined) {
      target = { id: idaSpeech.attrs.id, text: blockText(idaSpeech) };
    }
  } finally {
    await session.close();
  }
  if (target === null) {
    throw new RangeError("205 scene 6 has no dialogue block");
  }
  await driver.setTime(time.at("N−1:10"));
  await driver.comments.startThread("sam", docId, {
    anchor: textAnchorAt(
      target,
      0,
      Math.min(target.text.length, ANCHOR_SPAN_CHARS),
    ),
    roundId: null,
    body: SCENE_6_THREAD_BODY,
    mentionedUserIds: ["dana"],
  });
}

async function polishSaltAlmanac(
  context: SeedContext,
  ids: () => string,
): Promise<void> {
  const { driver, time } = context;
  if (driver === null) return;
  const docId = seedDoc(SALT_ALMANAC_KEY).docId;
  await driver.setTime(time.at("D−2 16:00"));
  const session = await driver.open("dana", docId);
  try {
    const blocks = blocksOf(scriptBody(session.doc).materialize());
    const ch1Anchor = blocks.find((b) =>
      blockText(b).includes("We began measuring the steps"),
    );
    const ch2Anchor = blocks.find((b) =>
      blockText(b).includes("Captain Mara Kerr kept a pocket notebook"),
    );
    const ch3Wick = blocks.find((b) =>
      blockText(b).includes("Never trim a wick in a hurry"),
    );
    const ch1AnchorId = ch1Anchor?.attrs.id ?? null;
    const ch2AnchorId = ch2Anchor?.attrs.id ?? null;
    const ch3WickId = ch3Wick?.attrs.id ?? null;
    if (ch1AnchorId === null || ch2AnchorId === null || ch3WickId === null) {
      throw new RangeError("The Salt Almanac lacks expected polish anchors");
    }
    const ch1Block: BlockJSON = {
      type: "block",
      attrs: { id: ids(), type: "body" },
      content: [
        {
          type: "text",
          text: SALT_CH1_PARAGRAPH,
          marks: [
            {
              type: "footnote",
              attrs: {
                id: "fn-salt-ring",
                text: "Ardle Quay Harbour Book, 1898, fol. 42.",
              },
            },
          ],
        },
      ],
    };
    const ch2Block: BlockJSON = {
      type: "block",
      attrs: { id: ids(), type: "body" },
      content: [{ type: "text", text: SALT_CH2_PARAGRAPH }],
    };
    const ch3WickText = blockText(ch3Wick!);
    await session.change((doc) =>
      scriptBody(doc).write((w) => {
        w.insertBlocks(ch1AnchorId, [ch1Block]);
        w.insertBlocks(ch2AnchorId, [ch2Block]);
        w.addMark(ch3WickId, 0, ch3WickText.length, {
          type: "footnote",
          attrs: {
            id: "fn-salt-wick",
            text: "Harbour Service Manual, 1928, §4.",
          },
        });
      }),
    );
  } finally {
    await session.close();
  }
}

export const SHOWCASE_POLISH: SeedStep = {
  id: "showcase-polish",
  workspace: "medium",
  background: false,
  async run(context) {
    if (context.driver === null) return [];
    // Isolated sub-RNG so zero draws are taken from context.rng or context.ids.
    const ids = seededIdSource(createRng(POLISH_SEED));
    await seedSlackWaterScene6Thread(context);
    await polishSaltAlmanac(context, ids);
    return [];
  },
};
