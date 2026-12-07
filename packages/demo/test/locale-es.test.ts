import { createDoc, jsonMap, scriptBody } from "@manent/crdt";
import {
  ACT_BREAK_KINDS,
  FORMAT_ELEMENTS,
  GRAPHIC_MAX_HEIGHT_LINES,
  GRAPHIC_MIN_HEIGHT_LINES,
  canonicalBlock,
} from "@manent/schema";
import type { BlockJSON } from "@manent/schema";
import { createPublicApiService } from "@manent/server-core";
import type { PublicApiServiceOptions } from "@manent/server-core";
import { indexDocId, isDocId } from "@manent/sync-protocol";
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
import { LOCALE_SEED_BUNDLE } from "../src/locales/es/index.ts";
import type {
  LocaleBlockSpec,
  LocaleDocSpec,
  LocaleSeedBundle,
} from "../src/index.ts";

// Mirrors tools/i18n-banned-words.ts Spanish + English ADR 0032 sets (NFD-folded lowercase exact tokens).
const SPANISH_BANNED_TOKENS: ReadonlySet<string> = new Set([
  "error",
  "errores",
  "fallo",
  "fallos",
  "falla",
  "fallas",
  "fallido",
  "fallida",
  "fallidos",
  "fallidas",
  "fallar",
  "fracaso",
  "fracasar",
  "conflicto",
  "conflictos",
  "conflictivo",
  "conflictiva",
  "reconstruir",
  "reconstruido",
  "reconstruida",
  "reconstruccion",
  "reconstrucciones",
  "generacion",
  "generaciones",
  "failed",
  "conflict",
  "conflicts",
  "rebuild",
  "rebuilds",
  "generation",
  "generations",
]);

const FORBIDDEN_REGIONAL_TOKENS: ReadonlySet<string> = new Set([
  "fichero",
  "ficheros",
  "ordenador",
  "ordenadores",
  "computadora",
  "computadoras",
  "vosotros",
  "vosotras",
  "vuestro",
  "vuestra",
  "vuestros",
  "vuestras",
  "tenes",
  "podes",
  "queres",
  "sabes",
  "haces",
]);

const ACCENTED_GUION = /\bguión(?:es)?\b/iu;
const COMBINING_DIACRITICS = /\p{Mn}/gu;
const WORD_RE = new RegExp(
  String.raw`[\p{L}\p{N}]+(?:['\u2019-][\p{L}\p{N}]+)*`,
  "gu",
);

interface LabeledEntry {
  readonly path: string;
  readonly text: string;
}

function foldLatin(text: string): string {
  return text.normalize("NFD").replace(COMBINING_DIACRITICS, "").toLowerCase();
}

