import { expect, test } from "bun:test";
import { join } from "node:path";
import { DEMO_LOCALE_IDS, buildSeed, loadLocaleSeedBundle } from "@manent/demo";
import {
  COMMANDS,
  SUBMENU_IDS,
  submenuIdFor,
  synonymsFor,
  waitingReason,
} from "@manent/commands";
import type {
  CommandContext,
  CommandDefinition,
  SubmenuId,
} from "@manent/commands";
import { initialsOf as crdtInitialsOf } from "@manent/crdt-binding";
import {
  CORE_PALETTE_IDS,
  DESKTOP_WORDS_BY_LOCALE,
  LOCALE_IDS,
  initialsOf,
  loadCoreLocale,
  normalizeArabicSearch,
  resolveSettingChoiceLabel,
  resolveSubmenuLabel,
  resolveWhyNot,
  selectPlural,
} from "@manent/i18n";
import type { LocaleId } from "@manent/i18n";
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
const PLURAL_COUNTS = [0, 1, 2, 3, 10, 11, 99, 100, 102] as const;
const NON_EN_LOCALES = ["ar", "fa", "fr", "es"] as const;
// Rejects Arabic kaf (ك), yeh (ي), alef maksura (ى), ta marbuta (ة), tatweel (ـ) and Arabic-Indic digits (٠–٩) in fa catalogs.
const ARABIC_CONTAMINATION = /[\u0643\u064A\u0649\u0629\u0640\u0660-\u0669]/;
const FN_PARAMS_RE = /^(?:function\s*\w*\s*)?\(([^)]*)\)|^(\w+)\s*=>/;
const INDEXED_SEGMENT_RE = /^(.+)\[(\d+)\]$/;
const ESCAPE_REGEX_RE = /[.*+?^${}()|[\]\\]/g;
const F_KEY_RE = /^F\d+$/;
// Built with new RegExp because these patterns contain /* or quotes (boundary-scanner rule).
const COMMENTS_RE = new RegExp("/\\*[\\s\\S]*?\\*/|//.*$", "gm");
const WHY_NOT_CLAUSE_RE = new RegExp(
  '"((?:needs |works |can\'t |isn\'t |is already |this row has )[^"\\\\]+)"',
  "g",
);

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

type UnknownFn = (...args: readonly unknown[]) => unknown;

/** Explicit synthetic call inputs for structured-object, union/enum, array, nullable and helper-delegating UI functions. */
const EXPLICIT_UI_CALLS: Readonly<
  Record<string, readonly (readonly unknown[])[]>
