import { createDoc, jsonMap, scriptBody } from "@manent/crdt";
import { FORMAT_ELEMENTS, isBlockType } from "@manent/schema";
import { createPublicApiService } from "@manent/server-core";
import type { PublicApiServiceOptions } from "@manent/server-core";
import {
  indexDocId,
  isDocId,
  normalizeArabicSearch,
} from "@manent/sync-protocol";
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
import { LOCALE_SEED_BUNDLE } from "../src/locales/fa/index.ts";

// Mirrors tools/i18n-banned-words.ts (Persian ADR 0032 token & phrase denylist).
const WORD_RE = new RegExp(
  String.raw`[\p{L}\p{N}]+(?:['\u2019-][\p{L}\p{N}]+)*`,
  "gu",
);

const FA_BANNED_TOKENS: ReadonlySet<string> = new Set([
  "خطا",
  "خطاي",
  "خطايي",
  "خطاها",
  "خطاهاي",
  "خطاهايي",
  "خطاست",
  "خطاكار",
  "خطايا",
  "ارور",
  "اروري",
  "ارورها",
  "ارورهاي",
  "شكست",
  "شكستي",
  "شكستها",
  "شكستهاي",
  "ناموفق",
  "ناموفقي",
  "ناموفقيت",
  "ناموفقانه",
  "تعارض",
  "تعارضي",
  "تعارضها",
  "تعارضهاي",
  "تعارضات",
  "متعارض",
  "تضاد",
  "تضادي",
  "تضادها",
  "تضادهاي",
  "كانفليكت",
  "كانفليكتها",
  "كانفليكتهاي",
  "بازسازي",
  "بازسازيها",
  "بازسازيهاي",
  "بازساخت",
  "بازساختن",
  "بازساخته",
  "بازساز",
  "نسل",
  "نسلي",
  "نسلها",
  "نسلهاي",
  "بازتوليد",
  "توليدشده",
  "توليدكننده",
]);

const FA_BANNED_PHRASES: readonly (readonly string[])[] = [
  ["باز", "سازي"],
  ["ساخت", "مجدد"],
  ["ساخت", "دوباره"],
  ["بناي", "مجدد"],
  ["توليد", "خودكار"],
  ["توليد", "متن"],
  ["توليد", "داده"],
  ["توليد", "محتوا"],
  ["توليد", "صحنه"],
  ["توليد", "ساختار"],
  ["توليد", "نسخه"],
  ["توليد", "فايل"],
  ["توليد", "شده"],
];

// Arabic kaf (ك), yeh (ي), alef maksura (ى), ta marbuta (ة), tatweel (ـ) and Arabic-Indic digits (٠–٩).
const ARABIC_CONTAMINATION = /[\u0643\u064A\u0649\u0629\u0640\u0660-\u0669]/;
const PERSIAN_DASH_TELL = /[\u2013\u2014]/;
const BUREAUCRATIC_TELL = /می\u200c?باشد/;
const BRACKET_TIME_RE = /T=\d{1,2}:[0-5]\d/;

interface LabeledString {
  readonly path: string;
  readonly text: string;
}

function collectStrings(value: unknown, path: string): LabeledString[] {
  if (typeof value === "string") return [{ path, text: value }];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      collectStrings(item, `${path}[${index}]`),
    );
  }
  if (value !== null && typeof value === "object") {
    return Object.entries(value).flatMap(([key, val]) =>
      collectStrings(val, `${path}.${key}`),
    );
  }
  return [];
}

function findFaBannedWords(text: string): string[] {
  const prepared = normalizeArabicSearch(text);
  const tokens = [...prepared.matchAll(WORD_RE)].map((match) => match[0]);
  const hits: string[] = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]!;
    if (FA_BANNED_TOKENS.has(token)) hits.push(token);
    for (const phrase of FA_BANNED_PHRASES) {
      if (
        i + phrase.length <= tokens.length &&
        phrase.every((expected, offset) => tokens[i + offset] === expected)
      ) {
        hits.push(tokens.slice(i, i + phrase.length).join(" "));
      }
    }
  }
  return hits;
}