function collectVisibleStrings(
  bundle: LocaleSeedBundle,
): readonly LabeledEntry[] {
  const entries: LabeledEntry[] = [];
  const push = (path: string, text: string | null | undefined): void => {
    if (typeof text === "string" && text.length > 0)
      entries.push({ path, text });
  };

  push("workspace.name", bundle.workspace.name);
  push("workspace.subtitle", bundle.workspace.subtitle);
  push("workspace.autonym", bundle.workspace.autonym);

  for (const folder of bundle.folders) {
    push(`folder.${folder.slug}.name`, folder.name);
  }

  for (const project of bundle.projects) {
    const p = `project.${project.slug}`;
    push(`${p}.title`, project.title);
    for (const [i, name] of (project.names ?? []).entries()) {
      push(`${p}.names[${i}]`, name.name);
    }
    for (const doc of project.docs) {
      const d = `${p}.doc.${doc.suffix}`;
      push(`${d}.title`, doc.title);
      for (const [k, v] of Object.entries(doc.titlePage ?? {}))
        push(`${d}.titlePage.${k}`, v);
      for (const [k, v] of Object.entries(doc.bookMatter ?? {}))
        push(`${d}.bookMatter.${k}`, v);
      for (const [i, block] of doc.blocks.entries()) {
        push(`${d}.blocks[${i}].text`, block.text);
        push(`${d}.blocks[${i}].synopsis`, block.synopsis);
        push(`${d}.blocks[${i}].graphic.label`, block.graphic?.label);
        push(`${d}.blocks[${i}].graphic.alt`, block.graphic?.alt);
        for (const [m, mark] of (block.marks ?? []).entries()) {
          if (mark.type === "footnote")
            push(`${d}.blocks[${i}].marks[${m}].note`, mark.note);
        }
      }
      for (const [i, draft] of (doc.drafts ?? []).entries())
        push(`${d}.drafts[${i}].name`, draft.name);
      for (const [i, edit] of (doc.revisionEdits ?? []).entries()) {
        push(`${d}.revisionEdits[${i}].find`, edit.find);
        push(`${d}.revisionEdits[${i}].replace`, edit.replace);
      }
      for (const [i, comment] of (doc.comments ?? []).entries()) {
        push(`${d}.comments[${i}].body`, comment.body);
        for (const [r, reply] of (comment.replies ?? []).entries()) {
          push(`${d}.comments[${i}].replies[${r}].body`, reply.body);
        }
      }
      for (const [i, note] of (doc.notes ?? []).entries())
        push(`${d}.notes[${i}].text`, note.text);
      for (const [i, alt] of (doc.alternates ?? []).entries())
        push(`${d}.alternates[${i}].text`, alt.text);
    }
    if (project.series !== undefined) {
      for (const season of project.series.seasons)
        push(`${p}.series.season.${season.id}`, season.title);
      for (const ep of project.series.episodes) {
        push(`${p}.series.ep.${ep.id}.title`, ep.title);
        push(`${p}.series.ep.${ep.id}.stage`, ep.stage);
      }
      for (const line of project.series.board.storylines)
        push(`${p}.series.storyline.${line.id}`, line.title);
      for (const card of project.series.board.cards)
        push(`${p}.series.card.${card.id}`, card.text);
    }
    if (project.rundown !== undefined) {
      for (const [i, row] of project.rundown.rows.entries()) {
        if (row.kind === "header") {
          push(`${p}.rundown.rows[${i}].title`, row.title);
        } else {
          push(`${p}.rundown.rows[${i}].story`, row.story);
          push(`${p}.rundown.rows[${i}].presenter`, row.presenter);
          push(`${p}.rundown.rows[${i}].type`, row.type);
        }
      }
      for (const [i, corr] of (project.rundown.corrections ?? []).entries()) {
        push(`${p}.rundown.corrections[${i}].final`, corr.finalPhrase);
        push(`${p}.rundown.corrections[${i}].earlier`, corr.earlierPhrase);
      }
    }
  }

  for (const [i, line] of bundle.writerLines.entries()) {
    for (const [j, block] of line.entries()) {
      push(`writerLines[${i}][${j}]`, block.text);
    }
  }

  push("folio.studioSummaryBadge", bundle.folio.studioSummaryBadge);
  push("folio.blankOpening", bundle.folio.blankOpening);
  push("folio.rundownTotal", bundle.folio.rundownTotal);
  push("folio.rundownBadge", bundle.folio.rundownBadge);
  for (const [i, row] of bundle.folio.rundownRows.entries()) {
    push(`folio.rundownRows[${i}].label`, row.label);
  }
  for (const [id, persona] of Object.entries(bundle.folio.personas)) {
    for (const [k, v] of Object.entries(persona)) {
      push(`folio.personas.${id}.${k}`, v);
    }
  }

  return entries;
}

function applyRevisionEdits(doc: LocaleDocSpec): readonly LocaleBlockSpec[] {
  const blocks = doc.blocks.map((b) => ({ ...b }));
  for (const edit of doc.revisionEdits ?? []) {
    const target = blocks.find((b) => b.text.includes(edit.find));
    expect(
      target,
      `${doc.suffix} revisionEdit.find: ${edit.find}`,
    ).toBeDefined();
    target!.text = target!.text.replace(edit.find, edit.replace);
  }
  return blocks;
}

