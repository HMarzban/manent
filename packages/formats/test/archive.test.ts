import { expect, test } from "bun:test";
import { unzipSync } from "fflate";
import { writeArchive } from "../src/index.ts";
import type { ArchiveDocument } from "../src/index.ts";

function script(docId: string, title: string): ArchiveDocument {
  return {
    docId,
    script: {
      title,
      format: "screenplay",
      blocks: [],
      notes: [],
      record: null,
      production: null,
    },
    drafts: [],
  };
}

const project = { project: "Show", exportedAt: 1_700_000_000_000 };

test("script folders and draft files survive extraction to a normalising, case-insensitive volume", () => {
  const files = unzipSync(
    writeArchive({
      ...project,
      documents: [
        script("1", "Café"),
        script("2", "CAFÉ 2"),
        {
          ...script("3", "CAFE\u0301"),
          drafts: ["Révision", "Révision 2", "Re\u0301vision"].map(
            (name, i) => ({
              name,
              versionId: String(i),
              json: String(i),
            }),
          ),
        },
      ],
    }),
  );
  expect(Object.keys(files)).toEqual([
    "Café/Café.fdx",
    "Café/Café.fountain",
    "CAFÉ 2/CAFÉ 2.fdx",
    "CAFÉ 2/CAFÉ 2.fountain",
    "CAFÉ 3/CAFÉ.fdx",
    "CAFÉ 3/CAFÉ.fountain",
    "CAFÉ 3/drafts/Révision.json",
    "CAFÉ 3/drafts/Révision 2.json",
    "CAFÉ 3/drafts/Révision 3.json",
    "manifest.json",
  ]);
  expect(new TextDecoder().decode(files["CAFÉ 3/drafts/Révision 3.json"])).toBe(
    "2",
  );
  expect(
    JSON.parse(new TextDecoder().decode(files["manifest.json"])).documents[2],
  ).toMatchObject({
    title: "CAFE\u0301",
    folder: "CAFÉ 3",
  });
});

test("archive members never rely on parent, empty or reserved device names", () => {
  const files = unzipSync(
    writeArchive({
      ...project,
      documents: [
        script("1", ".."),
        script("2", "."),
        script("3", "NUL"),
        script("4", " \u0000 "),
      ],
    }),
  );
  expect(Object.keys(files)).toEqual([
    "Untitled/Untitled.fdx",
    "Untitled/Untitled.fountain",
    "Untitled 2/Untitled.fdx",
    "Untitled 2/Untitled.fountain",
    "_NUL/_NUL.fdx",
    "_NUL/_NUL.fountain",
    "Untitled 3/Untitled.fdx",
    "Untitled 3/Untitled.fountain",
    "manifest.json",
  ]);
});

test("an invalid asset identifier cannot create a path outside the assets folder", () => {
  expect(() =>
    writeArchive({
      ...project,
      documents: [],
      assets: [
        {
          assetId: "../cover",
          mime: "image/png",
          width: 1,
          height: 1,
          bytes: new Uint8Array([1]),
        },
      ],
    }),
  ).toThrow("Invalid archive asset");
});
