import { expect, test } from "bun:test";
import { createDoc, loadDoc, titlePage, ORIGIN_TITLE_PAGE } from "@manent/crdt";
import { readPdf } from "@manent/formats";
import { paginate, profileFor } from "@manent/pagination";
import { block } from "@manent/pagination/testing";
import { pdfFileType } from "../src/send/file-types/pdf.ts";

test("the clean PDF uses the reopened title page or omits it for this copy", async () => {
  const doc = createDoc();
  const page = titlePage(doc);
  page.set("title", "The Harbour", ORIGIN_TITLE_PAGE);
  page.set("authors", "Sam Green", ORIGIN_TITLE_PAGE);
  page.set("contact", "West Pier", ORIGIN_TITLE_PAGE);
  const fields = titlePage(loadDoc(doc.encodeState())).fields();
  const pages = paginate(
    [block("action", "The tide turns.")],
    profileFor("screenplay")!,
  );
  const previous = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request) =>
    new Response(await Bun.file(String(input)).bytes())) as typeof fetch;
  try {
    for (const include of [true, false]) {
      const file = await pdfFileType.write({
        docId: "d1",
        title: "The Harbour",
        pages,
        now: () => 0,
        titlePage: include ? fields : null,
      });
      let next = 0;
      const read = await readPdf(file.bytes, {
        ids: () => "block-" + String(++next).padStart(8, "0"),
      });
      const text = read.blocks
        .flatMap((b) => b.content?.map((t) => t.text))
        .join(" ");
      expect([
        text.includes("Sam Green"),
        text.includes("West Pier"),
        text.includes("The tide turns."),
      ]).toEqual([include, include, true]);
    }
  } finally {
    globalThis.fetch = previous;
  }
});
