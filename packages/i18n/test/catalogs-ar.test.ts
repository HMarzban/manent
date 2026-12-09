import { expect, test } from "bun:test";
import {
  CORE_PALETTE_IDS,
  DESKTOP_WORDS_BY_LOCALE,
  loadCoreLocale,
  normalizeSearchText,
  resolvePaletteCopy,
} from "../src/index.ts";

const PERSIAN_OR_TATWEEL = /[\u06A9\u06CC\u0640]/;
const NON_GCC_MONTH =
  /(?:^|[^\u0600-\u06FF])(?:كانون|شباط|آذار|نيسان|أيار|حزيران|تموز|آب|أيلول|تشرين|جانفي|فيفري|أفريل|ماي|جوان|جويلية|أوت)(?=$|[^\u0600-\u06FF])/;
const ARABIC_CHAR = /[\u0600-\u06FF]/;

function collectStrings(value: unknown, prefix = ""): [string, string][] {
  if (typeof value === "string") return [[prefix, value]];
  if (Array.isArray(value)) {
    return value.flatMap((item, i) => collectStrings(item, `${prefix}[${i}]`));
  }
  if (value !== null && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) =>
      collectStrings(v, prefix === "" ? k : `${prefix}.${k}`),
    );
  }
  return [];
}

test("ar CoreLocaleOverlay translates all 24 studio themes with distinct names and valid orthography", async () => {
  const overlay = await loadCoreLocale("ar");
  const seenNames = new Set<string>();

  for (const id of CORE_PALETTE_IDS) {
    const entry = overlay.palettes[id];
    expect(entry).toBeDefined();
    expect(entry!.name.trim().length).toBeGreaterThan(0);
    expect(entry!.badge.trim().length).toBeGreaterThan(0);
    expect(entry!.tagline.trim().length).toBeGreaterThan(0);
    expect(entry!.whisper.trim().length).toBeGreaterThan(0);
    expect(ARABIC_CHAR.test(entry!.name)).toBe(true);
    expect(ARABIC_CHAR.test(entry!.tagline)).toBe(true);
    expect(ARABIC_CHAR.test(entry!.whisper)).toBe(true);
    expect(seenNames.has(entry!.name)).toBe(false);
    seenNames.add(entry!.name);

    expect(resolvePaletteCopy(overlay, id)).toEqual(entry!);
  }
});

test("ar CoreLocaleOverlay includes all Slice 2 seam keys, bilingual GCC synonyms and clean orthography", async () => {
  const overlay = await loadCoreLocale("ar");

  // All 8 canonical Slice 2 SubmenuIds
  for (const submenuId of [
    "zoom",
    "theme",
    "interface_size",
    "revision_marks",
    "writing",
    "tools",
    "start_from",
    "outline",
  ]) {
    expect(overlay.submenus[submenuId]).toBeDefined();
    expect(ARABIC_CHAR.test(overlay.submenus[submenuId]!)).toBe(true);
  }

  // All 14 canonical Slice 2 keyLabels
  for (const key of [
    "Mod",
    "Control",
    "Alt",
    "Shift",
    "Enter",
    "Backspace",
    "Escape",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Space",
    "Tab",
    "Delete",
  ]) {
    expect(overlay.keyLabels[key]).toBeDefined();
  }

  // Boolean setting toggle prefixes + Language preferences command
  expect(overlay.commands["setting._turnOn"]?.label).toBe("تفعيل");
  expect(overlay.commands["setting._turnOff"]?.label).toBe("إيقاف");
  expect(overlay.commands["app.preferencesLanguage"]?.label).toBeDefined();
  expect(overlay.settings["appearance.language"]?.label).toBeDefined();

  // GCC broadcast/studio synonym search coverage
  const allKeywords = Object.values(overlay.commands).flatMap(
    (entry) => entry.keywords ?? [],
  );
  const normalizedKeywords = allKeywords.map(normalizeSearchText);
  for (const synonym of ["رنداون", "برومبتر", "اوتوكيو", "سايدز"]) {
    expect(normalizedKeywords.some((kw) => kw.includes(synonym))).toBe(true);
  }

  // Zero Persian kaf/yeh, zero tatweel, zero Levantine/Maghrebi month names
  const allEntries = [
    ...collectStrings(overlay, "core.ar"),
    ...collectStrings(DESKTOP_WORDS_BY_LOCALE.ar, "desktop.ar"),
  ];
  expect(allEntries.length).toBeGreaterThan(500);

  for (const [path, text] of allEntries) {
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