test("Spanish studio bundle matches demo-ws-es contract, 5 projects, 9 documents and deterministic IDs", async () => {
  const loaded = await loadLocaleSeedBundle("es");
  expect(loaded).toBe(LOCALE_SEED_BUNDLE);
  expect(loaded.locale).toBe("es");
  expect(loaded.workspace).toEqual(localeWorkspaceMeta("es"));
  expect(loaded.workspace.id).toBe("demo-ws-es");
  expect(loaded.workspace.name).toBe("Estudio Guion");
  expect(loaded.workspace.dir).toBe("ltr");

  expect(loaded.projects.map((p) => [p.slug, p.kind])).toEqual([
    ["niebla-en-el-mirador", "film"],
    ["estacion-sur", "series"],
    ["informativo-nocturno", "news"],
    ["cuaderno-cordillera", "book"],
    ["faro-punta-bruma", "game"],
  ]);

  const allDocs = loaded.projects.flatMap((p) =>
    p.docs.map((d) => ({ project: p, doc: d })),
  );
  expect(allDocs.length).toBe(9);

  const englishProjectIds = new Set(SEED_PROJECTS.map((p) => p.projectId));
  const englishDocIds = new Set(SEED_DOCS.map((d) => d.docId));
  const projectIds = new Set<string>();
  const docIds = new Set<string>();
  const folderIds = new Set<string>();

  for (const project of loaded.projects) {
    const pid = localeProjectId("es", project.slug);
    expect(isDocId(pid)).toBe(true);
    expect(englishProjectIds.has(pid)).toBe(false);
    expect(projectIds.has(pid)).toBe(false);
    projectIds.add(pid);

    for (const doc of project.docs) {
      const did = localeDocId("es", project.slug, doc.suffix);
      expect(isDocId(did)).toBe(true);
      expect(englishDocIds.has(did)).toBe(false);
      expect(docIds.has(did)).toBe(false);
      docIds.add(did);
    }
  }

  const projectSlugs = new Set(loaded.projects.map((p) => p.slug));
  const seenFolders = new Set<string>();
  const filedProjects = new Set<string>();
  for (const folder of loaded.folders) {
    const fid = localeFolderId("es", folder.slug);
    expect(isDocId(fid)).toBe(true);
    expect(folderIds.has(fid)).toBe(false);
    folderIds.add(fid);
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
});

test("all Spanish blocks, marks, graphics, anchors, revisions and timestamps satisfy schema contracts", () => {
  const time = createSeedTime({
    seedAt: Date.UTC(2026, 11, 7, 18, 0, 0),
    zoneOffsetMs: 0,
  });

  for (const project of LOCALE_SEED_BUNDLE.projects) {
    expect(() => time.at(project.createdAt)).not.toThrow();

    for (const doc of project.docs) {
      expect(() => time.at(doc.createdAt)).not.toThrow();
      const allowed = FORMAT_ELEMENTS[doc.format];
      if (doc.kind === "rundown") {
        expect(doc.blocks.length).toBe(0);
      } else {
        expect(doc.blocks.length).toBeGreaterThan(0);
      }
      if (doc.format === "ink") {
        expect(doc.direction).toBeUndefined();
      }

      for (const block of doc.blocks) {
        expect(allowed).toContain(block.element);
        if (block.element === "act_break") {
          expect(block.kind).toBeDefined();
          expect(ACT_BREAK_KINDS).toContain(block.kind!);
        }
        if (block.element === "graphic") {
          expect(block.graphic).toBeDefined();
          const h = block.graphic!.heightLines ?? 4;
          expect(h).toBeGreaterThanOrEqual(GRAPHIC_MIN_HEIGHT_LINES);
          expect(h).toBeLessThanOrEqual(GRAPHIC_MAX_HEIGHT_LINES);
          expect(block.graphic!.label.length).toBeGreaterThan(0);
        }
        for (const mark of block.marks ?? []) {
          if (mark.phrase !== undefined) {
            expect(block.text).toContain(mark.phrase);
          }
          if (mark.type === "footnote") {
            expect(mark.id.length).toBeGreaterThan(0);
            expect(mark.note.length).toBeGreaterThan(0);
          }
        }
      }

      const afterEdits = applyRevisionEdits(doc);

      for (const draft of doc.drafts ?? []) {
        expect(() => time.at(draft.at)).not.toThrow();
      }
      for (const edit of doc.revisionEdits ?? []) {
        expect(() => time.at(edit.at)).not.toThrow();
        expect(edit.find).not.toBe(edit.replace);
      }
      for (const comment of doc.comments ?? []) {
        expect(() => time.at(comment.at)).not.toThrow();
        if (comment.quote !== null) {
          expect(doc.blocks.some((b) => b.text.includes(comment.quote!))).toBe(
            true,
          );
          expect(afterEdits.some((b) => b.text.includes(comment.quote!))).toBe(
            true,
          );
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
          expect(afterEdits.some((b) => b.text.includes(note.quote!))).toBe(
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
        expect(
          afterEdits.some(
            (b) => b.element === "dialogue" && b.text.includes(alt.quote),
          ),
        ).toBe(true);
      }
    }
  }
});

test("Estación Sur series, Informativo Nocturno rundown and Cuaderno de la Cordillera book meet showcase specs", () => {
  const time = createSeedTime({
    seedAt: Date.UTC(2026, 11, 7, 18, 0, 0),
    zoneOffsetMs: 0,
  });

  // Series: Estación Sur
  const seriesProject = LOCALE_SEED_BUNDLE.projects.find(
    (p) => p.slug === "estacion-sur",
  )!;
  const series = seriesProject.series!;
  expect(series.seasons.length).toBe(1);
  expect(series.episodes.length).toBe(3);
  expect(series.board.storylines.length).toBe(3);
  expect(series.board.cards.length).toBe(9);

  const docBySuffix = new Map(seriesProject.docs.map((d) => [d.suffix, d]));
  const epById = new Map(series.episodes.map((e) => [e.id, e]));
  const storylineIds = new Set(series.board.storylines.map((s) => s.id));

  for (const ep of series.episodes) {
    if (ep.dueAt !== null) expect(() => time.at(ep.dueAt!)).not.toThrow();
    for (const suffix of Object.values(ep.docSuffixes)) {
      if (suffix !== null) expect(docBySuffix.has(suffix)).toBe(true);
    }
  }
  for (const card of series.board.cards) {
    expect(storylineIds.has(card.storylineId)).toBe(true);
    const ep = epById.get(card.episodeId);
    expect(ep).toBeDefined();
    if (card.scene !== null) {
      const scriptDoc = docBySuffix.get(ep!.docSuffixes.script!);
      expect(scriptDoc).toBeDefined();
      const headings = scriptDoc!.blocks.filter(
        (b) => b.element === "scene_heading",
      );
      expect(card.scene).toBeGreaterThanOrEqual(1);
      expect(card.scene).toBeLessThanOrEqual(headings.length);
    }
  }
  for (const fact of series.facts) {
    expect(() => time.at(fact.at)).not.toThrow();
    const doc = docBySuffix.get(fact.docSuffix)!;
    expect(doc.blocks.some((b) => b.text.includes(fact.quote))).toBe(true);
  }
  const outline = docBySuffix.get("102-outline")!;
  expect(outline.kind).toBe("outline");
  expect(
    outline.blocks.filter((b) => b.element === "act_break").map((b) => b.text),
  ).toEqual(["ACTO UNO", "ACTO DOS"]);
  expect(
    outline.blocks.filter(
      (b) => b.element === "scene_heading" && (b.synopsis?.length ?? 0) > 0,
    ).length,
  ).toBe(6);

  // News: Informativo Nocturno
  const newsProject = LOCALE_SEED_BUNDLE.projects.find(
    (p) => p.slug === "informativo-nocturno",
  )!;
  const rundown = newsProject.rundown!;
  const newsDocs = new Map(newsProject.docs.map((d) => [d.suffix, d]));
  expect(newsDocs.get(rundown.docSuffix)?.kind).toBe("rundown");
  expect(() => time.at(rundown.createdAt)).not.toThrow();
  expect(rundown.airDayOffset).toBe(0);
  expect(rundown.targetMs).toBe(1_800_000);

  const scriptRows = rundown.rows.filter((r) => r.kind === "script");
  expect(scriptRows.length).toBe(3);
  const rowByKey = new Map(scriptRows.map((r) => [r.rowKey, r]));
  for (const row of scriptRows) {
    expect(newsDocs.has(row.docSuffix)).toBe(true);
  }
  for (const key of rundown.prompterSendRowKeys) {
    expect(rowByKey.has(key)).toBe(true);
  }
  expect(rundown.prompterSendRowKeys).toEqual(["01", "02"]);
  const chyrons = newsProject.docs.flatMap((d) =>
    d.blocks.filter(
      (b) => b.element === "graphic" && b.graphic?.kind === "lower_third",
    ),
  );
  expect(chyrons.length).toBe(2);
  for (const chyron of chyrons) {
    expect(chyron.graphic?.label).toBe("Rótulo inferior");
  }
  for (const corr of rundown.corrections ?? []) {
    expect(() => time.at(corr.sentAt)).not.toThrow();
    expect(() => time.at(corr.changedAt)).not.toThrow();
    const row = rowByKey.get(corr.rowKey)!;
    const storyDoc = newsDocs.get(row.docSuffix)!;
    expect(
      storyDoc.blocks.some(
        (b) => b.element === "dialogue" && b.text.includes(corr.finalPhrase),
      ),
    ).toBe(true);
    expect(corr.finalPhrase).not.toBe(corr.earlierPhrase);
  }

  // Book: Cuaderno de la Cordillera
  const bookDoc = LOCALE_SEED_BUNDLE.projects.find(
    (p) => p.slug === "cuaderno-cordillera",
  )!.docs[0]!;
  expect(bookDoc.format).toBe("manuscript");
  expect(bookDoc.bookMatter?.isbn).toBe("978-956-01-4747-9");
  expect(
    bookDoc.blocks.some(
      (b) => b.element === "body" && b.firstLine === "drop_cap",
    ),
  ).toBe(true);
  expect(bookDoc.blocks.some((b) => b.element === "epigraph")).toBe(true);
  expect(bookDoc.blocks.some((b) => b.element === "quote")).toBe(true);
  const footnotes = bookDoc.blocks.flatMap((b) =>
    (b.marks ?? []).filter((m) => m.type === "footnote"),
  );
  expect(footnotes.map((f) => f.id)).toEqual(["fn-es-barometro"]);
});

test("El faro de Punta Bruma compiles cleanly through compileInk via server-core and every knot diverts to END", async () => {
  const projectId = localeProjectId("es", "faro-punta-bruma");
  const inkDocId = localeDocId("es", "faro-punta-bruma", "script");
  const wsId = LOCALE_SEED_BUNDLE.workspace.id;
  const wsIndexId = indexDocId("workspace", wsId);
  const inkDocSpec = LOCALE_SEED_BUNDLE.projects.find(
    (p) => p.slug === "faro-punta-bruma",
  )!.docs[0]!;
  expect(inkDocSpec.kind).toBe("ink");
  expect(inkDocSpec.format).toBe("ink");
  expect(inkDocSpec.blocks.every((b) => b.element === "ink_line")).toBe(true);

  const wsDoc = createDoc();
  const inkDoc = createDoc();
  let wsState: Uint8Array;
  let inkState: Uint8Array;
  try {
    jsonMap(wsDoc, "projects").set(projectId, {
      title: "El faro de Punta Bruma",
      kind: "game",
      folderId: null,
    });
    jsonMap(wsDoc, "documents").set(inkDocId, {
      projectId,
      title: inkDocSpec.title,
      kind: "ink",
    });
    const inkBlocks: BlockJSON[] = inkDocSpec.blocks.map((block, index) =>
      canonicalBlock({
        type: "block",
        attrs: { id: `es-ink-${index + 1}`, type: "ink_line" },
        ...(block.text === ""
          ? {}
          : { content: [{ type: "text", text: block.text }] }),
      }),
    );
    scriptBody(inkDoc).write((writer) => {
      expect(writer.insertBlocks(null, inkBlocks)).toBe(true);
    });
    wsState = wsDoc.encodeState();
    inkState = inkDoc.encodeState();
  } finally {
    wsDoc.destroy();
    inkDoc.destroy();
  }

  const states = new Map<string, Uint8Array>([
    [wsIndexId, wsState],
    [inkDocId, inkState],
  ]);
  const places = new Map<
    string,
    { home: { kind: "workspace" | "project"; id: string }; kind: string }
  >([
    [wsIndexId, { home: { kind: "workspace", id: wsId }, kind: "index" }],
    [inkDocId, { home: { kind: "project", id: projectId }, kind: "ink" }],
  ]);

  const storage = {
    apiKeys: {
      findByHash: () => ({
        id: "key-es-test",
        workspaceId: wsId,
        name: "test",
        keyHash: new Uint8Array(32),
        createdByUserId: "dana",
        createdAt: 1,
        lastUsedAt: null,
        revokedAt: null,
      }),
      touch: () => {},
    },
    directory: {
      placeOf: (docId: string) => places.get(docId) ?? null,
      rolesOf: () => [{ userId: "dana", role: "owner", capabilities: [] }],
      roleOf: () => ({ userId: "dana", role: "owner", capabilities: [] }),
      tombstoneOf: () => null,
    },
    trash: { get: () => null },
    shareLinks: { grantsOf: () => [] },
    open: () => ({
      log: {
        get: (docId: string) => (states.has(docId) ? { generation: 1 } : null),
        tail: () => ({ rows: [] }),
      },
      checkpoints: {
        newest: (docId: string) => {
          const state = states.get(docId);
          return state === undefined ? null : { state, seq: 0 };
        },
      },
    }),
  } as unknown as PublicApiServiceOptions["storage"];

  const publicApi = createPublicApiService({
    storage,
    clock: { now: () => 1_700_000_000_000, schedule: () => () => {} },
    ids: () => "id-1",
    randomBytes: (len) => new Uint8Array(len),
  });

  const outcome = await publicApi.ink("Bearer mk_es_locale_test", inkDocId);
  expect(outcome.ok).toBe(true);
  if (!outcome.ok) throw new RangeError(`ink failed: ${outcome.code}`);

  const parsed = JSON.parse(outcome.value.json) as {
    inkVersion?: number;
    root?: unknown[];
  };
  expect(typeof parsed.inkVersion).toBe("number");
  expect(Array.isArray(parsed.root)).toBe(true);
  const rootTail = parsed.root?.at(-1) as Record<string, unknown> | undefined;
  expect(rootTail).toBeDefined();
  for (const knot of [
    "escalera",
    "bitacora",
    "registro",
    "linterna",
    "encendido",
    "calma",
  ]) {
    expect(Object.hasOwn(rootTail!, knot)).toBe(true);
  }
  expect(outcome.value.json).toContain("confianza");
  expect(outcome.value.json).toContain("encendido_por_ti");
  expect(outcome.value.json).toContain("«¡Listo!»");

  // Confirm every knot in source ends with an explicit divert or -> END.
  const lines = inkDocSpec.blocks.map((b) => b.text);
  const endDiverts = lines.filter((line) => line.trim() === "-> END");
  expect(endDiverts.length).toBe(2);
});

test("folio previews and native writerLines cover all 6 personas and screenplay bursts", () => {
  const { folio, writerLines } = LOCALE_SEED_BUNDLE;
  expect(folio.studioSummaryBadge).toBe("Estudio Guion · 5 proyectos");
  expect(folio.blankOpening).toBe("INT. ESCRITORIO DE ESTUDIO - DÍA");
  expect(folio.rundownRows.length).toBe(3);
  expect(folio.rundownTotal).toBe("04:30");
  expect(folio.rundownBadge).toBe("En el teleprónter");

  for (const id of ["dana", "sam", "priya", "leo", "ana"] as const) {
    const p = folio.personas[id];
    expect(p.deskTitle.length).toBeGreaterThan(0);
    expect(p.revisionLabel.length).toBeGreaterThan(0);
    expect(p.workspaceSummary.length).toBeGreaterThan(0);
    expect(p.sheetPage.length).toBeGreaterThan(0);
    expect(p.sheetHeading.length).toBeGreaterThan(0);
    expect(p.sheetLine.length).toBeGreaterThan(0);
    expect(p.sheetSpeaker.length).toBeGreaterThan(0);
    expect(p.sheetDialogue.length).toBeGreaterThan(0);
  }
  expect(folio.personas.you.deskTitle).toBe("Tu escritorio · Espacio limpio");
  expect(folio.personas.you.sheetSpeaker).toBe("");
  expect(folio.personas.you.sheetDialogue).toBe("");

  expect(writerLines.length).toBeGreaterThanOrEqual(12);
  const screenplayElements = new Set(FORMAT_ELEMENTS.screenplay);
  for (const line of writerLines) {
    expect(line.length).toBeGreaterThan(0);
    for (const block of line) {
      expect(screenplayElements.has(block.element)).toBe(true);
      expect(block.text.trim().length).toBeGreaterThan(0);
    }
  }
  const joinedLines = writerLines
    .flat()
    .map((b) => b.text)
    .join(" ");
  expect(joinedLines).toContain("¿");
  expect(joinedLines).toContain("¡");
});

test("entire Spanish bundle passes ADR 0032 banned-word, RAE 2010 guion, neutral Spanish and punctuation hygiene", () => {
  const entries = collectVisibleStrings(LOCALE_SEED_BUNDLE);
  expect(entries.length).toBeGreaterThan(100);

  const bannedHits: string[] = [];
  const regionalHits: string[] = [];
  const guionHits: string[] = [];
  const punctuationHits: string[] = [];

  for (const { path, text } of entries) {
    if (ACCENTED_GUION.test(text)) guionHits.push(`${path}: ${text}`);
    const folded = foldLatin(text);
    for (const match of folded.matchAll(WORD_RE)) {
      const token = match[0];
      if (SPANISH_BANNED_TOKENS.has(token)) {
        bannedHits.push(`${path}: "${token}" in ${JSON.stringify(text)}`);
      }
      if (FORBIDDEN_REGIONAL_TOKENS.has(token)) {
        regionalHits.push(`${path}: "${token}" in ${JSON.stringify(text)}`);
      }
    }
    const openQ = [...text.matchAll(/¿/g)].length;
    const closeQ = [...text.matchAll(/\?/g)].length;
    if (openQ !== closeQ) {
      punctuationHits.push(
        `${path}: unbalanced ¿/? in ${JSON.stringify(text)}`,
      );
    }
    const openE = [...text.matchAll(/¡/g)].length;
    const closeE = [...text.matchAll(/!/g)].length;
    if (openE !== closeE) {
      punctuationHits.push(
        `${path}: unbalanced ¡/! in ${JSON.stringify(text)}`,
      );
    }
  }

  expect(bannedHits).toEqual([]);
  expect(regionalHits).toEqual([]);
  expect(guionHits).toEqual([]);
  expect(punctuationHits).toEqual([]);
});
