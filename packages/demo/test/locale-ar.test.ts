import {
  ACT_BREAK_KINDS,
  CHAPTER_TARGET_WORDS_MAX,
  CHAPTER_TARGET_WORDS_MIN,
  FORMAT_ELEMENTS,
  GRAPHIC_MAX_ALT_LENGTH,
  GRAPHIC_MAX_HEIGHT_LINES,
  GRAPHIC_MAX_LABEL_LENGTH,
  GRAPHIC_MIN_HEIGHT_LINES,
  prompterBlocks,
} from "@manent/schema";
import type { BlockJSON } from "@manent/schema";
import { isDocId, normalizeArabicSearch } from "@manent/sync-protocol";
import { expect, test } from "bun:test";
import {
  SEED_DOCS,
  SEED_PROJECTS,
  createSeedTime,
  loadLocaleSeedBundle,
  localeDocId,
  localeFolderId,
  localeProjectId,
  localeWorkspaceMeta,
} from "../src/index.ts";
import { LOCALE_SEED_BUNDLE } from "../src/locales/ar/index.ts";
import type { LocaleDocSpec, LocaleProjectSpec } from "../src/locales/types.ts";

// Mirrors tools/i18n-banned-words.ts (ar + en) without crossing the tools boundary.
const WORD_RE = new RegExp(
  String.raw`[\p{L}\p{N}]+(?:['\u2019-][\p{L}\p{N}]+)*`,
  "gu",
);
const ARABIC_PROCLITIC = /^(?:و|ف)?(?:ب|ك|ل|لل)?(?:ال)?/;
const PERSIAN_OR_URDU_CHARS =
  /[\u06A9\u06CC\u067E\u0686\u0698\u06AF\u06C0\u06D5\u06D2]/u;
const TATWEEL_OR_ZWNJ = /[\u0640\u200C]/u;
const EASTERN_OR_PERSIAN_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/u;
const WELL_FORMED_TIMING = /^T=(\d{1,2}):([0-5]\d)$/;

const AR_BANNED_TOKENS = new Set([
  "خطا",
  "اخطاء",
  "خاطي",
  "خاطيه",
  "فشل",
  "فشلت",
  "فاشل",
  "فاشله",
  "اخفق",
  "اخفقت",
  "اخفاق",
  "تعارض",
  "تعارضات",
  "تصادم",
  "تضارب",
  "توليد",
  "عطل",
  "اعطال",
]);
const AR_BANNED_PHRASES: readonly (readonly string[])[] = [
  ["اعاده", "بناء"],
  ["اعاد", "بناء"],
];
const EN_BANNED_TOKENS = new Set([
  "error",
  "errors",
  "failed",
  "conflict",
  "conflicts",
  "rebuild",
  "rebuilds",
  "generation",
  "generations",
]);

interface LabeledString {
  readonly path: string;
  readonly value: string;
}

function collectStrings(value: unknown, path = "bundle"): LabeledString[] {
  if (typeof value === "string") return [{ path, value }];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      collectStrings(item, `${path}[${index}]`),
    );
  }
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([key, entry]) =>
      collectStrings(entry, `${path}.${key}`),
    );
  }
  return [];
}

function findArabicBannedWords(text: string): string[] {
  const prepared = normalizeArabicSearch(text);
  const tokens = [...prepared.matchAll(WORD_RE)].map((match) => match[0]);
  const hits: string[] = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]!;
    const stripped = token.replace(ARABIC_PROCLITIC, "");
    if (
      AR_BANNED_TOKENS.has(token) ||
      (stripped.length >= 3 && AR_BANNED_TOKENS.has(stripped))
    ) {
      hits.push(token);
    }
    if (EN_BANNED_TOKENS.has(token.toLowerCase())) {
      hits.push(token);
    }
    for (const phrase of AR_BANNED_PHRASES) {
      if (
        i + phrase.length <= tokens.length &&
        phrase.every(
          (expected, offset) =>
            tokens[i + offset] === expected ||
            tokens[i + offset]!.replace(ARABIC_PROCLITIC, "") === expected,
        )
      ) {
        hits.push(tokens.slice(i, i + phrase.length).join(" "));
      }
    }
  }
  return hits;
}

