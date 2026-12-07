// Tests for the 4 manuscript-only Book editorial Checks: empty footnotes, figures missing alt text,
// chapters under word target, and unbalanced quotation marks (with multi-paragraph dialogue exemption).
import { describe, expect, test } from "bun:test";
import type { BlockJSON, DocJSON } from "@manent/schema";
import { findBookChecks, findScriptChecks } from "../src/index.ts";

const makeDoc = (blocks: readonly BlockJSON[]): DocJSON => ({
  type: "doc",
  content: [{ type: "section", content: [...blocks] }],
});

describe("Book-only pre-export Checks", () => {
  test("detects empty footnotes, figures missing description, chapters under target and unbalanced quotes", () => {
    const doc = makeDoc([
      {
        type: "block",
        attrs: { id: "blk-1", type: "chapter", targetWords: 100 },
        content: [{ type: "text", text: "Chapter 1" }],
      },
      {
        type: "block",
        attrs: { id: "blk-2", type: "body" },
        content: [
          {
            type: "text",
            text: "A quiet harbour",
            marks: [
              { type: "footnote", attrs: { id: "fn-empty", text: "   " } },
            ],
          },
          { type: "text", text: ' with an unclosed "quote here.' },
        ],
      },
      {
        type: "block",
        attrs: {
          id: "blk-3",
          type: "graphic",
          graphic: {
            kind: "image",
            assetId: null,
            heightLines: 6,
            label: "Fig. 1",
            alt: "",
            aspectWidth: null,
            aspectHeight: null,
          },
        },
        content: [{ type: "text", text: "Tide chart" }],
      },
    ]);

    const checks = findBookChecks(doc);
    expect(checks.map((c) => c.kind)).toEqual([
      "empty_footnote",
      "figure_missing_alt",
      "chapter_under_target",
      "unbalanced_quotes",
    ]);
    expect(checks[0]?.anchor?.blockId).toBe("blk-2");
    expect(checks[1]?.anchor?.blockId).toBe("blk-3");
    expect(checks[2]?.anchor?.blockId).toBe("blk-1");
    expect(checks[3]?.anchor?.blockId).toBe("blk-2");
  });

  test("exempts standard English multi-paragraph dialogue from unbalanced_quotes", () => {
    const doc = makeDoc([
      {
        type: "block",
        attrs: { id: "blk-1", type: "body" },
        content: [
          {
            type: "text",
            text: "“First paragraph of a long speech without closing quote.",
          },
        ],
      },
      {
        type: "block",
        attrs: { id: "blk-2", type: "body" },
        content: [
          {
            type: "text",
            text: "“Second paragraph continues and closes cleanly.”",
          },
        ],
      },
      {
        type: "block",
        attrs: { id: "blk-3", type: "body" },
        content: [
          { type: "text", text: '"Straight quote multi-paragraph opening.' },
        ],
      },
      {
        type: "block",
        attrs: { id: "blk-4", type: "body" },
        content: [{ type: "text", text: '"And closes properly."' }],
      },
    ]);

    const checks = findBookChecks(doc);
    expect(checks.filter((c) => c.kind === "unbalanced_quotes")).toEqual([]);
  });

  test("findScriptChecks runs Book Checks strictly for format='manuscript' and never for screenplay", () => {
    const doc = makeDoc([
      {
        type: "block",
        attrs: { id: "blk-1", type: "body" },
        content: [{ type: "text", text: 'Unclosed "quote.' }],
      },
    ]);

    const screenplayChecks = findScriptChecks({
      doc,
      lastSent: null,
      names: [],
      pageCount: 1,
      targetPages: null,
      format: "screenplay",
    });
    expect(screenplayChecks.some((c) => c.kind === "unbalanced_quotes")).toBe(
      false,
    );

    const bookChecks = findScriptChecks({
      doc,
      lastSent: null,
      names: [],
      pageCount: 1,
      targetPages: null,
      format: "manuscript",
    });
    expect(bookChecks.some((c) => c.kind === "unbalanced_quotes")).toBe(true);
  });

  test("handles guillemets, vocalised Arabic word counts and gates English overused_word on FR/ES/AR", () => {
    // Vocalised Arabic has 3 words (not shattered at harakat) + balanced/unbalanced guillemets
    const arBook = makeDoc([
      {
        type: "block",
        attrs: { id: "ch1", type: "chapter", targetWords: 10 },
        content: [{ type: "text", text: "الفصل الأول" }],
      },
      {
        type: "block",
        attrs: { id: "p1", type: "body" },
        content: [{ type: "text", text: "«مَرْحَباً بِكُمْ جَمِيعاً»" }],
      },
      {
        type: "block",
        attrs: { id: "p2", type: "body" },
        content: [{ type: "text", text: "« Bonjour sans fermeture." }],
      },
    ]);
    const arChecks = findBookChecks(arBook);
    const under = arChecks.find((c) => c.kind === "chapter_under_target");
    expect(under?.words).toBe(6); // 3 Arabic + 3 French words (would be > 10 if harakat split words)
    expect(arChecks.filter((c) => c.kind === "unbalanced_quotes").length).toBe(
      1,
    );
    expect(
      arChecks.find((c) => c.kind === "unbalanced_quotes")?.anchor?.blockId,
    ).toBe("p2");

    // Multi-paragraph French guillemets exemption
    const frMulti = makeDoc([
      {
        type: "block",
        attrs: { id: "f1", type: "body" },
        content: [{ type: "text", text: "« Premier paragraphe continu." }],
      },
      {
        type: "block",
        attrs: { id: "f2", type: "body" },
        content: [{ type: "text", text: "« Second paragraphe fermé. »" }],
      },
    ]);
    expect(
      findBookChecks(frMulti).filter((c) => c.kind === "unbalanced_quotes"),
    ).toEqual([]);

    // English-only overused_word check is gated out on French, Spanish and Arabic prose
    const frDoc = makeDoc([
      {
        type: "block",
        attrs: { id: "b1", type: "action" },
        content: [
          {
            type: "text",
            text: "Les hommes entrent dans une grande salle pour parler avec elle. ".repeat(
              10,
            ),
          },
        ],
      },
    ]);
    const esDoc = makeDoc([
      {
        type: "block",
        attrs: { id: "b1", type: "action" },
        content: [
          {
            type: "text",
            text: "Los hombres entran por la puerta para hablar con ella sobre todo. ".repeat(
              10,
            ),
          },
        ],
      },
    ]);
    const arDoc = makeDoc([
      {
        type: "block",
        attrs: { id: "b1", type: "action" },
        content: [
          {
            type: "text",
            text: "دخل سالم إلى الغرفة وجلس على الكرسي القديم. ".repeat(10),
          },
        ],
      },
    ]);
    for (const nonEn of [frDoc, esDoc, arDoc]) {
      const checks = findScriptChecks({
        doc: nonEn,
        lastSent: null,
        names: [],
        pageCount: 1,
        targetPages: null,
      });
      expect(checks.filter((c) => c.kind === "overused_word")).toEqual([]);
    }
  });
});
