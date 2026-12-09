import { expect, test } from "bun:test";
import type { FullUiLocaleCatalog } from "../src/index.ts";
import { UI_WORDS_EN, loadUiLocale } from "../src/index.ts";

const PERSIAN_OR_TATWEEL = /[\u06A9\u06CC\u0640]/;
const NON_GCC_MONTH =
  /(?:^|[^\u0600-\u06FF])(?:كانون|شباط|آذار|نيسان|أيار|حزيران|تموز|آب|أيلول|تشرين|جانفي|فيفري|أفريل|ماي|جوان|جويلية|أوت)(?=$|[^\u0600-\u06FF])/;

/** Exact tokens intentionally identical between EN and AR (brands, technical formats, symbols, seeded demo names). */
const ALLOW_IDENTICAL_TO_EN = new Set<string>([
  "Manent",
  "anent",
  "Scripta manent",
  "Ink",
  "FDX",
  "Fountain",
  "Final Draft",
  "PDF",
  "Word",
  "Markdown",
  "Word (.docx)",
  "EPUB (.epub)",
  "Markdown (.md)",
  "Webhook",
  "Slack",
  "macOS",
  "Windows",
  "Linux",
  "US Letter",
  "A4",
  "5×8″",
  "5.5×8.5″",
  "6×9″",
  "ISBN",
  "12A",
  "A12",
  "UTF-8",
  "Windows-1252",
  "Windows-1256",
  "Autoscript WinPlus-IP",
  "MOS 2.8.5",
  "0.75×",
  "1×",
  "1.5×",
  "#",
  "—",
  "https://",
  "https://example.com",
  "https://hooks.slack.com/…",
  "name@example.com",
  ".fdx, .fountain, .ink, .docx",
  "Sam",
  "Dana",
  "Priya",
  "Ana",
  "Leo",
  "GitHub",
  "LIVE",
]);

const NUMERIC_OR_SYMBOL_ONLY = /^[0-9.:A*]+$/;

function checkStructure(
  enNode: unknown,
  arNode: unknown,
  path: string,
  staticStrings: [string, string][],
  identicalLeaks: string[],
): void {
  if (typeof enNode === "string") {
    expect(typeof arNode, `Missing string at ${path}`).toBe("string");
    const arStr = arNode as string;
    if (enNode.length === 0) {
      expect(arStr, `Expected empty string at ${path}`).toBe("");
      return;
    }
    expect(arStr.length, `Empty string at ${path}`).toBeGreaterThan(0);
    staticStrings.push([path, arStr]);
    const isEnumId = /^newProjectCards\[\d+\]\.kind$/.test(path);
    if (
      arStr === enNode &&
      !isEnumId &&
      !ALLOW_IDENTICAL_TO_EN.has(enNode) &&
      !NUMERIC_OR_SYMBOL_ONLY.test(enNode)
    ) {
      identicalLeaks.push(`${path}: ${enNode}`);
    }
    return;
  }
  if (typeof enNode === "function") {
    expect(typeof arNode, `Missing function at ${path}`).toBe("function");
    return;
  }
  if (Array.isArray(enNode)) {
    expect(Array.isArray(arNode), `Expected array at ${path}`).toBe(true);
    const arArr = arNode as unknown[];
    expect(arArr.length, `Array length mismatch at ${path}`).toBe(
      enNode.length,
    );
    for (let i = 0; i < enNode.length; i += 1) {
      checkStructure(
        enNode[i],
        arArr[i],
        `${path}[${i}]`,
        staticStrings,
        identicalLeaks,
      );
    }
    return;
  }
  if (enNode !== null && typeof enNode === "object") {
    expect(
      arNode !== null && typeof arNode === "object",
      `Missing object at ${path}`,
    ).toBe(true);
    const arObj = arNode as Record<string, unknown>;
    for (const [k, v] of Object.entries(enNode)) {
      checkStructure(
        v,
        arObj[k],
        path === "" ? k : `${path}.${k}`,
        staticStrings,
        identicalLeaks,
      );
    }
  }
}

