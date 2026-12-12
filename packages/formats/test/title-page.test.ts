import { expect, test } from "bun:test";
import {
  importedTitlePage,
  readFdx,
  readFountain,
  writeFdx,
  writeFountain,
} from "../src/index.ts";
import type { ImportedScript, ScriptForExport } from "../src/index.ts";
import { bunXml, counter, fixtureText } from "../src/testing/index.ts";

function scriptOf(read: ImportedScript): ScriptForExport {
  const title = read.title ?? "Script";
  return {
    title,
    format: "screenplay",
    blocks: read.blocks,
    notes: read.notes,
    production: null,
    record: {
      v: 1,
      from: read.from,
      title,
      fileName: "source",
      fileSha256: "a".repeat(64),
      importedAt: 1,
      importedByUserId: "a",
      counts: { pages: 1, scenes: 1, notes: 0 },
      overflowing: [],
      coloursMapped: 0,
      kept: read.kept,
      unread: [],
      production: null,
      lockKey: null,
    },
  };
}
const fountain = (text: string) =>
  readFountain(text, { ids: counter(), titlePage: true });
const fdx = (text: string) =>
  readFdx(new TextEncoder().encode(text), { ids: counter(), parseXml: bunXml });
const sample = fixtureText("fountain/title-notes.fountain");
const script = scriptOf(fountain(sample));
const fields = {
  title: "The Long Night",
  credit: "Written by",
  authors: "Dana Reyes",
  source: "",
  draft: "3 March",
  contact: "Dana Reyes\nThe Old Lamp House, Quay Road",
  cast: "",
  setting: "",
  summary: "",
};

test("a source copy without credits drops private title, notes and hidden material without changing the original", () => {
  const anonymous = { ...script, titlePage: null };
  for (const text of [
    writeFountain(anonymous).text,
    writeFdx(anonymous).text,
  ]) {
    expect(text).not.toContain("Dana Reyes");
    expect(text).not.toContain("Quay Road");
    expect(text).not.toContain("tide table");
    expect(text).not.toContain("Sam arrives early");
    expect(text).toContain("Is she still up there?");
  }
  expect(writeFountain(script).text.split("\n\n")[0]).toBe(
    sample.split("\n\n")[0],
  );
});

test("Fountain title keys and continuations can be edited and read back through both formats", () => {
  const titlePage = {
    ...fields,
    authors: "Alex & Kim",
    contact: "Room <7>\nWest Pier",
  };
  for (const [write, read] of [
    [writeFountain, fountain],
    [writeFdx, fdx],
  ] as const) {
    const file = write({ ...script, titlePage });
    expect(file.text).not.toContain("Quay Road");
    expect(file.leftOut.some((item) => item.kind === "title_page")).toBe(false);
    expect(importedTitlePage(read(file.text).kept)?.fields).toEqual(titlePage);
  }
  expect(importedTitlePage(script.record!.kept)).toEqual({
    fields,
    original: sample.split("\n\n")[0]!,
  });
});

test("FDX titles keep the original layout until a replacement or omission is requested", () => {
  const input = fixtureText("fdx/kept.fdx").replace(
    "The Lamp Room</Text>",
    'The Lamp Room</Text></Paragraph><Paragraph Alignment="Center"><Text>Written by</Text></Paragraph><Paragraph Alignment="Center"><Text>Sam Green</Text></Paragraph><Paragraph Alignment="Left"><Text>Studio 3</Text>',
  );
  const original = scriptOf(fdx(input));
  expect(writeFdx({ ...original, titlePage: null }).text).not.toContain(
    "Sam Green",
  );
  expect(importedTitlePage(original.record!.kept)?.fields).toEqual({
    ...fields,
    title: "The Lamp Room",
    authors: "Sam Green",
    contact: "Studio 3",
    draft: "",
  });
  expect(writeFdx(original).text).toContain("Sam Green");
});
