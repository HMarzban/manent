import { expect, test } from "bun:test";
import { join } from "node:path";
import { COMMANDS } from "@manent/commands";
import { initialsOf as crdtInitialsOf } from "@manent/crdt-binding";
import {
  CORE_PALETTE_IDS,
  DESKTOP_WORDS_BY_LOCALE,
  LOCALE_IDS,
  initialsOf,
  loadCoreLocale,
  normalizeArabicSearch,
  resolveSettingChoiceLabel,
  selectPlural,
} from "@manent/i18n";
import { POINTERS, SETTINGS } from "@manent/settings";
import { openSqliteSearchIndex } from "@manent/storage";
import { normalizeArabicSearch as syncNormalizeArabicSearch } from "@manent/sync-protocol";
import type { FullUiLocaleCatalog } from "@manent/ui";
import { loadUiLocale } from "@manent/ui";
import {
  checkLabeledBannedWords,
  findBannedWords,
} from "../i18n-banned-words.ts";
import type { LabeledText } from "../i18n-banned-words.ts";

const repoRoot = join(import.meta.dir, "..", "..");
const fmtInt = (n: number): string => String(n);

function extractArabicNormTable(src: string): string {
  const start = src.indexOf("const ARABIC_NORM_TRIGGER");
  const end = src.indexOf("});", start);
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return src
    .slice(start, end + 3)
    .replace(/\s+/g, " ")
    .trim();
}

function extractArabicNormFn(src: string): string {
  const start = src.indexOf("export function normalizeArabicSearch");
  const end = src.indexOf("\n}", start);
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return src
    .slice(start, end + 2)
    .replace(/\s+/g, " ")
    .trim();
}

function collectStaticLabels(value: unknown, prefix: string): LabeledText[] {
  if (typeof value === "string") return [{ path: prefix, text: value }];
  if (Array.isArray(value)) {
    return value.flatMap((item, i) =>
      collectStaticLabels(item, `${prefix}[${i}]`),
    );
  }
  if (value !== null && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) =>
      collectStaticLabels(v, `${prefix}.${k}`),
    );
  }
  return [];
}

/** Sample rendered outputs from key UI functions across plural boundaries & branches for ADR 0032 scanning. */
function sampleArabicUiFunctions(ar: FullUiLocaleCatalog): LabeledText[] {
  const counts = [0, 1, 2, 3, 10, 11, 99, 100, 102];
  const out: LabeledText[] = [];
  const push = (path: string, text: string | null): void => {
    if (text !== null) out.push({ path, text });
  };

  for (const n of counts) {
    push(`preferences.resultsCount(${n})`, ar.preferences.resultsCount(n));
    push(
      `preferences.backupBrowserDone(${n})`,
      ar.preferences.backupBrowserDone(n),
    );
    push(
      `preferences.scriptsStored(${n})`,
      ar.preferences.scriptsStored(n, "2 MB"),
    );
    push(
      `account.signOutWaitingTitle(${n})`,
      ar.account.signOutWaitingTitle(n),
    );
    push(`account.signOutWaitingBody(${n})`, ar.account.signOutWaitingBody(n));
    push(`account.exportingFiles(${n})`, ar.account.exportingFiles(n));
    push(`editor.send.exportTitle(${n})`, ar.editor.send.exportTitle(n));
    push(`editor.send.printTitle(${n})`, ar.editor.send.printTitle(n));
    push(`writing.handInLine(${n})`, ar.writing.handInLine(n));
    push(`writing.handInTitle(${n})`, ar.writing.handInTitle(n));
    push(`writing.handedIn(${n})`, ar.writing.handedIn(n, n));
    push(
      `writingTools.sprintOver(${n})`,
      ar.writingTools.sprintOver(n, "15 دقيقة"),
    );
    push(`comments.earlierReplies(${n})`, ar.comments.earlierReplies(n));
    push(`comments.gutterLabel(${n})`, ar.comments.gutterLabel(n, n));
    push(
      `production.changeLayoutBody(${n})`,
      ar.production.changeLayoutBody(n, n, "Blue"),
    );
    push(`production.issued(${n})`, ar.production.issued("Pink", n));
    push(`rundown.deletedRows(${n})`, ar.rundown.deletedRows(n));
    push(`rundown.pastedRows(${n})`, ar.rundown.pastedRows(n, n));
    push(`prompter.waitingChanges(${n})`, ar.prompter.waitingChanges(n));
    push(
      `prompterFiles.replacedMessage(${n})`,
      ar.prompterFiles.replacedMessage(n, "Windows-1256"),
    );
    push(`ink.problemsCount(${n})`, ar.ink.problemsCount(n));
    push(`demo.writersTyping(${n})`, ar.demo.writersTyping(n));
    push(
      `showcase.feedback.writersJoined(${n})`,
      ar.showcase.feedback.writersJoined(n),
    );
    push(`series.episodeCount(${n})`, ar.series.episodeCount(n));
    push(`board.statusSummary(${n})`, ar.board.statusSummary(n, n, n, n));
  }

  push("import.summary", ar.import.summary("الحلقة 1", 12, 4, 2));
  push("import.marks", ar.import.marks(["Blue", "Pink"]));
  push("import.fdrNotReadable", ar.import.fdrNotReadable("draft.fdr"));
  push("review.bothChanged", ar.review.bothChanged("مشهد 4", "سارة"));
  push(
    "review.severalChanged",
    ar.review.severalChanged("مشهد 4", ["سارة", "فهد"]),
  );
  push(
    "drafts.sentHistoryRow",
    ar.drafts.sentHistoryRow({
      groups: [{ name: "الغرفة", count: 3 }],
      recipientCount: 5,
      openedCount: 2,
      totalOpens: 4,
      hasLink: true,
    }),
  );
  push(
    "reader.pagesChanged",
    ar.reader.pagesChangedSinceLastRead(["4", "12A"]),
  );
  push(
    "layoutSettings.engineAvailable",
    ar.layoutSettings.engineAvailable(3, 12, 14),
  );
  push("history.refused", ar.history.refused("«المسودة الأولى»"));
  push("tour.setupSeeding", ar.tour.setupSeeding("الأستوديو", 2, 5));
  return out;
}

