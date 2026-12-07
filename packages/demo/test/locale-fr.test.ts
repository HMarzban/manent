import { FORMAT_ELEMENTS, isBlockType } from "@manent/schema";
import { isDocId } from "@manent/sync-protocol";
import { describe, expect, test } from "bun:test";
import {
  DEMO_WORKSPACES,
  SEED_DOCS,
  SEED_PROJECTS,
  loadLocaleSeedBundle,
  localeDocId,
  localeFolderId,
  localeProjectId,
  localeWorkspaceMeta,
} from "../src/index.ts";
import { LOCALE_SEED_BUNDLE } from "../src/locales/fr/index.ts";
import type {
  LocaleDocSpec,
  LocaleProjectSpec,
  LocaleSeedBundle,
} from "../src/locales/types.ts";
import { createSeedTime } from "../src/seed/time.ts";

// Exact mirror of French ADR 0032 banned tokens from tools/i18n-banned-words.ts (NFD-folded lowercase).
const FR_BANNED_TOKENS: ReadonlySet<string> = new Set([
  "erreur",
  "erreurs",
  "echec",
  "echecs",
  "echoue",
  "echouee",
  "echouees",
  "echoues",
  "echouer",
  "conflit",
  "conflits",
  "conflictuel",
  "conflictuelle",
  "reconstruire",
  "reconstruit",
  "reconstruite",
  "reconstruction",
  "reconstructions",
  "generation",
  "generations",
]);

// Built with new RegExp because the pattern holds an apostrophe (boundary-scanner rule).
const WORD_RE = new RegExp(
  String.raw`[\p{L}\p{N}]+(?:['\u2019-][\p{L}\p{N}]+)*`,
  "gu",
);
const COMBINING_DIACRITICS = /\p{Mn}/gu;
const STRAIGHT_APOSTROPHE = new RegExp("'");
const TRIPLE_DOT = /\.\.\./;
const RAW_ITALIC_MARKDOWN = /\*[^*\s][^*]*[^*\s]\*/;
const BRACKET_TIME_RE = /\bT=(\d+):(\d+)\b/g;
const FORBIDDEN_EN_GLOSSARY =
  /\b(?:dashboard|sidebar|running order|lower third|teleprompter|rundown|beat sheet)\b/i;

function foldLatin(text: string): string {
  return text.normalize("NFD").replace(COMBINING_DIACRITICS, "").toLowerCase();
}

function findFrenchBannedWords(text: string): string[] {
  const tokens = [...foldLatin(text).matchAll(WORD_RE)].map((m) => m[0]);
  return tokens.filter((token) => FR_BANNED_TOKENS.has(token));
}

interface LabeledText {
  readonly path: string;
  readonly text: string;
}

function collectDocTexts(
  doc: LocaleDocSpec,
  prefix: string,
  out: LabeledText[],
): void {
  out.push({ path: `${prefix}.title`, text: doc.title });
  doc.blocks.forEach((block, i) => {
    out.push({ path: `${prefix}.blocks[${i}].text`, text: block.text });
    if (block.synopsis !== undefined) {
      out.push({
        path: `${prefix}.blocks[${i}].synopsis`,
        text: block.synopsis,
      });
    }
    if (block.graphic !== undefined) {
      out.push({
        path: `${prefix}.blocks[${i}].graphic.label`,
        text: block.graphic.label,
      });
      if (block.graphic.alt !== undefined) {
        out.push({
          path: `${prefix}.blocks[${i}].graphic.alt`,
          text: block.graphic.alt,
        });
      }
    }
    block.marks?.forEach((mark, mi) => {
      if (mark.type === "footnote") {
        out.push({
          path: `${prefix}.blocks[${i}].marks[${mi}].note`,
          text: mark.note,
        });
      }
    });
  });
  if (doc.titlePage !== undefined) {
    for (const [key, value] of Object.entries(doc.titlePage)) {
      if (typeof value === "string") {
        out.push({ path: `${prefix}.titlePage.${key}`, text: value });
      }
    }
  }
  if (doc.bookMatter !== undefined) {
    for (const [key, value] of Object.entries(doc.bookMatter)) {
      if (typeof value === "string" && key !== "isbn") {
        out.push({ path: `${prefix}.bookMatter.${key}`, text: value });
      }
    }
  }
  doc.drafts?.forEach((d, i) => {
    out.push({ path: `${prefix}.drafts[${i}].name`, text: d.name });
  });
  doc.revisionEdits?.forEach((e, i) => {
    out.push({ path: `${prefix}.revisionEdits[${i}].find`, text: e.find });
    out.push({
      path: `${prefix}.revisionEdits[${i}].replace`,
      text: e.replace,
    });
  });
  doc.comments?.forEach((c, i) => {
    out.push({ path: `${prefix}.comments[${i}].body`, text: c.body });
    c.replies?.forEach((r, ri) => {
      out.push({
        path: `${prefix}.comments[${i}].replies[${ri}].body`,
        text: r.body,
      });
    });
  });
  doc.notes?.forEach((n, i) => {
    out.push({ path: `${prefix}.notes[${i}].text`, text: n.text });
  });
  doc.alternates?.forEach((a, i) => {
    out.push({ path: `${prefix}.alternates[${i}].text`, text: a.text });
  });
}