function projectBySlug(slug: string): LocaleProjectSpec {
  const project = LOCALE_SEED_BUNDLE.projects.find((p) => p.slug === slug);
  expect(project).toBeDefined();
  return project!;
}

function docBySuffix(
  project: LocaleProjectSpec,
  suffix: string,
): LocaleDocSpec {
  const doc = project.docs.find((d) => d.suffix === suffix);
  expect(doc).toBeDefined();
  return doc!;
}

function hasSubstring(doc: LocaleDocSpec, needle: string): boolean {
  return doc.blocks.some((block) => block.text.includes(needle));
}

test("loads complete GCC Arabic studio bundle with 5 projects and 9 documents", async () => {
  const loaded = await loadLocaleSeedBundle("ar");
  expect(loaded).toBe(LOCALE_SEED_BUNDLE);
  expect(loaded.locale).toBe("ar");
  expect(loaded.workspace).toEqual(localeWorkspaceMeta("ar"));
  expect(loaded.workspace.id).toBe("demo-ws-ar");
  expect(loaded.workspace.name).toBe("استوديو الخليج");
  expect(loaded.workspace.dir).toBe("rtl");

  expect(loaded.projects.map((p) => ({ slug: p.slug, kind: p.kind }))).toEqual([
    { slug: "rimal-al-khor", kind: "film" },
    { slug: "sahil-al-doha", kind: "series" },
    { slug: "nashrat-al-khaleej", kind: "news" },
    { slug: "daftar-al-lulu", kind: "book" },
    { slug: "qahwa-ala-al-corniche", kind: "stage_play" },
  ]);

  const totalDocs = loaded.projects.reduce((sum, p) => sum + p.docs.length, 0);
  expect(totalDocs).toBe(9);
});

test("produces unique deterministic IDs with valid folders and zero English collisions", () => {
  const englishProjectIds = new Set(SEED_PROJECTS.map((p) => p.projectId));
  const englishDocIds = new Set(SEED_DOCS.map((d) => d.docId));
  const seenProjectIds = new Set<string>();
  const seenDocIds = new Set<string>();
  const projectSlugs = new Set<string>();

  for (const project of LOCALE_SEED_BUNDLE.projects) {
    projectSlugs.add(project.slug);
    const projectId = localeProjectId("ar", project.slug);
    expect(isDocId(projectId)).toBe(true);
    expect(localeProjectId("ar", project.slug)).toBe(projectId);
    expect(englishProjectIds.has(projectId)).toBe(false);
    expect(seenProjectIds.has(projectId)).toBe(false);
    seenProjectIds.add(projectId);

    for (const doc of project.docs) {
      const docId = localeDocId("ar", project.slug, doc.suffix);
      expect(isDocId(docId)).toBe(true);
      expect(localeDocId("ar", project.slug, doc.suffix)).toBe(docId);
      expect(englishDocIds.has(docId)).toBe(false);
      expect(seenDocIds.has(docId)).toBe(false);
      seenDocIds.add(docId);
    }
  }

  const seenFolderIds = new Set<string>();
  const seenFolderSlugs = new Set<string>();
  const filedProjects = new Set<string>();
  for (const folder of LOCALE_SEED_BUNDLE.folders) {
    const folderId = localeFolderId("ar", folder.slug);
    expect(isDocId(folderId)).toBe(true);
    expect(seenFolderIds.has(folderId)).toBe(false);
    seenFolderIds.add(folderId);
    if (folder.parentSlug !== null) {
      expect(seenFolderSlugs.has(folder.parentSlug)).toBe(true);
    }
    seenFolderSlugs.add(folder.slug);
    for (const slug of folder.projectSlugs) {
      expect(projectSlugs.has(slug)).toBe(true);
      expect(filedProjects.has(slug)).toBe(false);
      filedProjects.add(slug);
    }
  }
  expect(filedProjects).toEqual(projectSlugs);
});