> = {
  "account.exportedScripts": [[["Pilot"]], [["Pilot", "Episode 2"]]],
  "comments.gutterLabel": [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 3],
    [11, 100],
  ],
  "comments.resolvedMessage": [
    [null, "addressed"],
    [null, "declined"],
    [null, "resolved"],
    ["Sara", "addressed"],
    ["Sara", "declined"],
    ["Sara", "resolved"],
  ],
  "comments.reopenedMessage": [[null], ["Sara"]],
  "comments.resolvedLine": [
    ["addressed", "Sara", "Today"],
    ["declined", "Sara", "Today"],
    ["resolved", "Sara", "Today"],
  ],
  "comments.blockItemLabel": [
    ["note", 0, 1],
    ["note", 1, 3],
    ["comment", 0, 1],
    ["comment", 2, 5],
  ],
  "comments.metaLine": [
    ["Today", null],
    ["Today", "Scene 4"],
  ],
  "copies.startFromTitle": [
    ["Pilot", "film"],
    ["Pilot", "episode"],
    ["Pilot", "stage_play"],
  ],
  "copies.startedFromBook": [
    ["film", "Novel", 1],
    ["episode", "Novel", 2],
    ["stage_play", "Novel", 11],
  ],
  "copies.startedFromScript": [
    ["film", "Pilot"],
    ["episode", "Pilot"],
    ["stage_play", "Pilot"],
  ],
  "copies.startFromRefused": [
    ["film", "Pilot"],
    ["episode", "Pilot"],
    ["stage_play", "Pilot"],
  ],
  "demo.stats": [
    [1.2, 4.5, 1],
    [1.2, 4.5, 2],
    [1.2, 4.5, 11],
  ],
  "demo.bytes": [[4.2], [42]],
  "demo.msShort": [[3.4]],
  "desktop.storedSize": [[1_000_000], [2_500_000], [11_000_000]],
  "document.leftTab": [["screenplay"], ["manuscript"], ["ink"]],
  "document.scenesEmpty": [
    ["screenplay", "film", "Mod+K"],
    ["stage_play", "stage_play", "Mod+K"],
    ["variety", "podcast", "Mod+K"],
    ["variety", "show", "Mod+K"],
    ["manuscript", "book", "Mod+K"],
    ["ink", "game", "Mod+K"],
  ],
  "drafts.sentHistoryOpenedBy": [[["Sara"]], [["Sara", "Fahad"]]],
  "drafts.sentHistoryRow": [
    [
      {
        groups: [],
        recipientCount: 0,
        openedCount: 0,
        totalOpens: 0,
        hasLink: false,
      },
    ],
    [
      {
        groups: [],
        recipientCount: 0,
        openedCount: 0,
        totalOpens: 2,
        hasLink: true,
      },
    ],
    [
      {
        groups: [{ name: "Room", count: 3 }],
        recipientCount: 5,
        directRecipientCount: 2,
        openedCount: 2,
        totalOpens: 4,
        hasLink: true,
      },
    ],
  ],
  "gameExports.missingFromDevice": [[["Scene 1"]], [["Scene 1", "Scene 2"]]],
  "graphics.lines": PLURAL_COUNTS.map((n) => [n]),
  "history.dayGroup": [[1_700_000_000_000, 1_700_086_400_000]],
  "history.writtenBy": [
    ["Sara", "Today", null],
    ["Sara", "Today", "Draft 1"],
  ],
  "import.marks": [[["Blue"]], [["Blue", "Pink"]]],
  "import.notImportable": [["draft.txt", [".fdx", ".fountain"]]],
  "import.overflowing": [[["4"]], [["4", "12A"]]],
  "import.unplaced": [[["4"]], [["4", "12A"]]],
  "import.kept.document_part": [["SmartType"], ["CustomTag"]],
  "keptLabels.document_part": [["SmartType"], ["CustomTag"]],
  "ink.place": [
    ["opening", null],
    ["opening", "courtyard"],
  ],
  "ink.sceneOption": [
    [1, ""],
    [2, "INT. ROOM"],
  ],
  "library.gettingReady": PLURAL_COUNTS.map((n) => ["Studio", n, 10]),
  "library.untitledProject": [
    ["film", 1],
    ["film", 2],
    ["series", 1],
    ["show", 1],
    ["news", 1],
    ["podcast", 1],
    ["book", 1],
    ["game", 1],
    ["stage_play", 1],
  ],
  "library.workspaceLine": [
    [1, null],
    [2, "Pilot"],
    [11, "Pilot"],
  ],
  "libraryFiles.folderPath": [[["Season 1", "Drafts"]]],
  "material.cutMeta": PLURAL_COUNTS.map((n) => ["INT. STUDIO", n]),
  "material.cutMetaBeforeFirst": PLURAL_COUNTS.map((n) => [n]),
  "material.restoredFromCuts": [
    ...PLURAL_COUNTS.map((n) => [n, false]),
    [1, true],
    [3, true],
  ],
  "material.swapped": [[null], ["Sara"]],
  "material.restoreName": [[""], ["First line of speech"]],
  "menu.homeMenu": [
    ["View", null],
    ["View", "Zoom"],
  ],
  "messages.offlineDataCleared": [
    [1, []],
    [2, ["Pilot"]],
    [11, ["Pilot", "Ep 2"]],
  ],
  "messages.oldOfflineWork": [[null], ["Yesterday"]],
  "messages.settingChangedByOther": [
    ["Sara", "paper size", "A4", null, null],
    ["Sara", "paper size", "A4", 12, 14],
  ],
  "messages.settingChangedByYou": [
    ["paper size", "A4", null, null],
    ["paper size", "A4", 12, 14],
  ],
  "messages.reviewSettled": [
    ["theirs", null, null],
    ["theirs", "Sara", "Scene 4"],
    ["other", null, null],
    ["mine", null, "Scene 4"],
    ["merged", null, null],
    ["recovered", null, null],
  ],
  "names.added": [
    ["Dana", "character"],
    ["Harbour", "set"],
  ],
  "place.whereAmI": [[["Pilot", "Scene 4", "Page 12"]]],
  "preferences.accountSaved": [["synced"], ["waiting"]],
  "preferences.deviceLine": [
    [true, null],
    [true, "Desktop"],
    [false, null],
    [false, "Safari"],
  ],
  "preferences.scriptsStored": PLURAL_COUNTS.map((n) => [n, "2 MB"]),
  "preferences.setByYou": [
    ["Today", "A4", null],
    ["Today", "A4", "Project"],
  ],
  "preferences.spaceUsedValue": [[0], [5_000], [2_500_000]],
  "production.changeLayoutBody": [
    [0, 0, "Blue"],
    [1, 0, "Blue"],
    [0, 2, "Blue"],
    [3, 11, "Blue"],
  ],
  "production.changedPages": [
    [1, 1, ""],
    [2, 3, "Blue"],
    [11, 12, "Pink"],
  ],
  "production.checkOmitted": [[["4"]], [["4", "7"]]],
  "production.endBody": [["Blue", "Pilot"]],
  "production.issuedOffline": [["Pilot", "Sara", "Blue"]],
  "production.waitingReason": [[1], [2], [11], [1200]],
  "productionOutputs.sceneChoice": [
    ["4", ""],
    ["4", "INT. STUDIO"],
  ],
  "project.groupRow": [
    ["Room", null, 1],
    ["Room", "Editor", 3],
  ],
  "project.lockedLine": [
    ["film", 1, 3],
    ["series", 2, 5],
    ["show", 3, 10],
    ["news", 11, 12],
    ["podcast", 1, 2],
    ["book", 2, 4],
    ["game", 1, 3],
    ["stage_play", 2, 5],
  ],
  "project.ownStyleChanged": [
    ["Action", null],
    ["Action", "12 → 14 pages"],
  ],
  "project.otherStyleChanged": [
    ["Sara", "Action", "Pilot", null],
    ["Sara", "Action", "Pilot", "12 → 14 pages"],
  ],
  "reader.pagesChangedSinceLastRead": [[[]], [["4"]], [["4", "12A"]]],
  "review.severalChanged": [["Scene 4", ["Sara", "Fahad"]]],
  "review.theirsLabel": [
    [[]],
    [["Sara"]],
    [["Sara", "Fahad"]],
    [["Sara", "Fahad", "Dana"]],
  ],
  "review.useNamed": [[["Sara"]], [["Sara", "Fahad"]]],
  "roomLog.tagButton": [["landed"], ["showrunner"], ["joke"], ["future"]],
  "roomLog.tagged": [[["joke"]], [["joke", "landed"]]],
  "rundown.editingCell": [[["Sara"]], [["Sara", "Fahad"]]],
  "rundown.overUnderText": [["-0:15"], ["+0:20"]],
  "rundown.restoredCell": [
    ["Title", { kind: "header", title: "Opening" }, "Cold Open"],
    ["Title", { kind: "row", number: 3 }, "Cold Open"],
  ],
  "rundown.rowReadout": [
    [1, 10, null],
    [2, 10, "Opening"],
  ],
  "rundown.scriptOpen": [[["Sara"]], [["Sara", "Fahad"]]],
  "rundown.timingLine": [
    ["28:30", "30:00", "-1:30"],
    ["31:00", "30:00", "+1:00"],
  ],
  "rundown.wasValue": [[null], [""], ["0:45"]],
  "rundownSend.missingOnDevice": [
    [[{ kind: "numbered", number: 2 }]],
    [[{ kind: "header", title: "Intro" }]],
    [
      [
        { kind: "numbered", number: 2 },
        { kind: "numbered", number: 4 },
      ],
    ],
    [
      [
        { kind: "numbered", number: 2 },
        { kind: "header", title: "Intro" },
      ],
    ],
  ],
  "sceneMove.describeFor": [
    ["screenplay", "film"],
    ["manuscript", "book"],
    ["variety", "podcast"],
    ["variety", "show"],
  ],
  "scenes.length": [[4], [8], [12], [24]],
  "scenes.lengthPages": [[4], [8], [12]],
  "scenes.chapterPages": [[4], [8], [16]],
  "search.folderPath": [[["Season 1", "Drafts"]]],
  "search.paletteBodyHome": [
    [null, null],
    ["Pilot", "Studio"],
  ],
  "search.resultMeta": [
    [null, "Script", "Today"],
    ["Pilot", "Script", "Today"],
  ],
  "series.seasonHeading": [
    [null, 1],
    ["Harbour", 2],
  ],
  "sharing.copied": [
    ["edit", "Pilot", null],
    ["comment", "Pilot", "Friday"],
    ["view", "Pilot", null],
  ],
  "sharing.joined": [
    ["edit", "Pilot"],
    ["comment", "Pilot"],
    ["view", "Pilot"],
  ],
  "suggestions.kept": [[null], ["Scene 4"]],
  "suggestions.suggested": [
    [null, null],
    ["Scene 4", "Sara"],
  ],
  "suggestions.used": [
    ["Sara", null],
    ["Sara", "Scene 4"],
  ],
  "timing.unreadTime": [
    ["T=9", "malformed", false],
    ["T=1:00", "duplicate", true],
    ["T=1:00", "duplicate", false],
  ],
  "timing.unreadTimeCheck": [
    [null, "T=9", "malformed", false],
    ["Segment 1", "T=1:00", "duplicate", true],
    ["Segment 1", "T=1:00", "duplicate", false],
  ],
  "tour.setupSeeding": PLURAL_COUNTS.map((n) => ["Studio", n, 5]),
  "tour.windows": PLURAL_COUNTS.map((n) => [n]),
  "writingTools.goalReadout": [
    [1, 1, "pages"],
    [3, 10, "pages"],
    [1, 1, "words"],
    [250, 1000, "words"],
  ],
  "writingTools.goalTooltip": [
    [1, 1, "pages"],
    [3, 10, "pages"],
    [1, 1, "words"],
    [250, 1000, "words"],
  ],
  "writingTools.mergedLocations": [
    [["CAFE", "CAFÉ"], "CAFE", 1],
    [["CAFE", "CAFÉ"], "CAFE", 3],
  ],
  "writingTools.nearDuplicateLocations": [[["CAFE", "CAFÉ"]]],
  "writingTools.sprintChoice": [[5], [15], [30]],
};