function collectHumanTexts(bundle: LocaleSeedBundle): LabeledText[] {
  const out: LabeledText[] = [
    { path: "workspace.name", text: bundle.workspace.name },
    { path: "workspace.subtitle", text: bundle.workspace.subtitle },
    { path: "workspace.autonym", text: bundle.workspace.autonym },
    { path: "folio.studioSummaryBadge", text: bundle.folio.studioSummaryBadge },
    { path: "folio.blankOpening", text: bundle.folio.blankOpening },
    { path: "folio.rundownBadge", text: bundle.folio.rundownBadge },
  ];
  bundle.folio.rundownRows.forEach((row, i) => {
    out.push({ path: `folio.rundownRows[${i}].label`, text: row.label });
  });
  for (const [userId, persona] of Object.entries(bundle.folio.personas)) {
    out.push(
      { path: `folio.personas.${userId}.deskTitle`, text: persona.deskTitle },
      {
        path: `folio.personas.${userId}.revisionLabel`,
        text: persona.revisionLabel,
      },
      {
        path: `folio.personas.${userId}.workspaceSummary`,
        text: persona.workspaceSummary,
      },
      {
        path: `folio.personas.${userId}.sheetHeading`,
        text: persona.sheetHeading,
      },
      { path: `folio.personas.${userId}.sheetLine`, text: persona.sheetLine },
      {
        path: `folio.personas.${userId}.sheetSpeaker`,
        text: persona.sheetSpeaker,
      },
      {
        path: `folio.personas.${userId}.sheetDialogue`,
        text: persona.sheetDialogue,
      },
      { path: `folio.personas.${userId}.sheetNote`, text: persona.sheetNote },
    );
  }
  bundle.folders.forEach((folder, i) => {
    out.push({ path: `folders[${i}].name`, text: folder.name });
  });
  bundle.projects.forEach((project) => {
    const pPrefix = `projects.${project.slug}`;
    out.push({ path: `${pPrefix}.title`, text: project.title });
    project.names?.forEach((name, i) => {
      out.push({ path: `${pPrefix}.names[${i}].name`, text: name.name });
    });
    project.docs.forEach((doc) => {
      collectDocTexts(doc, `${pPrefix}.docs.${doc.suffix}`, out);
    });
    if (project.series !== undefined) {
      project.series.episodes.forEach((ep, i) => {
        out.push({
          path: `${pPrefix}.series.episodes[${i}].title`,
          text: ep.title,
        });
        out.push({
          path: `${pPrefix}.series.episodes[${i}].stage`,
          text: ep.stage,
        });
      });
      project.series.board.storylines.forEach((sl, i) => {
        out.push({
          path: `${pPrefix}.series.board.storylines[${i}].title`,
          text: sl.title,
        });
      });
      project.series.board.cards.forEach((card, i) => {
        out.push({
          path: `${pPrefix}.series.board.cards[${i}].text`,
          text: card.text,
        });
      });
    }
    if (project.rundown !== undefined) {
      project.rundown.rows.forEach((row, i) => {
        if (row.kind === "header") {
          out.push({
            path: `${pPrefix}.rundown.rows[${i}].title`,
            text: row.title,
          });
        } else {
          out.push({
            path: `${pPrefix}.rundown.rows[${i}].story`,
            text: row.story,
          });
          if (row.presenter !== null) {
            out.push({
              path: `${pPrefix}.rundown.rows[${i}].presenter`,
              text: row.presenter,
            });
          }
          out.push({
            path: `${pPrefix}.rundown.rows[${i}].type`,
            text: row.type,
          });
        }
      });
      project.rundown.corrections?.forEach((corr, i) => {
        out.push({
          path: `${pPrefix}.rundown.corrections[${i}].finalPhrase`,
          text: corr.finalPhrase,
        });
        out.push({
          path: `${pPrefix}.rundown.corrections[${i}].earlierPhrase`,
          text: corr.earlierPhrase,
        });
      });
    }
  });
  bundle.writerLines.forEach((line, li) => {
    line.forEach((block, bi) => {
      out.push({ path: `writerLines[${li}][${bi}].text`, text: block.text });
    });
  });
  return out;
}

