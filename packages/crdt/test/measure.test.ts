import { expect, spyOn, test } from "bun:test";
import { sectionize } from "@manent/schema";
import {
  loadDoc,
  measureCheckpoint,
  measureDoc,
  scriptBody,
  scriptDocFromJSON,
  yXmlFragmentForBinding,
} from "../src/index.ts";
import { ID_A, ID_B, ID_C, block } from "./helpers.ts";

test("measuring counts what the budget reads", () => {
  const d = scriptDocFromJSON(
    sectionize([block(ID_A, "é🎬"), block(ID_B, "ab"), block(ID_C, "")], 2),
    { clientId: 9 },
  );
  expect(measureDoc(d)).toEqual({
    liveBytes: d.encodeState().byteLength,
    plainBytes: 8,
    clientIds: 1,
    largestSection: 2,
  }); // é 2 + 🎬 4 + ab 2
});

test("a second checkpoint reads only changed sections and counts the current body", () => {
  const source = scriptDocFromJSON(
    sectionize([block(ID_A, "é🎬"), block(ID_B, "ab"), block(ID_C, "c")], 2),
    { clientId: 9 },
  );
  const doc = loadDoc(source.encodeState(), { clientId: 10 });
  const body = scriptBody(source);
  const read = () => measureCheckpoint(doc, doc.encodeState().byteLength);
  const check = (plainBytes: number, largestSection: number) => {
    doc.applyUpdate(source.diff(doc.encodeStateVector()));
    expect(read()).toEqual({
      liveBytes: source.encodeState().byteLength,
      plainBytes,
      clientIds: 1,
      largestSection,
    });
  };
  check(9, 2);
  const second = yXmlFragmentForBinding(doc).get(1);
  if (!("toArray" in second)) throw new Error("expected a section");
  const walk = spyOn(second, "toArray");
  try {
    body.write((w) => w.deleteText(ID_A, 1, 2));
    check(5, 2);
    expect(walk).toHaveBeenCalledTimes(0);
    body.write((w) => w.insertText(ID_C, 0, "🎬"));
    check(9, 2);
    expect(walk).toHaveBeenCalledTimes(1);
    body.write((w) => w.deleteBlock(ID_B));
    check(7, 1);
    body.write((w) => w.deleteBlock(ID_C));
    check(2, 1);
    body.write((w) =>
      w.insertBlocks(null, [block(ID_C, "first"), block(ID_B, "")]),
    );
    check(7, 2);
    body.write((w) => w.insertText(ID_A, 0, "é"));
    check(9, 2);
  } finally {
    walk.mockRestore();
    source.destroy();
    doc.destroy();
  }
});