test("enforces RTL flags, schema block constraints, zero drop_cap, and valid SeedTime specs", () => {
  const time = createSeedTime({
    seedAt: Date.UTC(2026, 11, 7, 12, 0),
    zoneOffsetMs: 4 * 3_600_000,
  });

  for (const project of LOCALE_SEED_BUNDLE.projects) {
    expect(Number.isFinite(time.at(project.createdAt))).toBe(true);
    for (const doc of project.docs) {
      expect(doc.direction).toBe("rtl");
      expect(Number.isFinite(time.at(doc.createdAt))).toBe(true);
      const allowed = new Set(FORMAT_ELEMENTS[doc.format]);
      if (doc.kind === "rundown") {
        expect(doc.blocks).toEqual([]);
      } else {
        expect(doc.blocks.length).toBeGreaterThan(0);
      }

      for (const block of doc.blocks) {
        expect(allowed.has(block.element)).toBe(true);
        expect(block.firstLine).not.toBe("drop_cap");
        if (block.element === "act_break") {
          expect(block.kind).toBeDefined();
          expect(ACT_BREAK_KINDS.includes(block.kind!)).toBe(true);
        }
        if (block.element === "graphic") {
          expect(block.graphic).toBeDefined();
          expect(block.graphic!.label.length).toBeGreaterThan(0);
          expect(block.graphic!.label.length).toBeLessThanOrEqual(
            GRAPHIC_MAX_LABEL_LENGTH,
          );
          if (block.graphic!.heightLines !== undefined) {
            expect(block.graphic!.heightLines).toBeGreaterThanOrEqual(
              GRAPHIC_MIN_HEIGHT_LINES,
            );
            expect(block.graphic!.heightLines).toBeLessThanOrEqual(
              GRAPHIC_MAX_HEIGHT_LINES,
            );
          }
          if (block.graphic!.alt !== undefined) {
            expect(block.graphic!.alt.length).toBeLessThanOrEqual(
              GRAPHIC_MAX_ALT_LENGTH,
            );
          }
        }
        if (block.targetWords !== undefined) {
          expect(block.targetWords).toBeGreaterThanOrEqual(
            CHAPTER_TARGET_WORDS_MIN,
          );
          expect(block.targetWords).toBeLessThanOrEqual(
            CHAPTER_TARGET_WORDS_MAX,
          );
        }
        for (const mark of block.marks ?? []) {
          if (mark.phrase !== undefined) {
            expect(block.text.includes(mark.phrase)).toBe(true);
          }
        }
      }

      let lastDocAt = time.at(doc.createdAt);
      expect(lastDocAt).toBeGreaterThanOrEqual(time.at(project.createdAt));
      for (const draft of doc.drafts ?? []) {
        const at = time.at(draft.at);
        expect(at).toBeGreaterThanOrEqual(lastDocAt);
        lastDocAt = at;
      }
      for (const edit of doc.revisionEdits ?? []) {
        const at = time.at(edit.at);
        expect(at).toBeGreaterThanOrEqual(lastDocAt);
        lastDocAt = at;
        expect(hasSubstring(doc, edit.find)).toBe(true);
        expect(edit.replace).not.toBe(edit.find);
      }
      for (const comment of doc.comments ?? []) {
        const at = time.at(comment.at);
        expect(at).toBeGreaterThanOrEqual(lastDocAt);
        lastDocAt = at;
        if (comment.quote !== null) {
          expect(hasSubstring(doc, comment.quote)).toBe(true);
        }
        for (const reply of comment.replies ?? []) {
          const replyAt = time.at(reply.at);
          expect(replyAt).toBeGreaterThanOrEqual(lastDocAt);
          lastDocAt = replyAt;
        }
      }
      for (const note of doc.notes ?? []) {
        const at = time.at(note.at);
        expect(at).toBeGreaterThanOrEqual(lastDocAt);
        lastDocAt = at;
        if (note.quote !== null) {
          expect(hasSubstring(doc, note.quote)).toBe(true);
        }
      }
      for (const alt of doc.alternates ?? []) {
        const at = time.at(alt.at);
        expect(at).toBeGreaterThanOrEqual(lastDocAt);
        lastDocAt = at;
        expect(
          doc.blocks.some(
            (b) => b.element === "dialogue" && b.text.includes(alt.quote),
          ),
        ).toBe(true);
      }
    }

    if (project.series !== undefined) {
      for (const ep of project.series.episodes) {
        if (ep.dueAt !== null)
          expect(Number.isFinite(time.at(ep.dueAt))).toBe(true);
      }
      for (const fact of project.series.facts) {
        expect(Number.isFinite(time.at(fact.at))).toBe(true);
        const target = docBySuffix(project, fact.docSuffix);
        expect(hasSubstring(target, fact.quote)).toBe(true);
      }
    }

    if (project.rundown !== undefined) {
      expect(Number.isFinite(time.at(project.rundown.createdAt))).toBe(true);
      for (const correction of project.rundown.corrections ?? []) {
        expect(Number.isFinite(time.at(correction.sentAt))).toBe(true);
        expect(Number.isFinite(time.at(correction.changedAt))).toBe(true);
        expect(time.at(correction.changedAt)).toBeGreaterThan(
          time.at(correction.sentAt),
        );
      }
    }
  }
});

