import { expect, test } from "bun:test";
import {
  CORE_PALETTE_IDS,
  desktopWordsFor,
  loadCoreLocale,
  resolveCommandLabel,
  resolvePaletteCopy,
  resolveSettingChoiceLabel,
  resolveSettingDescription,
  resolveSettingLabel,
  resolveSubmenuLabel,
  resolveWhyNot,
  selectPlural,
} from "../src/index.ts";
import { CORE_OVERLAY } from "../src/locales/fr/index.ts";

/** Exact NFD-folded French ADR 0032 banned word tokens (allows "terreur" and "ne génère"). */
const FR_BANNED_TOKENS = new Set([
  "erreur",
  "erreurs",
  "echec",
  "echecs",
  "echoue",
  "echouee",
  "echoues",
  "echouees",
  "echouer",
  "conflit",
  "conflits",
  "conflictuel",
  "conflictuelle",
  "reconstruire",
  "reconstruit",
  "reconstruite",
  "reconstruction",
  "reconstructions",
  "generation",
  "generations",
]);

const WORD_RE = /[\p{L}]+/gu;
const COMBINING_MARKS_RE = /[\u0300-\u036f]/g;

function findBannedFrenchTokens(text: string): string[] {
  const hits: string[] = [];
  for (const match of text.matchAll(WORD_RE)) {
    const folded = match[0]
      .normalize("NFD")
      .replace(COMBINING_MARKS_RE, "")
      .toLowerCase();
    if (FR_BANNED_TOKENS.has(folded)) hits.push(match[0]);
  }
  return hits;
}

function collectStrings(
  value: unknown,
  path: string,
  out: Array<{ path: string; text: string }>,
): void {
  if (typeof value === "string") {
    out.push({ path, text: value });
    return;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      collectStrings(value[i], `${path}[${i}]`, out);
    }
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const [key, entry] of Object.entries(value)) {
      collectStrings(entry, `${path}.${key}`, out);
    }
  }
}

test("loadCoreLocale('fr') loads the complete French core overlay", async () => {
  const loaded = await loadCoreLocale("fr");
  expect(loaded).toBe(CORE_OVERLAY);
  expect(Object.keys(loaded.settings).length).toBe(46);
  expect(Object.keys(loaded.pointers).length).toBe(13);
  expect(Object.keys(loaded.commands).length).toBeGreaterThan(150);
  expect(Object.keys(loaded.whyNot).length).toBeGreaterThan(30);
});

test("all 24 studio palettes are creatively transcreated in French", () => {
  const names = new Set<string>();
  const englishLeaks = new Set([
    "Twin suns",
    "Starlog",
    "Electric sheep",
    "Cold harbor",
    "Fifty-third",
    "Newsdesk",
    "Breaking desk",
    "Broadsheet",
    "Westmarch",
    "Clothbound",
    "Amber court",
    "Sea & ink",
    "Copperplate",
    "Ghost light",
    "Globe timber",
    "Velvet box",
    "Sound booth",
    "Reel to reel",
    "Night frequency",
    "Gilded die",
    "Crossroads",
  ]);

  for (const id of CORE_PALETTE_IDS) {
    const copy = resolvePaletteCopy(CORE_OVERLAY, id);
    expect(copy).not.toBeNull();
    expect(copy!.name.length).toBeGreaterThan(0);
    expect(copy!.badge.length).toBeGreaterThan(0);
    expect(copy!.tagline.length).toBeGreaterThan(0);
    expect(copy!.whisper.length).toBeGreaterThan(0);
    expect(englishLeaks.has(copy!.name)).toBe(false);
    names.add(copy!.name);

    // appearance.palette choices resolve cleanly from palettes without duplication
    expect(
      resolveSettingChoiceLabel(
        CORE_OVERLAY,
        "appearance.palette",
        id,
        "Fallback",
      ),
    ).toBe(copy!.name);
  }

  expect(names.size).toBe(24);
  expect(resolvePaletteCopy(CORE_OVERLAY, "studio")?.name).toBe("Studio");
  expect(resolvePaletteCopy(CORE_OVERLAY, "clothbound")?.name).toBe(
    "Pleine toile",
  );
  expect(resolvePaletteCopy(CORE_OVERLAY, "proscenium")?.name).toBe("Servante");
  expect(resolvePaletteCopy(CORE_OVERLAY, "nightfreq")?.name).toBe(
    "Fréquence de nuit",
  );
});

