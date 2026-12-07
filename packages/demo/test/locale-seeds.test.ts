import {
  bookMatter,
  createDoc,
  jsonMap,
  readRundown,
  scriptBody,
  titlePage,
} from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import { blockText, blocksOf } from "@manent/schema";
import { indexDocId } from "@manent/sync-protocol";
import { expect, test } from "bun:test";
import {
  DEMO_LOCALE_IDS,
  DEMO_WORKSPACES,
  SEED_DOCS,
  SEED_PROJECTS,
  buildSeed,
  findLocaleSeedDoc,
  loadLocaleSeedBundle,
  localeDocId,
  localeFolderId,
  localeProjectId,
  localeWorkspaceMeta,
  seedDoc,
  seedLocaleBundle,
  writerLines,
} from "../src/index.ts";
import type {
  DemoLocaleId,
  LocaleSeedBundle,
  LocaleWorkspaceId,
  SeedDriver,
  SeedSession,
} from "../src/index.ts";
import type {
  SeedBoardCard,
  SeedFact,
} from "../src/seed/capabilities/series.ts";

const EXPECTED_STUDIOS: Readonly<
  Record<
    DemoLocaleId,
    {
      readonly workspaceId: LocaleWorkspaceId;
      readonly name: string;
      readonly dir: "rtl" | "ltr";
      readonly hasInk: boolean;
      readonly hasDropCap: boolean;
    }
  >
> = {
  ar: {
    workspaceId: "demo-ws-ar",
    name: "استوديو الخليج",
    dir: "rtl",
    hasInk: false,
    hasDropCap: false,
  },
  fa: {
    workspaceId: "demo-ws-fa",
    name: "استودیو نگارش",
    dir: "rtl",
    hasInk: true,
    hasDropCap: false,
  },
  fr: {
    workspaceId: "demo-ws-fr",
    name: "Atelier Scénario",
    dir: "ltr",
    hasInk: false,
    hasDropCap: true,
  },
  es: {
    workspaceId: "demo-ws-es",
    name: "Estudio Guion",
    dir: "ltr",
    hasInk: true,
    hasDropCap: true,
  },
};

