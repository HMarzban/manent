import { expect, test } from "bun:test";
import {
  CORE_PALETTE_IDS,
  DESKTOP_WORDS_EN,
  EMPTY_CORE_OVERLAY,
  EN_RESOLVED,
  LOCALE_IDS,
  LOCALE_META,
  createFormatters,
  createI18nStore,
  desktopWordsFor,
  enFormatters,
  initialsOf,
  isLocaleId,
  isLocalePreference,
  loadCoreLocale,
  negotiateLocale,
  normalizeArabicSearch,
  normalizeSearchText,
  resolveCommandLabel,
  resolveLocale,
  resolvePaletteCopy,
  resolveSettingChoiceLabel,
  resolveSettingDescription,
  resolveSettingLabel,
  resolveSubmenuLabel,
  resolveWhyNot,
  selectPlural,
} from "../src/index.ts";
import type { ArabicPluralForms, CoreLocaleOverlay } from "../src/index.ts";

const TUE_17_NOV_2026_14_10 = new Date(2026, 10, 17, 14, 10, 5).getTime();

test("locale registry and type guards cover en, ar, fr, es, fa", () => {
  expect(LOCALE_IDS).toEqual(["en", "ar", "fr", "es", "fa"]);
  expect(LOCALE_IDS.map((id) => LOCALE_META[id].dir)).toEqual([
    "ltr",
    "rtl",
    "ltr",
    "ltr",
    "rtl",
  ]);
  expect(LOCALE_META.ar.intlTag).toBe("ar-u-ca-gregory-nu-latn");
  expect(LOCALE_META.ar.weekdayStyle).toBe("long");
  expect(LOCALE_META.ar.autonym).toBe("العربية");
  expect(LOCALE_META.fr.autonym).toBe("Français");
  expect(LOCALE_META.es.autonym).toBe("Español");
  expect(LOCALE_META.fa).toEqual({
    id: "fa",
    bcp47: "fa-IR",
    intlTag: "fa-u-ca-persian-nu-arabext",
    dir: "rtl",
    autonym: "فارسی",
    englishName: "Persian",
    weekStart: 6,
    weekdayStyle: "short",
    defaultDateFormat: "dmy",
    defaultCalendar: "persian",
    numberingSystem: "arabext",
  });
  expect(CORE_PALETTE_IDS.length).toBe(24);
  expect([
    isLocaleId("ar"),
    isLocaleId("fa"),
    isLocaleId("de"),
    isLocaleId(null),
    isLocalePreference("system"),
    isLocalePreference("es"),
    isLocalePreference("fa"),
    isLocalePreference("de"),
  ]).toEqual([true, true, false, false, true, true, true, false]);
});

test("BCP-47 negotiation resolves GCC Arabic, French, Spanish, Persian and English fallback", () => {
  expect([
    negotiateLocale(["ar-AE", "en-US"]),
    negotiateLocale(["ar-QA"]),
    negotiateLocale(["ar-SA"]),
    negotiateLocale(["ar-KW"]),
    negotiateLocale(["ar-BH"]),
    negotiateLocale(["ar-OM"]),
    negotiateLocale(["fr-CA"]),
    negotiateLocale(["es-419"]),
    negotiateLocale(["es-MX"]),
    negotiateLocale(["fa-IR"]),
    negotiateLocale(["fa-AF"]),
    negotiateLocale(["de-DE", "ja-JP"]),
    negotiateLocale(["de-DE", "fr-BE"]),
    negotiateLocale([]),
  ]).toEqual([
    "ar",
    "ar",
    "ar",
    "ar",
    "ar",
    "ar",
    "fr",
    "es",
    "es",
    "fa",
    "fa",
    "en",
    "fr",
    "en",
  ]);

  // UAE week starts Monday (1); other GCC countries and bare Arabic start Sunday (0); Persian starts Saturday (6).
  expect(resolveLocale("system", ["ar-AE"]).weekStart).toBe(1);
  expect(resolveLocale("system", ["ar-AE"]).regionalTag).toBe("ar-AE");
  expect(resolveLocale("system", ["ar-SA"]).weekStart).toBe(0);
  expect(resolveLocale("system", ["ar-QA"]).weekStart).toBe(0);
  expect(resolveLocale("ar", ["ar-AE"]).weekStart).toBe(1);
  expect(resolveLocale("ar", []).weekStart).toBe(0);
  expect(resolveLocale("fr", []).weekStart).toBe(1);
  expect(resolveLocale("es", []).weekStart).toBe(1);
  expect(resolveLocale("fa", ["fa-IR"]).weekStart).toBe(6);
  expect(resolveLocale("fa", ["fa-IR"]).calendar).toBe("persian");
  expect(resolveLocale("fa", []).intlTag).toBe("fa-u-ca-persian-nu-arabext");
  expect(resolveLocale("system", [])).toBe(EN_RESOLVED);
});