test("validates all 5 projects' craft specifics: film, series board, news prompter, book, stage play", () => {
  const film = projectBySlug("rimal-al-khor");
  const filmDoc = docBySuffix(film, "script");
  const headings = filmDoc.blocks.filter((b) => b.element === "scene_heading");
  expect(headings.some((h) => h.text.startsWith("خارجي."))).toBe(true);
  expect(headings.some((h) => h.text.startsWith("داخلي."))).toBe(true);
  expect(filmDoc.blocks.some((b) => b.element === "parenthetical")).toBe(true);
  expect(filmDoc.revisionEdits?.length).toBeGreaterThan(0);
  expect(filmDoc.comments?.length).toBeGreaterThan(0);
  expect(filmDoc.notes?.length).toBeGreaterThan(0);

  const series = projectBySlug("sahil-al-doha");
  const pilot = docBySuffix(series, "101");
  const outline = docBySuffix(series, "102-outline");
  const pilotScenes = pilot.blocks.filter((b) => b.element === "scene_heading");
  expect(pilotScenes.length).toBe(4);
  expect(outline.kind).toBe("outline");
  expect(outline.blocks.filter((b) => b.element === "act_break").length).toBe(
    2,
  );
  expect(series.series?.episodes.length).toBe(3);
  expect(series.series?.board.storylines.length).toBe(3);
  expect(series.series?.board.cards.length).toBe(9);
  for (const card of series.series!.board.cards) {
    if (card.scene !== null) {
      expect(card.episodeId).toBe("ep-101");
      expect(card.scene).toBeGreaterThanOrEqual(1);
      expect(card.scene).toBeLessThanOrEqual(pilotScenes.length);
    }
  }

  const news = projectBySlug("nashrat-al-khaleej");
  const rundown = news.rundown!;
  expect(rundown.docSuffix).toBe("rundowns/day");
  expect(rundown.prompterSendRowKeys).toEqual(["01", "02"]);
  const scriptRows = rundown.rows.filter((r) => r.kind === "script");
  expect(scriptRows.length).toBe(3);
  for (const row of scriptRows) {
    const storyDoc = docBySuffix(news, row.docSuffix);
    const jsonBlocks: BlockJSON[] = storyDoc.blocks.map((b, i) => ({
      type: "block",
      attrs: { id: `b-${i}`, type: b.element },
      content: b.text === "" ? [] : [{ type: "text", text: b.text }],
    }));
    expect(prompterBlocks(jsonBlocks).length).toBeGreaterThan(0);
    for (const bracket of storyDoc.blocks.filter(
      (b) => b.element === "bracket",
    )) {
      for (const token of bracket.text.matchAll(/T=[^\s\]]+/g)) {
        expect(WELL_FORMED_TIMING.test(token[0])).toBe(true);
      }
    }
  }
  expect(
    docBySuffix(news, "stories/01").blocks.some(
      (b) => b.element === "graphic" && b.graphic?.kind === "lower_third",
    ),
  ).toBe(true);
  for (const correction of rundown.corrections ?? []) {
    const row = scriptRows.find((r) => r.rowKey === correction.rowKey);
    expect(row).toBeDefined();
    expect(
      hasSubstring(docBySuffix(news, row!.docSuffix), correction.finalPhrase),
    ).toBe(true);
  }

  const book = projectBySlug("daftar-al-lulu");
  const manuscript = docBySuffix(book, "manuscript");
  expect(manuscript.bookMatter?.isbn).toBe("978-9948-01-474-7");
  expect(manuscript.bookMatter?.dedication).toBeTruthy();
  expect(manuscript.blocks.some((b) => b.element === "epigraph")).toBe(true);
  expect(manuscript.blocks.some((b) => b.element === "quote")).toBe(true);
  expect(
    manuscript.blocks.some((b) =>
      (b.marks ?? []).some((m) => m.type === "footnote"),
    ),
  ).toBe(true);

  const stagePlay = projectBySlug("qahwa-ala-al-corniche");
  const playDoc = docBySuffix(stagePlay, "script");
  expect(
    playDoc.blocks.some(
      (b) =>
        b.element === "act_break" &&
        b.kind === "new_act" &&
        b.text === "الفصل الأول",
    ),
  ).toBe(true);
  expect(playDoc.alternates?.some((a) => a.pitched)).toBe(true);
});

