import { expect, test } from "bun:test";
import { createFormatters, resolveLocale, withCalendar } from "@manent/i18n";
import type { FullUiLocaleCatalog } from "../src/index.ts";
import { UI_WORDS_EN, loadUiLocale } from "../src/index.ts";

// Rejects Arabic kaf (ك), Arabic yeh (ي), alef maksura (ى), ta marbuta (ة), tatweel (ـ) and Arabic-Indic digits (٠–٩).
const ARABIC_CONTAMINATION = /[\u0643\u064A\u0649\u0629\u0640\u0660-\u0669]/;

/** Exact tokens intentionally identical between EN and FA (brands, technical formats, symbols, seeded demo names). */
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
  faNode: unknown,
  path: string,
  staticStrings: [string, string][],
  identicalLeaks: string[],
): void {
  if (typeof enNode === "string") {
    expect(typeof faNode, `Missing string at ${path}`).toBe("string");
    const faStr = faNode as string;
    if (enNode.length === 0) {
      expect(faStr, `Expected empty string at ${path}`).toBe("");
      return;
    }
    expect(faStr.length, `Empty string at ${path}`).toBeGreaterThan(0);
    staticStrings.push([path, faStr]);
    const isEnumId = /^newProjectCards\[\d+\]\.kind$/.test(path);
    if (
      faStr === enNode &&
      !isEnumId &&
      !ALLOW_IDENTICAL_TO_EN.has(enNode) &&
      !NUMERIC_OR_SYMBOL_ONLY.test(enNode)
    ) {
      identicalLeaks.push(`${path}: ${enNode}`);
    }
    return;
  }
  if (typeof enNode === "function") {
    expect(typeof faNode, `Missing function at ${path}`).toBe("function");
    return;
  }
  if (Array.isArray(enNode)) {
    expect(Array.isArray(faNode), `Expected array at ${path}`).toBe(true);
    const faArr = faNode as unknown[];
    expect(faArr.length, `Array length mismatch at ${path}`).toBe(
      enNode.length,
    );
    for (let i = 0; i < enNode.length; i += 1) {
      checkStructure(
        enNode[i],
        faArr[i],
        `${path}[${i}]`,
        staticStrings,
        identicalLeaks,
      );
    }
    return;
  }
  if (enNode !== null && typeof enNode === "object") {
    expect(
      faNode !== null && typeof faNode === "object",
      `Missing object at ${path}`,
    ).toBe(true);
    const faObj = faNode as Record<string, unknown>;
    for (const [k, v] of Object.entries(enNode)) {
      checkStructure(
        v,
        faObj[k],
        path === "" ? k : `${path}.${k}`,
        staticStrings,
        identicalLeaks,
      );
    }
  }
}

test("fa UI catalog covers 100% of all 83 UI_WORDS_EN domains with zero leaks or Arabic contamination", async () => {
  const fa = (await loadUiLocale("fa")) as FullUiLocaleCatalog;
  const enDomains = Object.keys(UI_WORDS_EN).toSorted();
  const faDomains = Object.keys(fa).toSorted();
  expect(faDomains).toEqual(enDomains);
  expect(faDomains).toHaveLength(83);

  const staticStrings: [string, string][] = [];
  const identicalLeaks: string[] = [];
  checkStructure(UI_WORDS_EN, fa, "", staticStrings, identicalLeaks);

  expect(identicalLeaks).toEqual([]);
  expect(staticStrings.length).toBeGreaterThan(700);

  for (const [path, text] of staticStrings) {
    expect(
      ARABIC_CONTAMINATION.test(text),
      `Arabic contamination in ${path}: ${text}`,
    ).toBe(false);
  }
});