test("Intl formatters pin GCC Gregorian Arabic with Western digits and RAE Spanish grouping", () => {
  const ar = createFormatters(resolveLocale("ar", ["ar-SA"]));
  const en = enFormatters();
  const fr = createFormatters(resolveLocale("fr"));
  const es = createFormatters(resolveLocale("es"));

  // Arabic uses Western 0-9 numerals, Gregorian months and full weekday with definite article الـ
  expect(ar.formatCount(1212)).toBe("1,212");
  expect(ar.formatDay(TUE_17_NOV_2026_14_10)).toBe("الثلاثاء");
  expect(ar.formatDate(TUE_17_NOV_2026_14_10)).toBe("17 نوفمبر");
  expect(ar.formatTime(TUE_17_NOV_2026_14_10)).toBe("14:10");
  expect(ar.formatClockTime(TUE_17_NOV_2026_14_10)).toBe("14:10:05");
  expect(ar.formatPosition(3, 17)).toBe("3 من 17");
  expect(
    ar.formatWhen(TUE_17_NOV_2026_14_10 - 2 * 60_000, TUE_17_NOV_2026_14_10),
  ).toBe("قبل دقيقتين");
  expect(
    ar.formatWhen(TUE_17_NOV_2026_14_10 - 5 * 3_600_000, TUE_17_NOV_2026_14_10),
  ).toBe("قبل 5 ساعات");

  // English canonical formatting matches existing interface rules
  expect(en.formatCount(1212)).toBe("1,212");
  expect(en.formatDay(TUE_17_NOV_2026_14_10)).toBe("Tue");
  expect(en.formatDate(TUE_17_NOV_2026_14_10)).toBe("17 Nov");
  expect(en.joinNames(["Dana", "Sam", "Priya"])).toBe("Dana, Sam and Priya");
  expect(en.formatDuration(245_000)).toBe("4:05");
  expect(en.formatDuration(3_727_000)).toBe("1:02:07");

  // French & canonical Spanish (RAE 4-digit ungrouped, 5-digit grouped)
  expect(fr.formatPosition(3, 17)).toBe("3 sur 17");
  expect(es.formatCount(1212)).toBe("1212");
  expect(es.formatCount(12345)).toBe("12.345");
  expect(es.formatPosition(3, 17)).toBe("3 de 17");
});

test("selectPlural selects all six Arabic CLDR categories and routes French zero to one", () => {
  const arForms: ArabicPluralForms = {
    zero: "لا صفحات",
    one: "صفحة واحدة",
    two: "صفحتان",
    few: (c) => `${c} صفحات`,
    many: (c) => `${c} صفحة`,
    other: (c) => `${c} صفحة`,
  };
  expect(
    [0, 1, 2, 3, 10, 11, 99, 100, 102].map((n) =>
      selectPlural("ar", n, arForms, String),
    ),
  ).toEqual([
    "لا صفحات",
    "صفحة واحدة",
    "صفحتان",
    "3 صفحات",
    "10 صفحات",
    "11 صفحة",
    "99 صفحة",
    "100 صفحة",
    "102 صفحة",
  ]);

  const frForms = {
    one: (c: string) => `${c} page`,
    other: (c: string) => `${c} pages`,
  };
  expect([0, 1, 2].map((n) => selectPlural("fr", n, frForms, String))).toEqual([
    "0 page",
    "1 page",
    "2 pages",
  ]);
  expect([0, 1, 2].map((n) => selectPlural("fa", n, frForms, String))).toEqual([
    "0 page",
    "1 page",
    "2 pages",
  ]);
});