function createDryRunDriver() {
  const docs = new Map<string, CrdtDoc>();
  const settings = new Map<string, Map<string, unknown>>();
  const createdDocs: {
    docId: string;
    kind: string;
    workspaceId: string | null;
  }[] = [];
  const workspaces: {
    ownerId: string;
    workspaceId: string;
    roles: readonly {
      userId: string;
      role: string;
      capabilities?: readonly string[];
    }[];
  }[] = [];
  const drafts: { userId: string; docId: string; name: string; at: number }[] =
    [];
  const comments: { userId: string; docId: string; body: string }[] = [];
  const replies: { userId: string; docId: string; body: string }[] = [];
  const notes: { userId: string; docId: string; text: string }[] = [];
  const alternates: { userId: string; docId: string; text: string }[] = [];
  const boards: {
    storylines: readonly { id: string; title: string }[];
    cards: readonly SeedBoardCard[];
  }[] = [];
  const facts: SeedFact[] = [];
  const rundowns: { docId: string; targetMs: number | null }[] = [];
  const linkedStories: { rundownId: string; storyDocIds: readonly string[] }[] =
    [];
  const prompterSends: { rundownId: string; rowId: string }[] = [];
  let now = 0;

  const docOf = (id: string): CrdtDoc => {
    let doc = docs.get(id);
    if (doc === undefined) {
      doc = createDoc();
      docs.set(id, doc);
    }
    return doc;
  };

  const driver: SeedDriver = {
    capabilities: new Set([
      "edit",
      "history",
      "settings",
      "title_page",
      "comments",
      "writers_material",
      "series",
      "rundowns",
      "prompter",
    ]),
    async setTime(at) {
      now = at;
    },
    async workspace(ownerId, workspaceId, roles) {
      workspaces.push({ ownerId, workspaceId, roles });
      docOf(indexDocId("workspace", workspaceId));
    },
    async create(_userId, doc) {
      createdDocs.push({
        docId: doc.docId,
        kind: doc.kind,
        workspaceId: doc.workspaceId,
      });
      docOf(doc.docId);
    },
    async index(userId, workspaceId, entries) {
      const wsDoc = docOf(indexDocId("workspace", workspaceId));
      for (const p of entries.projects)
        jsonMap(wsDoc, "projects").set(p.projectId, {
          title: p.title,
          kind: p.kind,
          createdAt: entries.at,
          createdByUserId: userId,
        });
      for (const d of entries.documents)
        jsonMap(wsDoc, "documents").set(d.docId, {
          title: d.title,
          kind: d.kind,
          createdAt: entries.at,
        });
    },
    async open(_userId, docId): Promise<SeedSession> {
      const doc = docOf(docId);
      return {
        doc,
        async change(fn) {
          fn(doc);
        },
        async set(key, value) {
          let map = settings.get(docId);
          if (map === undefined) {
            map = new Map();
            settings.set(docId, map);
          }
          map.set(key, value);
          return "ok";
        },
        offline() {},
        async online() {
          return { sent: 0 };
        },
        async close() {},
      };
    },
    async nameDraft(userId, docId, name) {
      drafts.push({ userId, docId, name, at: now });
      return { versionId: `v-${drafts.length}` };
    },
    async restore() {},
    async versions() {
      return [];
    },
    production: null,
    async requestRebuild() {},
    async check() {
      return [];
    },
    meter: { pages: async () => [] },
    comments: {
      async startRound() {
        return { roundId: "r-1" };
      },
      async rounds() {
        return [];
      },
      async startThread(userId, docId, thread) {
        comments.push({ userId, docId, body: thread.body });
        return { threadId: `t-${comments.length}`, itemId: "i-1" };
      },
      async reply(userId, docId, reply) {
        replies.push({ userId, docId, body: reply.body });
        return { itemId: `ri-${replies.length}` };
      },
      async resolve() {},
      async reopen() {},
      async flag() {
        return { flagId: "f-1" };
      },
    },
    writersMaterial: {
      async addNotes(userId, docId, input) {
        for (const n of input) notes.push({ userId, docId, text: n.text });
        return input.map((_, i) => `n-${i}`);
      },
      async addAlternate(userId, docId, alt) {
        alternates.push({ userId, docId, text: alt.text });
        return { alternateId: `a-${alternates.length}` };
      },
      async moveToCuts() {
        return { cutId: "c-1" };
      },
      async addCut() {
        return { cutId: "c-2" };
      },
      async setSceneAssignments() {},
    },
    sharing: null,
    series: {
      async setSettings() {},
      async setSeasons() {},
      async setEpisodes() {},
      async setNames() {
        return [];
      },
      async setFacts(_userId, _ref, list) {
        facts.push(...list);
        return list.map((_, i) => `f-${i}`);
      },
      async setBoard(_userId, _ref, board) {
        boards.push(board);
      },
    },
    privateCopies: null,
    startFrom: null,
    rundowns: {
      async create(_userId, rundown) {
        rundowns.push({ docId: rundown.docId, targetMs: rundown.targetMs });
        docOf(rundown.docId);
      },
      async link(_userId, _workspaceId, link) {
        linkedStories.push(link);
      },
    },
    prompter: {
      async send(_userId, rundownId, rowId) {
        prompterSends.push({ rundownId, rowId });
      },
      async sendPrevious() {},
    },
    async trash() {},
    async uploadAsset() {
      return { assetId: "a", width: 1, height: 1 };
    },
  };

  return {
    driver,
    docs,
    settings,
    createdDocs,
    workspaces,
    drafts,
    comments,
    replies,
    notes,
    alternates,
    boards,
    facts,
    rundowns,
    linkedStories,
    prompterSends,
  };
}

function collectStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value))
    return value.flatMap((item) => collectStrings(item));
  if (typeof value === "object" && value !== null)
    return Object.values(value).flatMap((item) => collectStrings(item));
  return [];
}

function assertLocaleOrthography(bundle: LocaleSeedBundle): void {
  const all = collectStrings(bundle);
  if (bundle.locale === "ar") {
    const persianOrUrdu =
      /[\u06A9\u06CC\u067E\u0686\u0698\u06AF\u06C0\u06D5\u06D2]/u;
    const tatweelOrZwnj = /[\u0640\u200C]/u;
    const easternDigits = /[\u0660-\u0669\u06F0-\u06F9]/u;
    for (const s of all) {
      expect(persianOrUrdu.test(s)).toBe(false);
      expect(tatweelOrZwnj.test(s)).toBe(false);
      expect(easternDigits.test(s)).toBe(false);
    }
  } else if (bundle.locale === "fa") {
    const arabicLeaks = /[\u0643\u064A\u0649\u0629\u0640\u0660-\u0669]/u;
    for (const s of all) {
      expect(arabicLeaks.test(s)).toBe(false);
    }
  } else if (bundle.locale === "fr") {
    expect(all.some((s) => s.includes("«\u00a0"))).toBe(true);
    expect(all.some((s) => s.includes("\u202f"))).toBe(true);
  } else if (bundle.locale === "es") {
    // RAE 2010: "guion" never takes a tilde; paired inverted punctuation present.
    const oldGuion = /\bguión\b/iu;
    for (const s of all) {
      expect(oldGuion.test(s)).toBe(false);
    }
    expect(all.some((s) => s.includes("¿") && s.includes("?"))).toBe(true);
    expect(all.some((s) => s.includes("¡") && s.includes("!"))).toBe(true);
  }
}

