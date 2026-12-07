import { expect, test } from "bun:test";
import {
  CORE_PALETTE_IDS,
  DESKTOP_WORDS_BY_LOCALE,
  loadCoreLocale,
  normalizeSearchText,
  resolvePaletteCopy,
} from "../src/index.ts";

// Rejects Arabic kaf (ك), Arabic yeh (ي), alef maksura (ى), ta marbuta (ة), tatweel (ـ) and Arabic-Indic digits (٠–٩).
const ARABIC_CONTAMINATION = /[\u0643\u064A\u0649\u0629\u0640\u0660-\u0669]/;
const PERSIAN_CHAR = /[\u0600-\u06FF]/;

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

test("fa CoreLocaleOverlay translates all 24 studio themes with distinct names and valid Persian orthography", async () => {
  const overlay = await loadCoreLocale("fa");
  const seenNames = new Set<string>();

  for (const id of CORE_PALETTE_IDS) {
    const entry = overlay.palettes[id];
    expect(entry).toBeDefined();
    expect(entry!.name.trim().length).toBeGreaterThan(0);
    expect(entry!.badge.trim().length).toBeGreaterThan(0);
    expect(entry!.tagline.trim().length).toBeGreaterThan(0);
    expect(entry!.whisper.trim().length).toBeGreaterThan(0);
    expect(PERSIAN_CHAR.test(entry!.name)).toBe(true);
    expect(PERSIAN_CHAR.test(entry!.tagline)).toBe(true);
    expect(PERSIAN_CHAR.test(entry!.whisper)).toBe(true);
    expect(seenNames.has(entry!.name)).toBe(false);
    seenNames.add(entry!.name);

    expect(resolvePaletteCopy(overlay, id)).toEqual(entry!);
  }
});

test("fa CoreLocaleOverlay includes all seam keys, multi-calendar choices, studio synonyms and zero Arabic contamination", async () => {
  const overlay = await loadCoreLocale("fa");

  // All 8 canonical SubmenuIds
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
    expect(PERSIAN_CHAR.test(overlay.submenus[submenuId]!)).toBe(true);
  }

  // All 14 canonical keyLabels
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

  // Boolean setting toggle prefixes + Language & Calendar preferences
  expect(overlay.commands["setting._turnOn"]?.label).toBe("روشن کردن");
  expect(overlay.commands["setting._turnOff"]?.label).toBe("خاموش کردن");
  expect(overlay.commands["app.preferencesLanguage"]?.label).toBeDefined();
  expect(overlay.settings["appearance.language"]?.label).toBeDefined();
  expect(overlay.settings["appearance.calendar"]?.choices).toEqual({
    auto: "خودکار",
    gregory: "میلادی",
    persian: "خورشیدی",
    "islamic-umalqura": "قمری",
  });

  // Persian broadcast/cinema/studio synonym search coverage
  const allKeywords = Object.values(overlay.commands).flatMap(
    (entry) => entry.keywords ?? [],
  );
  const normalizedKeywords = allKeywords.map(normalizeSearchText);
  for (const rawSynonym of [
    "راندان",
    "کنداکتور",
    "تله‌پرامپتر",
    "اتوکیو",
    "کایرون",
    "سایدز",
    "اسکریپت",
  ]) {
    const synonym = normalizeSearchText(rawSynonym);
    expect(
      normalizedKeywords.some((kw) => kw.includes(synonym)),
      `Missing Persian command synonym: ${rawSynonym}`,
    ).toBe(true);
  }

  // Zero Arabic kaf/yeh/alef-maksura/ta-marbuta/tatweel/Arabic-Indic digits
  const allEntries = [
    ...collectStrings(overlay, "core.fa"),
    ...collectStrings(DESKTOP_WORDS_BY_LOCALE.fa, "desktop.fa"),
  ];
  expect(allEntries.length).toBeGreaterThan(500);

  for (const [path, text] of allEntries) {
    expect(
      ARABIC_CONTAMINATION.test(text),
      `Arabic contamination in ${path}: ${text}`,
    ).toBe(false);
  }
});
