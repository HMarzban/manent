import { expect, test } from "bun:test";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { readDocx } from "../src/docx/read.ts";
import { writeDocx } from "../src/docx/write.ts";
import type { ScriptForExport } from "../src/script/model.ts";
import { bunXml } from "../src/testing/bun-xml.ts";

function sampleBook(): ScriptForExport {
  return {
    title: "The Salt Almanac",
    format: "manuscript",
    blocks: [
      {
        type: "block",
        attrs: { id: "b1", type: "chapter" },
        content: [{ type: "text", text: "1. High Water & Tide" }],
      },
      {
        type: "block",
        attrs: { id: "b2", type: "body", firstLine: "drop_cap" },
        content: [
          { type: "text", text: "Every " },
          {
            type: "text",
            text: "harbour",
            marks: [{ type: "bold" }, { type: "italic" }],
          },
          { type: "text", text: " keeps " },
          {
            type: "text",
            text: "tide tables",
            marks: [
              { type: "link", attrs: { href: "https://example.com/tides" } },
            ],
          },
          { type: "text", text: "." },
          { type: "text", text: "1", marks: [{ type: "sup" }] },
          {
            type: "text",
            text: " Red",
            marks: [
              { type: "color", attrs: { value: "red" } },
              { type: "highlight", attrs: { value: "yellow" } },
            ],
          },
        ],
      },
      {
        type: "block",
        attrs: { id: "b2b", type: "body", firstLine: "raised_cap" },
        content: [{ type: "text", text: "Dawn broke over the breakwater." }],
      },
      {
        type: "block",
        attrs: { id: "b3", type: "break" },
        content: [],
      },
      {
        type: "block",
        attrs: { id: "b4", type: "quote" },
        content: [{ type: "text", text: "Spring tide, 14 October." }],
      },
      {
        type: "block",
        attrs: { id: "b5", type: "page_break" },
        content: [],
      },
      {
        type: "block",
        attrs: { id: "b6", type: "chapter" },
        content: [{ type: "text", text: "2. The Bar and the Buoy" }],
      },
      {
        type: "block",
        attrs: { id: "b7", type: "group" },
        content: [{ type: "text", text: "Unprinted outline note" }],
      },
    ],
    notes: [],
    record: null,
    production: null,
  };
}

test("writeDocx writes valid OOXML archive with chapters, inline marks, links, breaks and A4 geometry", () => {
  const bytes = writeDocx(sampleBook(), { paper: "a4" });
  const files = unzipSync(bytes);

  expect(Object.keys(files).toSorted()).toEqual([
    "[Content_Types].xml",
    "_rels/.rels",
    "word/_rels/document.xml.rels",
    "word/document.xml",
    "word/styles.xml",
  ]);

  const docXml = strFromU8(files["word/document.xml"]!);
  const relsXml = strFromU8(files["word/_rels/document.xml.rels"]!);
  const stylesXml = strFromU8(files["word/styles.xml"]!);

  expect(docXml).toContain("1. High Water &amp; Tide");
  expect(docXml).toContain('<w:pStyle w:val="Heading1"/>');
  expect(docXml).toContain('<w:framePr w:dropCap="drop" w:lines="3"');
  expect(docXml).toContain("<w:t>E</w:t>");
  expect(docXml).toContain('<w:ind w:firstLine="0"/>');
  expect(docXml).toContain("<w:pageBreakBefore/>");
  expect(docXml).toContain("<w:b/><w:i/>");
  expect(docXml).toContain("* * *");
  expect(docXml).toContain('<w:pStyle w:val="Quote"/>');
  expect(docXml).toContain('<w:br w:type="page"/>');
  expect(docXml).toContain('<w:hyperlink r:id="rId2">');
  expect(docXml).toContain('<w:pgSz w:w="11906" w:h="16838"/>');
  expect(docXml).toContain('<w:vertAlign w:val="superscript"/>');
  expect(docXml).toContain('<w:color w:val="B42318"/>');
  expect(docXml).toContain('w:fill="FEF08A"');
  expect(docXml).toContain('<w:sz w:val="44"/>');
  expect(docXml).not.toContain("Unprinted outline note");

  expect(relsXml).toContain(
    'Target="https://example.com/tides" TargetMode="External"',
  );
  expect(stylesXml).toContain('w:styleId="Heading1"');
  expect(stylesXml).toContain('w:styleId="Quote"');
  expect(stylesXml).toContain('w:line="480"');

  const singleBytes = writeDocx(sampleBook(), {
    paper: "letter",
    lineSpacing: 1,
  });
  const singleStyles = strFromU8(unzipSync(singleBytes)["word/styles.xml"]!);
  expect(singleStyles).toContain('w:line="240"');
});