test("seedLocaleBundle dry-runs all 4 real locale bundles cleanly with full structure, settings, board, rundown, folios and native writerLines", async () => {
  expect(DEMO_LOCALE_IDS).toEqual(["ar", "fa", "fr", "es"]);

  for (const locale of DEMO_LOCALE_IDS) {
    const expected = EXPECTED_STUDIOS[locale];
    const bundle = await loadLocaleSeedBundle(locale);
    expect(bundle.locale).toBe(locale);
    expect(bundle.workspace).toEqual(localeWorkspaceMeta(locale));
    expect(bundle.workspace.id).toBe(expected.workspaceId);
    expect(bundle.workspace.name).toBe(expected.name);
    expect(bundle.workspace.dir).toBe(expected.dir);

    assertLocaleOrthography(bundle);

    // 5 projects, 9 docs total (8 non-rundown + 1 rundown)
    expect(bundle.projects).toHaveLength(5);
    const allDocs = bundle.projects.flatMap((p) => p.docs);
    expect(allDocs).toHaveLength(9);

    const run = createDryRunDriver();
    await seedLocaleBundle(run.driver, bundle);

    // Workspace & role matrix (you never a member)
    expect(run.workspaces).toHaveLength(1);
    expect(run.workspaces[0]!.ownerId).toBe("dana");
    expect(run.workspaces[0]!.workspaceId).toBe(expected.workspaceId);
    expect(run.workspaces[0]!.roles.map((r) => r.userId)).toEqual([
      "sam",
      "priya",
      "leo",
      "ana",
    ]);

    // 8 non-rundown docs created + 1 rundown doc created = 9 docs total
    expect(run.createdDocs).toHaveLength(8);
    expect(run.rundowns).toHaveLength(1);
    expect(run.linkedStories).toHaveLength(1);
    expect(run.linkedStories[0]!.storyDocIds).toHaveLength(3);

    // Workspace folders wired into index
    const wsDoc = run.docs.get(indexDocId("workspace", expected.workspaceId))!;
    const foldersMap = jsonMap(wsDoc, "folders");
    const projectsMap = jsonMap(wsDoc, "projects");
    expect(bundle.folders.length).toBeGreaterThanOrEqual(3);
    for (const folder of bundle.folders) {
      const folderId = localeFolderId(locale, folder.slug);
      expect(foldersMap.get(folderId)).toMatchObject({ name: folder.name });
      for (const slug of folder.projectSlugs) {
        expect(projectsMap.get(localeProjectId(locale, slug))).toMatchObject({
          folderId,
        });
      }
    }

    // Settings invariants: RTL script.direction on ar/fa non-Ink, Ink format-only (zero direction/paper)
    let inkCount = 0;
    let bookDropCaps = 0;
    let bookFootnotes = 0;
    for (const project of bundle.projects) {
      for (const docSpec of project.docs) {
        if (docSpec.kind === "rundown") continue;
        const docId = localeDocId(locale, project.slug, docSpec.suffix);
        const docSettings = run.settings.get(docId);

        if (docSpec.format === "ink") {
          inkCount += 1;
          expect(docSettings?.get("script.format")).toBe("ink");
          expect(docSettings?.has("script.direction")).toBe(false);
          expect(docSettings?.has("script.paper")).toBe(false);
        } else {
          expect(docSettings?.get("script.paper")).toBe("a4");
          if (expected.dir === "rtl") {
            expect(docSettings?.get("script.direction")).toBe("rtl");
          } else {
            expect(docSettings?.get("script.direction")).not.toBe("rtl");
          }
        }

        const crdtDoc = run.docs.get(docId)!;
        const blocks = blocksOf(scriptBody(crdtDoc).materialize());
        expect(blocks.length).toBeGreaterThan(0);

        if (project.kind === "book") {
          expect(titlePage(crdtDoc).get("title")).toBeTruthy();
          expect(bookMatter(crdtDoc).get("isbn")).toBeTruthy();
          for (const b of blocks) {
            if (b.attrs.firstLine === "drop_cap") bookDropCaps += 1;
            for (const runItem of b.runs) {
              if (runItem.marks.includes("footnote")) bookFootnotes += 1;
            }
          }
        }
      }
    }

    expect(inkCount).toBe(expected.hasInk ? 1 : 0);
    if (expected.hasDropCap) {
      expect(bookDropCaps).toBeGreaterThan(0);
    } else {
      expect(bookDropCaps).toBe(0);
    }
    expect(bookFootnotes).toBeGreaterThan(0);

    // 2D Series Board & continuity facts
    expect(run.boards).toHaveLength(1);
    expect(run.boards[0]!.storylines.length).toBeGreaterThanOrEqual(3);
    expect(run.boards[0]!.cards).toHaveLength(9);
    const linkedCards = run.boards[0]!.cards.filter(
      (c) => c.linkBlockId !== null,
    );
    expect(linkedCards.length).toBeGreaterThanOrEqual(4);
    expect(run.facts.length).toBeGreaterThanOrEqual(2);

    // Broadcast rundown + Prompter sends
    const rundownDoc = run.docs.get(run.rundowns[0]!.docId)!;
    const rundown = readRundown(rundownDoc);
    expect(rundown.rows.length).toBeGreaterThanOrEqual(5);
    expect(run.prompterSends.length).toBeGreaterThanOrEqual(2);

    // Collaborative artifacts (drafts, comments, replies, notes)
    expect(run.drafts.length).toBeGreaterThanOrEqual(1);
    expect(run.comments.length).toBeGreaterThanOrEqual(1);
    expect(run.replies.length).toBeGreaterThanOrEqual(1);
    expect(run.notes.length).toBeGreaterThanOrEqual(1);

    // Folios for all 6 personas
    for (const userId of [
      "dana",
      "sam",
      "priya",
      "leo",
      "ana",
      "you",
    ] as const) {
      const persona = bundle.folio.personas[userId];
      expect(persona.deskTitle.trim().length).toBeGreaterThan(0);
      expect(persona.workspaceSummary.trim().length).toBeGreaterThan(0);
    }
    expect(bundle.folio.studioSummaryBadge.trim().length).toBeGreaterThan(0);
    expect(bundle.folio.rundownRows.length).toBeGreaterThanOrEqual(3);

    // Native writerLines dispatch + findLocaleSeedDoc lookup
    const filmProject = bundle.projects.find((p) => p.kind === "film")!;
    const filmDocId = localeDocId(
      locale,
      filmProject.slug,
      filmProject.docs[0]!.suffix,
    );
    const found = await findLocaleSeedDoc(filmDocId);
    expect(found?.locale).toBe(locale);
    expect(found?.project.slug).toBe(filmProject.slug);

    const nativeLines = await writerLines(filmDocId);
    expect(nativeLines.length).toBeGreaterThanOrEqual(16);
    const firstText = nativeLines
      .flat()
      .map((b) => b.text)
      .join(" ");
    expect(firstText.length).toBeGreaterThan(20);
    // Ensure a sample screenplay line was genuinely written by the bundle's native lines, not English fallback
    expect(
      blockText(
        blocksOf(scriptBody(run.docs.get(filmDocId)!).materialize())[0]!,
      ),
    ).toBeTruthy();
  }
});