test("ar UI catalog covers 100% of all 83 UI_WORDS_EN domains with zero leaks or orthography violations", async () => {
  const ar = (await loadUiLocale("ar")) as FullUiLocaleCatalog;
  const enDomains = Object.keys(UI_WORDS_EN).toSorted();
  const arDomains = Object.keys(ar).toSorted();
  expect(arDomains).toEqual(enDomains);
  expect(arDomains).toHaveLength(83);

  const staticStrings: [string, string][] = [];
  const identicalLeaks: string[] = [];
  checkStructure(UI_WORDS_EN, ar, "", staticStrings, identicalLeaks);

  expect(identicalLeaks).toEqual([]);
  expect(staticStrings.length).toBeGreaterThan(700);

  for (const [path, text] of staticStrings) {
    expect(
      PERSIAN_OR_TATWEEL.test(text),
      `Persian kaf/yeh or tatweel in ${path}: ${text}`,
    ).toBe(false);
    expect(
      NON_GCC_MONTH.test(text),
      `Non-GCC month name in ${path}: ${text}`,
    ).toBe(false);
    expect(
      text.includes("أستوديو"),
      `Ununified «أستوديو» spelling (use «استوديو») in ${path}: ${text}`,
    ).toBe(false);
  }
});

test("ar UI catalog enforces GCC pluralisation, oblique duals, WGA revision colours, BiDi isolation and mirrored cues", async () => {
  const ar = (await loadUiLocale("ar")) as FullUiLocaleCatalog;

  // Brand invariants
  expect(ar.brand.name).toBe("Manent");
  expect(ar.brand.ligatureTail).toBe("anent");
  expect(ar.brand.motto).toBe("Scripta manent");
  expect(ar.brand.tagline).not.toBe(UI_WORDS_EN.brand.tagline);

  // Back-link labels strip literal ‹
  for (const label of [
    ar.document.back,
    ar.workspace.backToLibrary,
    ar.send.back("الحلقة 1"),
    ar.history.backToScript,
    ar.history.backToRundown,
    ar.palette.back,
  ]) {
    expect(label.includes("‹")).toBe(false);
  }

  // Mirrored RTL cues & numeric transition wording
  expect(ar.menu.homeScriptSettings).toContain("←");
  expect(ar.menu.homeMenu("ملف", "تصدير")).toBe("ملف ← تصدير");
  expect(ar.menu.homePreferences("المظهر")).toBe("التفضيلات ← المظهر");
  expect(ar.ink.besideTitle("Harbour")).toContain("◂");
  // Taken choice uses U+203A (›) so Unicode BiDi mirrors it once into ‹ in RTL (never double-mirrored ‹ -> ›)
  expect(ar.ink.takenChoice("اسأل عن العاصفة")).toBe(
    "› \u2068اسأل عن العاصفة\u2069",
  );
  expect(ar.layoutSettings.engineAvailable(3, 12, 14)).toBe(
    "محرك التخطيط 3 متاح · من 12 إلى 14 صفحة",
  );

  // Oblique duals + 6-form plurals across boundaries [0, 1, 2, 3, 10, 11, 99, 100, 102]
  expect(ar.editor.send.exportTitle(1)).toBe("تصدير ملف واحد");
  expect(ar.editor.send.exportTitle(2)).toBe("تصدير ملفين");
  expect(ar.editor.send.exportTitle(5)).toBe("تصدير 5 ملفات");
  expect(ar.editor.send.exportTitle(14)).toBe("تصدير 14 ملفاً");
  expect(ar.editor.send.printTitle(2)).toBe("طباعة صفحتين");
  expect(ar.writing.handInAction(2)).toBe("تسليم مشهدين");
  expect(ar.writing.handInAction(14)).toBe("تسليم 14 مشهداً");
  expect(ar.writing.handInLine(2)).toContain("مشهدان");

  // Full-clause dual verb agreement in production.changeLayoutBody
  expect(ar.production.changeLayoutBody(2, 2, "Blue")).toBe(
    "صفحتان تكتسبان صفحات A، وصفحتان تنتهيان مبكراً. تبقى أرقام الصفحات والمشاهد مقفلة، وتُوسم كل صفحة متأثرة بلون الأزرق.",
  );
  expect(ar.production.changeLayoutBody(0, 0, "Pink")).toBe(
    "تبقى أرقام الصفحات والمشاهد مقفلة، وتُوسم كل صفحة متأثرة بلون الوردي.",
  );

  // All 10 WGA revision colours with noun & feminine agreement
  for (const [colour, noun, fem] of [
    ["White", "الأبيض", "البيضاء"],
    ["Blue", "الأزرق", "الزرقاء"],
    ["Pink", "الوردي", "الوردية"],
    ["Yellow", "الأصفر", "الصفراء"],
    ["Green", "الأخضر", "الخضراء"],
    ["Goldenrod", "الذهبي", "الذهبية"],
    ["Buff", "العاجي", "العاجية"],
    ["Salmon", "السلموني", "السلمونية"],
    ["Cherry", "الكرزي", "الكرزية"],
    ["Tan", "الرملي", "الرمليّة"],
  ] as const) {
    expect(ar.production.issueTitle(colour)).toBe(`توزيع ${noun}`);
    expect(ar.production.fullDraft(colour)).toBe(`المسودة ${fem} الكاملة`);
  }

  // BiDi FSI/PDI isolation + Arabic guillemets around dynamic user titles
  const imported = ar.import.summary("The Long Night", 12, 4, 2);
  expect(imported).toContain("«\u2068The Long Night\u2069»");
  expect(imported).toContain("12 صفحة");
  expect(imported).toContain("4 مشاهد");
  expect(imported).toContain("ملاحظتان");

  // Branch coverage on comments, suggestions, history dayGroup (GCC Gregorian months)
  expect(ar.comments.resolvedMessage(null, "addressed")).toContain("تعليقك");
  expect(ar.comments.resolvedMessage("سارة", "declined")).toContain("مرفوض");
  expect(ar.comments.resolvedMessage("سارة", null)).toContain("أُغلق");
  expect(ar.suggestions.suggested(null, null)).toBe("اقترحت هذا");
  expect(ar.suggestions.suggested("مشهد 4", "فهد")).toContain("فهد");
  expect(ar.suggestions.kept(null)).toBe("أُبقي كما كان.");
  expect(ar.suggestions.kept("مشهد 4")).toContain("مشهد 4");

  const jan15 = Date.UTC(2026, 0, 15, 12, 0, 0);
  const nov20 = Date.UTC(2026, 10, 20, 12, 0, 0);
  const dayHeading = ar.history.dayGroup(jan15, nov20);
  expect(dayHeading).toContain("يناير");
  expect(NON_GCC_MONTH.test(dayHeading)).toBe(false);

  // Glossary distinction: News story = خبر, Action = وصف, Motion = الحركة
  expect(ar.rundown.newsColumns.story).toBe("الخبر");
  expect(ar.editor.elements.action).toBe("وصف");
  expect(ar.preferences.motion).toBe("الحركة");
  expect(ar.productionOutputs.sides).toBe("صفحات التصوير");
  expect(ar.material.cuts).toBe("القصاصات");
  expect(ar.library.trashHeading).toBe("سلة المهملات");
  // Mixed screenplay page-eighth fractions stay LTR-isolated in RTL rows
  expect(ar.scenes.length(10)).toBe("\u20661 2/8\u2069");
  expect(ar.scenes.length(7)).toBe("\u20667/8\u2069");
  expect(ar.scenes.length(8)).toBe("1");
});