test("search normalisation folds Arabic/Persian variants and Latin diacritics, and initialsOf keeps Arabic single-grapheme", () => {
  expect(normalizeArabicSearch("أَخْبارُ المساءِ — گتاب کريم ة ى")).toBe(
    "اخبار المساء — گتاب كريم ه ي",
  );
  expect(normalizeArabicSearch("plain ascii")).toBe("plain ascii");
  expect(normalizeSearchText("  Édition  spéciale\u200cN°1 ")).toBe(
    "edition speciale n°1",
  );
  expect(normalizeSearchText("المَلِكَة")).toBe("الملكه");

  expect(
    [
      "Dana Reyes",
      "Yuki",
      "A. C.",
      "priya nair",
      "",
      "محمد العتيبي",
      "مُحمد بن راشد",
      "Dr. محمد",
      "Élodie Moreau",
    ].map(initialsOf),
  ).toEqual(["DR", "Y", "AC", "PN", "", "م", "م", "D", "ÉM"]);
});

test("store, desktop words, lazy loader and overlay resolvers work cleanly", async () => {
  expect(desktopWordsFor("en")).toBe(DESKTOP_WORDS_EN);
  for (const id of LOCALE_IDS) {
    const words = desktopWordsFor(id);
    expect(words.aboutMenu.length).toBeGreaterThan(0);
    expect(words.quit.length).toBeGreaterThan(0);
  }

  expect(await loadCoreLocale("en")).toBe(EMPTY_CORE_OVERLAY);
  for (const id of ["ar", "fr", "es", "fa"] as const) {
    const overlay = await loadCoreLocale(id);
    expect(typeof overlay.settings).toBe("object");
    expect(typeof overlay.pointers).toBe("object");
    expect(typeof overlay.palettes).toBe("object");
    expect(typeof overlay.commands).toBe("object");
    expect(typeof overlay.submenus).toBe("object");
    expect(typeof overlay.whyNot).toBe("object");
    expect(typeof overlay.keyLabels).toBe("object");
  }
  const arOverlay = await loadCoreLocale("ar");
  expect(Object.keys(arOverlay.palettes)).toHaveLength(CORE_PALETTE_IDS.length);

  const store = createI18nStore();
  let notifications = 0;
  const unsub = store.subscribe(() => {
    notifications += 1;
  });
  const sampleOverlay: CoreLocaleOverlay = {
    ...EMPTY_CORE_OVERLAY,
    settings: {
      "appearance.theme": {
        label: "المظهر",
        description: "وصف المظهر",
        choices: { dark: "داكن" },
      },
    },
    palettes: {
      hyperdrive: {
        name: "شمسان توأمان",
        badge: "فيلم",
        tagline: "شعار",
        whisper: "همسة",
      },
    },
    commands: {
      "view.reflow": { label: "عرض متدفق", labelActive: "إغلاق العرض المتدفق" },
    },
    whyNot: { "needs edit access": "يحتاج إلى صلاحية التحرير" },
    submenus: { theme: "المظهر" },
  };

  store.applyLocale("ar", resolveLocale("ar"), sampleOverlay);
  expect(notifications).toBe(1);
  expect(store.getSnapshot().resolved.dir).toBe("rtl");
  expect(resolveSettingLabel(sampleOverlay, "appearance.theme", "Theme")).toBe(
    "المظهر",
  );
  expect(
    resolveSettingDescription(sampleOverlay, "appearance.theme", "Desc"),
  ).toBe("وصف المظهر");
  expect(
    resolveSettingChoiceLabel(
      sampleOverlay,
      "appearance.theme",
      "dark",
      "Dark",
    ),
  ).toBe("داكن");
  expect(
    resolveSettingChoiceLabel(
      sampleOverlay,
      "appearance.language",
      "fa",
      "Persian",
    ),
  ).toBe("فارسی");
  expect(
    resolveSettingChoiceLabel(
      sampleOverlay,
      "appearance.palette",
      "hyperdrive",
      "Twin suns",
    ),
  ).toBe("شمسان توأمان");
  expect(resolvePaletteCopy(sampleOverlay, "hyperdrive")?.name).toBe(
    "شمسان توأمان",
  );
  expect(
    resolveCommandLabel(sampleOverlay, "view.reflow", "Reflow", true),
  ).toBe("إغلاق العرض المتدفق");
  expect(resolveWhyNot(sampleOverlay, "needs edit access")).toBe(
    "يحتاج إلى صلاحية التحرير",
  );
  expect(resolveSubmenuLabel(sampleOverlay, "theme", "Theme")).toBe("المظهر");

  store.setPendingLocale("ar");
  expect(store.getSnapshot().pendingLocale).toBe("ar");
  store.setLoading(true);
  expect(store.getSnapshot().loading).toBe(true);
  unsub();
});