function projectBySlug(slug: string): LocaleProjectSpec {
  const project = LOCALE_SEED_BUNDLE.projects.find((p) => p.slug === slug);
  expect(project, `missing French project ${slug}`).toBeDefined();
  return project!;
}

function checkFrenchTypography(entry: LabeledText): string[] {
  const issues: string[] = [];
  const { path, text } = entry;
  if (STRAIGHT_APOSTROPHE.test(text)) {
    issues.push(
      `${path}: straight ASCII apostrophe in ${JSON.stringify(text)}`,
    );
  }
  if (TRIPLE_DOT.test(text)) {
    issues.push(`${path}: ASCII triple dots in ${JSON.stringify(text)}`);
  }
  if (RAW_ITALIC_MARKDOWN.test(text)) {
    issues.push(`${path}: raw markdown italics in ${JSON.stringify(text)}`);
  }

  let openGuillemets = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    const prev = i > 0 ? text[i - 1] : undefined;
    const next = i + 1 < text.length ? text[i + 1] : undefined;

    if (ch === "«") {
      openGuillemets += 1;
      if (next !== "\u00a0") {
        issues.push(
          `${path}: « must be followed by U+00A0 in ${JSON.stringify(text)}`,
        );
      }
    } else if (ch === "»") {
      openGuillemets -= 1;
      if (prev !== "\u00a0") {
        issues.push(
          `${path}: » must be preceded by U+00A0 in ${JSON.stringify(text)}`,
        );
      }
    } else if (ch === ";" || ch === "!" || ch === "?") {
      if (prev !== "\u202f") {
        issues.push(
          `${path}: ${ch} must be preceded by U+202F in ${JSON.stringify(text)}`,
        );
      }
    } else if (ch === ":") {
      const isTimeColon =
        prev !== undefined &&
        next !== undefined &&
        /\d/.test(prev) &&
        /\d/.test(next);
      if (!isTimeColon && prev !== "\u00a0") {
        issues.push(
          `${path}: prose : must be preceded by U+00A0 in ${JSON.stringify(text)}`,
        );
      }
    }
  }
  if (openGuillemets !== 0) {
    issues.push(`${path}: unbalanced guillemets in ${JSON.stringify(text)}`);
  }
  return issues;
}

