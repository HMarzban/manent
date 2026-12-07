import { expect, test } from "bun:test";
import { join } from "node:path";
import { DEMO_LOCALE_IDS, buildSeed, loadLocaleSeedBundle } from "@manent/demo";
import { COMMANDS, synonymsFor } from "@manent/commands";
import type { CommandDefinition } from "@manent/commands";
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
import { UI_WORDS_EN, loadUiLocale } from "@manent/ui";
import { seedFingerprint } from "../demo/seed.ts";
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
function sampleUiFunctions(
  catalog: FullUiLocaleCatalog,
  prefix: string,
): LabeledText[] {
  const counts = [0, 1, 2, 3, 10, 11, 99, 100, 102];
  const out: LabeledText[] = [];
  const push = (path: string, text: string | null): void => {
    if (text !== null) out.push({ path: `${prefix}.${path}`, text });
  };

  for (const n of counts) {
    push(`preferences.resultsCount(${n})`, catalog.preferences.resultsCount(n));
    push(
      `preferences.backupBrowserDone(${n})`,
      catalog.preferences.backupBrowserDone(n),
    );
    push(
      `preferences.scriptsStored(${n})`,
      catalog.preferences.scriptsStored(n, "2 MB"),
    );
    push(
      `account.signOutWaitingTitle(${n})`,
      catalog.account.signOutWaitingTitle(n),
    );
    push(
      `account.signOutWaitingBody(${n})`,
      catalog.account.signOutWaitingBody(n),
    );
    push(`account.exportingFiles(${n})`, catalog.account.exportingFiles(n));
    push(`editor.send.exportTitle(${n})`, catalog.editor.send.exportTitle(n));
    push(`editor.send.printTitle(${n})`, catalog.editor.send.printTitle(n));
    push(`writing.handInLine(${n})`, catalog.writing.handInLine(n));
    push(`writing.handInTitle(${n})`, catalog.writing.handInTitle(n));
    push(`writing.handedIn(${n})`, catalog.writing.handedIn(n, n));
    push(
      `writingTools.sprintOver(${n})`,
      catalog.writingTools.sprintOver(n, "15 min"),
    );
    push(`comments.earlierReplies(${n})`, catalog.comments.earlierReplies(n));
    push(`comments.gutterLabel(${n})`, catalog.comments.gutterLabel(n, n));
    push(
      `production.changeLayoutBody(${n})`,
      catalog.production.changeLayoutBody(n, n, "Blue"),
    );
    push(`production.issued(${n})`, catalog.production.issued("Pink", n));
    push(`rundown.deletedRows(${n})`, catalog.rundown.deletedRows(n));
    push(`rundown.pastedRows(${n})`, catalog.rundown.pastedRows(n, n));
    push(`prompter.waitingChanges(${n})`, catalog.prompter.waitingChanges(n));
    push(
      `prompterFiles.replacedMessage(${n})`,
      catalog.prompterFiles.replacedMessage(n, "Windows-1256"),
    );
    push(`ink.problemsCount(${n})`, catalog.ink.problemsCount(n));
    push(`demo.writersTyping(${n})`, catalog.demo.writersTyping(n));
    push(
      `showcase.feedback.writersJoined(${n})`,
      catalog.showcase.feedback.writersJoined(n),
    );
    push(`series.episodeCount(${n})`, catalog.series.episodeCount(n));
    push(`board.statusSummary(${n})`, catalog.board.statusSummary(n, n, n, n));
  }

  push("import.summary", catalog.import.summary("Episode 1", 12, 4, 2));
  push("import.marks", catalog.import.marks(["Blue", "Pink"]));
  push("import.fdrNotReadable", catalog.import.fdrNotReadable("draft.fdr"));
  push("review.bothChanged", catalog.review.bothChanged("Scene 4", "Sara"));
  push(
    "review.severalChanged",
    catalog.review.severalChanged("Scene 4", ["Sara", "Fahad"]),
  );
  push(
    "drafts.sentHistoryRow",
    catalog.drafts.sentHistoryRow({
      groups: [{ name: "Room", count: 3 }],
      recipientCount: 5,
      openedCount: 2,
      totalOpens: 4,
      hasLink: true,
    }),
  );
  push(
    "reader.pagesChanged",
    catalog.reader.pagesChangedSinceLastRead(["4", "12A"]),
  );
  push(
    "layoutSettings.engineAvailable",
    catalog.layoutSettings.engineAvailable(3, 12, 14),
  );
  push("history.refused", catalog.history.refused("Draft One"));
  push("tour.setupSeeding", catalog.tour.setupSeeding("Studio", 2, 5));
  return out;
}