test("writeDocx -> readDocx round-trips Book format, subheading, epigraph, openings, inline marks, links, footnotes and mirrored margins", () => {
  const book: ScriptForExport = {
    title: "The Salt Almanac",
    format: "manuscript",
    blocks: [
      {
        type: "block",
        attrs: { id: "b1", type: "chapter" },
        content: [{ type: "text", text: "1. High Water" }],
      },
      {
        type: "block",
        attrs: { id: "b1a", type: "epigraph" },
        content: [{ type: "text", text: "The sea keeps its own clock." }],
      },
      {
        type: "block",
        attrs: { id: "b1b", type: "subheading" },
        content: [{ type: "text", text: "Morning Tide" }],
      },
      {
        type: "block",
        attrs: { id: "b2", type: "body", firstLine: "drop_cap" },
        content: [
          { type: "text", text: "Every " },
          {
            type: "text",
            text: "harbour",
            marks: [
              { type: "bold" },
              { type: "color", attrs: { value: "red" } },
              { type: "highlight", attrs: { value: "yellow" } },
              {
                type: "footnote",
                attrs: { id: "fn1", text: "Watch Book, 1911." },
              },
            ],
          },
          { type: "text", text: " keeps " },
          {
            type: "text",
            text: "charts",
            marks: [
              { type: "link", attrs: { href: "https://example.com/charts" } },
            ],
          },
          { type: "text", text: "2", marks: [{ type: "sup" }] },
        ],
      },
      {
        type: "block",
        attrs: { id: "b3", type: "body", firstLine: "raised_cap" },
        content: [{ type: "text", text: "Dawn broke over Ardle Quay." }],
      },
      {
        type: "block",
        attrs: { id: "b4", type: "body", firstLine: "flush", align: "right" },
        content: [{ type: "text", text: "Signed at dusk." }],
      },
      {
        type: "block",
        attrs: { id: "b5", type: "break" },
        content: [],
      },
      {
        type: "block",
        attrs: { id: "b6", type: "quote" },
        content: [{ type: "text", text: "Spring tide, 14 October." }],
      },
      {
        type: "block",
        attrs: { id: "b7", type: "page_break" },
        content: [],
      },
    ],
    notes: [],
    record: null,
    production: null,
  };

  const bytes = writeDocx(book, {
    paper: "a4",
    lineSpacing: 1,
    mirrorMargins: true,
    marginsPt: { inner: 85.5, outer: 67.5, top: 72, bottom: 72 },
  });
  const files = unzipSync(bytes);
  expect(strFromU8(files["word/settings.xml"]!)).toContain(
    "<w:mirrorMargins/>",
  );
  expect(strFromU8(files["word/footnotes.xml"]!)).toContain(
    "Watch Book, 1911.",
  );

  let seq = 1;
  const imported = readDocx(bytes, {
    parseXml: bunXml,
    ids: () => `imp_${String(seq++).padStart(4, "0")}`,
  });

  expect(imported.format).toBe("manuscript");
  expect(imported.paper).toBe("a4");
  expect(imported.unread).toEqual([]);
  expect(imported.coloursMapped).toBe(0);
  expect(imported.blocks.map((b) => b.attrs?.type)).toEqual([
    "chapter",
    "epigraph",
    "subheading",
    "body",
    "body",
    "body",
    "break",
    "quote",
    "page_break",
  ]);
  expect(imported.blocks[3]!.attrs?.firstLine).toBe("drop_cap");
  expect(imported.blocks[4]!.attrs?.firstLine).toBe("raised_cap");
  expect(imported.blocks[5]!.attrs?.firstLine).toBe("flush");
  expect(imported.blocks[5]!.attrs?.align).toBe("right");

  const dropRuns = imported.blocks[3]!.content ?? [];
  expect(dropRuns[0]!.text).toBe("Every ");
  const harbour = dropRuns.find((r) => r.text === "harbour")!;
  expect(harbour.marks?.map((m) => m.type).toSorted()).toEqual([
    "bold",
    "color",
    "footnote",
    "highlight",
  ]);
  expect(harbour.marks?.find((m) => m.type === "footnote")?.attrs?.text).toBe(
    "Watch Book, 1911.",
  );
  const charts = dropRuns.find((r) => r.text === "charts")!;
  expect(charts.marks).toEqual([
    { type: "link", attrs: { href: "https://example.com/charts" } },
  ]);
  const supRun = dropRuns.find((r) => r.text === "2")!;
  expect(supRun.marks).toEqual([{ type: "sup" }]);
});