describe("French studio demo seed bundle (demo-ws-fr — Atelier Scénario)", () => {
  test("exports complete metadata matching demo-ws-fr and loads dynamically", async () => {
    const loaded = await loadLocaleSeedBundle("fr");
    expect(loaded).toBe(LOCALE_SEED_BUNDLE);
    expect(LOCALE_SEED_BUNDLE.locale).toBe("fr");
    expect(LOCALE_SEED_BUNDLE.workspace).toEqual(localeWorkspaceMeta("fr"));
    expect(LOCALE_SEED_BUNDLE.workspace.id).toBe("demo-ws-fr");
    expect(LOCALE_SEED_BUNDLE.workspace.name).toBe("Atelier Scénario");
    expect(LOCALE_SEED_BUNDLE.workspace.dir).toBe("ltr");
  });

  test("contains exactly 5 projects, 9 documents, valid folders, and collision-free deterministic IDs", () => {
    const { projects, folders } = LOCALE_SEED_BUNDLE;
    expect(projects).toHaveLength(5);
    expect(
      projects.map((p) => ({
        slug: p.slug,
        title: p.title,
        kind: p.kind,
        docs: p.docs.map((d) => ({
          suffix: d.suffix,
          kind: d.kind,
          format: d.format,
        })),
      })),
    ).toEqual([
      {
        slug: "dernier-train-lyon",
        title: "Le Dernier Train de Lyon",
        kind: "film",
        docs: [{ suffix: "script", kind: "script", format: "screenplay" }],
      },
      {
        slug: "phares-saint-malo",
        title: "Les Phares de Saint-Malo",
        kind: "series",
        docs: [
          { suffix: "101", kind: "script", format: "screenplay" },
          { suffix: "102-outline", kind: "outline", format: "screenplay" },
        ],
      },
      {
        slug: "journal-20h",
        title: "Journal de 20 Heures",
        kind: "news",
        docs: [
          { suffix: "rundowns/day", kind: "rundown", format: "variety" },
          { suffix: "stories/01", kind: "script", format: "variety" },
          { suffix: "stories/02", kind: "script", format: "variety" },
          { suffix: "stories/03", kind: "script", format: "variety" },
        ],
      },
      {
        slug: "carnets-de-la-loire",
        title: "Carnets de la Loire",
        kind: "book",
        docs: [{ suffix: "manuscript", kind: "script", format: "manuscript" }],
      },
      {
        slug: "loge-du-souffleur",
        title: "La Loge du Souffleur",
        kind: "stage_play",
        docs: [{ suffix: "script", kind: "script", format: "stage_play" }],
      },
    ]);

    const totalDocs = projects.reduce((sum, p) => sum + p.docs.length, 0);
    expect(totalDocs).toBe(9);

    const englishWsIds = new Set<string>(DEMO_WORKSPACES.map((w) => w.id));
    const englishProjectIds = new Set<string>(
      SEED_PROJECTS.map((p) => p.projectId),
    );
    const englishDocIds = new Set<string>(SEED_DOCS.map((d) => d.docId));
    expect(englishWsIds.has(LOCALE_SEED_BUNDLE.workspace.id)).toBe(false);

    const seenProjects = new Set<string>();
    const seenDocs = new Set<string>();
    const projectSlugs = new Set<string>();
    for (const project of projects) {
      projectSlugs.add(project.slug);
      const pid = localeProjectId("fr", project.slug);
      expect(isDocId(pid)).toBe(true);
      expect(englishProjectIds.has(pid)).toBe(false);
      expect(seenProjects.has(pid)).toBe(false);
      seenProjects.add(pid);

      for (const doc of project.docs) {
        const did = localeDocId("fr", project.slug, doc.suffix);
        expect(isDocId(did)).toBe(true);
        expect(englishDocIds.has(did)).toBe(false);
        expect(seenDocs.has(did)).toBe(false);
        seenDocs.add(did);
      }
    }

    expect(folders.length).toBeGreaterThanOrEqual(2);
    const seenFolders = new Set<string>();
    const filedProjects = new Set<string>();
    for (const folder of folders) {
      const fid = localeFolderId("fr", folder.slug);
      expect(isDocId(fid)).toBe(true);
      expect(seenFolders.has(folder.slug)).toBe(false);
      if (folder.parentSlug !== null) {
        expect(seenFolders.has(folder.parentSlug)).toBe(true);
      }
      seenFolders.add(folder.slug);
      for (const slug of folder.projectSlugs) {
        expect(projectSlugs.has(slug)).toBe(true);
        expect(filedProjects.has(slug)).toBe(false);
        filedProjects.add(slug);
      }
    }
    expect(filedProjects.size).toBe(5);
  });

  test("validates every block element, mark phrase, revision edit, anchor quote, and SeedTime notation", () => {
    const time = createSeedTime({
      seedAt: Date.UTC(2026, 3, 15, 16, 0, 0),
      zoneOffsetMs: 7_200_000,
    });
    const footnoteIds = new Set<string>();

    for (const project of LOCALE_SEED_BUNDLE.projects) {
      expect(() => time.at(project.createdAt)).not.toThrow();

      for (const doc of project.docs) {
        expect(() => time.at(doc.createdAt)).not.toThrow();
        const allowedElements = new Set(FORMAT_ELEMENTS[doc.format]);

        if (doc.kind === "rundown") {
          expect(doc.blocks).toHaveLength(0);
        } else {
          expect(doc.blocks.length).toBeGreaterThan(0);
        }

        for (const block of doc.blocks) {
          expect(isBlockType(block.element)).toBe(true);
          expect(
            allowedElements.has(block.element),
            `${project.slug}/${doc.suffix}: ${block.element} not allowed in ${doc.format}`,
          ).toBe(true);

          if (block.element === "act_break") {
            expect(block.kind).toBeDefined();
          }
          if (block.element === "graphic") {
            expect(block.graphic).toBeDefined();
            expect(block.graphic!.label.length).toBeGreaterThan(0);
            if (block.graphic!.heightLines !== undefined) {
              expect(block.graphic!.heightLines).toBeGreaterThanOrEqual(2);
              expect(block.graphic!.heightLines).toBeLessThanOrEqual(24);
            }
          }
          if (block.element === "bracket") {
            for (const match of block.text.matchAll(BRACKET_TIME_RE)) {
              expect(
                match[2]!.length,
                `bracket time in ${project.slug}/${doc.suffix} must use 2-digit seconds: ${block.text}`,
              ).toBe(2);
            }
          }

          for (const mark of block.marks ?? []) {
            if (mark.type === "footnote") {
              expect(mark.id.length).toBeGreaterThan(0);
              expect(footnoteIds.has(mark.id)).toBe(false);
              footnoteIds.add(mark.id);
              expect(mark.note.length).toBeGreaterThan(0);
              expect(block.text.includes(mark.phrase)).toBe(true);
            } else if (mark.phrase !== undefined) {
              expect(block.text.includes(mark.phrase)).toBe(true);
            }
          }
        }

        for (const draft of doc.drafts ?? []) {
          expect(() => time.at(draft.at)).not.toThrow();
          expect(draft.name.length).toBeGreaterThan(0);
        }

        const textsAfterEdits = doc.blocks.map((b) => b.text);
        for (const edit of doc.revisionEdits ?? []) {
          expect(() => time.at(edit.at)).not.toThrow();
          expect(edit.find).not.toBe(edit.replace);
          const idx = textsAfterEdits.findIndex((t) => t.includes(edit.find));
          expect(
            idx,
            `${project.slug}/${doc.suffix}: revisionEdit.find not found: ${edit.find}`,
          ).toBeGreaterThanOrEqual(0);
          textsAfterEdits[idx] = textsAfterEdits[idx]!.replace(
            edit.find,
            edit.replace,
          );
        }

        for (const comment of doc.comments ?? []) {
          expect(() => time.at(comment.at)).not.toThrow();
          if (comment.quote !== null) {
            expect(
              doc.blocks.some((b) => b.text.includes(comment.quote!)),
            ).toBe(true);
            expect(
              textsAfterEdits.some((t) => t.includes(comment.quote!)),
            ).toBe(true);
          }
          for (const reply of comment.replies ?? []) {
            expect(() => time.at(reply.at)).not.toThrow();
          }
        }

        for (const note of doc.notes ?? []) {
          expect(() => time.at(note.at)).not.toThrow();
          if (note.quote !== null) {
            expect(doc.blocks.some((b) => b.text.includes(note.quote!))).toBe(
              true,
            );
            expect(textsAfterEdits.some((t) => t.includes(note.quote!))).toBe(
              true,
            );
          }
        }

        for (const alt of doc.alternates ?? []) {
          expect(() => time.at(alt.at)).not.toThrow();
          expect(
            doc.blocks.some(
              (b) => b.element === "dialogue" && b.text.includes(alt.quote),
            ),
          ).toBe(true);
          expect(textsAfterEdits.some((t) => t.includes(alt.quote))).toBe(true);
        }
      }
    }
  });

  test("showcases all required features across Film, TV Series + 2D Board, Live News + Prompter, Book Manuscript, and Stage Play", () => {
    const time = createSeedTime({
      seedAt: Date.UTC(2026, 3, 15, 16, 0, 0),
      zoneOffsetMs: 7_200_000,
    });

    // 1. Film Screenplay: Le Dernier Train de Lyon
    const film = projectBySlug("dernier-train-lyon");
    const filmDoc = film.docs[0]!;
    const filmHeadings = filmDoc.blocks
      .filter((b) => b.element === "scene_heading")
      .map((b) => b.text);
    expect(filmHeadings.some((h) => h.startsWith("INT."))).toBe(true);
    expect(filmHeadings.some((h) => h.startsWith("EXT."))).toBe(true);
    const filmDialogue = filmDoc.blocks
      .filter((b) => b.element === "dialogue")
      .map((b) => b.text)
      .join(" ");
    expect(filmDialogue).toContain("«\u00a0");
    expect(filmDialogue).toContain("\u00a0»");
    expect(filmDialogue).toContain("\u202f?");
    expect(filmDialogue).toContain("\u202f!");
    expect(filmDialogue).toContain("\u202f;");
    expect(filmDoc.drafts?.length).toBeGreaterThanOrEqual(1);
    expect(filmDoc.revisionEdits?.length).toBeGreaterThanOrEqual(1);
    expect(filmDoc.comments?.length).toBeGreaterThanOrEqual(1);
    expect(filmDoc.notes?.length).toBeGreaterThanOrEqual(2);
    expect(filmDoc.notes?.some((n) => n.userId === "sam")).toBe(true);
    expect(filmDoc.notes?.some((n) => n.userId === "priya")).toBe(true);

    // 2. TV Series + 2D Series Board: Les Phares de Saint-Malo
    const seriesProj = projectBySlug("phares-saint-malo");
    const series = seriesProj.series!;
    expect(series).toBeDefined();
    expect(series.seasons).toEqual([{ id: "s1", number: 1, title: null }]);
    expect(series.episodes).toHaveLength(3);
    expect(series.board.storylines).toHaveLength(3);
    expect(series.board.cards).toHaveLength(9);

    const episodeIds = new Set(series.episodes.map((e) => e.id));
    const storylineIds = new Set(series.board.storylines.map((s) => s.id));
    const docBySuffix = new Map(seriesProj.docs.map((d) => [d.suffix, d]));

    for (const ep of series.episodes) {
      if (ep.dueAt !== null) expect(() => time.at(ep.dueAt!)).not.toThrow();
      if (ep.docSuffixes.script !== null) {
        expect(docBySuffix.has(ep.docSuffixes.script)).toBe(true);
      }
      if (ep.docSuffixes.outline !== null) {
        expect(docBySuffix.has(ep.docSuffixes.outline)).toBe(true);
      }
    }
    const pilotHeadings = docBySuffix
      .get("101")!
      .blocks.filter((b) => b.element === "scene_heading");
    expect(pilotHeadings).toHaveLength(4);
    const linkedCards = series.board.cards.filter((c) => c.scene !== null);
    expect(linkedCards).toHaveLength(4);
    for (const card of series.board.cards) {
      expect(episodeIds.has(card.episodeId)).toBe(true);
      expect(storylineIds.has(card.storylineId)).toBe(true);
      if (card.scene !== null) {
        expect(card.episodeId).toBe("ep-101");
        expect(card.scene).toBeGreaterThanOrEqual(1);
        expect(card.scene).toBeLessThanOrEqual(pilotHeadings.length);
      }
    }
    expect(series.facts).toHaveLength(2);
    for (const fact of series.facts) {
      expect(() => time.at(fact.at)).not.toThrow();
      const factDoc = docBySuffix.get(fact.docSuffix)!;
      expect(factDoc.blocks.some((b) => b.text.includes(fact.quote))).toBe(
        true,
      );
    }
    const outlineDoc = docBySuffix.get("102-outline")!;
    expect(
      outlineDoc.blocks.filter((b) => b.element === "act_break").length,
    ).toBe(2);
    expect(
      outlineDoc.blocks.filter(
        (b) =>
          b.element === "scene_heading" &&
          typeof b.synopsis === "string" &&
          b.synopsis.length > 0,
      ).length,
    ).toBe(6);

    // 3. Live News Broadcast + Prompter: Journal de 20 Heures
    const news = projectBySlug("journal-20h");
    const rundown = news.rundown!;
    expect(rundown).toBeDefined();
    expect(rundown.docSuffix).toBe("rundowns/day");
    expect(() => time.at(rundown.createdAt)).not.toThrow();
    const newsDocBySuffix = new Map(news.docs.map((d) => [d.suffix, d]));
    const scriptRows = rundown.rows.filter((r) => r.kind === "script");
    expect(scriptRows).toHaveLength(3);
    const rowKeys = new Set(scriptRows.map((r) => r.rowKey));
    for (const row of scriptRows) {
      expect(newsDocBySuffix.has(row.docSuffix)).toBe(true);
    }
    expect(rundown.prompterSendRowKeys.length).toBeGreaterThanOrEqual(2);
    for (const key of rundown.prompterSendRowKeys) {
      expect(rowKeys.has(key)).toBe(true);
    }
    for (const corr of rundown.corrections ?? []) {
      expect(rowKeys.has(corr.rowKey)).toBe(true);
      expect(time.at(corr.sentAt)).toBeLessThan(time.at(corr.changedAt));
      const row = scriptRows.find((r) => r.rowKey === corr.rowKey)!;
      const storyDoc = newsDocBySuffix.get(row.docSuffix)!;
      expect(
        storyDoc.blocks.some((b) => b.text.includes(corr.finalPhrase)),
      ).toBe(true);
      expect(corr.finalPhrase).not.toBe(corr.earlierPhrase);
    }
    const lowerThirds = news.docs.flatMap((d) =>
      d.blocks.filter(
        (b) => b.element === "graphic" && b.graphic?.kind === "lower_third",
      ),
    );
    expect(lowerThirds.length).toBeGreaterThanOrEqual(2);
    expect(lowerThirds.every((b) => b.graphic?.label === "Bandeau")).toBe(true);
    const allBrackets = news.docs
      .flatMap((d) => d.blocks.filter((b) => b.element === "bracket"))
      .map((b) => b.text)
      .join(" ");
    expect(allBrackets).toContain("BANDEAU");
    expect(allBrackets).toContain("OFF");
    expect(allBrackets).toContain("SONORE");

    // 4. Book Manuscript: Carnets de la Loire
    const book = projectBySlug("carnets-de-la-loire");
    const bookDoc = book.docs[0]!;
    expect(bookDoc.titlePage?.title).toBe("Carnets de la Loire");
    expect(bookDoc.bookMatter?.subtitle).toBeDefined();
    expect(bookDoc.bookMatter?.copyright).toBeDefined();
    expect(bookDoc.bookMatter?.isbn).toBeDefined();
    expect(bookDoc.bookMatter?.dedication).toBeDefined();
    expect(bookDoc.bookMatter?.acknowledgments).toBeDefined();
    expect(bookDoc.bookMatter?.aboutAuthor).toBeDefined();
    expect(bookDoc.blocks.some((b) => b.firstLine === "drop_cap")).toBe(true);
    expect(bookDoc.blocks.some((b) => b.element === "epigraph")).toBe(true);
    expect(bookDoc.blocks.some((b) => b.element === "quote")).toBe(true);
    expect(bookDoc.blocks.some((b) => b.element === "break")).toBe(true);
    expect(
      bookDoc.blocks.some((b) =>
        b.marks?.some((m) => m.type === "footnote" && m.id === "fn-fr-toue"),
      ),
    ).toBe(true);

    // 5. Stage Play: La Loge du Souffleur
    const play = projectBySlug("loge-du-souffleur");
    const playDoc = play.docs[0]!;
    expect(
      playDoc.blocks.some(
        (b) => b.element === "act_break" && b.kind === "new_act",
      ),
    ).toBe(true);
    expect(
      playDoc.blocks.some(
        (b) =>
          b.element === "action" && b.marks?.some((m) => m.type === "italic"),
      ),
    ).toBe(true);
    expect(playDoc.blocks.some((b) => b.element === "page_break")).toBe(true);
    expect(playDoc.alternates?.some((a) => a.pitched)).toBe(true);
  });

  test("provides authentic ChooseScreen folios for all 6 personas and native French writerLines", () => {
    const { folio, writerLines } = LOCALE_SEED_BUNDLE;
    expect(folio.studioSummaryBadge).toBe("Atelier Scénario · 5 projets");
    expect(folio.blankOpening).toBe("INT. BUREAU DU STUDIO - JOUR");
    expect(folio.rundownRows).toHaveLength(3);
    expect(folio.rundownTotal).toBe("04:30");
    expect(folio.rundownBadge).toBe("Sur le prompteur");

    for (const userId of ["dana", "sam", "priya", "leo", "ana"] as const) {
      const p = folio.personas[userId];
      expect(p.deskTitle.length).toBeGreaterThan(0);
      expect(p.revisionLabel.length).toBeGreaterThan(0);
      expect(p.workspaceSummary.length).toBeGreaterThan(0);
      expect(p.sheetPage.length).toBeGreaterThan(0);
      expect(p.sheetHeading.length).toBeGreaterThan(0);
      expect(p.sheetLine.length).toBeGreaterThan(0);
      expect(p.sheetSpeaker.length).toBeGreaterThan(0);
      expect(p.sheetDialogue.length).toBeGreaterThan(0);
    }
    expect(folio.personas.you.deskTitle).toBe("Votre bureau · Espace vierge");
    expect(folio.personas.you.sheetLine.length).toBeGreaterThan(0);

    expect(writerLines.length).toBeGreaterThanOrEqual(12);
    for (const burst of writerLines) {
      expect(burst.length).toBeGreaterThan(0);
      for (const block of burst) {
        expect(isBlockType(block.element)).toBe(true);
        expect(block.text.trim().length).toBeGreaterThan(0);
      }
      if (burst.length === 1) {
        expect(burst[0]!.element).toBe("action");
      } else {
        expect(burst[0]!.element).toBe("character");
        expect(burst.at(-1)!.element).toBe("dialogue");
      }
    }
  });

  test("enforces French typography (typographic apostrophes, «\u00a0…\u00a0», U+00A0 before :, U+202F before ; ! ?) and zero ADR 0032 banned words", () => {
    const texts = collectHumanTexts(LOCALE_SEED_BUNDLE);
    expect(texts.length).toBeGreaterThan(100);

    const typographyIssues: string[] = [];
    const bannedHits: { path: string; word: string; text: string }[] = [];
    const glossaryLeaks: LabeledText[] = [];

    for (const entry of texts) {
      typographyIssues.push(...checkFrenchTypography(entry));
      for (const word of findFrenchBannedWords(entry.text)) {
        bannedHits.push({ path: entry.path, word, text: entry.text });
      }
      if (FORBIDDEN_EN_GLOSSARY.test(entry.text)) {
        glossaryLeaks.push(entry);
      }
    }

    expect(typographyIssues).toEqual([]);
    expect(bannedHits).toEqual([]);
    expect(glossaryLeaks).toEqual([]);
  });
});