test("ADR 0032 proclitic-aware denylist catches adversarial banned inputs and passes valid decoys", () => {
  // Arabic true positives (diacritics, proclitics, plurals, two-word rebuild)
  const arPositives = [
    "خَطَأ غير متوقع",
    "حدث خطا في الحفظ",
    "توجد أخطاء إملائية",
    "بالأخطاء الشائعة",
    "عطل في الخادم",
    "والعطل مستمر",
    "فشل الحفظ",
    "وفشل الاتصال",
    "فَشِلت العملية",
    "أخفق التصدير",
    "تعارض في التعديلات",
    "بالتعارض مع النسخة",
    "تصادم في النسخ",
    "تضارب البيانات",
    "توليد المشاهد تلقائياً",
    "إعادة بناء الفهرس",
    "اعاده بناء التخطيط",
  ];
  for (const sample of arPositives) {
    expect(
      findBannedWords("ar", sample).length,
      `Expected banned-word hit for AR sample: ${sample}`,
    ).toBeGreaterThan(0);
  }

  // Arabic decoys that MUST NOT trigger false positives
  const arDecoys = [
    "تسجيل صوتي",
    "تسجيل الدخول",
    "تأجيل موعد البث",
    "تعطيل الخيار",
    "معطّل حالياً",
    "لا يولّد مشاهد أو سطوراً",
    "أغلاط إملائية",
    "مشكلة في السطر 4",
    "تداخل في التعديلات للمراجعة",
    "تغيّر السطر",
    "إعادة التحميل للتحديث",
  ];
  for (const sample of arDecoys) {
    expect(
      findBannedWords("ar", sample),
      `Unexpected false positive on AR decoy: ${sample}`,
    ).toEqual([]);
  }

  // French & Spanish true positives + decoys
  for (const [locale, text] of [
    ["fr", "Erreur de connexion"],
    ["fr", "L'export a échoué"],
    ["fr", "Conflit détecté"],
    ["fr", "Génération automatique"],
    ["fr", "Reconstruire l'index"],
    ["es", "Error de red"],
    ["es", "La sincronización falló"],
    ["es", "Conflicto en la escena"],
    ["es", "Generación de guion"],
    ["es", "Reconstruir páginas"],
    ["en", "Sync failed with conflict error"],
  ] as const) {
    expect(
      findBannedWords(locale, text).length,
      `Expected hit for ${locale}: ${text}`,
    ).toBeGreaterThan(0);
  }

  for (const [locale, text] of [
    ["fr", "Terreur nocturne — ne génère aucune scène"],
    ["es", "Terror en el puerto — no genera escenas"],
    ["en", "Saved locally; waiting to sync"],
  ] as const) {
    expect(
      findBannedWords(locale, text),
      `Unexpected false positive for ${locale}: ${text}`,
    ).toEqual([]);
  }
});