test("populates authentic Arabic ChooseScreen folio for all 6 personas and native writer lines", () => {
  const { folio, writerLines } = LOCALE_SEED_BUNDLE;
  expect(folio.studioSummaryBadge).toBe("استوديو الخليج · 5 مشاريع");
  expect(folio.blankOpening).toBe("داخلي. مكتب الاستوديو - نهار");
  expect(folio.rundownRows.length).toBe(3);
  expect(folio.rundownTotal).toBe("04:30");
  expect(folio.rundownBadge).toBe("على الملقّن");

  const personaIds = ["dana", "sam", "priya", "leo", "ana", "you"] as const;
  for (const id of personaIds) {
    const p = folio.personas[id];
    expect(p.deskTitle.length).toBeGreaterThan(0);
    expect(p.revisionLabel.length).toBeGreaterThan(0);
    expect(p.workspaceSummary.length).toBeGreaterThan(0);
    expect(p.sheetPage.length).toBeGreaterThan(0);
    expect(p.sheetHeading.length).toBeGreaterThan(0);
    expect(p.sheetLine.length).toBeGreaterThan(0);
  }

  expect(writerLines.length).toBeGreaterThanOrEqual(12);
  expect(
    writerLines.some((burst) => burst.some((b) => b.element === "action")),
  ).toBe(true);
  expect(
    writerLines.some((burst) => burst.some((b) => b.element === "dialogue")),
  ).toBe(true);
  for (const burst of writerLines) {
    expect(burst.length).toBeGreaterThan(0);
    for (const block of burst) {
      expect(["action", "character", "parenthetical", "dialogue"]).toContain(
        block.element,
      );
      expect(block.text.trim().length).toBeGreaterThan(0);
    }
  }
});

test("strict GCC Arabic hygiene: zero Persian letters, zero tatweel/ZWNJ, zero Eastern digits, zero ADR 0032 hits", () => {
  const strings = collectStrings(LOCALE_SEED_BUNDLE);
  expect(strings.length).toBeGreaterThan(150);

  const persianHits: string[] = [];
  const tatweelHits: string[] = [];
  const digitHits: string[] = [];
  const bannedHits: string[] = [];

  for (const { path, value } of strings) {
    if (PERSIAN_OR_URDU_CHARS.test(value))
      persianHits.push(`${path}: ${value}`);
    if (TATWEEL_OR_ZWNJ.test(value)) tatweelHits.push(`${path}: ${value}`);
    if (EASTERN_OR_PERSIAN_DIGITS.test(value))
      digitHits.push(`${path}: ${value}`);
    for (const word of findArabicBannedWords(value)) {
      bannedHits.push(`${path} [${word}]: ${value}`);
    }
  }

  expect(persianHits).toEqual([]);
  expect(tatweelHits).toEqual([]);
  expect(digitHits).toEqual([]);
  expect(bannedHits).toEqual([]);
});