test("writeDocx -> readDocx round-trips RTL Arabic books and reads Word bCs/iCs/bidi/localized styles", () => {
  const arBook: ScriptForExport = {
    title: "الصحراء العربية",
    format: "manuscript",
    blocks: [
      {
        type: "block",
        attrs: { id: "c1", type: "chapter" },
        content: [{ type: "text", text: "الفصل الأول" }],
      },
      {
        type: "block",
        attrs: { id: "e1", type: "epigraph" },
        content: [{ type: "text", text: "البحر لا ينسى." }],
      },
      {
        type: "block",
        attrs: { id: "b1", type: "body", firstLine: "drop_cap" },
        content: [
          {
            type: "text",
            text: "كان البحر هادئاً ",
            marks: [{ type: "bold" }, { type: "italic" }],
          },
          { type: "text", text: "في الصباح." },
        ],
      },
    ],
    notes: [],
    record: null,
    production: null,
  };

  const bytes = writeDocx(arBook, {
    paper: "a4",
    direction: "rtl",
    mirrorMargins: true,
    frontMatter: {
      title: "الصحراء العربية",
      copyright: "جميع الحقوق محفوظة",
      isbn: "978-0-00-000000-0",
    },
  });
  const files = unzipSync(bytes);
  const docXml = strFromU8(files["word/document.xml"]!);
  const stylesXml = strFromU8(files["word/styles.xml"]!);

  expect(docXml).toContain("<w:bidi/>");
  expect(docXml).toContain("<w:rtl/>");
  expect(docXml).toContain("<w:bCs/>");
  expect(docXml).toContain("<w:iCs/>");
  expect(docXml).not.toContain('w:dropCap="drop"');
  expect(docXml).not.toContain('w:fmt="lowerRoman"');
  expect(stylesXml).toContain("<w:bidi/>");
  expect(stylesXml).toContain("<w:bCs/>");

  let seq = 1;
  const roundTripped = readDocx(bytes, {
    parseXml: bunXml,
    ids: () => `rt_${seq++}`,
  });
  expect(roundTripped.direction).toBe("rtl");
  expect(roundTripped.format).toBe("manuscript");
  expect(roundTripped.unread).toEqual([]);
  const epigraph = roundTripped.blocks.find(
    (b) => b.attrs?.type === "epigraph",
  )!;
  expect(epigraph.attrs?.align).toBeUndefined();
  const body = roundTripped.blocks.find((b) =>
    (b.content ?? []).some((c) => c.text.includes("كان البحر")),
  )!;
  expect(body.content?.[0]?.text).toBe("كان البحر هادئاً ");
  expect(body.content?.[0]?.marks?.map((m) => m.type).toSorted()).toEqual([
    "bold",
    "italic",
  ]);

  // External Word RTL document with bCs/iCs only, logical w:jc="start", and FR/ES/AR style names
  const external = new Uint8Array(
    zipSync({
      "word/document.xml": strToU8(
        '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
          '<w:p><w:pPr><w:pStyle w:val="S1"/><w:bidi/></w:pPr><w:r><w:t>Chapitre 1</w:t></w:r></w:p>' +
          '<w:p><w:pPr><w:pStyle w:val="S2"/><w:bidi/><w:jc w:val="start"/></w:pPr><w:r><w:rPr><w:bCs/><w:iCs/><w:rtl/></w:rPr><w:t>نص عربي</w:t></w:r></w:p>' +
          '<w:p><w:pPr><w:pStyle w:val="S3"/><w:bidi/></w:pPr><w:r><w:t>اقتباس جميل</w:t></w:r></w:p>' +
          "<w:sectPr><w:bidi/></w:sectPr></w:body></w:document>",
      ),
      "word/styles.xml": strToU8(
        '<?xml version="1.0" encoding="UTF-8"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
          '<w:style w:type="paragraph" w:styleId="S1"><w:name w:val="Titre 1"/></w:style>' +
          '<w:style w:type="paragraph" w:styleId="S2"><w:name w:val="عادي"/></w:style>' +
          '<w:style w:type="paragraph" w:styleId="S3"><w:name w:val="اقتباس"/></w:style>' +
          "</w:styles>",
      ),
    }),
  );
  const imported = readDocx(external, {
    parseXml: bunXml,
    ids: () => `ext_${seq++}`,
  });
  expect(imported.direction).toBe("rtl");
  expect(imported.unread).toEqual([]);
  expect(imported.blocks.map((b) => b.attrs?.type)).toEqual([
    "chapter",
    "body",
    "quote",
  ]);
  expect(imported.blocks[1]?.attrs?.align).toBe("right");
  expect(
    imported.blocks[1]?.content?.[0]?.marks?.map((m) => m.type).toSorted(),
  ).toEqual(["bold", "italic"]);
});