const BOOLEAN_PARAM_NAMES = new Set([
  "desktop",
  "underOneDay",
  "podcast",
  "hasLink",
  "mac",
  "on",
  "link",
  "fullDraft",
  "hasWriters",
  "originGone",
]);

function collectFunctions(
  value: unknown,
  prefix = "",
  out: [string, UnknownFn][] = [],
): [string, UnknownFn][] {
  if (typeof value === "function") {
    out.push([prefix, value as UnknownFn]);
    return out;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      collectFunctions(value[i], `${prefix}[${i}]`, out);
    }
    return out;
  }
  if (value !== null && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      collectFunctions(v, prefix === "" ? k : `${prefix}.${k}`, out);
    }
  }
  return out;
}

function getValueAtPath(root: unknown, path: string): unknown {
  let cur: unknown = root;
  for (const part of path.split(".")) {
    if (cur === null || cur === undefined || typeof cur !== "object") {
      return undefined;
    }
    const indexed = INDEXED_SEGMENT_RE.exec(part);
    if (indexed !== null) {
      const arr = (cur as Record<string, unknown>)[indexed[1]!];
      cur = Array.isArray(arr) ? arr[Number(indexed[2]!)] : undefined;
    } else {
      cur = (cur as Record<string, unknown>)[part];
    }
  }
  return cur;
}

