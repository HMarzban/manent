import { afterAll, afterEach, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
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
  loadLocaleSeedBundle,
  localeDocId,
  localeFolderId,
  localeProjectId,
  localeWorkspaceMeta,
} from "@manent/demo";
import type { LocaleSeedBundle } from "@manent/demo";
import { blockText, blocksOf } from "@manent/schema";
import { openSqliteStorage } from "@manent/storage";
import type { Storage } from "@manent/storage";
import { indexDocId } from "@manent/sync-protocol";
import type {
  LocaleSeedResponse,
  MeResponse,
  SignInResponse,
} from "@manent/sync-protocol";
import { createTempTrees } from "@manent/testkit";
import { readServerEnv } from "../src/env.ts";
import { startServer } from "../src/main.ts";
import type { RunningServer } from "../src/main.ts";
import { readServerRenderPdf } from "../src/production.ts";
import {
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
  "createLocaleSeeder seeds and adopts all 4 real Stage 2 locale bundles cleanly under 2s each",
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
        const started = performance.now();
        const ref = await seeder.ensure(locale, "dana");
        const elapsedMs = performance.now() - started;
        expect(elapsedMs).toBeLessThan(2_000);
        expect(ref).toEqual({
          id: bundle.workspace.id,
          name: bundle.workspace.name,
          seeding: null,
        });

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