test("writeDocx emits w:lang w:bidi=fa-IR for Persian RTL books and readDocx maps Persian Word styles", () => {
  const faBook: ScriptForExport = {
    title: "شب‌های تهران",
    format: "manuscript",
    blocks: [
      {
        type: "block",
        attrs: { id: "c1", type: "chapter" },
        content: [{ type: "text", text: "فصل اول" }],
      },
      {
        type: "block",
        attrs: { id: "b1", type: "body", firstLine: "drop_cap" },
        content: [
          { type: "text", text: "پاییز در خیابان‌های تهران می‌پیچید." },
        ],
      },
    ],
    notes: [],
    record: null,
    production: null,
  };

  const faBytes = writeDocx(faBook, {
    paper: "a4",
    direction: "rtl",
    language: "fa-IR",
  });
  const faStyles = strFromU8(unzipSync(faBytes)["word/styles.xml"]!);
  expect(faStyles).toContain('<w:lang w:bidi="fa-IR"/>');
  expect(faStyles).toContain("<w:bidi/>");

  const defaultRtlStyles = strFromU8(
    unzipSync(writeDocx(faBook, { paper: "a4", direction: "rtl" }))[
      "word/styles.xml"
    ]!,
  );
  expect(defaultRtlStyles).toContain('<w:lang w:bidi="ar-SA"/>');

  const ltrStyles = strFromU8(
    unzipSync(writeDocx(faBook, { paper: "a4", direction: "ltr" }))[
      "word/styles.xml"
    ]!,
  );
  expect(ltrStyles).not.toContain("<w:lang w:bidi=");

  const externalFa = new Uint8Array(
    zipSync({
      "word/document.xml": strToU8(
        '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
          '<w:p><w:pPr><w:pStyle w:val="P1"/><w:bidi/></w:pPr><w:r><w:t>فصل اول</w:t></w:r></w:p>' +
          '<w:p><w:pPr><w:pStyle w:val="P2"/><w:bidi/></w:pPr><w:r><w:t>بخش اول</w:t></w:r></w:p>' +
          '<w:p><w:pPr><w:pStyle w:val="P3"/><w:bidi/></w:pPr><w:r><w:t>آغاز سخن</w:t></w:r></w:p>' +
          '<w:p><w:pPr><w:pStyle w:val="P4"/><w:bidi/></w:pPr><w:r><w:t>گفته‌ای کوتاه</w:t></w:r></w:p>' +
          '<w:p><w:pPr><w:pStyle w:val="P5"/><w:bidi/></w:pPr><w:r><w:t>متن اول</w:t></w:r></w:p>' +
          '<w:p><w:pPr><w:pStyle w:val="P6"/><w:bidi/></w:pPr><w:r><w:t>متن دوم</w:t></w:r></w:p>' +
          "<w:sectPr><w:bidi/></w:sectPr></w:body></w:document>",
      ),
      "word/styles.xml": strToU8(
        '<?xml version="1.0" encoding="UTF-8"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
          '<w:style w:type="paragraph" w:styleId="P1"><w:name w:val="تیتر ۱"/></w:style>' +
          '<w:style w:type="paragraph" w:styleId="P2"><w:name w:val="زیرعنوان"/></w:style>' +
          '<w:style w:type="paragraph" w:styleId="P3"><w:name w:val="سخن آغازین"/></w:style>' +
          '<w:style w:type="paragraph" w:styleId="P4"><w:name w:val="نقل‌قول"/></w:style>' +
          '<w:style w:type="paragraph" w:styleId="P5"><w:name w:val="عادی"/></w:style>' +
          '<w:style w:type="paragraph" w:styleId="P6"><w:name w:val="متن اصلی"/></w:style>' +
          "</w:styles>",
      ),
    }),
  );
  let seq = 1;
  const importedFa = readDocx(externalFa, {
    parseXml: bunXml,
    ids: () => `fa_${seq++}`,
  });
  expect(importedFa.direction).toBe("rtl");
  expect(importedFa.format).toBe("manuscript");
  expect(importedFa.unread).toEqual([]);
  expect(importedFa.blocks.map((b) => b.attrs?.type)).toEqual([
    "chapter",
    "subheading",
    "epigraph",
    "quote",
    "body",
    "body",
  ]);
});