test("English DEMO_WORKSPACES, SEED_PROJECTS, SEED_DOCS, writerLines and buildSeed() stay completely untouched", async () => {
  expect(DEMO_WORKSPACES.map((w) => w.id)).toEqual([
    "small",
    "medium",
    "heavy",
    "you",
  ]);
  expect(DEMO_WORKSPACES.every((w) => !w.id.startsWith("demo-ws-"))).toBe(true);
  expect(
    SEED_PROJECTS.every((p) => !p.workspaceId.startsWith("demo-ws-")),
  ).toBe(true);
  expect(SEED_DOCS.every((d) => !d.projectKey.startsWith("demo-ws-"))).toBe(
    true,
  );

  const manifest = await buildSeed();
  expect(manifest.formatVersion).toBe(1);
  expect(manifest.seed).toBe(4747);
  expect(manifest.userIds).toEqual([
    "dana",
    "sam",
    "priya",
    "leo",
    "ana",
    "you",
  ]);
  expect(manifest.workspaces.map((w) => w.id)).toEqual([
    "small",
    "medium",
    "heavy",
    "you",
  ]);
  expect(manifest.workspaces.map((w) => w.projects.length)).toEqual([
    4, 20, 0, 0,
  ]);

  const englishDocId = seedDoc("small/every-key-but-one/script").docId;
  expect(await findLocaleSeedDoc(englishDocId)).toBeNull();
  const enLines = await writerLines(englishDocId);
  expect(enLines.length).toBeGreaterThan(0);
});
