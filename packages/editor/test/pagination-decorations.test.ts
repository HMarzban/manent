import { expect, test } from "bun:test";
import { paginate, profileFor } from "@manent/pagination";
import { block, corpusDoc } from "@manent/pagination/testing";
import { parseDoc } from "@manent/schema";
import fc from "fast-check";
import type { EditorState } from "prosemirror-state";
import { DecorationSet } from "prosemirror-view";
import { affectedBlocks } from "../src/pagination/decorations.ts";
import {
  blockPos,
  decorationsFor,
  deleteRangeKeepingSections,
  drawRequest,
  paginationKey,
  setPagination,
  toBreakSpecs,
} from "../src/index.ts";
import {
  arbTransactions,
  blockDecorations,
  docOfBlocks,
  keysOf,
  play,
  replaceWholeDoc,
  ruleScript,
  script,
  state,
} from "./docs.ts";

const options = { style: "inline", view: "page", offFontNote: "note" } as const;
const scenes = (s: EditorState) =>
  blockDecorations(s).map((a) => a?.["data-scene"] ?? null);

test("one widget per page break, inside sections, keyed by what it draws", () => {
  const s = state(parseDoc(corpusDoc(ruleScript("long-speech"))));
  const st = paginationKey.getState(s)!;
  const specs = toBreakSpecs(st.index, st.pagination, "inline");
  expect(
    specs.map((b) => [b.kind, b.label, b.more, b.head, b.contd, b.side]),
  ).toEqual([
    ["first", "1", null, null, null, -1],
    ["mid", "2", "(MORE)", "2.", "MARA (CONT'D)", -1],
    ["mid", "3", "(MORE)", "3.", "MARA (CONT'D)", -1],
    ["last", "3", null, null, null, 1],
  ]);
  expect([
    specs[1]!.key,
    specs.map((b) => s.doc.resolve(b.pos).depth >= 1),
  ]).toEqual(["pb:mid:2:0:1:0:0:MARA (CONT'D)", [true, true, true, true]]);
  expect(
    toBreakSpecs(st.index, st.pagination, "before_block").map((b) => b.kind),
  ).toEqual(["first", "page", "page", "last"]);
});

const widgets = (s: EditorState) =>
  keysOf(paginationKey.getState(s)!.decorations)
    .filter((k) => k.includes("pb:"))
    .map((k) => k.slice(k.indexOf("pb:")));

test("an edit that moves no break changes no widget", () => {
  const s = state(script());
  expect(widgets(s.apply(s.tr.insertText("x", 350)))).toEqual(widgets(s));
});

// The plugin's decorations once the sections it left behind are drawn, and those a fresh build of its pages gives.
function setAndFresh(s: EditorState): [string[], string[]] {
  const { behind } = paginationKey.getState(s)!;
  const drawn = s.apply(drawRequest(s.tr, { shown: [], idle: behind }));
  const st = paginationKey.getState(drawn)!;
  const fresh = decorationsFor(
    st.index,
    st.pagination,
    0,
    st.index.blocks.length,
    options,
  );
  return [keysOf(st.decorations), keysOf(DecorationSet.create(s.doc, fresh))];
}

test("the set is what a fresh build would be, after anything, once the sections left behind are drawn", () => {
  const start = state(script());
  fc.assert(
    fc.property(arbTransactions, (apply) => {
      const [set, fresh] = setAndFresh(apply(start));
      expect(set).toEqual(fresh);
    }),
    { numRuns: 100 },
  );
});

test("an edit before a composition's pages catch up leaves the set a fresh build would be, once the sections left behind are drawn", () => {
  const s = state(script(400));
  const typing = s.apply(s.tr.insertText("kan", 300).setMeta("composition", 1));
  const ended = [
    typing.apply(typing.tr.insertText("a few more words", 200)),
    typing.apply(
      deleteRangeKeepingSections(typing.tr, 100, 20000).setMeta("remote", true),
    ),
    typing.apply(
      replaceWholeDoc(typing, 7, "rewritten by someone else").setMeta(
        "remote",
        true,
      ),
    ),
    typing.apply(setPagination(typing.tr, { repaginate: true })),
  ].map(setAndFresh);
  expect(ended.map(([set]) => set)).toEqual(ended.map(([, fresh]) => fresh));
});

test("text outside the script font is marked, in an element of its own", () => {
  const s = state(
    parseDoc(
      corpusDoc([
        { type: "action", text: "Tea 日本 now", kind: null, dual: null },
      ]),
    ),
  );
  // doc 0, section 1, block text from 2: units 4–6
  expect(
    keysOf(paginationKey.getState(s)!.decorations).filter((k) =>
      k.endsWith("mn-offfont"),
    ),
  ).toEqual(["6:8:mn-offfont"]);
});

test("blocks carry what the page styles need", () => {
  const playScript = ruleScript("stage-play");
  // the first stage direction
  expect(
    blockDecorations(state(parseDoc(corpusDoc(playScript)), play))[
      playScript.findIndex((b) => b.type === "action")
    ],
  ).toEqual({ "data-open": "(", "data-close": ")" });
  expect(
    blockDecorations(
      state(
        docOfBlocks([
          ["character", "JANE"],
          ["dialogue", "Yes."],
          ["action", "A beat."],
          ["character", "JANE"],
          ["dialogue", "No."],
        ]),
      ),
    ),
  ).toEqual([
    { class: "pg-first" },
    null,
    null,
    { "data-contd": " (CONT'D)" },
    null,
  ]);
});

test("scene numbers follow a scene added above them", () => {
  const multicam = profileFor("multicam")!;
  const doc = docOfBlocks([
    ["scene_heading", "INT. HALL - DAY"],
    ["action", "Rain."],
    ["action", "More rain."],
    ["scene_heading", "EXT. ROOF - NIGHT"],
  ]);
  const s = state(doc, multicam);
  const index = paginationKey.getState(s)!.index;
  const added = s.apply(
    s.tr.setNodeAttribute(blockPos(index, 2), "type", "scene_heading"),
  );
  expect([scenes(added), scenes(state(added.doc, multicam))]).toEqual([
    ["A", null, "B", "C"],
    ["A", null, "B", "C"],
  ]);
});

test("a manuscript edit never searches the rest of the book for a speaker", () => {
  const blocks = Array.from({ length: 128 }, () => block("body", "Rain."));
  const pagination = paginate(blocks, profileFor("manuscript")!);
  const next = blocks.with(0, block("body", "Snow."));
  const after = paginate(next, pagination.profile);
  let read = false;
  Object.defineProperty(next, 100, {
    get() {
      read = true;
      return blocks[100];
    },
  });
  expect(
    affectedBlocks(
      pagination,
      { ...after, blocks: next },
      { first: 0, oldEnd: 1, newEnd: 1 },
    ),
  ).toEqual({ from: 0, to: 2 });
  expect(read).toBe(false);
});