test("readDocx pre-scans section-level <w:sectPr><w:bidi/></w:sectPr> so start/end/epigraph alignment is not inverted", () => {
  // Single-section RTL document where only trailing <w:body>/<w:sectPr> carries <w:bidi/>
  const sectOnlyRtl = new Uint8Array(
    zipSync({
      "word/document.xml": strToU8(
        '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
          '<w:p><w:pPr><w:pStyle w:val="Normal"/><w:jc w:val="start"/></w:pPr><w:r><w:t>فقرة البداية</w:t></w:r></w:p>' +
          '<w:p><w:pPr><w:pStyle w:val="Normal"/><w:jc w:val="end"/></w:pPr><w:r><w:t>فقرة النهاية</w:t></w:r></w:p>' +
          '<w:p><w:pPr><w:pStyle w:val="Epigraph"/><w:jc w:val="left"/></w:pPr><w:r><w:t>مفتتح افتراضي</w:t></w:r></w:p>' +
          '<w:p><w:pPr><w:pStyle w:val="Epigraph"/><w:jc w:val="right"/></w:pPr><w:r><w:t>مفتتح يمين</w:t></w:r></w:p>' +
          '<w:p><w:pPr><w:pStyle w:val="Normal"/><w:bidi w:val="0"/><w:jc w:val="start"/></w:pPr><w:r><w:t>LTR override</w:t></w:r></w:p>' +
          "<w:sectPr><w:bidi/></w:sectPr></w:body></w:document>",
      ),
      "word/styles.xml": strToU8(
        '<?xml version="1.0" encoding="UTF-8"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
          '<w:style w:type="paragraph" w:styleId="Normal"><w:name w:val="Normal"/></w:style>' +
          '<w:style w:type="paragraph" w:styleId="Epigraph"><w:name w:val="Epigraph"/></w:style>' +
          "</w:styles>",
      ),
    }),
  );
  let seq = 1;
  const imported = readDocx(sectOnlyRtl, {
    parseXml: bunXml,
    ids: () => `sec_${seq++}`,
  });
  expect(imported.direction).toBe("rtl");
  expect(imported.blocks.map((b) => [b.attrs?.type, b.attrs?.align])).toEqual([
    ["body", "right"],
    ["body", "left"],
    ["epigraph", undefined],
    ["epigraph", "right"],
    ["body", "left"],
  ]);

  // Multi-section document: section 1 carries <w:pPr><w:sectPr><w:bidi/></w:sectPr></w:pPr>, section 2 is LTR
  const multiSect = new Uint8Array(
    zipSync({
      "word/document.xml": strToU8(
        '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
          '<w:p><w:pPr><w:pStyle w:val="Normal"/><w:jc w:val="start"/></w:pPr><w:r><w:t>أول فقرة</w:t></w:r></w:p>' +
          '<w:p><w:pPr><w:pStyle w:val="Normal"/><w:jc w:val="end"/><w:sectPr><w:bidi/></w:sectPr></w:pPr><w:r><w:t>آخر فقرة في القسم الأول</w:t></w:r></w:p>' +
          '<w:p><w:pPr><w:pStyle w:val="Normal"/><w:jc w:val="start"/></w:pPr><w:r><w:t>Second section LTR</w:t></w:r></w:p>' +
          "<w:sectPr/></w:body></w:document>",
      ),
      "word/styles.xml": strToU8(
        '<?xml version="1.0" encoding="UTF-8"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
          '<w:style w:type="paragraph" w:styleId="Normal"><w:name w:val="Normal"/></w:style>' +
          "</w:styles>",
      ),
    }),
  );
  const importedMulti = readDocx(multiSect, {
    parseXml: bunXml,
    ids: () => `ms_${seq++}`,
  });
  expect(importedMulti.blocks.map((b) => b.attrs?.align)).toEqual([
    "right",
    "left",
    "left",
  ]);
});