test("Persian studio bundle metadata, 5 projects, 9 documents, folders and deterministic IDs", async () => {
  expect(LOCALE_SEED_BUNDLE.locale).toBe("fa");
  expect(LOCALE_SEED_BUNDLE.workspace).toEqual(localeWorkspaceMeta("fa"));
  expect(LOCALE_SEED_BUNDLE.workspace.id).toBe("demo-ws-fa");
  expect(LOCALE_SEED_BUNDLE.workspace.name).toBe("استودیو نگارش");
  expect(await loadLocaleSeedBundle("fa")).toBe(LOCALE_SEED_BUNDLE);

  expect(LOCALE_SEED_BUNDLE.projects.map((p) => [p.slug, p.kind])).toEqual([
    ["istgah-e-baran", "film"],
    ["kuche-badgirha", "series"],
    ["khabar-21", "news"],
    ["joghrafiya-ye-sokut", "book"],
    ["fanus-e-anzali", "game"],
  ]);

  const allDocs = LOCALE_SEED_BUNDLE.projects.flatMap((project) =>
    project.docs.map((doc) => ({ project, doc })),
  );
  expect(allDocs).toHaveLength(9);

  const englishProjectIds = new Set(SEED_PROJECTS.map((p) => p.projectId));
  const englishDocIds = new Set(SEED_DOCS.map((d) => d.docId));
  const seenProjects = new Set<string>();
  const seenDocs = new Set<string>();

  for (const project of LOCALE_SEED_BUNDLE.projects) {
    const pid = localeProjectId("fa", project.slug);
    expect(isDocId(pid)).toBe(true);
    expect(englishProjectIds.has(pid)).toBe(false);
    expect(seenProjects.has(pid)).toBe(false);
    seenProjects.add(pid);

    for (const doc of project.docs) {
      const did = localeDocId("fa", project.slug, doc.suffix);
      expect(isDocId(did)).toBe(true);
      expect(englishDocIds.has(did)).toBe(false);
      expect(seenDocs.has(did)).toBe(false);
      seenDocs.add(did);
    }
  }

  expect(LOCALE_SEED_BUNDLE.folders.length).toBeGreaterThanOrEqual(3);
  const projectSlugs = new Set(LOCALE_SEED_BUNDLE.projects.map((p) => p.slug));
  const seenFolderSlugs = new Set<string>();
  const seenFolderIds = new Set<string>();
  const filedProjects = new Set<string>();

  for (const folder of LOCALE_SEED_BUNDLE.folders) {
    const fid = localeFolderId("fa", folder.slug);
    expect(isDocId(fid)).toBe(true);
    expect(seenFolderIds.has(fid)).toBe(false);
    seenFolderIds.add(fid);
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
});

test("RTL flags, schema block types, marks, anchors, timestamps and book rules hold across all 9 docs", () => {
  expect(LOCALE_SEED_BUNDLE.projects).toHaveLength(5);
  const members = new Set(LOCALE_SEED_BUNDLE.workspace.memberUserIds);
  const time = createSeedTime({
    seedAt: Date.UTC(2026, 10, 15, 10, 0),
    zoneOffsetMs: 3.5 * 3_600_000,
  });

  for (const project of LOCALE_SEED_BUNDLE.projects) {
    expect(members.has(project.createdByUserId)).toBe(true);
    expect(() => time.at(project.createdAt)).not.toThrow();

    for (const doc of project.docs) {
      expect(members.has(doc.authorUserId)).toBe(true);
      expect(() => time.at(doc.createdAt)).not.toThrow();

      if (doc.format === "ink") {
        expect(doc.kind).toBe("ink");
        expect(doc.direction).toBeUndefined();
      } else if (doc.kind === "rundown") {
        expect(doc.blocks).toEqual([]);
        expect(doc.direction).toBeUndefined();
      } else {
        expect(doc.direction).toBe("rtl");
        expect(doc.blocks.length).toBeGreaterThan(0);
      }

      const allowed = new Set(FORMAT_ELEMENTS[doc.format]);
      for (const block of doc.blocks) {
        expect(isBlockType(block.element)).toBe(true);
        expect(allowed.has(block.element)).toBe(true);
        expect(block.firstLine).not.toBe("drop_cap");
        if (block.element === "act_break") {
          expect(block.kind).toBeDefined();
        }
        if (block.element === "graphic") {
          expect(block.graphic).toBeDefined();
          expect(block.graphic!.label.trim().length).toBeGreaterThan(0);
          if (block.graphic!.heightLines !== undefined) {
            expect(block.graphic!.heightLines).toBeGreaterThanOrEqual(2);
            expect(block.graphic!.heightLines).toBeLessThanOrEqual(24);
          }
        }
        for (const mark of block.marks ?? []) {
          if (mark.phrase !== undefined) {
            expect(mark.phrase.length).toBeGreaterThan(0);
            expect(block.text.includes(mark.phrase)).toBe(true);
          }
          if (mark.type === "footnote") {
            expect(mark.id.length).toBeGreaterThan(0);
            expect(mark.note.trim().length).toBeGreaterThan(0);
          }
        }
      }

      const blockTexts = doc.blocks.map((b) => b.text);
      let cursor = time.at(doc.createdAt);
      for (const draft of doc.drafts ?? []) {
        expect(members.has(draft.userId)).toBe(true);
        const at = time.at(draft.at);
        expect(at).toBeGreaterThanOrEqual(cursor);
        cursor = at;
      }
      for (const edit of doc.revisionEdits ?? []) {
        expect(members.has(edit.userId)).toBe(true);
        const at = time.at(edit.at);
        expect(at).toBeGreaterThanOrEqual(cursor);
        cursor = at;
        expect(edit.find).not.toBe(edit.replace);
        expect(blockTexts.some((t) => t.includes(edit.find))).toBe(true);
      }
      for (const comment of doc.comments ?? []) {
        expect(members.has(comment.userId)).toBe(true);
        const at = time.at(comment.at);
        expect(at).toBeGreaterThanOrEqual(cursor);
        cursor = at;
        if (comment.quote !== null) {
          expect(blockTexts.some((t) => t.includes(comment.quote!))).toBe(true);
        }
        for (const reply of comment.replies ?? []) {
          expect(members.has(reply.userId)).toBe(true);
          const replyAt = time.at(reply.at);
          expect(replyAt).toBeGreaterThanOrEqual(cursor);
          cursor = replyAt;
        }
      }
      for (const note of doc.notes ?? []) {
        expect(members.has(note.userId)).toBe(true);
        const at = time.at(note.at);
        expect(at).toBeGreaterThanOrEqual(cursor);
        cursor = at;
        if (note.quote !== null) {
          expect(blockTexts.some((t) => t.includes(note.quote!))).toBe(true);
        }
      }
      for (const alt of doc.alternates ?? []) {
        expect(members.has(alt.userId)).toBe(true);
        const at = time.at(alt.at);
        expect(at).toBeGreaterThanOrEqual(cursor);
        cursor = at;
        expect(
          doc.blocks.some(
            (b) => b.element === "dialogue" && b.text.includes(alt.quote),
          ),
        ).toBe(true);
      }
    }
  }
});

test("film, TV series board, live news rundown and book manuscript deliver full studio features", () => {
  const time = createSeedTime({
    seedAt: Date.UTC(2026, 10, 15, 10, 0),
    zoneOffsetMs: 3.5 * 3_600_000,
  });

  // 1. Film screenplay
  const film = LOCALE_SEED_BUNDLE.projects.find(
    (p) => p.slug === "istgah-e-baran",
  )!;
  const filmDoc = film.docs[0]!;
  expect(
    filmDoc.blocks.filter((b) => b.element === "scene_heading").length,
  ).toBe(3);
  expect(
    filmDoc.blocks
      .filter((b) => b.element === "scene_heading")
      .every((b) => b.text.startsWith("داخلی.") || b.text.startsWith("خارجی.")),
  ).toBe(true);
  expect(filmDoc.drafts?.length).toBeGreaterThanOrEqual(1);
  expect(filmDoc.revisionEdits?.length).toBeGreaterThanOrEqual(1);
  expect(filmDoc.comments?.length).toBeGreaterThanOrEqual(1);
  expect(filmDoc.notes?.length).toBeGreaterThanOrEqual(1);

  // 2. TV series + 2D Board
  const seriesProject = LOCALE_SEED_BUNDLE.projects.find(
    (p) => p.slug === "kuche-badgirha",
  )!;
  const series = seriesProject.series!;
  expect(series).toBeDefined();
  expect(series.seasons).toHaveLength(1);
  expect(series.episodes).toHaveLength(3);
  expect(series.board.storylines).toHaveLength(3);
  expect(series.board.cards).toHaveLength(9);

  const pilotDoc = seriesProject.docs.find((d) => d.suffix === "101")!;
  const outlineDoc = seriesProject.docs.find(
    (d) => d.suffix === "102-outline",
  )!;
  const pilotScenes = pilotDoc.blocks.filter(
    (b) => b.element === "scene_heading",
  );
  expect(pilotScenes).toHaveLength(4);
  expect(outlineDoc.kind).toBe("outline");
  expect(outlineDoc.blocks.filter((b) => b.element === "act_break")).toEqual([
    { element: "act_break", kind: "new_act", text: "پردهٔ اول" },
    { element: "act_break", kind: "new_act", text: "پردهٔ دوم" },
  ]);

  const epIds = new Set(series.episodes.map((e) => e.id));
  const storylineIds = new Set(series.board.storylines.map((s) => s.id));
  const docSuffixes = new Set(seriesProject.docs.map((d) => d.suffix));
  for (const ep of series.episodes) {
    if (ep.dueAt !== null) expect(() => time.at(ep.dueAt!)).not.toThrow();
    for (const ref of Object.values(ep.docSuffixes)) {
      if (ref !== null) expect(docSuffixes.has(ref)).toBe(true);
    }
  }
  const linkedCards = series.board.cards.filter((c) => c.scene !== null);
  expect(linkedCards).toHaveLength(4);
  for (const card of series.board.cards) {
    expect(epIds.has(card.episodeId)).toBe(true);
    expect(storylineIds.has(card.storylineId)).toBe(true);
    if (card.scene !== null) {
      expect(card.episodeId).toBe("ep-101");
      expect(card.scene).toBeGreaterThanOrEqual(1);
      expect(card.scene).toBeLessThanOrEqual(pilotScenes.length);
    }
  }
  expect(series.facts.length).toBeGreaterThanOrEqual(2);
  for (const fact of series.facts) {
    expect(() => time.at(fact.at)).not.toThrow();
    const doc = seriesProject.docs.find((d) => d.suffix === fact.docSuffix)!;
    expect(doc.blocks.some((b) => b.text.includes(fact.quote))).toBe(true);
  }

  // 3. Live News Broadcast Rundown + Prompter stories
  const newsProject = LOCALE_SEED_BUNDLE.projects.find(
    (p) => p.slug === "khabar-21",
  )!;
  const rundown = newsProject.rundown!;
  expect(rundown).toBeDefined();
  expect(rundown.docSuffix).toBe("rundowns/day");
  expect(rundown.airDayOffset).toBe(0);
  expect(rundown.targetMs).toBe(1_800_000);
  expect(() => time.at(rundown.createdAt)).not.toThrow();

  const scriptRows = rundown.rows.filter((r) => r.kind === "script");
  expect(scriptRows).toHaveLength(3);
  const rowByKey = new Map(scriptRows.map((r) => [r.rowKey, r]));
  expect(rundown.prompterSendRowKeys.length).toBeGreaterThanOrEqual(2);
  for (const key of rundown.prompterSendRowKeys) {
    expect(rowByKey.has(key)).toBe(true);
  }
  for (const row of scriptRows) {
    const storyDoc = newsProject.docs.find((d) => d.suffix === row.docSuffix)!;
    expect(storyDoc).toBeDefined();
    expect(storyDoc.direction).toBe("rtl");
    expect(
      storyDoc.blocks.some(
        (b) => b.element === "bracket" && BRACKET_TIME_RE.test(b.text),
      ),
    ).toBe(true);
  }
  const lowerThirdCount = newsProject.docs
    .flatMap((d) => d.blocks)
    .filter(
      (b) => b.element === "graphic" && b.graphic?.kind === "lower_third",
    ).length;
  expect(lowerThirdCount).toBeGreaterThanOrEqual(2);
  for (const corr of rundown.corrections ?? []) {
    expect(rundown.prompterSendRowKeys.includes(corr.rowKey)).toBe(true);
    expect(() => time.at(corr.sentAt)).not.toThrow();
    expect(() => time.at(corr.changedAt)).not.toThrow();
    const row = rowByKey.get(corr.rowKey)!;
    const storyDoc = newsProject.docs.find((d) => d.suffix === row.docSuffix)!;
    expect(storyDoc.blocks.some((b) => b.text.includes(corr.finalPhrase))).toBe(
      true,
    );
  }

  // 4. Book Manuscript
  const bookProject = LOCALE_SEED_BUNDLE.projects.find(
    (p) => p.slug === "joghrafiya-ye-sokut",
  )!;
  const bookDoc = bookProject.docs[0]!;
  expect(bookDoc.format).toBe("manuscript");
  expect(bookDoc.direction).toBe("rtl");
  expect(bookDoc.titlePage?.title).toBe("جغرافیای سکوت");
  expect(bookDoc.bookMatter?.subtitle).toBeTruthy();
  expect(bookDoc.bookMatter?.copyright).toBeTruthy();
  expect(bookDoc.bookMatter?.isbn).toBeTruthy();
  expect(bookDoc.bookMatter?.dedication).toBeTruthy();
  expect(bookDoc.bookMatter?.acknowledgments).toBeTruthy();
  expect(bookDoc.bookMatter?.aboutAuthor).toBeTruthy();
  expect(bookDoc.blocks.some((b) => b.element === "epigraph")).toBe(true);
  expect(bookDoc.blocks.some((b) => b.element === "quote")).toBe(true);
  expect(bookDoc.blocks.some((b) => b.element === "break")).toBe(true);
  expect(
    bookDoc.blocks.some((b) =>
      (b.marks ?? []).some(
        (m) => m.type === "footnote" && m.id === "fn-fa-abanbar",
      ),
    ),
  ).toBe(true);
});

const hashHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

async function compileInkDocViaServerCore(
  lines: readonly string[],
): Promise<
  { readonly ok: true; readonly json: string } | { readonly ok: false }
> {
  const workspaceId = "demo-ws-fa";
  const wsIndexId = indexDocId("workspace", workspaceId);
  const projectId = localeProjectId("fa", "fanus-e-anzali");
  const docId = localeDocId("fa", "fanus-e-anzali", "script");
  const wsHome = { kind: "project" as const, id: wsIndexId };
  const projHome = { kind: "project" as const, id: projectId };

  const wsDoc = createDoc();
  jsonMap(wsDoc, "projects").set(projectId, { title: "فانوس بندر انزلی" });
  jsonMap(wsDoc, "documents").set(docId, {
    projectId,
    title: "فانوس بندر انزلی",
  });
  const wsUpdate = wsDoc.encodeState();
  wsDoc.destroy();

  const inkDoc = createDoc();
  scriptBody(inkDoc).write((writer) => {
    writer.insertBlocks(
      null,
      lines.map((text, index) => ({
        type: "block" as const,
        attrs: { id: `ink-${index}`, type: "ink_line" as const },
        content: text === "" ? [] : [{ type: "text" as const, text }],
      })),
    );
  });
  const inkUpdate = inkDoc.encodeState();
  inkDoc.destroy();

  const updates = new Map<string, Uint8Array>([
    [wsIndexId, wsUpdate],
    [docId, inkUpdate],
  ]);
  const apiKeys = new Map<
    string,
    {
      id: string;
      workspaceId: string;
      name: string;
      keyHash: Uint8Array;
      createdByUserId: string;
      createdAt: number;
      lastUsedAt: number | null;
      revokedAt: number | null;
    }
  >();

  const fakeStorage = {
    open: () => ({
      log: {
        get: (id: string) =>
          updates.has(id) ? { docId: id, generation: 1, seq: 1 } : null,
        tail: (id: string) => ({
          rows: updates.has(id) ? [{ seq: 1, update: updates.get(id)! }] : [],
          truncated: false,
        }),
      },
      checkpoints: { newest: () => null },
    }),
    directory: {
      placeOf: (id: string) => {
        if (id === wsIndexId) return { home: wsHome, kind: "index" };
        if (id === docId) return { home: projHome, kind: "ink" };
        return null;
      },
      tombstoneOf: () => null,
      rolesOf: () => [{ userId: "dana", role: "owner" }],
      roleOf: (_id: string, userId: string) =>
        userId === "dana" ? { userId: "dana", role: "owner" } : null,
    },
    trash: { get: () => null },
    shareLinks: { grantsOf: () => [] },
    apiKeys: {
      create: (row: {
        id: string;
        workspaceId: string;
        name: string;
        keyHash: Uint8Array;
        createdByUserId: string;
      }) => {
        const stored = {
          ...row,
          createdAt: 1_700_000_000_000,
          lastUsedAt: null,
          revokedAt: null,
        };
        apiKeys.set(hashHex(row.keyHash), stored);
        return stored;
      },
      findByHash: (hash: Uint8Array) => apiKeys.get(hashHex(hash)) ?? null,
      touch: () => {},
      list: () => [],
      revoke: () => false,
    },
  } as unknown as PublicApiServiceOptions["storage"];

  const service = createPublicApiService({
    storage: fakeStorage,
    clock: { now: () => 1_700_000_000_000, schedule: () => () => {} },
    ids: () => "key-fa-test",
    randomBytes: (length) => new Uint8Array(length).fill(7),
  });
  const created = await service.createKey("dana", workspaceId, "fa-ink-check");
  if (!created.ok) throw new Error(`unexpected key refusal: ${created.code}`);
  const result = await service.ink(`Bearer ${created.value.key}`, docId);
  return result.ok ? { ok: true, json: result.value.json } : { ok: false };
}

test("Persian Ink game script compiles cleanly via compileInk and contains all Persian story knots and endings", async () => {
  const gameProject = LOCALE_SEED_BUNDLE.projects.find(
    (p) => p.slug === "fanus-e-anzali",
  )!;
  const inkDoc = gameProject.docs[0]!;
  expect(inkDoc.kind).toBe("ink");
  expect(inkDoc.format).toBe("ink");
  expect(inkDoc.direction).toBeUndefined();
  expect(inkDoc.blocks.every((b) => b.element === "ink_line")).toBe(true);

  const lines = inkDoc.blocks.map((b) => b.text);
  const compiled = await compileInkDocViaServerCore(lines);
  expect(compiled.ok).toBe(true);
  if (!compiled.ok) return;

  const parsed = JSON.parse(compiled.json) as {
    inkVersion: number;
    root: unknown[];
  };
  expect(parsed.inkVersion).toBeGreaterThanOrEqual(20);
  const defs = parsed.root.at(-1) as Record<string, unknown>;
  for (const knot of ["pier", "logbook", "entry", "tower", "lit", "quiet"]) {
    expect(Object.hasOwn(defs, knot)).toBe(true);
  }
  expect(Object.hasOwn(defs, "global decl")).toBe(true);
  expect(compiled.json).toContain("آب‌های خزر");
  expect(compiled.json).toContain("فردا شب");
  expect(compiled.json).toContain('"end"');
  expect((await compileInkDocViaServerCore(["-> nonexistent_knot"])).ok).toBe(
    false,
  );
});

test("folio previews cover all 6 personas and native writerLines are structurally valid", () => {
  const { folio, writerLines } = LOCALE_SEED_BUNDLE;
  expect(folio.studioSummaryBadge).toBe("استودیو نگارش · ۵ پروژه");
  expect(folio.blankOpening).toBe("داخلی. میز استودیو - روز");
  expect(folio.rundownRows).toHaveLength(3);
  expect(folio.rundownRows.map((row) => row.time)).toEqual([
    "01:45",
    "01:50",
    "00:55",
  ]);
  expect(folio.rundownTotal).toBe("04:30");
  expect(folio.rundownBadge).toBe("روی پرامپتر");
  expect(folio.personas.ana.sheetPage).toBe("زنده");
  expect(folio.personas.ana.sheetNote).toBe("04:30");
  expect(folio.personas.you.sheetPage).toBe("۱.");

  const personaIds = ["dana", "sam", "priya", "leo", "ana", "you"] as const;
  for (const id of personaIds) {
    const p = folio.personas[id];
    expect(p.deskTitle.trim().length).toBeGreaterThan(0);
    expect(p.revisionLabel.trim().length).toBeGreaterThan(0);
    expect(p.workspaceSummary.trim().length).toBeGreaterThan(0);
    expect(p.sheetPage.trim().length).toBeGreaterThan(0);
    expect(p.sheetHeading.trim().length).toBeGreaterThan(0);
    expect(p.sheetLine.trim().length).toBeGreaterThan(0);
    if (id !== "you") {
      expect(p.sheetSpeaker.trim().length).toBeGreaterThan(0);
      expect(p.sheetDialogue.trim().length).toBeGreaterThan(0);
    }
  }

  expect(writerLines.length).toBeGreaterThanOrEqual(16);
  for (const burst of writerLines) {
    expect(burst.length).toBeGreaterThan(0);
    if (burst.length === 1) {
      expect(burst[0]!.element).toBe("action");
    } else {
      expect(burst[0]!.element).toBe("character");
      expect(burst.at(-1)!.element).toBe("dialogue");
      for (const block of burst.slice(1, -1)) {
        expect(block.element).toBe("parenthetical");
      }
    }
    for (const block of burst) {
      expect(block.text.trim().length).toBeGreaterThan(0);
    }
  }
});

test("zero Arabic contamination, zero Persian prose tells and zero ADR 0032 banned words across the entire bundle", () => {
  const allStrings = collectStrings(LOCALE_SEED_BUNDLE, "fa");
  expect(allStrings.length).toBeGreaterThan(150);

  const arabicHits = allStrings.filter(({ text }) =>
    ARABIC_CONTAMINATION.test(text),
  );
  expect(arabicHits).toEqual([]);

  const dashHits = allStrings.filter(({ text }) =>
    PERSIAN_DASH_TELL.test(text),
  );
  expect(dashHits).toEqual([]);

  const bureaucraticHits = allStrings.filter(({ text }) =>
    BUREAUCRATIC_TELL.test(text),
  );
  expect(bureaucraticHits).toEqual([]);

  const bannedHits = allStrings.flatMap(({ path, text }) =>
    findFaBannedWords(text).map((word) => ({ path, word, text })),
  );
  expect(bannedHits).toEqual([]);
});
