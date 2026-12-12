import { expect, test } from "bun:test";
import { schema } from "@manent/schema";
import type { Node } from "prosemirror-model";
import { EditorState } from "prosemirror-state";
import type { Plugin } from "prosemirror-state";
import type { DecorationSet } from "prosemirror-view";
import { materialPlugin, suggestPlugin } from "../src/index.ts";
import { bid, docOf, docWithAttr, keysOf, replaceWholeDoc } from "./docs.ts";

function suggestions() {
  return suggestPlugin({
    userId: "sam",
    now: () => 10,
    ids: () => "unused",
    isSuggesting: () => false,
    isLocked: () => false,
    isFromBinding: () => true,
    bar: { label: "Suggestion", onActivate() {} },
  });
}

function alternates(counts = new Map<string, number>()) {
  return materialPlugin({
    counts: () => counts,
    follow: () => () => {},
    marker: (count) => ({ text: String(count), name: "Alternates" }),
    onOpen() {},
    onCaretSpeech() {},
  });
}

function marks(plugin: Plugin, state: EditorState): string[] {
  const set: DecorationSet = plugin.getState(state);
  return keysOf(set);
}

for (const [name, plugin] of [
  ["suggestions", suggestions()],
  ["dialogue alternates", alternates(new Map([[bid(2), 3]]))],
] as const)
  test(`a bound replacement skips unchanged sections when drawing ${name}`, () => {
    const doc = docOf([["Start."], ["Middle."], ["End."]]);
    const before = EditorState.create({ doc, plugins: [plugin] });
    const tr = replaceWholeDoc(before, 1, "Changed in the middle.");
    const inspected: number[] = [];
    for (const section of [0, 2]) {
      const block = doc.child(section).child(0);
      const attrs = block.attrs;
      Object.defineProperty(block, "attrs", {
        get() {
          inspected.push(section);
          return attrs;
        },
      });
    }
    const after = before.apply(tr);
    expect(marks(plugin, after)).toEqual([]);
    expect(inspected).toEqual([]);
  });

test("a first change skips the changed dialogue block too when nobody has alternates", () => {
  const plugin = alternates();
  const before = EditorState.create({
    doc: docOf([["First."]]),
    plugins: [plugin],
  });
  const tr = replaceWholeDoc(before, 0, "Next.");
  const block = tr.doc.child(0).child(0);
  const attrs = block.attrs;
  let reads = 0;
  Object.defineProperty(block, "attrs", {
    get() {
      reads++;
      return attrs;
    },
  });
  expect(marks(plugin, before.apply(tr))).toEqual([]);
  expect(reads).toBe(0);
});

test("a complete replacement retains the exact markers and shifts their positions with their sections", () => {
  const suggestionsPlugin = suggestions();
  const alternatesPlugin = alternates(
    new Map([
      [bid(0), 2],
      [bid(2), 3],
    ]),
  );
  const plugins = [suggestionsPlugin, alternatesPlugin];
  let doc = docOf([["Rain."], ["Wind."], ["Dawn."]]);
  for (const at of [0, 2]) {
    doc = docWithAttr(doc, at, "type", "dialogue");
    doc = docWithAttr(doc, at, "suggest", "removed");
  }
  let state = EditorState.create({ doc, plugins });
  const compare = (next: Node) => {
    state = state.apply(
      state.tr.replaceWith(0, state.doc.content.size, next.content),
    );
    const fresh = EditorState.create({ doc: next, plugins });
    for (const plugin of plugins)
      expect(marks(plugin, state)).toEqual(marks(plugin, fresh));
  };
  const inserted = replaceWholeDoc(state, 1, "Longer in the middle.").doc;
  compare(inserted);
  const short = schema.node("doc", null, [
    inserted.child(0),
    inserted.child(2),
  ]);
  compare(short);
  compare(doc);
  const mark = schema.marks.suggest_insert.create({
    id: "sg1",
    authorUserId: "sam",
    at: 10,
  });
  const at = doc.child(0).nodeSize + 2;
  compare(state.tr.addMark(at, at + 2, mark).doc);
  compare(docWithAttr(doc, 2, "suggest", null));
  compare(docWithAttr(doc, 0, "type", "action"));
  compare(doc);
  expect(marks(alternatesPlugin, state)).toHaveLength(2);
  expect(marks(suggestionsPlugin, state)).toHaveLength(4);
});