test("writeDocx emits <w:bCs/> and <w:iCs/> for bold/italic Arabic and Persian runs inside LTR exports", () => {
  const mixedBook: ScriptForExport = {
    title: "Bilingual Notes",
    format: "manuscript",
    blocks: [
      {
        type: "block",
        attrs: { id: "b1", type: "body" },
        content: [
          {
            type: "text",
            text: "Latin ",
            marks: [{ type: "bold" }, { type: "italic" }],
          },
          {
            type: "text",
            text: "مرحبا",
            marks: [{ type: "bold" }, { type: "italic" }],
          },
          { type: "text", text: " و " },
          { type: "text", text: "تهران", marks: [{ type: "bold" }] },
          { type: "text", text: " " },
          { type: "text", text: "پاییز", marks: [{ type: "italic" }] },
        ],
      },
    ],
    notes: [],
    record: null,
    production: null,
  };

  const bytes = writeDocx(mixedBook, { paper: "a4", direction: "ltr" });
  const docXml = strFromU8(unzipSync(bytes)["word/document.xml"]!);

  // Latin run in LTR stays without bCs/iCs/rtl
  expect(docXml).toContain(
    '<w:r><w:rPr><w:b/><w:i/></w:rPr><w:t xml:space="preserve">Latin </w:t></w:r>',
  );
  // Arabic bold+italic run in LTR emits bCs + iCs + rtl
  expect(docXml).toContain(
    '<w:r><w:rPr><w:b/><w:bCs/><w:i/><w:iCs/><w:rtl/></w:rPr><w:t xml:space="preserve">مرحبا</w:t></w:r>',
  );
  // Persian bold-only and italic-only runs in LTR emit bCs / iCs alongside rtl
  expect(docXml).toContain(
    '<w:r><w:rPr><w:b/><w:bCs/><w:rtl/></w:rPr><w:t xml:space="preserve">تهران</w:t></w:r>',
  );
  expect(docXml).toContain(
    '<w:r><w:rPr><w:i/><w:iCs/><w:rtl/></w:rPr><w:t xml:space="preserve">پاییز</w:t></w:r>',
  );
});