test("ar CoreLocaleOverlay covers 100% of settings, choices, pointers and manual commands", async () => {
  const overlay = await loadCoreLocale("ar");

  // 100% of SETTINGS + every choice value
  for (const def of SETTINGS.all) {
    const tr = overlay.settings[def.key];
    expect(tr, `Missing ar translation for setting ${def.key}`).toBeDefined();
    expect(tr!.label?.trim().length ?? 0).toBeGreaterThan(0);
    if (def.type.kind === "choice" && def.type.choices !== null) {
      for (const choice of def.type.choices) {
        const key = String(choice.value);
        const resolved = resolveSettingChoiceLabel(
          overlay,
          def.key,
          key,
          choice.label,
        );
        expect(
          resolved.trim().length,
          `Empty ar choice "${key}" for setting ${def.key}`,
        ).toBeGreaterThan(0);
        if (
          def.key !== "appearance.palette" &&
          !def.key.startsWith("appearance.formatPalette.")
        ) {
          expect(
            tr!.choices?.[key],
            `Missing ar choice "${key}" for setting ${def.key}`,
          ).toBeDefined();
        }
      }
    }
  }

  // 100% of POINTERS
  for (const pointer of POINTERS) {
    const tr = overlay.pointers[pointer.label];
    expect(
      tr,
      `Missing ar translation for pointer ${pointer.label}`,
    ).toBeDefined();
    expect(tr!.label?.trim().length ?? 0).toBeGreaterThan(0);
  }

  // 100% of manual COMMANDS (setting.* commands derive labels dynamically from overlay.settings + setting._turnOn/_turnOff)
  const manualCommands = COMMANDS.filter(
    (cmd) => !cmd.id.startsWith("setting."),
  );
  expect(manualCommands.length).toBeGreaterThan(200);
  for (const cmd of manualCommands) {
    const tr = overlay.commands[cmd.id];
    expect(tr, `Missing ar translation for command ${cmd.id}`).toBeDefined();
    expect(tr!.label?.trim().length ?? 0).toBeGreaterThan(0);
  }
  expect(overlay.commands["setting._turnOn"]?.label).toBe("تفعيل");
  expect(overlay.commands["setting._turnOff"]?.label).toBe("إيقاف");

  // 100% of palettes
  expect(Object.keys(overlay.palettes).toSorted()).toEqual(
    CORE_PALETTE_IDS.toSorted(),
  );
});

test("zero ADR 0032 banned-word hits across all ar catalogs, 24 themes and desktop menus", async () => {
  const coreAr = await loadCoreLocale("ar");
  const uiAr = (await loadUiLocale("ar")) as FullUiLocaleCatalog;

  const coreHits = checkLabeledBannedWords(
    "ar",
    collectStaticLabels(coreAr, "core.ar"),
  );
  expect(coreHits).toEqual([]);

  const uiStaticHits = checkLabeledBannedWords(
    "ar",
    collectStaticLabels(uiAr, "ui.ar"),
  );
  expect(uiStaticHits).toEqual([]);

  const uiFnHits = checkLabeledBannedWords("ar", sampleArabicUiFunctions(uiAr));
  expect(uiFnHits).toEqual([]);

  for (const locale of LOCALE_IDS) {
    const desktopHits = checkLabeledBannedWords(
      locale,
      collectStaticLabels(DESKTOP_WORDS_BY_LOCALE[locale], `desktop.${locale}`),
    );
    expect(desktopHits).toEqual([]);
  }
});

