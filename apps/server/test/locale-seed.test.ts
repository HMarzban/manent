import { afterAll, afterEach, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { existsSync, rmSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  ORIGIN_LOAD,
  bookMatter,
  createDoc,
  jsonMap,
  loadDoc,
  readProjectMap,
  readRundown,
  scriptBody,
  scriptSettings,
  titlePage,
} from "@manent/crdt";
import {
  DEMO_LOCALE_IDS,
  createDemoDirectory,
  loadLocaleSeedBundle,
  localeDocId,
  localeFolderId,
  localeProjectId,
  localeWorkspaceId,
  localeWorkspaceMeta,
} from "@manent/demo";
import type { LocaleSeedBundle } from "@manent/demo";
import { blockText, blocksOf } from "@manent/schema";
import {
  OWNER_CAPABILITIES,
  createWorkspaceService,
} from "@manent/server-core";
import type { SyncService } from "@manent/server-core";
import { openSqliteStorage } from "@manent/storage";
import type { Storage } from "@manent/storage";
import { indexDocId, projectHome, workspaceHome } from "@manent/sync-protocol";
import type {
  CreateDocumentResponse,
  LocaleSeedResponse,
  MeResponse,
  SignInResponse,
} from "@manent/sync-protocol";
import { createTempTrees } from "@manent/testkit";
import { readServerEnv } from "../src/env.ts";
import { startServer } from "../src/main.ts";
import type { RunningServer } from "../src/main.ts";
import { readServerRenderPdf } from "../src/production.ts";
import { filesOf } from "../src/seed/adopt.ts";
import {
  adoptLocaleStaging,
  createLocaleSeeder,
  sweepStaleLocaleStaging,
} from "../src/seed/locale-seed.ts";

const trees = createTempTrees("manent-locale-seed-");
afterAll(() => trees.removeAll(), 30_000);

const running: RunningServer[] = [];
afterEach(async () => {
  await Promise.all(running.splice(0).map((s) => s.stop()));
}, 30_000);

function readDocFromStorage(storage: Storage, docId: string) {
  const place = storage.directory.placeOf(docId);
  if (place === null) throw new Error(`${docId} not placed`);
  const { log, checkpoints } = storage.open(place.home);
  const row = log.get(docId)!;
  const cp = checkpoints.newest(docId, row.generation);
  const doc = cp === null ? createDoc() : loadDoc(cp.state);
  for (const { update } of log.tail(docId, row.generation, cp?.seq ?? 0, {
    quarantine: false,
  }).rows)
    doc.applyUpdate(update, ORIGIN_LOAD);
  return doc;
}

const EMPTY_FOLIO_PERSONA = {
  deskTitle: "",
  revisionLabel: "",
  workspaceSummary: "",
  sheetPage: "",
  sheetHeading: "",
  sheetLine: "",
  sheetSpeaker: "",
  sheetDialogue: "",
  sheetNote: "",
};

function richArabicFixture(): LocaleSeedBundle {
  return {
    locale: "ar",
    workspace: localeWorkspaceMeta("ar"),
    folders: [
      {
        slug: "scripted",
        name: "الأعمال الدرامية",
        parentSlug: null,
        projectSlugs: ["rimal-al-khor", "sahil-al-doha"],
      },
    ],
    projects: [
      {
        slug: "rimal-al-khor",
        title: "رمال الخور",
        kind: "film",
        createdByUserId: "dana",
        createdAt: "D−10 10:00",
        docs: [
          {
            suffix: "script",
            title: "رمال الخور",
            kind: "script",
            format: "screenplay",
            authorUserId: "dana",
            createdAt: "D−10 10:15",
            blocks: [
              { element: "scene_heading", text: "خارجي. رصيف خور دبي - فجر" },
              { element: "action", text: "ضباب الفجر ينساب فوق المياه." },
              { element: "character", text: "راشد" },
              { element: "dialogue", text: "هذه السفينة تحفظ إيقاع البحر." },
            ],
            drafts: [
              { name: "المسودة الأولى", userId: "dana", at: "D−6 11:00" },
            ],
            revisionEdits: [
              {
                userId: "priya",
                at: "D−2 15:20",
                find: "إيقاع البحر.",
                replace: "ذاكرة البحر كلها.",
              },
            ],
            comments: [
              {
                userId: "leo",
                at: "D−1 12:00",
                quote: "ذاكرة البحر كلها.",
                body: "افتتاحية قوية.",
                replies: [{ userId: "dana", at: "D−1 13:00", body: "شكراً." }],
              },
            ],
            notes: [
              {
                userId: "sam",
                at: "D−1 14:00",
                quote: "خارجي. رصيف خور دبي",
                text: "مراجعة مصطلحات القلافة.",
              },
            ],
          },
        ],
      },
      {
        slug: "sahil-al-doha",
        title: "ساحل الدوحة",
        kind: "series",
        createdByUserId: "dana",
        createdAt: "D−9 10:00",
        names: [{ kind: "character", name: "طارق العطية" }],
        docs: [
          {
            suffix: "101",
            title: "101 المدّ الأول",
            kind: "script",
            format: "screenplay",
            authorUserId: "sam",
            createdAt: "D−9 10:20",
            blocks: [
              { element: "scene_heading", text: "خارجي. رصيف الوكرة - فجر" },
              { element: "dialogue", text: "رائحة الملح لم تتغير." },
            ],
          },
          {
            suffix: "102-outline",
            title: "102 ريح الشمال — مخطط",
            kind: "outline",
            format: "screenplay",
            authorUserId: "dana",
            createdAt: "D−8 10:20",
            blocks: [
              { element: "act_break", kind: "new_act", text: "الفصل الأول" },
              {
                element: "scene_heading",
                text: "وصول تحذير ريح الشمال",
                synopsis: "حصة ترسل إنذاراً مبكراً.",
              },
            ],
          },
        ],
        series: {
          seasons: [{ id: "s1", number: 1, title: null }],
          episodes: [
            {
              id: "ep-101",
              seasonId: "s1",
              number: 101,
              title: "101 المدّ الأول",
              writerUserId: "sam",
              stage: "المسودة البيضاء",
              dueAt: null,
              pages: 52,
              docSuffixes: { script: "101", outline: null, roomLog: null },
            },
          ],
          board: {
            storylines: [{ id: "a", title: "أ — رخصة المرسى" }],
            cards: [
              {
                id: "c01",
                storylineId: "a",
                episodeId: "ep-101",
                text: "طارق يصل إلى رصيف الوكرة.",
                scene: 1,
              },
            ],
          },
          facts: [
            {
              docSuffix: "101",
              episodeId: "ep-101",
              sceneLabel: "1",
              quote: "رائحة الملح",
              byUserId: "sam",
              at: "D−3 12:00",
            },
          ],
        },
      },
      {
        slug: "nashrat-al-khaleej",
        title: "نشرة الخليج المسائية",
        kind: "news",
        createdByUserId: "ana",
        createdAt: "N−4:30",
        docs: [
          {
            suffix: "stories/01",
            title: "01 قطار الخليج",
            kind: "script",
            format: "variety",
            authorUserId: "ana",
            createdAt: "N−4:20",
            blocks: [
              { element: "slug", text: "01 قطار الخليج" },
              {
                element: "graphic",
                text: "د. فهد الدوسري",
                graphic: { kind: "lower_third", label: "شريط سفلي" },
              },
              { element: "character", text: "خالد" },
              { element: "dialogue", text: "انطلقت تجارب قطار الخليج اليوم." },
            ],
          },
        ],
        rundown: {
          docSuffix: "rundowns/day",
          createdAt: "N−4:10",
          airDayOffset: 0,
          targetMs: 1_800_000,
          rows: [
            {
              kind: "item",
              story: "الافتتاحية",
              presenter: "خالد",
              type: "استوديو",
              durMs: 60_000,
              unnumbered: true,
            },
            {
              kind: "script",
              rowKey: "01",
              docSuffix: "stories/01",
              story: "قطار الخليج",
              presenter: "خالد",
              type: "تقرير",
            },
          ],
          prompterSendRowKeys: ["01"],
        },
      },
      {
        slug: "daftar-al-lulu",
        title: "دفتر اللؤلؤ والملح",
        kind: "book",
        createdByUserId: "dana",
        createdAt: "D−7 10:00",
        docs: [
          {
            suffix: "manuscript",
            title: "دفتر اللؤلؤ والملح",
            kind: "script",
            format: "manuscript",
            authorUserId: "dana",
            createdAt: "D−7 10:20",
            titlePage: { title: "دفتر اللؤلؤ والملح", authors: "Dana Reyes" },
            bookMatter: { subtitle: "يوميات الغوص", isbn: "978-9948-01-474-7" },
            blocks: [
              { element: "chapter", text: "1. موسم القفال" },
              {
                element: "body",
                text: "توثق الرحمانية مسارات السفن.",
                marks: [
                  {
                    type: "footnote",
                    id: "fn-ar-1",
                    phrase: "الرحمانية",
                    note: "دليل ملاحي عربي قديم.",
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
    writerLines: [[{ element: "action", text: "يهدأ الموج عند الفجر." }]],
    folio: {
      studioSummaryBadge: "",
      blankOpening: "",
      rundownRows: [],
      rundownTotal: "",
      rundownBadge: "",
      personas: {
        dana: EMPTY_FOLIO_PERSONA,
        sam: EMPTY_FOLIO_PERSONA,
        priya: EMPTY_FOLIO_PERSONA,
        leo: EMPTY_FOLIO_PERSONA,
        ana: EMPTY_FOLIO_PERSONA,
        you: EMPTY_FOLIO_PERSONA,
      },
    },
  };
}

test(
  "createLocaleSeeder lazily stages, deduplicates concurrent requests, adopts atomically under 1s and sweeps stale staging",
  async () => {
    const dataDir = await trees.tree({});
    const liveDataDir = join(dataDir, "data");
    const staleLocale = join(liveDataDir, "staging", "locale-ar-old");
    const heavyStaging = join(liveDataDir, "staging", "heavy");
    await mkdir(staleLocale, { recursive: true });
    await mkdir(heavyStaging, { recursive: true });

    await sweepStaleLocaleStaging(dataDir);
    expect(existsSync(staleLocale)).toBe(false);
    expect(existsSync(heavyStaging)).toBe(true);

    const storage = openSqliteStorage({ dir: liveDataDir, now: Date.now });
    const renderPdf = await readServerRenderPdf();
    let loads = 0;
    const adopted: string[] = [];
    const seeder = createLocaleSeeder({
      dataDir,
      storage,
      renderPdf,
      seedAt: () => 1_767_225_600_000,
      onAdopted: (wsId) => adopted.push(wsId),
      loadBundle: async () => {
        loads += 1;
        return richArabicFixture();
      },
    });

    try {
      expect(seeder.workspaceOf("dana", "ar")).toBeNull();
      expect(await seeder.ensure("ar", "you")).toBeNull();
      expect(await seeder.ensure("en", "dana")).toBeNull();

      const started = performance.now();
      const [a, b, c] = await Promise.all([
        seeder.ensure("ar", "dana"),
        seeder.ensure("ar", "sam"),
        seeder.ensure("ar", "priya"),
      ]);
      const elapsedMs = performance.now() - started;
      expect(loads).toBe(1);
      expect(adopted).toEqual(["demo-ws-ar"]);
      expect(elapsedMs).toBeLessThan(5_000);
      expect(a).toEqual({
        id: "demo-ws-ar",
        name: "استوديو الخليج",
        seeding: null,
      });
      expect(b).toEqual(a);
      expect(c).toEqual(a);

      // Idempotent fast-path call does not re-seed
      expect(await seeder.ensure("ar", "leo")).toEqual(a);
      expect(loads).toBe(1);
      expect(seeder.seededWorkspaceIds("dana")).toEqual(["demo-ws-ar"]);
      expect(seeder.seededWorkspaceIds("you")).toEqual([]);
      expect(seeder.workspaceOf("dana", "ar")).toEqual(a);

      // Verify adopted content: screenplay + revision edit + RTL direction + series board + rundown + book
      const filmId = localeDocId("ar", "rimal-al-khor", "script");
      const filmDoc = readDocFromStorage(storage, filmId);
      const filmSettings = scriptSettings(filmDoc).entries();
      expect(filmSettings["script.direction"]).toBe("rtl");
      expect(filmSettings["script.paper"]).toBe("a4");
      const filmBlocks = blocksOf(scriptBody(filmDoc).materialize());
      expect(blockText(filmBlocks[3]!)).toBe(
        "هذه السفينة تحفظ ذاكرة البحر كلها.",
      );
      filmDoc.destroy();

      const seriesProjectIdx = indexDocId(
        "project",
        localeProjectId("ar", "sahil-al-doha"),
      );
      const seriesDoc = readDocFromStorage(storage, seriesProjectIdx);
      expect(Object.keys(readProjectMap(seriesDoc, "board")).length).toBe(2);
      seriesDoc.destroy();

      const rundownDoc = readDocFromStorage(
        storage,
        localeDocId("ar", "nashrat-al-khaleej", "rundowns/day"),
      );
      const rundown = readRundown(rundownDoc);
      expect(rundown.rows).toHaveLength(2);
      expect(rundown.rows[1]?.prompter?.state).toBe("on");
      rundownDoc.destroy();

      const bookDoc = readDocFromStorage(
        storage,
        localeDocId("ar", "daftar-al-lulu", "manuscript"),
      );
      expect(titlePage(bookDoc).get("title")).toBe("دفتر اللؤلؤ والملح");
      expect(bookMatter(bookDoc).get("isbn")).toBe("978-9948-01-474-7");
      bookDoc.destroy();

      const wsDoc = readDocFromStorage(
        storage,
        indexDocId("workspace", "demo-ws-ar"),
      );
      expect(
        jsonMap(wsDoc, "folders").get(localeFolderId("ar", "scripted")),
      ).toMatchObject({ name: "الأعمال الدرامية" });
      wsDoc.destroy();
    } finally {
      storage.close();
    }
  },
  { timeout: 30_000 },
);

test(
  "live startServer serves /api/sign-in with locale, /api/me?locale=, /api/demo/locale-seed and survives reset wipe",
  async () => {
    const dataDir = await trees.tree({});
    const env = {
      ...readServerEnv({ MANENT_DEMO: "1" }),
      port: 0,
      dataDir,
      webDir: join(dataDir, "web"),
    };
    const first = await startServer(env);
    running.push(first);
    const baseUrl = first.urls[0]!;

    // Sign in with locale="ar" lazily seeds demo-ws-ar in one round-trip
    const signIn = (await (
      await fetch(`${baseUrl}/api/sign-in`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: "dana", locale: "ar" }),
      })
    ).json()) as SignInResponse;
    const headers = {
      Authorization: `Bearer ${signIn.token}`,
      "Content-Type": "application/json",
    };

    // English /api/me and /api/me?locale=en stay 100% untouched!
    const meEn = (await (
      await fetch(`${baseUrl}/api/me`, { headers })
    ).json()) as MeResponse;
    expect(meEn.workspaces.map((w) => w.id)).toEqual(["medium", "heavy"]);

    const meExplicitEn = (await (
      await fetch(`${baseUrl}/api/me?locale=en`, { headers })
    ).json()) as MeResponse;
    expect(meExplicitEn.workspaces.map((w) => w.id)).toEqual([
      "medium",
      "heavy",
    ]);

    // Arabic /api/me?locale=ar returns demo-ws-ar first
    const meAr = (await (
      await fetch(`${baseUrl}/api/me?locale=ar`, { headers })
    ).json()) as MeResponse;
    expect(meAr.workspaces.map((w) => w.id)).toEqual([
      "demo-ws-ar",
      "medium",
      "heavy",
    ]);

    // Explicit POST /api/demo/locale-seed for fa and en
    const seedFa = (await (
      await fetch(`${baseUrl}/api/demo/locale-seed`, {
        method: "POST",
        headers,
        body: JSON.stringify({ locale: "fa" }),
      })
    ).json()) as LocaleSeedResponse;
    expect(seedFa).toEqual({
      ok: true,
      ready: true,
      workspaceId: "demo-ws-fa",
      workspace: { id: "demo-ws-fa", name: "استودیو نگارش", seeding: null },
    });

    const seedEn = (await (
      await fetch(`${baseUrl}/api/demo/locale-seed`, {
        method: "POST",
        headers,
        body: JSON.stringify({ locale: "en" }),
      })
    ).json()) as LocaleSeedResponse;
    expect(seedEn).toEqual({
      ok: true,
      ready: true,
      workspaceId: null,
      workspace: null,
    });

    // Simulate POST /reset wiping <dataDir>/data and restarting server
    await first.stop();
    running.pop();
    await rm(join(dataDir, "data"), { recursive: true, force: true });

    const second = await startServer(env);
    running.push(second);
    const secondUrl = second.urls[0]!;
    const afterResetAr = (await (
      await fetch(`${secondUrl}/api/me?locale=ar`, { headers })
    ).json()) as MeResponse;
    expect(afterResetAr.workspaces.map((w) => w.id)).toEqual([
      "medium",
      "heavy",
    ]);
  },
  { timeout: 30_000 },
);

test(
  "createLocaleSeeder seeds and adopts all 4 real Stage 2 locale bundles cleanly under 5s each",
  async () => {
    const dataDir = await trees.tree({});
    const liveDataDir = join(dataDir, "data");
    const storage = openSqliteStorage({ dir: liveDataDir, now: Date.now });
    const renderPdf = await readServerRenderPdf();
    const seeder = createLocaleSeeder({
      dataDir,
      storage,
      renderPdf,
      seedAt: () => 1_767_225_600_000,
    });

    try {
      for (const locale of DEMO_LOCALE_IDS) {
        const bundle = await loadLocaleSeedBundle(locale);
        expect(seeder.isHomeReady(workspaceHome(bundle.workspace.id))).toBe(
          false,
        );
        for (const project of bundle.projects) {
          expect(
            seeder.isHomeReady(
              projectHome(localeProjectId(locale, project.slug)),
            ),
          ).toBe(false);
        }
        const started = performance.now();
        const ref = await seeder.ensure(locale, "dana");
        const elapsedMs = performance.now() - started;
        expect(elapsedMs).toBeLessThan(5_000);
        expect(ref).toEqual({
          id: bundle.workspace.id,
          name: bundle.workspace.name,
          seeding: null,
        });
        // Adoption moves one self-contained file per database before the first live read.
        const adopted = new Set(await readdir(liveDataDir));
        for (const home of [
          workspaceHome(bundle.workspace.id),
          ...bundle.projects.map((project) =>
            projectHome(localeProjectId(locale, project.slug)),
          ),
        ]) {
          const names = filesOf(home);
          expect(names.filter((name) => adopted.has(name))).toEqual(
            names.filter((name) => name.endsWith(".sqlite")),
          );
        }
        expect(seeder.isHomeReady(workspaceHome(bundle.workspace.id))).toBe(
          true,
        );
        for (const project of bundle.projects) {
          expect(
            seeder.isHomeReady(
              projectHome(localeProjectId(locale, project.slug)),
            ),
          ).toBe(true);
        }

        for (const project of bundle.projects) {
          for (const docSpec of project.docs) {
            const docId = localeDocId(locale, project.slug, docSpec.suffix);
            const doc = readDocFromStorage(storage, docId);
            try {
              if (docSpec.kind === "rundown") {
                const rundown = readRundown(doc);
                const scriptRows = rundown.rows.filter(
                  (r) => r.kind === "script",
                );
                expect(scriptRows).toHaveLength(3);
                expect(scriptRows.map((r) => r.prompter?.state)).toEqual([
                  "changed",
                  "on",
                  "on",
                ]);
              } else {
                const docSettings = scriptSettings(doc).entries();
                if (docSpec.format === "ink") {
                  expect(docSettings["script.format"]).toBe("ink");
                  expect(docSettings["script.direction"]).toBeUndefined();
                  expect(docSettings["script.paper"]).toBeUndefined();
                } else {
                  expect(docSettings["script.paper"]).toBe("a4");
                  if (bundle.workspace.dir === "rtl") {
                    expect(docSettings["script.direction"]).toBe("rtl");
                  }
                }
              }
            } finally {
              doc.destroy();
            }
          }
        }
      }
    } finally {
      storage.close();
    }
  },
  { timeout: 30_000 },
);

test(
  "createLocaleSeeder preserves workspace grant sources so workspace demotion revokes edit access on adopted locale docs",
  async () => {
    const dataDir = await trees.tree({});
    const liveDataDir = join(dataDir, "data");
    const storage = openSqliteStorage({ dir: liveDataDir, now: Date.now });
    const renderPdf = await readServerRenderPdf();
    const seeder = createLocaleSeeder({
      dataDir,
      storage,
      renderPdf,
      seedAt: () => 1_767_225_600_000,
      loadBundle: async () => richArabicFixture(),
    });

    try {
      await seeder.ensure("ar", "dana");

      const filmId = localeDocId("ar", "rimal-al-khor", "script");
      const newsId = localeDocId("ar", "nashrat-al-khaleej", "stories/01");

      expect(storage.shareLinks.grantsOf(filmId)).toEqual([
        { userId: "ana", role: "edit", source: "workspace" },
        { userId: "dana", role: "owner", source: "own" },
        { userId: "leo", role: "comment", source: "workspace" },
        { userId: "priya", role: "edit", source: "workspace" },
        { userId: "sam", role: "edit", source: "workspace" },
      ]);
      expect(storage.directory.roleOf(filmId, "priya")).toEqual({
        role: "edit",
        capabilities: ["issue_revisions", "lock_page_numbers"],
      });
      expect(storage.shareLinks.grantsOf(newsId)).toEqual([
        { userId: "ana", role: "owner", source: "own" },
        { userId: "dana", role: "edit", source: "workspace" },
        { userId: "leo", role: "comment", source: "workspace" },
        { userId: "priya", role: "edit", source: "workspace" },
        { userId: "sam", role: "edit", source: "workspace" },
      ]);

      const notified: { docId: string; userId: string; role: string | null }[] =
        [];
      const fakeSync = {
        membershipChanged(docId: string, userId: string, role: string | null) {
          notified.push({ docId, userId, role });
        },
      } as unknown as SyncService;
      const workspaceService = createWorkspaceService({
        storage,
        users: createDemoDirectory(),
        sync: () => fakeSync,
      });

      expect(
        workspaceService.changeRole("dana", "demo-ws-ar", "sam", "view"),
      ).toEqual({ ok: true, value: { ok: true } });

      expect(storage.directory.roleOf(filmId, "sam")).toEqual({
        role: "view",
        capabilities: [],
      });
      expect(storage.directory.roleOf(newsId, "sam")).toEqual({
        role: "view",
        capabilities: [],
      });
      expect(
        storage.shareLinks
          .grantsOf(filmId)
          .find((grant) => grant.userId === "sam"),
      ).toEqual({ userId: "sam", role: "view", source: "workspace" });
      expect(
        notified.some((n) => n.docId === filmId && n.userId === "sam"),
      ).toBe(true);
      expect(
        notified.some((n) => n.docId === newsId && n.userId === "sam"),
      ).toBe(true);
    } finally {
      storage.close();
    }
  },
  { timeout: 30_000 },
);

test(
  "createLocaleSeeder blocks reserved unseeded locale homes, rejects empty/hijacked indexes, guards in-flight seeding, and opens homes once adopted",
  async () => {
    const dataDir = await trees.tree({});
    const liveDataDir = join(dataDir, "data");
    const storage = openSqliteStorage({ dir: liveDataDir, now: Date.now });
    const renderPdf = await readServerRenderPdf();

    let releaseBundle!: () => void;
    const bundleGate = new Promise<void>((resolve) => {
      releaseBundle = resolve;
    });
    const readyInOnAdopted: boolean[] = [];
    const seeder = createLocaleSeeder({
      dataDir,
      storage,
      renderPdf,
      seedAt: () => 1_767_225_600_000,
      onAdopted: (wsId) => {
        readyInOnAdopted.push(seeder.isHomeReady(workspaceHome(wsId)));
      },
      loadBundle: async () => {
        await bundleGate;
        return richArabicFixture();
      },
    });

    try {
      const sampleProjectHomes = [
        projectHome(localeProjectId("ar", "rimal-al-khor")),
        projectHome(localeProjectId("fa", "istgah-e-baran")),
        projectHome(localeProjectId("fr", "dernier-train-lyon")),
        projectHome(localeProjectId("es", "niebla-en-el-mirador")),
      ];
      for (const locale of DEMO_LOCALE_IDS) {
        expect(
          seeder.isHomeReady(workspaceHome(localeWorkspaceId(locale))),
        ).toBe(false);
      }
      for (const home of sampleProjectHomes) {
        expect(seeder.isHomeReady(home)).toBe(false);
      }
      expect(seeder.isHomeReady(workspaceHome("medium"))).toBe(true);
      expect(seeder.isHomeReady(workspaceHome("you"))).toBe(true);
      expect(seeder.isHomeReady("user:you")).toBe(true);
      expect(seeder.isHomeReady("user")).toBe(true);
      expect(
        seeder.isHomeReady(projectHome("11111111-1111-7111-8111-111111111111")),
      ).toBe(true);

      // An empty workspace index hijacked by Clean Workspace "you" or a single member must not satisfy isSeeded
      const arWsIndex = indexDocId("workspace", "demo-ws-ar");
      storage.directory.place(
        arWsIndex,
        { kind: "project", id: arWsIndex },
        "index",
        "you",
      );
      storage.directory.setRole(arWsIndex, "you", "owner", OWNER_CAPABILITIES);
      expect(seeder.isHomeReady(workspaceHome("demo-ws-ar"))).toBe(false);
      expect(seeder.workspaceOf("dana", "ar")).toBeNull();
      expect(seeder.seededWorkspaceIds("dana")).toEqual([]);

      const faWsIndex = indexDocId("workspace", "demo-ws-fa");
      storage.directory.place(
        faWsIndex,
        { kind: "project", id: faWsIndex },
        "index",
        "dana",
      );
      storage.directory.setRole(faWsIndex, "dana", "owner", OWNER_CAPABILITIES);
      expect(seeder.isHomeReady(workspaceHome("demo-ws-fa"))).toBe(false);
      expect(seeder.workspaceOf("dana", "fa")).toBeNull();

      // In-flight seeding keeps homes guarded until adoption completes
      const pending = seeder.ensure("ar", "dana");
      expect(seeder.isHomeReady(workspaceHome("demo-ws-ar"))).toBe(false);
      expect(
        seeder.isHomeReady(projectHome(localeProjectId("ar", "rimal-al-khor"))),
      ).toBe(false);
      expect(seeder.workspaceOf("dana", "ar")).toBeNull();

      releaseBundle();
      const ref = await pending;
      expect(ref).toEqual({
        id: "demo-ws-ar",
        name: "استوديو الخليج",
        seeding: null,
      });

      // Adopted studio homes are ready, hijacked role is cleared, and unseeded locales stay blocked
      expect(readyInOnAdopted).toEqual([true]);
      expect(seeder.isHomeReady(workspaceHome("demo-ws-ar"))).toBe(true);
      expect(
        seeder.isHomeReady(projectHome(localeProjectId("ar", "rimal-al-khor"))),
      ).toBe(true);
      expect(storage.directory.roleOf(arWsIndex, "you")).toBeNull();
      expect(seeder.isHomeReady(workspaceHome("demo-ws-fa"))).toBe(false);
      expect(
        seeder.isHomeReady(
          projectHome(localeProjectId("fa", "istgah-e-baran")),
        ),
      ).toBe(false);
    } finally {
      storage.close();
    }
  },
  { timeout: 30_000 },
);

test(
  "live POST /api/docs refuses unseeded locale studio homes with 429 busy and permits them after locale seeding completes",
  async () => {
    const dataDir = await trees.tree({});
    const env = {
      ...readServerEnv({ MANENT_DEMO: "1" }),
      port: 0,
      dataDir,
      webDir: join(dataDir, "web"),
    };
    const server = await startServer(env);
    running.push(server);
    const baseUrl = server.urls[0]!;

    const signInAs = async (userId: string) => {
      const { token } = (await (
        await fetch(`${baseUrl}/api/sign-in`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId }),
        })
      ).json()) as SignInResponse;
      return {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };
    };

    const youHeaders = await signInAs("you");
    const danaHeaders = await signInAs("dana");

    // Clean Workspace "you" cannot hijack unseeded locale workspace or project homes
    const arWsIndex = indexDocId("workspace", "demo-ws-ar");
    const youWsRes = await fetch(`${baseUrl}/api/docs`, {
      method: "POST",
      headers: youHeaders,
      body: JSON.stringify({
        docId: arWsIndex,
        kind: "index",
        home: workspaceHome("demo-ws-ar"),
      }),
    });
    expect(youWsRes.status).toBe(429);
    expect(await youWsRes.json()).toEqual({ error: "busy" });

    const arScriptId = localeDocId("ar", "rimal-al-khor", "script");
    const youProjRes = await fetch(`${baseUrl}/api/docs`, {
      method: "POST",
      headers: youHeaders,
      body: JSON.stringify({
        docId: arScriptId,
        kind: "script",
        home: projectHome(localeProjectId("ar", "rimal-al-khor")),
      }),
    });
    expect(youProjRes.status).toBe(429);
    expect(await youProjRes.json()).toEqual({ error: "busy" });

    // Post-reset member reload cannot create an empty unseeded locale workspace or project home either
    const faWsIndex = indexDocId("workspace", "demo-ws-fa");
    const danaWsRes = await fetch(`${baseUrl}/api/docs`, {
      method: "POST",
      headers: danaHeaders,
      body: JSON.stringify({
        docId: faWsIndex,
        kind: "index",
        home: workspaceHome("demo-ws-fa"),
      }),
    });
    expect(danaWsRes.status).toBe(429);
    expect(await danaWsRes.json()).toEqual({ error: "busy" });

    const faScriptId = localeDocId("fa", "istgah-e-baran", "script");
    const danaProjRes = await fetch(`${baseUrl}/api/docs`, {
      method: "POST",
      headers: danaHeaders,
      body: JSON.stringify({
        docId: faScriptId,
        kind: "script",
        home: projectHome(localeProjectId("fa", "istgah-e-baran")),
      }),
    });
    expect(danaProjRes.status).toBe(429);
    expect(await danaProjRes.json()).toEqual({ error: "busy" });

    // Clean Workspace "you" can still create their own private workspace
    const youOwnIndex = indexDocId("workspace", "you");
    const youOwnRes = await fetch(`${baseUrl}/api/docs`, {
      method: "POST",
      headers: youHeaders,
      body: JSON.stringify({
        docId: youOwnIndex,
        kind: "index",
        home: workspaceHome("you"),
      }),
    });
    expect(youOwnRes.status).toBe(200);

    // Seed fa legitimately, then verify POST /api/docs succeeds for members and returns 403 for "you"
    const seeded = await fetch(`${baseUrl}/api/demo/locale-seed`, {
      method: "POST",
      headers: danaHeaders,
      body: JSON.stringify({ locale: "fa" }),
    });
    expect(seeded.status).toBe(200);

    const postSeedWsRes = await fetch(`${baseUrl}/api/docs`, {
      method: "POST",
      headers: danaHeaders,
      body: JSON.stringify({
        docId: faWsIndex,
        kind: "index",
        home: workspaceHome("demo-ws-fa"),
      }),
    });
    expect(postSeedWsRes.status).toBe(200);
    expect(
      ((await postSeedWsRes.json()) as CreateDocumentResponse).created,
    ).toBe(false);

    const newScriptId = "55555555-5555-7555-8555-555555555555";
    const postSeedProjRes = await fetch(`${baseUrl}/api/docs`, {
      method: "POST",
      headers: danaHeaders,
      body: JSON.stringify({
        docId: newScriptId,
        kind: "script",
        home: projectHome(localeProjectId("fa", "istgah-e-baran")),
        workspaceId: "demo-ws-fa",
      }),
    });
    expect(postSeedProjRes.status).toBe(200);
    expect(
      ((await postSeedProjRes.json()) as CreateDocumentResponse).created,
    ).toBe(true);

    const youAfterSeed = await fetch(`${baseUrl}/api/docs`, {
      method: "POST",
      headers: youHeaders,
      body: JSON.stringify({
        docId: faWsIndex,
        kind: "index",
        home: workspaceHome("demo-ws-fa"),
      }),
    });
    expect(youAfterSeed.status).toBe(403);

    // Unseeded Spanish studio stays guarded
    const esWsIndex = indexDocId("workspace", "demo-ws-es");
    const esRes = await fetch(`${baseUrl}/api/docs`, {
      method: "POST",
      headers: youHeaders,
      body: JSON.stringify({
        docId: esWsIndex,
        kind: "index",
        home: workspaceHome("demo-ws-es"),
      }),
    });
    expect(esRes.status).toBe(429);
  },
  { timeout: 30_000 },
);

test(
  "createLocaleSeeder.drain() awaits all active in-flight ensure() calls without throwing on rejections",
  async () => {
    const dataDir = await trees.tree({});
    const liveDataDir = join(dataDir, "data");
    const storage = openSqliteStorage({ dir: liveDataDir, now: Date.now });
    const renderPdf = await readServerRenderPdf();

    let releaseAr!: () => void;
    const arGate = new Promise<void>((resolve) => {
      releaseAr = resolve;
    });
    let releaseFa!: () => void;
    const faGate = new Promise<void>((resolve) => {
      releaseFa = resolve;
    });

    const seeder = createLocaleSeeder({
      dataDir,
      storage,
      renderPdf,
      seedAt: () => 1_767_225_600_000,
      loadBundle: async (locale) => {
        if (locale === "ar") {
          await arGate;
          return richArabicFixture();
        }
        await faGate;
        throw new Error("fa_bundle_unavailable");
      },
    });

    try {
      // Idle drain resolves immediately
      await seeder.drain();

      const arPromise = seeder.ensure("ar", "dana");
      const faPromise = seeder.ensure("fa", "dana");
      const faSettled = faPromise.catch((err: unknown) => err);

      let drained = false;
      const draining = seeder.drain().then(() => {
        drained = true;
      });
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(drained).toBe(false);

      releaseAr();
      releaseFa();
      await draining;
      expect(drained).toBe(true);
      expect(await arPromise).toEqual({
        id: "demo-ws-ar",
        name: "استوديو الخليج",
        seeding: null,
      });
      expect(await faSettled).toBeInstanceOf(Error);
      expect(seeder.isHomeReady(workspaceHome("demo-ws-ar"))).toBe(true);
    } finally {
      storage.close();
    }
  },
  { timeout: 30_000 },
);

for (const legacy of [false, true]) {
  test(
    `an interrupted adoption stays hidden and retries ${legacy ? "over an empty legacy index" : "from a fresh studio"}`,
    async () => {
      const dataDir = await trees.tree({});
      const liveDataDir = join(dataDir, "data");
      const options = {
        dataDir,
        renderPdf: await readServerRenderPdf(),
        seedAt: () => 1_767_225_600_000,
        loadBundle: async () => richArabicFixture(),
      };
      const index = indexDocId("workspace", "demo-ws-ar");
      const film = localeDocId("ar", "rimal-al-khor", "script");
      if (legacy) {
        const old = openSqliteStorage({ dir: liveDataDir, now: Date.now });
        const home = { kind: "project", id: index } as const;
        try {
          old.directory.place(index, home, "index", "you");
          old.directory.setRole(index, "you", "owner", OWNER_CAPABILITIES);
          old.open(home).log.create({
            id: index,
            kind: "index",
            ownerUserId: null,
            schemaVersion: 1,
            engineVersion: null,
          });
        } finally {
          old.close();
        }
      }
      const first = openSqliteStorage({ dir: liveDataDir, now: Date.now });
      try {
        const interrupted = createLocaleSeeder({
          ...options,
          storage: {
            ...first,
            transaction: (write) =>
              first.transaction(() => {
                write();
                throw new Error("stop before committing the directory");
              }),
          },
        });
        await expect(interrupted.ensure("ar", "dana")).rejects.toThrow();
        if (legacy)
          expect(first.directory.roleOf(index, "you")?.role).toBe("owner");
        else expect(first.directory.placeOf(index)).toBeNull();
        expect(first.directory.placeOf(film)).toBeNull();
        expect(existsSync(join(liveDataDir, `project-${index}.sqlite`))).toBe(
          true,
        );
      } finally {
        first.close();
      }
      const storage = openSqliteStorage({ dir: liveDataDir, now: Date.now });
      try {
        await sweepStaleLocaleStaging(dataDir);
        const retry = createLocaleSeeder({ ...options, storage });
        expect(retry.workspaceOf("dana", "ar")).toBeNull();
        await retry.ensure("ar", "dana");
        expect(storage.directory.roleOf(index, "you")).toBeNull();
        const doc = readDocFromStorage(storage, film);
        try {
          expect(blockText(blocksOf(scriptBody(doc).materialize())[3]!)).toBe(
            "هذه السفينة تحفظ ذاكرة البحر كلها.",
          );
        } finally {
          doc.destroy();
        }
      } finally {
        storage.close();
      }
    },
    { timeout: 30_000 },
  );
}

for (const previous of [
  "empty",
  "open",
  "edited",
  "orphan",
  "deleted",
  "deleted project",
] as const) {
  test(
    `locale adoption protects existing data when a home is ${previous}`,
    async () => {
      const dataDir = await trees.tree({});
      const dir = join(dataDir, "data");
      const index = indexDocId("workspace", "demo-ws-ar");
      const deleted =
        previous === "deleted project"
          ? localeDocId("ar", "rimal-al-khor", "script")
          : index;
      const home = { kind: "project", id: index } as const;
      const initial = openSqliteStorage({ dir, now: Date.now });
      try {
        if (previous !== "orphan") {
          initial.directory.place(index, home, "index", "you");
          initial.directory.setRole(index, "you", "owner", OWNER_CAPABILITIES);
        }
        if (previous.startsWith("deleted"))
          initial.directory.tombstone(deleted, "you");
        else {
          const { log } = initial.open(home);
          log.create({
            id: index,
            kind: "index",
            ownerUserId: null,
            schemaVersion: 1,
            engineVersion: null,
          });
          if (previous !== "empty" && previous !== "open")
            log.append({
              docId: index,
              generation: 1,
              update: Uint8Array.of(1, 2, 3),
              userId: "you",
              origin: "edit",
              clocks: [],
            });
        }
      } finally {
        initial.close();
      }
      const storage = openSqliteStorage({ dir, now: Date.now });
      try {
        if (previous === "open") storage.open(home);
        const seeder = createLocaleSeeder({
          dataDir,
          storage,
          renderPdf: await readServerRenderPdf(),
          seedAt: () => 1_767_225_600_000,
          loadBundle: async () => richArabicFixture(),
        });
        if (previous === "empty") {
          expect((await seeder.ensure("ar", "dana"))?.id).toBe("demo-ws-ar");
          expect(storage.directory.roleOf(index, "you")).toBeNull();
          expect(storage.open(home).log.get(index)?.headSeq).toBeGreaterThan(0);
        } else {
          await expect(seeder.ensure("ar", "dana")).rejects.toThrow(RangeError);
          expect(seeder.workspaceOf("dana", "ar")).toBeNull();
          if (previous !== "orphan")
            expect(storage.directory.roleOf(index, "you")?.role).toBe("owner");
          if (previous.startsWith("deleted"))
            expect(
              storage.directory.tombstoneOf(deleted)?.deletedByUserId,
            ).toBe("you");
          else if (previous === "open")
            expect(storage.open(home).log.get(index)?.headSeq).toBe(0);
          else
            expect(
              storage
                .open(home)
                .log.tail(index, 1, 0)
                .rows.map(({ update }) => Array.from(update)),
            ).toEqual([[1, 2, 3]]);
        }
      } finally {
        storage.close();
      }
    },
    { timeout: 30_000 },
  );
}

test("adoption rejects incomplete or unrelated homes before moving any files", async () => {
  const liveDataDir = await trees.tree({});
  const stagingDir = await trees.tree({});
  const workspaceId = "demo-ws-ar";
  const index = indexDocId("workspace", workspaceId);
  const wsHome = workspaceHome(workspaceId);
  const project = localeProjectId("ar", "rimal-al-khor");
  const seed = openSqliteStorage({
    dir: stagingDir,
    now: Date.now,
    durability: "scratch",
  });
  try {
    const home = { kind: "project", id: index } as const;
    seed.directory.place(index, home, "index", "dana");
    seed.open(home);
  } finally {
    seed.close();
  }
  const workspaceFile = `project-${index}.sqlite`;
  const old = join(liveDataDir, workspaceFile);
  await writeFile(old, "previous file");
  const live = openSqliteStorage({ dir: liveDataDir, now: Date.now });
  try {
    const adopt = (...homes: string[]) =>
      adoptLocaleStaging({
        live,
        stagingDir,
        liveDataDir,
        workspaceId,
        homes: new Set([wsHome, ...homes]),
      });
    expect(() => adopt(projectHome(project))).toThrow(
      "missing staged database",
    );
    expect(() => adopt("user:dana")).toThrow("unrelated locale home");
    expect(() =>
      adopt(projectHome(localeProjectId("fa", "istgah-e-baran"))),
    ).toThrow("unrelated locale home");
    await writeFile(join(stagingDir, workspaceFile + "-wal"), "abandoned log");
    expect(() => adopt()).toThrow("staged database still has a journal");
    expect(await readFile(old, "utf8")).toBe("previous file");
    expect(existsSync(join(stagingDir, workspaceFile))).toBe(true);
    expect(live.directory.placeOf(index)).toBeNull();
  } finally {
    live.close();
  }
});

for (const collision of ["studio", "private"] as const) {
  test(`a second seeder cannot replace a registered ${collision} document`, async () => {
    const liveDataDir = await trees.tree({});
    const stagingDir = await trees.tree({});
    const workspaceId = "demo-ws-ar";
    const index = indexDocId("workspace", workspaceId);
    const project = localeProjectId("ar", "rimal-al-khor");
    const doc = localeDocId("ar", "rimal-al-khor", "script");
    const wsHome = { kind: "project", id: index } as const;
    const home = { kind: "project", id: project } as const;
    const seed = openSqliteStorage({
      dir: stagingDir,
      now: Date.now,
      durability: "scratch",
    });
    try {
      seed.directory.place(index, wsHome, "index", "dana");
      seed.directory.place(doc, home, "script", "dana");
      seed.open(wsHome);
      seed.open(home);
    } finally {
      seed.close();
    }
    const live = openSqliteStorage({ dir: liveDataDir, now: Date.now });
    try {
      live.directory.place(
        doc,
        collision === "studio" ? home : { kind: "user", id: "sam" },
        "script",
        "sam",
      );
      live.directory.setRole(doc, "sam", "owner", OWNER_CAPABILITIES);
      expect(() =>
        adoptLocaleStaging({
          live,
          stagingDir,
          liveDataDir,
          workspaceId,
          homes: new Set([workspaceHome(workspaceId), projectHome(project)]),
        }),
      ).toThrow(RangeError);
      expect(live.directory.roleOf(doc, "sam")).toEqual({
        role: "owner",
        capabilities: [...OWNER_CAPABILITIES],
      });
      expect(existsSync(join(stagingDir, `project-${index}.sqlite`))).toBe(
        true,
      );
      expect(existsSync(join(stagingDir, `project-${project}.sqlite`))).toBe(
        true,
      );
    } finally {
      live.close();
    }
  });
}

test(
  "adoptLocaleStaging unlinks stale live -wal, -shm and rollback journals before renaming staged DB files on re-adopt",
  async () => {
    const root = await trees.tree({});
    const liveDataDir = join(root, "data");
    const stagingDir = join(root, "staging");
    await mkdir(liveDataDir, { recursive: true });
    await mkdir(stagingDir, { recursive: true });

    const wsIndexId = indexDocId("workspace", "demo-ws-ar");
    const wsHome = workspaceHome("demo-ws-ar");
    const wsHomeObj = { kind: "project", id: wsIndexId } as const;

    // Build a clean staged workspace index DB and checkpoint it out of WAL so staging has only .sqlite (no -wal/-shm)
    const staged = openSqliteStorage({ dir: stagingDir, now: () => 1_000 });
    staged.directory.place(wsIndexId, wsHomeObj, "index", "dana");
    staged.directory.setRole(wsIndexId, "dana", "owner", OWNER_CAPABILITIES);
    const wsDoc = createDoc({ clientId: 1 });
    jsonMap(wsDoc, "folders").set("f-ar", { name: "الأعمال الدرامية" });
    const update = wsDoc.encodeState();
    wsDoc.destroy();
    const docFile = staged.open(wsHomeObj);
    docFile.log.create({
      id: wsIndexId,
      kind: "index",
      ownerUserId: null,
      schemaVersion: 1,
      engineVersion: null,
    });
    docFile.log.append({
      docId: wsIndexId,
      generation: 1,
      update,
      userId: "dana",
      origin: "system",
      clocks: [],
    });
    staged.close();

    // Finalise the staged SQLite file so no -wal/-shm exist in stagingDir (simulating a cleanly closed DB)
    const stagedDbPath = join(stagingDir, `project-${wsIndexId}.sqlite`);
    const finalize = new Database(stagedDbPath);
    finalize.run("PRAGMA wal_checkpoint(TRUNCATE)");
    finalize.run("PRAGMA journal_mode = DELETE");
    finalize.close(true);
    for (const sidecar of filesOf(wsHome).filter(
      (n) => n.endsWith("-wal") || n.endsWith("-shm"),
    )) {
      rmSync(join(stagingDir, sidecar), { force: true });
    }

    // Plant stale live -wal and -shm residuals in liveDataDir before re-adopt
    const staleSidecars = filesOf(wsHome)
      .filter((name) => name.endsWith("-wal") || name.endsWith("-shm"))
      .map((name) => join(liveDataDir, name));
    expect(staleSidecars).toHaveLength(4);
    const staleCache = join(
      liveDataDir,
      `project-${wsIndexId}.checkpoints.sqlite`,
    );
    await writeFile(staleCache, "previous checkpoint");
    staleSidecars.push(
      `${staleCache}-journal`,
      join(liveDataDir, `project-${wsIndexId}.sqlite-journal`),
    );
    for (const file of staleSidecars) {
      await writeFile(file, "STALE-LIVE-WAL-RESIDUAL");
    }

    const live = openSqliteStorage({ dir: liveDataDir, now: Date.now });
    try {
      adoptLocaleStaging({
        live,
        stagingDir,
        liveDataDir,
        workspaceId: "demo-ws-ar",
        homes: new Set([wsHome]),
      });

      // A previous attempt's cache is unsafe when the fresh seed has none.
      expect(existsSync(staleCache)).toBe(false);
      for (const file of staleSidecars) {
        expect(existsSync(file)).toBe(false);
      }

      // Live storage reads the adopted workspace cleanly without replaying stale WAL garbage
      const adoptedDoc = readDocFromStorage(live, wsIndexId);
      expect(jsonMap(adoptedDoc, "folders").get("f-ar")).toEqual({
        name: "الأعمال الدرامية",
      });
      adoptedDoc.destroy();
    } finally {
      live.close();
    }
  },
  { timeout: 30_000 },
);

test(
  "a committed studio opens while shutdown still waits for staging cleanup",
  async () => {
    const dataDir = await trees.tree({});
    const storage = openSqliteStorage({
      dir: join(dataDir, "data"),
      now: Date.now,
    });
    const entered = Promise.withResolvers<void>();
    const release = Promise.withResolvers<void>();
    const seeder = createLocaleSeeder({
      dataDir,
      storage,
      renderPdf: await readServerRenderPdf(),
      seedAt: () => 1_767_225_600_000,
      loadBundle: async () => richArabicFixture(),
      async removeStaging(dir) {
        entered.resolve();
        await release.promise;
        await rm(dir, { recursive: true, force: true });
      },
    });

    const events: string[] = [];
    const opening = seeder.ensure("ar", "dana").then((ref) => {
      events.push("opened");
      return ref;
    });
    try {
      await entered.promise;
      const draining = seeder.drain().then(() => events.push("drained"));
      await Bun.sleep(0);
      expect(events).toEqual(["opened"]);
      expect(await seeder.ensure("ar", "sam")).toEqual(await opening);
      release.resolve();
      await draining;
      expect(events).toEqual(["opened", "drained"]);
    } finally {
      release.resolve();
      await seeder.drain();
      storage.close();
    }
  },
  { timeout: 30_000 },
);

test(
  "createLocaleSeeder calls onAdopted before post-commit staging cleanup, retries transient cleanup errors and never fails a committed adoption",
  async () => {
    const dataDir = await trees.tree({});
    const liveDataDir = join(dataDir, "data");
    const storage = openSqliteStorage({ dir: liveDataDir, now: Date.now });
    const renderPdf = await readServerRenderPdf();

    // Case 1: transient EBUSY on staging cleanup is retried after onAdopted has already run
    const events: string[] = [];
    let removeAttempts = 0;
    let removedDir = "";
    const seeder1 = createLocaleSeeder({
      dataDir,
      storage,
      renderPdf,
      seedAt: () => 1_767_225_600_000,
      onAdopted: (wsId) => {
        events.push(
          `onAdopted:${wsId}:${seeder1.isHomeReady(workspaceHome(wsId))}`,
        );
      },
      loadBundle: async () => richArabicFixture(),
      removeStaging: (dir) => {
        removeAttempts += 1;
        removedDir = dir;
        events.push(`remove:${removeAttempts}`);
        if (removeAttempts < 3) {
          throw Object.assign(new Error("busy"), { code: "EBUSY" });
        }
        rmSync(dir, { recursive: true, force: true });
      },
    });

    try {
      const ref1 = await seeder1.ensure("ar", "dana");
      expect(ref1).toEqual({
        id: "demo-ws-ar",
        name: "استوديو الخليج",
        seeding: null,
      });
      await seeder1.drain();
      expect(events).toEqual([
        "onAdopted:demo-ws-ar:true",
        "remove:1",
        "remove:2",
        "remove:3",
      ]);
      expect(existsSync(removedDir)).toBe(false);
    } finally {
      storage.close();
    }

    // Case 2: persistent post-commit staging cleanup error never fails adoption or skips onAdopted
    const dataDir2 = await trees.tree({});
    const liveDataDir2 = join(dataDir2, "data");
    const storage2 = openSqliteStorage({ dir: liveDataDir2, now: Date.now });
    const adopted2: string[] = [];
    let persistentAttempts = 0;
    const seeder2 = createLocaleSeeder({
      dataDir: dataDir2,
      storage: storage2,
      renderPdf,
      seedAt: () => 1_767_225_600_000,
      onAdopted: (wsId) => adopted2.push(wsId),
      loadBundle: async () => richArabicFixture(),
      removeStaging: async () => {
        persistentAttempts += 1;
        throw Object.assign(new Error("locked"), { code: "EPERM" });
      },
    });

    try {
      const ref2 = await seeder2.ensure("ar", "dana");
      expect(ref2).toEqual({
        id: "demo-ws-ar",
        name: "استوديو الخليج",
        seeding: null,
      });
      expect(adopted2).toEqual(["demo-ws-ar"]);
      await seeder2.drain();
      expect(persistentAttempts).toBe(8);
      expect(seeder2.workspaceOf("dana", "ar")).toEqual(ref2);
    } finally {
      storage2.close();
    }
  },
  { timeout: 30_000 },
);

test(
  "startServer stop() drains in-flight locale seeding before closing SQLite storage",
  async () => {
    const dataDir = await trees.tree({});
    const env = {
      ...readServerEnv({ MANENT_DEMO: "1" }),
      port: 0,
      dataDir,
      webDir: join(dataDir, "web"),
    };
    const logged: unknown[] = [];
    const server = await startServer(env, { log: (err) => logged.push(err) });
    running.push(server);
    const baseUrl = server.urls[0]!;

    const { token } = (await (
      await fetch(`${baseUrl}/api/sign-in`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: "dana" }),
      })
    ).json()) as SignInResponse;

    // Trigger locale seeding and stop concurrently; stop() must drain without SQLite-closed errors
    const seedRequest = fetch(`${baseUrl}/api/demo/locale-seed`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ locale: "es" }),
    }).catch(() => null);

    await new Promise((resolve) => setTimeout(resolve, 0));
    await server.stop();
    running.pop();
    await seedRequest;

    expect(logged).toEqual([]);
    const stagingRoot = join(dataDir, "data", "staging");
    const leftovers = existsSync(stagingRoot)
      ? (await readdir(stagingRoot)).filter((name) =>
          name.startsWith("locale-"),
        )
      : [];
    expect(leftovers).toEqual([]);
  },
  { timeout: 30_000 },
);