function collectEnglishCoreLabels(): LabeledText[] {
  const out: LabeledText[] = [];
  for (const def of SETTINGS.all) {
    out.push({ path: `core.en.settings.${def.key}.label`, text: def.label });
    if (def.description !== null) {
      out.push({
        path: `core.en.settings.${def.key}.description`,
        text: def.description,
      });
    }
    if (def.type.kind === "choice" && def.type.choices !== null) {
      for (const choice of def.type.choices) {
        out.push({
          path: `core.en.settings.${def.key}.choices.${String(choice.value)}`,
          text: choice.label,
        });
      }
    }
  }
  for (const pointer of POINTERS) {
    out.push({
      path: `core.en.pointers.${pointer.label}`,
      text: pointer.label,
    });
    if (typeof pointer.says === "string") {
      out.push({
        path: `core.en.pointers.${pointer.label}.says`,
        text: pointer.says,
      });
    } else {
      out.push(
        {
          path: `core.en.pointers.${pointer.label}.says.desktop`,
          text: pointer.says.desktop,
        },
        {
          path: `core.en.pointers.${pointer.label}.says.web`,
          text: pointer.says.web,
        },
      );
    }
  }
  for (const raw of COMMANDS) {
    const cmd: CommandDefinition = raw;
    if (typeof cmd.label === "string") {
      out.push({ path: `core.en.commands.${cmd.id}.label`, text: cmd.label });
    }
    if (typeof cmd.menuLabel === "string") {
      out.push({
        path: `core.en.commands.${cmd.id}.menuLabel`,
        text: cmd.menuLabel,
      });
    }
    const synonyms = synonymsFor(cmd.id);
    for (let i = 0; i < synonyms.length; i += 1) {
      out.push({
        path: `core.en.commands.${cmd.id}.synonyms[${i}]`,
        text: synonyms[i]!,
      });
    }
  }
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

  // Persian true positives (25 adversarial cases: harakat, ZWNJ prefixes/compounds, plurals, 2-token generation/rebuild phrases)
  const faPositives = [
    "خطا در ذخیره‌سازی",
    "خطای غیرمنتظره رخ داد",
    "خطایی در اتصال پیش آمد",
    "خطاهای املایی را بررسی کنید",
    "خطاها را رفع کنید",
    "خَطا در بارگذاری",
    "بی‌خطا نیست",
    "ارور در خروجی گرفتن",
    "همگام‌سازی شکست خورد",
    "عملیات شکست‌خورده است",
    "تلاش ناموفق بود",
    "ناموفقیت در ارسال",
    "تعارض در ویرایش‌ها",
    "تعارض‌ها را حل کنید",
    "تغییرات متعارض",
    "تضاد میان دو نسخه",
    "تضادهای متن",
    "کانفلیکت در همگام‌سازی",
    "بازسازی فهرست جست‌وجو",
    "بازسازی‌شده توسط سامانه",
    "ساخت مجدد صفحه‌بندی",
    "نسل ذخیره‌سازی تغییر کرد",
    "تولید خودکار صحنه‌ها",
    "متن تولیدشده با هوش مصنوعی",
    "تولید‌شده توسط سیستم",
  ];
  expect(faPositives).toHaveLength(25);
  for (const sample of faPositives) {
    expect(
      findBannedWords("fa", sample).length,
      `Expected banned-word hit for FA sample: ${sample}`,
    ).toBeGreaterThan(0);
  }

  // Persian decoys (18 valid studio/literary cases that MUST NOT trigger false positives)
  const faDecoys = [
    "خطابهٔ افتتاحیه در تالار",
    "خطاب به نویسندگان",
    "مخاطب این کتاب",
    "غلط املایی را زیرخط می‌کشد",
    "ایراد در سطر ۴",
    "صفحه‌شکن پس از فصل اول",
    "خط شکسته در حاشیه",
    "شکستن سطرها تغییر نمی‌کند",
    "دل‌شکسته کنار پنجره",
    "رنگ‌های متضاد در حالت تاریک",
    "هم‌پوشانی در این قطعه برای بازبینی",
    "بازچینی شیوهٔ ذخیرهٔ این متن",
    "بازگردانی از زباله‌دان",
    "قفل برای تولید",
    "پایان تولید؟",
    "منوی تولید و رنگ‌های بازنگری",
    "هیچ صحنه، سطر، خلاصه یا پیشنهادی نمی‌نویسد",
    "ساختار ذخیرهٔ نسخهٔ جدید",
  ];
  expect(faDecoys).toHaveLength(18);
  for (const sample of faDecoys) {
    expect(
      findBannedWords("fa", sample),
      `Unexpected false positive on FA decoy: ${sample}`,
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

test("ar, fr, es and fa CoreLocaleOverlays cover 100% of settings, choices, pointers, manual commands and 24 themes", async () => {
  const manualCommands = COMMANDS.filter(
    (cmd) => !cmd.id.startsWith("setting."),
  );
  expect(manualCommands.length).toBeGreaterThan(200);

  for (const locale of ["ar", "fr", "es", "fa"] as const) {
    const overlay = await loadCoreLocale(locale);

    // 100% of SETTINGS + every choice value
    for (const def of SETTINGS.all) {
      const tr = overlay.settings[def.key];
      expect(
        tr,
        `Missing ${locale} translation for setting ${def.key}`,
      ).toBeDefined();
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
            `Empty ${locale} choice "${key}" for setting ${def.key}`,
          ).toBeGreaterThan(0);
          if (
            def.key !== "appearance.palette" &&
            !def.key.startsWith("appearance.formatPalette.")
          ) {
            expect(
              tr!.choices?.[key],
              `Missing ${locale} choice "${key}" for setting ${def.key}`,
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
        `Missing ${locale} translation for pointer ${pointer.label}`,
      ).toBeDefined();
      expect(tr!.label?.trim().length ?? 0).toBeGreaterThan(0);
    }

    // 100% of manual COMMANDS
    for (const cmd of manualCommands) {
      const tr = overlay.commands[cmd.id];
      expect(
        tr,
        `Missing ${locale} translation for command ${cmd.id}`,
      ).toBeDefined();
      expect(tr!.label?.trim().length ?? 0).toBeGreaterThan(0);
    }

    // 100% of 24 studio palettes
    expect(Object.keys(overlay.palettes).toSorted()).toEqual(
      CORE_PALETTE_IDS.toSorted(),
    );
  }
});

test("zero ADR 0032 banned-word hits across all 5 locales (en, ar, fr, es, fa): core, 82 UI domains, 24 themes and desktop menus", async () => {
  // Canonical English: core settings/commands/pointers + all 82 UI domains + sampled UI functions
  expect(checkLabeledBannedWords("en", collectEnglishCoreLabels())).toEqual([]);
  expect(
    checkLabeledBannedWords("en", collectStaticLabels(UI_WORDS_EN, "ui.en")),
  ).toEqual([]);
  expect(
    checkLabeledBannedWords(
      "en",
      sampleUiFunctions(UI_WORDS_EN as FullUiLocaleCatalog, "ui.en"),
    ),
  ).toEqual([]);

  // Rejects Arabic kaf (ك), yeh (ي), alef maksura (ى), ta marbuta (ة), tatweel (ـ) and Arabic-Indic digits (٠–٩) in fa catalogs.
  const arabicContamination = /[\u0643\u064A\u0649\u0629\u0640\u0660-\u0669]/;

  // Non-English locales: core overlays (settings, commands, pointers, submenus, 24 themes) + all 82 UI domains + sampled UI functions
  for (const locale of ["ar", "fr", "es", "fa"] as const) {
    const core = await loadCoreLocale(locale);
    const ui = (await loadUiLocale(locale)) as FullUiLocaleCatalog;
    const coreLabels = collectStaticLabels(core, `core.${locale}`);
    const uiLabels = collectStaticLabels(ui, `ui.${locale}`);
    const uiSamples = sampleUiFunctions(ui, `ui.${locale}`);
    expect(checkLabeledBannedWords(locale, coreLabels)).toEqual([]);
    expect(checkLabeledBannedWords(locale, uiLabels)).toEqual([]);
    expect(checkLabeledBannedWords(locale, uiSamples)).toEqual([]);

    if (locale === "fa") {
      const contamination = [...coreLabels, ...uiLabels, ...uiSamples].filter(
        ({ text }) => arabicContamination.test(text),
      );
      expect(contamination).toEqual([]);
    }
  }

  // Desktop menus & About across all 5 locales
  for (const locale of LOCALE_IDS) {
    const desktopLabels = collectStaticLabels(
      DESKTOP_WORDS_BY_LOCALE[locale],
      `desktop.${locale}`,
    );
    const desktopHits = checkLabeledBannedWords(locale, desktopLabels);
    expect(desktopHits).toEqual([]);
    if (locale === "fa") {
      const contamination = desktopLabels.filter(({ text }) =>
        arabicContamination.test(text),
      );
      expect(contamination).toEqual([]);
    }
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

test("initialsOf full Latin + Arabic + RTL parity across i18n, apps/web delegation and crdt-binding", async () => {
  // apps/web/src/initials.ts delegates directly to @manent/i18n
  const webInitialsSrc = (
    await Bun.file(join(repoRoot, "apps/web/src/initials.ts")).text()
  ).trim();
  expect(webInitialsSrc).toContain('export { initialsOf } from "@manent/i18n"');

  // Full Latin, Arabic (with & without harakat), Persian, Hebrew and edge-case parity
  const names = [
    "Dana Reyes",
    "You",
    "Ana Costa",
    "Priya Nair",
    "Élodie Moreau",
    "Sam",
    "   ",
    "محمد العتيبي",
    "سارة القحطاني",
    "مُحَمَّد الدوسري",
    "نورة",
    "پریسا رضایی",
    "דוד כהן",
    "فهد Al-Harbi",
  ];
  for (const name of names) {
    expect(initialsOf(name)).toBe(crdtInitialsOf(name));
  }

  // Arabic single-grapheme safety (never breaks cursive joining with 2-letter pairs)
  expect(initialsOf("محمد العتيبي")).toBe("م");
  expect(crdtInitialsOf("محمد العتيبي")).toBe("م");
  expect(initialsOf("سارة القحطاني")).toBe("س");
  expect(crdtInitialsOf("سارة القحطاني")).toBe("س");
});

test("selectPlural boundary smoke across en, ar (6 CLDR forms), fr, es and fa", () => {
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

  // Persian (CLDR): 0 and 1 select "one", 2+ select "other" (callers must guard 0 explicitly via zero or count formatter)
  expect(selectPlural("fa", 0, twoForm, fmtInt)).toBe("one");
  expect(selectPlural("fa", 1, twoForm, fmtInt)).toBe("one");
  expect(selectPlural("fa", 2, twoForm, fmtInt)).toBe("other:2");
});

test("multilingual demo seed bundles pass ADR 0032 banned-word check and English seedFingerprint is unchanged", async () => {
  for (const locale of DEMO_LOCALE_IDS) {
    const bundle = await loadLocaleSeedBundle(locale);
    const labeled = collectStaticLabels(bundle, `demo.locales.${locale}`);
    expect(labeled.length).toBeGreaterThan(200);
    expect(checkLabeledBannedWords(locale, labeled)).toEqual([]);
    expect(checkLabeledBannedWords("en", labeled)).toEqual([]);
  }

  const manifest = await buildSeed();
  expect(seedFingerprint(manifest)).toBe(
    "a15998bc0cd626b6b651be28b7dcac7d79d4f0ad256eb55dacd62dd3cf6f4dfd",
  );
});