function parseParamNames(fn: UnknownFn): string[] {
  const src = fn.toString().replace(/\s+/g, " ");
  const match = FN_PARAMS_RE.exec(src);
  const raw = (match ? (match[1] ?? match[2] ?? "") : "").trim();
  if (raw === "") return [];
  return raw.split(",").map((part) => part.split("=")[0]!.trim());
}

function inferParamKinds(
  fns: readonly UnknownFn[],
): ("number" | "boolean" | "string")[] {
  const names = parseParamNames(fns[0]!);
  return names.map((name, idx) => {
    if (BOOLEAN_PARAM_NAMES.has(name)) return "boolean";
    for (const fn of fns) {
      const localName = parseParamNames(fn)[idx];
      if (localName === undefined) continue;
      const escaped = localName.replace(ESCAPE_REGEX_RE, "\\$&");
      const src = fn.toString();
      const numUsage = new RegExp(
        `(?:formatCount|formatNumber|formatPercent|formatPosition|formatRate|plural|selectPlural|arCount|faCount|frCount|esCount|wordCount|speechCount|dialogueWordCount|people|scenes|countOf|countTimes)\\([^)]*\\b${escaped}\\b|\\b${escaped}\\s*(?:===|!==|<=|>=|<|>)\\s*-?\\d|\\b${escaped}\\s*[+\\-*/%]\\s*\\d|\\b${escaped}\\.toFixed\\(|Math\\.\\w+\\([^)]*\\b${escaped}\\b`,
      );
      if (numUsage.test(src)) return "number";
    }
    return "string";
  });
}

