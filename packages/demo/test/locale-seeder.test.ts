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
  loadLocaleSeedBundle,
  localeBlockToJSON,
  localeDocId,
  localeFolderId,
  localeForDemoEntityId,
  localeProjectId,
  localeWorkspaceMeta,
  seedDoc,
  seedLocaleBundle,
  writerLines,
} from "../src/index.ts";
import type {
  DemoLocaleId,
  LocaleSeedBundle,
  SeedDriver,
  SeedSession,
} from "../src/index.ts";
import { createLocaleBundleRegistry } from "../src/locales/registry.ts";
import { writerLinesFor } from "../src/seed/writer-lines.ts";

function makeFakeDriver() {
  const opens: [string, string][] = [];
  const docs = new Map<string, CrdtDoc>();
  const settings = new Map<string, Map<string, unknown>>();
  const created: {
    userId: string;
    docId: string;
    kind: string;
    workspaceId: string | null;
  }[] = [];
  const workspaces: {
    ownerId: string;
    workspaceId: string;
    roles: readonly { userId: string; role: string }[];
  }[] = [];
  const drafts: { userId: string; docId: string; name: string; at: number }[] =
    [];
  const comments: { userId: string; docId: string; body: string }[] = [];
  const replies: { userId: string; docId: string; body: string }[] = [];
  const notes: { userId: string; docId: string; text: string }[] = [];
  const alternates: { userId: string; docId: string; text: string }[] = [];
  const seriesCalls: string[] = [];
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
    async create(userId, doc) {
      created.push({
        userId,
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
    async open(userId, docId): Promise<SeedSession> {
      opens.push([userId, docId]);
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
    meter: {
      pages: async () => [],
    },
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
      async setSettings() {
        seriesCalls.push("settings");
      },
      async setSeasons() {
        seriesCalls.push("seasons");
      },
      async setEpisodes() {
        seriesCalls.push("episodes");
      },
      async setNames() {
        seriesCalls.push("names");
        return [];
      },
      async setFacts() {
        seriesCalls.push("facts");
        return [];
      },
      async setBoard() {
        seriesCalls.push("board");
      },
    },
    privateCopies: null,
    startFrom: null,
    rundowns: {
      async create(_userId, rundown) {
        docOf(rundown.docId);
      },
      async link() {},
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
    opens,
    settings,
    created,
    workspaces,
    drafts,
    comments,
    replies,
    notes,
    alternates,
    seriesCalls,
    prompterSends,
  };
}

test("localeBlockToJSON maps localised act breaks, graphics, phrase-anchored footnotes and rejects missing phrases", () => {
  const act = localeBlockToJSON(
    { element: "act_break", text: "الفصل الأول", kind: "new_act" },
    "b1",
  );
  expect(act).toEqual({
    type: "block",
    attrs: { id: "b1", type: "act_break", kind: "new_act" },
    content: [{ type: "text", text: "الفصل الأول" }],
  });

  const chyron = localeBlockToJSON(
    {
      element: "graphic",
      text: "د. فهد الدوسري",
      graphic: { kind: "lower_third", label: "شريط سفلي" },
    },
    "b2",
  );
  expect(chyron.attrs).toEqual({
    id: "b2",
    type: "graphic",
    graphic: {
      kind: "lower_third",
      assetId: null,
      heightLines: 4,
      label: "شريط سفلي",
      alt: "",
      aspectWidth: null,
      aspectHeight: null,
    },
  });

  const footnoted = localeBlockToJSON(
    {
      element: "body",
      text: "دليل الرحمانية البحري",
      marks: [
        {
          type: "footnote",
          id: "fn-1",
          phrase: "الرحمانية",
          note: "دليل ملاحي قديم",
        },
      ],
    },
    "b3",
  );
  expect(footnoted.content).toEqual([
    { type: "text", text: "دليل " },
    {
      type: "text",
      text: "الرحمانية",
      marks: [
        {
          type: "footnote",
          attrs: { id: "fn-1", text: "دليل ملاحي قديم" },
        },
      ],
    },
    { type: "text", text: " البحري" },
  ]);

  expect(() =>
    localeBlockToJSON(
      {
        element: "body",
        text: "نص بدون العبارة",
        marks: [
          { type: "footnote", id: "fn-2", phrase: "مفقود", note: "note" },
        ],
      },
      "b4",
    ),
  ).toThrow(RangeError);
});

test("seedLocaleBundle writes RTL settings on scripts/books/outlines, skips direction on ink, and seeds full metadata", async () => {
  const fake = makeFakeDriver();
  const bundle: LocaleSeedBundle = {
    locale: "fa",
    workspace: localeWorkspaceMeta("fa"),
    folders: [
      {
        slug: "scripted",
        name: "نمایشی",
        parentSlug: null,
        projectSlugs: ["film-1", "ink-1"],
      },
    ],
    projects: [
      {
        slug: "film-1",
        title: "ایستگاه آخر باران",
        kind: "film",
        createdByUserId: "dana",
        createdAt: "D−10 10:00",
        names: [{ kind: "character", name: "فرهاد" }],
        docs: [
          {
            suffix: "script",
            title: "ایستگاه آخر باران",
            kind: "script",
            format: "screenplay",
            authorUserId: "dana",
            createdAt: "D−10 10:15",
            blocks: [
              { element: "scene_heading", text: "داخلی. آپاراتخانه - شب" },
              { element: "character", text: "فرهاد" },
              { element: "dialogue", text: "فریم آخر سالم است." },
            ],
            drafts: [
              { name: "پیش‌نویس نخست", userId: "dana", at: "D−6 11:00" },
            ],
            revisionEdits: [
              {
                userId: "priya",
                at: "D−2 15:20",
                find: "سالم است.",
                replace: "کاملاً سالم مانده است.",
              },
            ],
            comments: [
              {
                userId: "leo",
                at: "D−1 12:00",
                quote: "کاملاً سالم مانده است.",
                body: "جملهٔ قوی.",
                replies: [{ userId: "dana", at: "D−1 13:00", body: "سپاس." }],
              },
            ],
            notes: [
              {
                userId: "sam",
                at: "D−1 14:00",
                quote: "داخلی. آپاراتخانه",
                text: "یادداشت نویسنده",
              },
            ],
            alternates: [
              {
                userId: "sam",
                at: "D−1 14:30",
                quote: "کاملاً سالم مانده است.",
                text: "نوار آخر هنوز روشن است.",
                pitched: true,
              },
            ],
          },
        ],
      },
      {
        slug: "book-1",
        title: "جغرافیای سکوت",
        kind: "book",
        createdByUserId: "dana",
        createdAt: "D−9 10:00",
        docs: [
          {
            suffix: "manuscript",
            title: "جغرافیای سکوت",
            kind: "script",
            format: "manuscript",
            authorUserId: "dana",
            createdAt: "D−9 10:15",
            titlePage: { title: "جغرافیای سکوت", authors: "Dana Reyes" },
            bookMatter: { subtitle: "جستارها", isbn: "978-600-01-4747-2" },
            blocks: [
              { element: "chapter", text: "فصل اول", targetWords: 500 },
              { element: "body", text: "آب‌انبار قدیمی کویر." },
            ],
          },
        ],
      },
      {
        slug: "ink-1",
        title: "فانوس بندر انزلی",
        kind: "game",
        createdByUserId: "sam",
        createdAt: "D−8 10:00",
        docs: [
          {
            suffix: "script",
            title: "فانوس بندر انزلی",
            kind: "ink",
            format: "ink",
            authorUserId: "sam",
            createdAt: "D−8 10:15",
            blocks: [
              { element: "ink_line", text: "VAR trust = 0" },
              { element: "ink_line", text: "-> END" },
            ],
          },
        ],
      },
    ],
    writerLines: [[{ element: "action", text: "باران آرام می‌بارد." }]],
    folio: {
      studioSummaryBadge: "",
      blankOpening: "",
      rundownRows: [],
      rundownTotal: "",
      rundownBadge: "",
      personas: {
        dana: {
          deskTitle: "",
          revisionLabel: "",
          workspaceSummary: "",
          sheetPage: "",
          sheetHeading: "",
          sheetLine: "",
          sheetSpeaker: "",
          sheetDialogue: "",
          sheetNote: "",
        },
        sam: {
          deskTitle: "",
          revisionLabel: "",
          workspaceSummary: "",
          sheetPage: "",
          sheetHeading: "",
          sheetLine: "",
          sheetSpeaker: "",
          sheetDialogue: "",
          sheetNote: "",
        },
        priya: {
          deskTitle: "",
          revisionLabel: "",
          workspaceSummary: "",
          sheetPage: "",
          sheetHeading: "",
          sheetLine: "",
          sheetSpeaker: "",
          sheetDialogue: "",
          sheetNote: "",
        },
        leo: {
          deskTitle: "",
          revisionLabel: "",
          workspaceSummary: "",
          sheetPage: "",
          sheetHeading: "",
          sheetLine: "",
          sheetSpeaker: "",
          sheetDialogue: "",
          sheetNote: "",
        },
        ana: {
          deskTitle: "",
          revisionLabel: "",
          workspaceSummary: "",
          sheetPage: "",
          sheetHeading: "",
          sheetLine: "",
          sheetSpeaker: "",
          sheetDialogue: "",
          sheetNote: "",
        },
        you: {
          deskTitle: "",
          revisionLabel: "",
          workspaceSummary: "",
          sheetPage: "",
          sheetHeading: "",
          sheetLine: "",
          sheetSpeaker: "",
          sheetDialogue: "",
          sheetNote: "",
        },
      },
    },
  };

  await seedLocaleBundle(fake.driver, bundle);

  expect(fake.workspaces).toHaveLength(1);
  expect(fake.workspaces[0]!.workspaceId).toBe("demo-ws-fa");
  expect(fake.workspaces[0]!.roles.map((r) => r.userId)).toEqual([
    "sam",
    "priya",
    "leo",
    "ana",
  ]);

  const filmDocId = localeDocId("fa", "film-1", "script");
  const bookDocId = localeDocId("fa", "book-1", "manuscript");
  const inkDocId = localeDocId("fa", "ink-1", "script");

  // Read anchors from the last writer's session without another full subscription.
  expect(fake.opens).toEqual([
    ["dana", filmDocId],
    ["priya", filmDocId],
    ["dana", bookDocId],
    ["sam", inkDocId],
    ["dana", indexDocId("workspace", "demo-ws-fa")],
  ]);

  expect(fake.settings.get(filmDocId)?.get("script.direction")).toBe("rtl");
  expect(fake.settings.get(filmDocId)?.get("script.paper")).toBe("a4");
  expect(fake.settings.get(bookDocId)?.get("script.format")).toBe("manuscript");
  expect(fake.settings.get(bookDocId)?.get("script.direction")).toBe("rtl");
  // Ink accepts ONLY script.format — never script.direction or script.paper!
  expect(fake.settings.get(inkDocId)?.get("script.format")).toBe("ink");
  expect(fake.settings.get(inkDocId)?.has("script.direction")).toBe(false);
  expect(fake.settings.get(inkDocId)?.has("script.paper")).toBe(false);

  const filmBlocks = blocksOf(
    scriptBody(fake.docs.get(filmDocId)!).materialize(),
  );
  expect(blockText(filmBlocks[2]!)).toBe("فریم آخر کاملاً سالم مانده است.");
  expect(fake.drafts.map((d) => d.name)).toEqual(["پیش‌نویس نخست"]);
  expect(fake.comments).toHaveLength(1);
  expect(fake.replies).toHaveLength(1);
  expect(fake.notes).toHaveLength(1);
  expect(fake.alternates).toHaveLength(1);
  expect(fake.seriesCalls).toEqual(["names"]);

  const bookDoc = fake.docs.get(bookDocId)!;
  expect(titlePage(bookDoc).get("title")).toBe("جغرافیای سکوت");
  expect(bookMatter(bookDoc).get("isbn")).toBe("978-600-01-4747-2");

  const wsDoc = fake.docs.get(indexDocId("workspace", "demo-ws-fa"))!;
  const folderEntry = jsonMap(wsDoc, "folders").get(
    localeFolderId("fa", "scripted"),
  );
  expect(folderEntry).toMatchObject({ name: "نمایشی", parentId: null });
  const filmProj = jsonMap(wsDoc, "projects").get(
    localeProjectId("fa", "film-1"),
  );
  expect(filmProj).toMatchObject({
    folderId: localeFolderId("fa", "scripted"),
  });
  expect(readRundown(createDoc()).rows).toEqual([]);
});

test("writerLines keeps English SEED_DOCS working unchanged", async () => {
  const lines = await writerLines(
    seedDoc("small/every-key-but-one/script").docId,
  );
  expect(lines.length).toBeGreaterThan(0);
});

test("localeForDemoEntityId maps every seeded project, doc and folder across ar, fa, fr and es and returns null for English/unknown ids", async () => {
  for (const locale of DEMO_LOCALE_IDS) {
    const bundle = await loadLocaleSeedBundle(locale);
    for (const folder of bundle.folders) {
      expect(localeForDemoEntityId(localeFolderId(locale, folder.slug))).toBe(
        locale,
      );
    }
    for (const project of bundle.projects) {
      expect(localeForDemoEntityId(localeProjectId(locale, project.slug))).toBe(
        locale,
      );
      for (const doc of project.docs) {
        expect(
          localeForDemoEntityId(localeDocId(locale, project.slug, doc.suffix)),
        ).toBe(locale);
      }
      if (project.rundown !== undefined) {
        expect(
          localeForDemoEntityId(
            localeDocId(locale, project.slug, project.rundown.docSuffix),
          ),
        ).toBe(locale);
      }
    }
  }
  expect(
    localeForDemoEntityId(seedDoc("small/every-key-but-one/script").docId),
  ).toBeNull();
  expect(localeForDemoEntityId("doc-205")).toBeNull();
});

test("writerLines and locale registry load only the owning locale bundle and evict rejected promises", async () => {
  const realFa = await loadLocaleSeedBundle("fa");
  const realAr = await loadLocaleSeedBundle("ar");
  const faDocId = localeDocId("fa", "istgah-e-baran", "script");
  const arDocId = localeDocId("ar", "rimal-al-khor", "script");

  const loaded: DemoLocaleId[] = [];
  let failArOnce = true;
  const loader = async (locale: DemoLocaleId): Promise<LocaleSeedBundle> => {
    loaded.push(locale);
    if (locale === "ar" && failArOnce) {
      failArOnce = false;
      throw new Error("transient bundle load failure");
    }
    if (locale === "fa") return realFa;
    if (locale === "ar") return realAr;
    throw new Error(`unexpected eager load of ${locale}`);
  };

  const registry = createLocaleBundleRegistry(loader);

  // Unknown/English doc loads zero locale bundles
  expect(await registry.findLocaleSeedDoc("doc-custom-unknown")).toBeNull();
  expect(loaded).toEqual([]);
  const fallback = await writerLinesFor(
    "doc-custom-unknown",
    registry.loadLocaleSeedBundle,
  );
  expect(fallback.length).toBeGreaterThan(0);
  expect(loaded).toEqual([]);

  // Seeded Persian doc loads ONLY "fa" (never ar/fr/es) and caches subsequent lookups
  const faLines = await writerLinesFor(faDocId, registry.loadLocaleSeedBundle);
  expect(faLines).toBe(realFa.writerLines);
  expect(loaded).toEqual(["fa"]);
  const faMatch = await registry.findLocaleSeedDoc(faDocId);
  expect(faMatch?.locale).toBe("fa");
  expect(loaded).toEqual(["fa"]);

  // Rejected promise is evicted so retry succeeds cleanly
  await expect(registry.findLocaleSeedDoc(arDocId)).rejects.toThrow(
    "transient bundle load failure",
  );
  expect(loaded).toEqual(["fa", "ar"]);
  const arMatch = await registry.findLocaleSeedDoc(arDocId);
  expect(arMatch?.locale).toBe("ar");
  expect(loaded).toEqual(["fa", "ar", "ar"]);
  const arLines = await writerLinesFor(arDocId, registry.loadLocaleSeedBundle);
  expect(arLines).toBe(realAr.writerLines);
  expect(loaded).toEqual(["fa", "ar", "ar"]);
});