test("canonical submenus, keyLabels, setting helpers and resolvers work in French", () => {
  const canonicalSubmenus = [
    "zoom",
    "theme",
    "interface_size",
    "revision_marks",
    "writing",
    "tools",
    "start_from",
    "outline",
  ] as const;
  for (const id of canonicalSubmenus) {
    const label = resolveSubmenuLabel(CORE_OVERLAY, id, "FALLBACK");
    expect(label).not.toBe("FALLBACK");
    expect(label.length).toBeGreaterThan(0);
  }
  expect(resolveSubmenuLabel(CORE_OVERLAY, "outline", "Outline")).toBe(
    "Séquencier",
  );

  const canonicalKeys = [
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
  ] as const;
  for (const key of canonicalKeys) {
    expect(CORE_OVERLAY.keyLabels[key]).toBeDefined();
    expect(CORE_OVERLAY.keyLabels[key]!.length).toBeGreaterThan(0);
  }

  expect(CORE_OVERLAY.commands["setting._turnOn"]?.label).toBe("Activer");
  expect(CORE_OVERLAY.commands["setting._turnOff"]?.label).toBe("Désactiver");
  expect(CORE_OVERLAY.commands["app.preferencesLanguage"]?.label).toBe(
    "Préférences\u00a0: Langue",
  );

  expect(
    resolveSettingLabel(CORE_OVERLAY, "appearance.language", "Language"),
  ).toBe("Langue de l’interface");
  expect(
    resolveSettingDescription(CORE_OVERLAY, "appearance.language", "fallback"),
  ).not.toBe("fallback");
  expect(
    resolveCommandLabel(
      CORE_OVERLAY,
      "outline.startScript",
      "Start script from outline",
      false,
    ),
  ).toBe("Démarrer le script depuis le séquencier");
  expect(resolveCommandLabel(CORE_OVERLAY, "element.shot", "Shot", false)).toBe(
    "Plan",
  );
  expect(
    resolveCommandLabel(CORE_OVERLAY, "writing.handIn", "Hand in…", false),
  ).toBe("Remettre…");
  expect(resolveCommandLabel(CORE_OVERLAY, "view.cuts", "Cuts", false)).toBe(
    "Coupes",
  );
  expect(resolveWhyNot(CORE_OVERLAY, "needs edit access")).toBe(
    "nécessite l’accès en modification",
  );
});

const formatFrPages = (n: number): string =>
  selectPlural(
    "fr",
    n,
    { one: (c) => `${c} page`, other: (c) => `${c} pages` },
    String,
  );

test("French CLDR plural routes 0 and 1 to singular and 2+ to plural", () => {
  expect([0, 1, 2, 14].map(formatFrPages)).toEqual([
    "0 page",
    "1 page",
    "2 pages",
    "14 pages",
  ]);
});

test("French ADR 0032 banned-word check has zero hits across core overlay and desktop words", () => {
  // Adversarial sanity checks: whole-word NFD check allows "terreur" / "ne génère" and catches banned stems.
  expect(
    findBannedFrenchTokens("Film de terreur — il ne génère rien."),
  ).toEqual([]);
  expect(
    findBannedFrenchTokens(
      "Erreur d’échec : conflit, reconstruction et génération",
    ),
  ).toEqual(["Erreur", "échec", "conflit", "reconstruction", "génération"]);

  const strings: Array<{ path: string; text: string }> = [];
  collectStrings(CORE_OVERLAY, "fr.core", strings);
  collectStrings(desktopWordsFor("fr"), "fr.desktop", strings);

  const violations: string[] = [];
  for (const { path, text } of strings) {
    const hits = findBannedFrenchTokens(text);
    if (hits.length > 0) {
      violations.push(`${path}: ${hits.join(", ")} in "${text}"`);
    }
  }
  expect(violations).toEqual([]);
});