test("normalizeArabicSearch 3-way parity across i18n, sync-protocol and storage", async () => {
  const samples = [
    "أَخْبارُ المساءِ — گتاب کريم ة ى ٱ ؤ ئ ۀ ە",
    "إِعَادَةُ بِنَاءِ الْمَشْهَدِ — كـــتـــاب",
    "خَطَأٌ وَفَشَلٌ",
    "plain ascii 123",
    "Élodie Café — القاهرة",
    "",
  ];
  for (const sample of samples) {
    expect(normalizeArabicSearch(sample)).toBe(
      syncNormalizeArabicSearch(sample),
    );
  }

  // Source-level parity with packages/storage/src/search/normalize.ts (without deep-importing)
  const i18nSrc = await Bun.file(
    join(repoRoot, "packages/i18n/src/normalize.ts"),
  ).text();
  const storageSrc = await Bun.file(
    join(repoRoot, "packages/storage/src/search/normalize.ts"),
  ).text();
  expect(extractArabicNormTable(storageSrc)).toBe(
    extractArabicNormTable(i18nSrc),
  );
  expect(extractArabicNormFn(storageSrc)).toBe(extractArabicNormFn(i18nSrc));

  // End-to-end SQLite FTS5 query parity through @manent/storage's public API
  const index = openSqliteSearchIndex({ path: ":memory:" });
  try {
    index.put({
      docId: "doc-ar-1",
      workspaceId: "ws-1",
      kind: "script",
      projectKind: "film",
      title: "أَخْبارُ المساءِ — المدرسة",
      folderIds: [],
      changedAt: Date.now(),
      generation: 1,
      seq: 1,
      text: "كريم يقرأ كتاباً على السطح",
    });
    const hits = index.query({
      words: ["اخبار", "المدرسه", "کريم", "علي"],
      phrases: [],
      docIds: ["doc-ar-1"],
      limit: 10,
    });
    expect(hits.map((h) => h.docId)).toEqual(["doc-ar-1"]);
  } finally {
    index.close();
  }
});

test("initialsOf parity across i18n, apps/web delegation and crdt-binding (Latin)", async () => {
  // apps/web/src/initials.ts delegates directly to @manent/i18n
  const webInitialsSrc = (
    await Bun.file(join(repoRoot, "apps/web/src/initials.ts")).text()
  ).trim();
  expect(webInitialsSrc).toContain('export { initialsOf } from "@manent/i18n"');

  // Latin parity between @manent/i18n and @manent/crdt-binding
  // (Slice 3 updates crdt-binding's Arabic single-grapheme rule in parallel; Arabic parity joins at merge close-out.)
  const latinNames = [
    "Dana Reyes",
    "You",
    "Ana Costa",
    "Priya Nair",
    "Élodie Moreau",
    "Sam",
    "   ",
  ];
  for (const name of latinNames) {
    expect(initialsOf(name)).toBe(crdtInitialsOf(name));
  }

  // Arabic single-grapheme safety on canonical @manent/i18n helper
  expect(initialsOf("محمد العتيبي")).toBe("م");
  expect(initialsOf("سارة القحطاني")).toBe("س");
});

test("selectPlural boundary smoke across en, ar (6 CLDR forms), fr and es", () => {
  const arForms = {
    zero: "0",
    one: "1",
    two: "2",
    few: (c: string) => `few:${c}`,
    many: (c: string) => `many:${c}`,
    other: (c: string) => `other:${c}`,
  };
  const arResults = [0, 1, 2, 3, 10, 11, 99, 100, 102].map((n) =>
    selectPlural("ar", n, arForms, fmtInt),
  );
  expect(arResults).toEqual([
    "0",
    "1",
    "2",
    "few:3",
    "few:10",
    "many:11",
    "many:99",
    "other:100",
    "other:102",
  ]);

  const twoForm = { one: "one", other: (c: string) => `other:${c}` };
  expect(selectPlural("en", 0, twoForm, fmtInt)).toBe("other:0");
  expect(selectPlural("en", 1, twoForm, fmtInt)).toBe("one");
  expect(selectPlural("en", 2, twoForm, fmtInt)).toBe("other:2");

  // French: 0 and 1 are singular ("one")
  expect(selectPlural("fr", 0, twoForm, fmtInt)).toBe("one");
  expect(selectPlural("fr", 1, twoForm, fmtInt)).toBe("one");
  expect(selectPlural("fr", 2, twoForm, fmtInt)).toBe("other:2");

  // Spanish: 1 is singular ("one"), 0 and 2 are plural ("other")
  expect(selectPlural("es", 0, twoForm, fmtInt)).toBe("other:0");
  expect(selectPlural("es", 1, twoForm, fmtInt)).toBe("one");
  expect(selectPlural("es", 2, twoForm, fmtInt)).toBe("other:2");
});