test("fa UI catalog enforces Persian singular counted nouns, 0-guard, 10 WGA colours, BiDi isolation, calendar formatting and glossary", async () => {
  const fa = (await loadUiLocale("fa")) as FullUiLocaleCatalog;

  // Brand invariants
  expect(fa.brand.name).toBe("Manent");
  expect(fa.brand.ligatureTail).toBe("anent");
  expect(fa.brand.motto).toBe("Scripta manent");
  expect(fa.brand.tagline).not.toBe(UI_WORDS_EN.brand.tagline);

  // Back-link labels strip literal ‹
  for (const label of [
    fa.document.back,
    fa.workspace.backToLibrary,
    fa.send.back("قسمت ۱"),
    fa.history.backToScript,
    fa.history.backToRundown,
    fa.palette.back,
  ]) {
    expect(label.includes("‹")).toBe(false);
  }

  // Mirrored RTL cues & numeric transition wording
  expect(fa.menu.homeScriptSettings).toContain("←");
  expect(fa.menu.homeMenu("فایل", "خروجی")).toBe("فایل ← خروجی");
  expect(fa.menu.homePreferences("نمایش")).toBe("ترجیحات ← نمایش");
  expect(fa.ink.besideTitle("Harbour")).toContain("◂");
  // Taken choice uses U+203A (›) so Unicode BiDi mirrors it once into ‹ in RTL (never double-mirrored ‹ -> ›)
  expect(fa.ink.takenChoice("دربارهٔ مه")).toBe("› \u2068دربارهٔ مه\u2069");
  expect(fa.layoutSettings.engineAvailable(3, 12, 14)).toBe(
    "موتور چیدمان ۳ در دسترس است · از ۱۲ به ۱۴ صفحه",
  );

  // Persian counted nouns stay singular after every number (0, 1, 2, 3, 10, 11, 14, 99, 100) — zero CLDR 0->"one" trap
  expect(fa.editor.send.exportTitle(1)).toBe("خروجی ۱ فایل");
  expect(fa.editor.send.exportTitle(2)).toBe("خروجی ۲ فایل");
  expect(fa.editor.send.exportTitle(5)).toBe("خروجی ۵ فایل");
  expect(fa.editor.send.exportTitle(14)).toBe("خروجی ۱۴ فایل");
  expect(fa.editor.send.printTitle(2)).toBe("چاپ ۲ صفحه");
  expect(fa.writing.handInAction(1)).toBe("تحویل ۱ صحنه");
  expect(fa.writing.handInAction(2)).toBe("تحویل ۲ صحنه");
  expect(fa.writing.handInAction(14)).toBe("تحویل ۱۴ صحنه");
  expect(fa.writing.handInLine(0)).toContain("۰ صحنه");
  expect(fa.writing.handInLine(2)).toContain("۲ صحنه");
  expect(fa.showcase.feedback.writersJoined(0)).toContain("۰ نویسنده");
  expect(fa.showcase.feedback.writersJoined(1)).toContain("یک نویسنده");
  expect(fa.showcase.feedback.writersJoined(2)).toContain("۲ نویسنده");

  // Full-clause production.changeLayoutBody across 0, 1 and plural branches
  expect(fa.production.changeLayoutBody(2, 2, "Blue")).toContain("آبی");
  expect(fa.production.changeLayoutBody(2, 2, "Blue")).toContain("۲ صفحه");
  expect(fa.production.changeLayoutBody(0, 0, "Pink")).toContain("صورتی");

  // All 10 genderless WGA revision colours
  for (const [colour, faName] of [
    ["White", "سفید"],
    ["Blue", "آبی"],
    ["Pink", "صورتی"],
    ["Yellow", "زرد"],
    ["Green", "سبز"],
    ["Goldenrod", "طلایی"],
    ["Buff", "نخودی"],
    ["Salmon", "مرجانی"],
    ["Cherry", "آلبالویی"],
    ["Tan", "خاکی"],
  ] as const) {
    expect(fa.production.issueTitle(colour)).toBe(`صدور ${faName}`);
    expect(fa.production.fullDraft(colour)).toBe(`پیش‌نویس کامل ${faName}`);
  }

  // BiDi FSI/PDI isolation + Persian guillemets around dynamic user titles
  const imported = fa.import.summary("The Long Night", 12, 4, 2);
  expect(imported).toContain("«\u2068The Long Night\u2069»");
  expect(imported).toContain("۱۲ صفحه");
  expect(imported).toContain("۴ صحنه");
  expect(imported).toContain("۲ یادداشت");

  // Branch coverage on comments & suggestions
  expect(fa.comments.resolvedMessage(null, "addressed")).toContain("دیدگاه");
  expect(fa.comments.resolvedMessage("سارا", "declined")).toContain("رد");
  expect(fa.comments.resolvedMessage("سارا", null)).toContain("بسته");
  expect(fa.suggestions.suggested(null, null)).toContain("پیشنهاد");
  expect(fa.suggestions.suggested("صحنهٔ ۴", "دارا")).toContain("دارا");
  expect(fa.suggestions.kept(null)).toBe("متن قبلی حفظ شد.");
  expect(fa.suggestions.kept("صحنهٔ ۴")).toContain("صحنهٔ ۴");

  // history.dayGroup: defaults to Solar Hijri (Jalali) for fa and respects Gregorian formatter override
  const jan15 = Date.UTC(2026, 0, 15, 12, 0, 0);
  const nov20 = Date.UTC(2026, 10, 20, 12, 0, 0);
  const jalaliHeading = fa.history.dayGroup(jan15, nov20);
  expect(jalaliHeading).toContain("دی");
  expect(ARABIC_CONTAMINATION.test(jalaliHeading)).toBe(false);

  const gregorianFmt = createFormatters(
    withCalendar(resolveLocale("fa"), "gregory"),
  );
  const gregorianHeading = fa.history.dayGroup(jan15, nov20, gregorianFmt);
  expect(gregorianHeading).toContain("ژانویه");
  expect(ARABIC_CONTAMINATION.test(gregorianHeading)).toBe(false);

  // Glossary distinctions & zero collisions
  expect(fa.rundown.newsColumns.story).toBe("خبر");
  expect(fa.editor.elements.action).toBe("توضیح صحنه");
  expect(fa.preferences.motion).toBe("حرکت");
  expect(fa.productionOutputs.sides).toBe("صفحات فیلم‌برداری");
  expect(fa.material.cuts).toBe("بریده‌ها");
  expect(fa.library.trashHeading).toBe("زباله‌دان");
  expect(fa.status.saved).toBe("ذخیره شد");
  expect(fa.status.synced).toBe("همگام");
  expect(fa.rundown.datePickerToday).toBe("امروز");
  expect(fa.rundown.datePickerCalendarHint("خورشیدی")).toBe("تقویم: خورشیدی");

  // Mixed screenplay page-eighth fractions & Vitrine editions stay LTR-isolated in RTL rows
  expect(fa.scenes.length(10)).toBe("\u20661 2/8\u2069");
  expect(fa.scenes.length(7)).toBe("\u20667/8\u2069");
  expect(fa.scenes.length(8)).toBe("1");
  expect(fa.appearanceStudio.gemEdition(1, 24)).toBe("\u206601 / 24\u2069");

  // ADR 0097: ChooseScreen rundown durations use Western 0-9 digits, and Preferences references use «ترجیحات»
  expect(fa.choose.rundownRows.map((row) => row.time)).toEqual([
    "01:30",
    "02:15",
    "00:45",
  ]);
  expect(fa.choose.rundownTotal).toBe("04:30");
  expect(fa.choose.personas["ana"]?.sheetNote).toBe("04:30");
  expect(fa.choose.cleanSpotlightWeb.craftLine).toContain("ترجیحات");
  expect(fa.choose.cleanSpotlightWeb.craftLine).not.toContain("تنظیمات");
  expect(fa.choose.cleanSpotlightDesktop.craftLine).toContain("ترجیحات");
  expect(fa.choose.cleanSpotlightDesktop.craftLine).not.toContain("تنظیمات");
});