function syntheticArgSets(
  path: string,
  fnsAcrossLocales: readonly UnknownFn[],
): readonly (readonly unknown[])[] {
  const explicit = EXPLICIT_UI_CALLS[path];
  if (explicit !== undefined) return explicit;
  const kinds = inferParamKinds(fnsAcrossLocales);
  if (kinds.length === 0) return [[]];
  const hasNum = kinds.includes("number");
  const hasBool = kinds.includes("boolean");
  const makeArgs = (n: number, flag: boolean): unknown[] =>
    kinds.map((kind, i) =>
      kind === "number" ? n : kind === "boolean" ? flag : `Sample${i + 1}`,
    );
  const sets: unknown[][] = [];
  if (hasNum) {
    for (const n of PLURAL_COUNTS) sets.push(makeArgs(n, false));
    if (hasBool) sets.push(makeArgs(2, true));
  } else if (hasBool) {
    sets.push(makeArgs(2, false), makeArgs(2, true));
  } else {
    sets.push(makeArgs(2, false));
  }
  return sets;
}

/** Reflectively invokes 100% of function values across all 83 `UiWordTables` domains for every locale. */
function invokeAllUiFunctions(
  catalogs: Readonly<Record<LocaleId, FullUiLocaleCatalog>>,
): {
  readonly functionCount: number;
  readonly outputsByLocale: Readonly<Record<LocaleId, LabeledText[]>>;
} {
  const enFunctions = collectFunctions(catalogs.en);
  const enPathSet = new Set(enFunctions.map(([p]) => p));
  for (const explicitPath of Object.keys(EXPLICIT_UI_CALLS)) {
    expect(
      enPathSet.has(explicitPath),
      `Stale EXPLICIT_UI_CALLS entry: ${explicitPath}`,
    ).toBe(true);
  }

  const outputsByLocale: Record<LocaleId, LabeledText[]> = {
    en: [],
    ar: [],
    fr: [],
    es: [],
    fa: [],
  };
  const invokedPaths = new Set<string>();

  for (const [path] of enFunctions) {
    const fnsAcrossLocales: UnknownFn[] = [];
    for (const locale of LOCALE_IDS) {
      const candidate = getValueAtPath(catalogs[locale], path);
      expect(typeof candidate, `Missing UI function ${locale}.${path}`).toBe(
        "function",
      );
      fnsAcrossLocales.push(candidate as UnknownFn);
    }

    const argSets = syntheticArgSets(path, fnsAcrossLocales);
    expect(argSets.length, `No arg sets for ${path}`).toBeGreaterThan(0);

    for (let i = 0; i < LOCALE_IDS.length; i += 1) {
      const locale = LOCALE_IDS[i]!;
      const fn = fnsAcrossLocales[i]!;
      for (const args of argSets) {
        const result = fn(...args);
        expect(
          typeof result,
          `${locale}.${path}(${JSON.stringify(args)}) returned non-string`,
        ).toBe("string");
        const text = result as string;
        expect(
          text.trim().length,
          `${locale}.${path}(${JSON.stringify(args)}) returned empty string`,
        ).toBeGreaterThan(0);
        expect(
          text.includes("undefined") ||
            text.includes("NaN") ||
            text.includes("[object Object]"),
          `${locale}.${path}(${JSON.stringify(args)}) leaked bad token: "${text}"`,
        ).toBe(false);
        outputsByLocale[locale].push({
          path: `ui.${locale}.${path}(${JSON.stringify(args)})`,
          text,
        });
      }
    }
    invokedPaths.add(path);
  }

  expect(invokedPaths.size).toBe(enFunctions.length);
  return { functionCount: enFunctions.length, outputsByLocale };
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

test("ar, fa, fr and es CoreLocaleOverlays have exact parity for whyNot (including NBSP keys), whyNotDynamic, submenus and keyLabels", async () => {
  // Extract every static whyNot string from packages/commands/src/definitions/*.ts plus live zoom-limit NBSP clauses.
  const defsDir = join(repoRoot, "packages/commands/src/definitions");
  const expectedWhyNotSet = new Set<string>();
  for await (const file of new Bun.Glob("*.ts").scan({ cwd: defsDir })) {
    const src = (await Bun.file(join(defsDir, file)).text()).replace(
      COMMENTS_RE,
      "",
    );
    for (const match of src.matchAll(WHY_NOT_CLAUSE_RE)) {
      expectedWhyNotSet.add(match[1]!);
    }
  }
  const pagedCtx = { docOpen: true, format: "screenplay" } as CommandContext;
  const zoomOutWhyNot = COMMANDS.find((c) => c.id === "view.zoomOut")!.whyNot!(
    pagedCtx,
  );
  const zoomInWhyNot = COMMANDS.find((c) => c.id === "view.zoomIn")!.whyNot!(
    pagedCtx,
  );
  expect(zoomOutWhyNot).toBe("isn't available at 50\u00a0%");
  expect(zoomInWhyNot).toBe("isn't available at 300\u00a0%");
  expectedWhyNotSet.add(zoomOutWhyNot);
  expectedWhyNotSet.add(zoomInWhyNot);
  const expectedWhyNotKeys = [...expectedWhyNotSet].toSorted();
  expect(expectedWhyNotKeys).toHaveLength(34);

  // Collect canonical English submenu headings paired with SUBMENU_IDS from @manent/commands.
  const submenuHeadings = new Set<string>(["Outline"]);
  for (const cmd of COMMANDS) {
    for (const placement of cmd.menus) {
      if (placement.submenu !== null) submenuHeadings.add(placement.submenu);
    }
  }
  const canonicalSubmenuPairs: [SubmenuId, string][] = [...submenuHeadings]
    .toSorted()
    .map((heading) => {
      const id = submenuIdFor(heading);
      expect(id, `Unmapped submenu heading: ${heading}`).not.toBeNull();
      return [id!, heading];
    });
  expect(canonicalSubmenuPairs.map(([id]) => id).toSorted()).toEqual(
    [...SUBMENU_IDS].toSorted(),
  );

  // Collect canonical keyLabel keys plus every multi-character non-F chord token declared on COMMANDS.
  const canonicalKeyLabels = new Set<string>([
    "Mod",
    "Control",
    "Alt",
    "Shift",
    "Enter",
    "Backspace",
    "Delete",
    "Escape",
    "Space",
    "Tab",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
  ]);
  for (const cmd of COMMANDS) {
    for (const platform of ["mac", "windows", "linux"] as const) {
      for (const chord of cmd.keys[platform]) {
        for (const token of chord.split("+")) {
          if (token.length > 1 && !F_KEY_RE.test(token)) {
            expect(
              canonicalKeyLabels.has(token),
              `Uncovered chord key token in ${cmd.id}: ${token}`,
            ).toBe(true);
          }
        }
      }
    }
  }
  const sortedKeyLabels = [...canonicalKeyLabels].toSorted();

  for (const locale of NON_EN_LOCALES) {
    const overlay = await loadCoreLocale(locale);

    // 1. Exact 1:1 whyNot parity across all 4 locales and packages/commands/src/definitions/ (including exact NBSP keys).
    expect(Object.keys(overlay.whyNot).toSorted()).toEqual(expectedWhyNotKeys);
    expect(Object.hasOwn(overlay.whyNot, "isn't available at 50\u00a0%")).toBe(
      true,
    );
    expect(Object.hasOwn(overlay.whyNot, "isn't available at 300\u00a0%")).toBe(
      true,
    );
    expect(Object.hasOwn(overlay.whyNot, "isn't available at 50 %")).toBe(
      false,
    );
    expect(Object.hasOwn(overlay.whyNot, "isn't available at 300 %")).toBe(
      false,
    );
    for (const key of expectedWhyNotKeys) {
      const translated = overlay.whyNot[key]!;
      expect(translated.trim().length).toBeGreaterThan(0);
      expect(translated).not.toBe(key);
      expect(resolveWhyNot(overlay, key)).toBe(translated);
    }

    // 2. Exact whyNotDynamic parity across all 4 locales + plural/speaker outputs and ADR 0032 hygiene.
    expect(Object.keys(overlay.whyNotDynamic ?? {}).toSorted()).toEqual([
      "driverCaretInSpeech",
      "waitingChanges",
    ]);
    const dynamicOutputs: LabeledText[] = [];
    for (const n of [...PLURAL_COUNTS, 1200]) {
      const english = waitingReason(n);
      const rendered = overlay.whyNotDynamic!.waitingChanges!(n);
      expect(rendered.trim().length).toBeGreaterThan(0);
      expect(rendered).not.toBe(english);
      expect(resolveWhyNot(overlay, english)).toBe(rendered);
      dynamicOutputs.push({
        path: `core.${locale}.whyNotDynamic.waitingChanges(${n})`,
        text: rendered,
      });
    }
    for (const name of ["Dana", "Ana", "O'Brien"]) {
      const english = `needs ${name}'s caret in a speech`;
      const rendered = overlay.whyNotDynamic!.driverCaretInSpeech!(name);
      expect(rendered.trim().length).toBeGreaterThan(0);
      expect(rendered).toContain(name);
      expect(rendered).not.toBe(english);
      expect(resolveWhyNot(overlay, english)).toBe(rendered);
      dynamicOutputs.push({
        path: `core.${locale}.whyNotDynamic.driverCaretInSpeech(${name})`,
        text: rendered,
      });
    }
    expect(checkLabeledBannedWords(locale, dynamicOutputs)).toEqual([]);
    if (locale === "fa") {
      expect(
        dynamicOutputs.filter(({ text }) => ARABIC_CONTAMINATION.test(text)),
      ).toEqual([]);
    }

    // 3. Canonical submenus parity (all 8 SUBMENU_IDS + all 8 English headings agree).
    for (const [submenuId, heading] of canonicalSubmenuPairs) {
      const byId = overlay.submenus[submenuId];
      const byHeading = overlay.submenus[heading];
      expect(byId, `Missing ${locale} submenu id "${submenuId}"`).toBeDefined();
      expect(
        byHeading,
        `Missing ${locale} submenu heading "${heading}"`,
      ).toBeDefined();
      expect(byId!.trim().length).toBeGreaterThan(0);
      expect(byId).toBe(byHeading);
      expect(resolveSubmenuLabel(overlay, submenuId, "__MISSING__")).toBe(
        byId!,
      );
    }

    // 4. Canonical keyLabels parity (all 14 canonical keys + every COMMANDS multi-char key token).
    for (const key of sortedKeyLabels) {
      const label = overlay.keyLabels[key];
      expect(label, `Missing ${locale} keyLabel "${key}"`).toBeDefined();
      expect(label!.trim().length).toBeGreaterThan(0);
    }
  }
});

test("zero ADR 0032 banned-word hits across all 5 locales (en, ar, fr, es, fa): core, all 83 UI domains (100% of functions), 24 themes and desktop menus", async () => {
  const uiCatalogs: Record<LocaleId, FullUiLocaleCatalog> = {
    en: UI_WORDS_EN as FullUiLocaleCatalog,
    ar: (await loadUiLocale("ar")) as FullUiLocaleCatalog,
    fr: (await loadUiLocale("fr")) as FullUiLocaleCatalog,
    es: (await loadUiLocale("es")) as FullUiLocaleCatalog,
    fa: (await loadUiLocale("fa")) as FullUiLocaleCatalog,
  };

  // All 83 UI domains match UI_WORDS_EN in every non-English locale.
  const enDomains = Object.keys(UI_WORDS_EN).toSorted();
  expect(enDomains).toHaveLength(83);
  for (const locale of NON_EN_LOCALES) {
    expect(Object.keys(uiCatalogs[locale]).toSorted()).toEqual(enDomains);
  }

  // Reflectively invoke 100% of function values across all 83 UI domains in all 5 locales.
  const { functionCount, outputsByLocale } = invokeAllUiFunctions(uiCatalogs);
  expect(functionCount).toBeGreaterThanOrEqual(759);

  // Canonical English: core settings/commands/pointers + all 83 UI domains + 100% of UI functions
  expect(checkLabeledBannedWords("en", collectEnglishCoreLabels())).toEqual([]);
  expect(
    checkLabeledBannedWords("en", collectStaticLabels(UI_WORDS_EN, "ui.en")),
  ).toEqual([]);
  expect(checkLabeledBannedWords("en", outputsByLocale.en)).toEqual([]);

  // Non-English locales: core overlays (settings, commands, pointers, submenus, 24 themes) + all 83 UI domains + 100% of UI functions
  for (const locale of NON_EN_LOCALES) {
    const core = await loadCoreLocale(locale);
    const coreLabels = collectStaticLabels(core, `core.${locale}`);
    const uiLabels = collectStaticLabels(uiCatalogs[locale], `ui.${locale}`);
    const uiFunctionOutputs = outputsByLocale[locale];
    expect(checkLabeledBannedWords(locale, coreLabels)).toEqual([]);
    expect(checkLabeledBannedWords(locale, uiLabels)).toEqual([]);
    expect(checkLabeledBannedWords(locale, uiFunctionOutputs)).toEqual([]);

    if (locale === "fa") {
      const contamination = [
        ...coreLabels,
        ...uiLabels,
        ...uiFunctionOutputs,
      ].filter(({ text }) => ARABIC_CONTAMINATION.test(text));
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
        ARABIC_CONTAMINATION.test(text),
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
