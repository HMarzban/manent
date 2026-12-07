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
} from "../src/index.ts";
import { CORE_OVERLAY } from "../src/locales/es/index.ts";

const BANNED_ES_ADR0032_TOKENS = new Set([
  "error",
  "errores",
  "fallo",
  "fallos",
  "falla",
  "fallas",
  "fallido",
  "fallida",
  "fallidos",
  "fallidas",
  "fallar",
  "fracaso",
  "fracasos",
  "fracasar",
  "conflicto",
  "conflictos",
  "conflictivo",
  "conflictiva",
  "reconstruir",
  "reconstruido",
  "reconstruida",
  "reconstruccion",
  "reconstrucciones",
  "generacion",
  "generaciones",
]);

const FORBIDDEN_REGIONAL_TOKENS = new Set([
  "fichero",
  "ficheros",
  "ordenador",
  "ordenadores",
  "computadora",
  "computadoras",
  "vosotros",
  "vosotras",
  "vuestro",
  "vuestra",
  "vuestros",
  "vuestras",
]);

const COMBINING_MARKS = /\p{M}+/gu;
const NON_LATIN_LETTERS = /[^a-z]+/g;
const ACCENTED_GUION = /\bguión(?:es)?\b/iu;

function tokenizeNfd(text: string): string[] {
  return text
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase()
    .split(NON_LATIN_LETTERS)
    .filter((token) => token.length > 0);
}

function findBannedTokens(text: string, banned: ReadonlySet<string>): string[] {
  return tokenizeNfd(text).filter((token) => banned.has(token));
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
  if (typeof value === "object" && value !== null) {
    for (const [key, entry] of Object.entries(value)) {
      collectStrings(entry, `${path}.${key}`, out);
    }
  }
}

test("loadCoreLocale('es') loads the complete Spanish core overlay and desktop menu words", async () => {
  const loaded = await loadCoreLocale("es");
  expect(loaded).toBe(CORE_OVERLAY);
  expect(Object.keys(loaded.settings).length).toBeGreaterThanOrEqual(46);
  expect(Object.keys(loaded.pointers).length).toBeGreaterThanOrEqual(13);
  expect(Object.keys(loaded.commands).length).toBeGreaterThanOrEqual(260);
  expect(Object.keys(loaded.whyNot).length).toBeGreaterThanOrEqual(32);

  const desktop = desktopWordsFor("es");
  expect(desktop.aboutMenu).toBe("Acerca de Manent");
  expect(desktop.quit).toBe("Salir");
  expect(desktop.editMenu).toBe("Edición");
  expect(desktop.windowMenu).toBe("Ventana");
});

test("all 24 studio palettes are creatively transcreated with unique Spanish names", () => {
  const names = new Set<string>();
  for (const id of CORE_PALETTE_IDS) {
    const copy = resolvePaletteCopy(CORE_OVERLAY, id);
    expect(copy).toBeDefined();
    expect(copy?.name.trim().length).toBeGreaterThan(0);
    expect(copy?.badge.trim().length).toBeGreaterThan(0);
    expect(copy?.tagline.trim().length).toBeGreaterThan(0);
    expect(copy?.whisper.trim().length).toBeGreaterThan(0);
    if (copy !== undefined && copy !== null) names.add(copy.name);
  }
  expect(names.size).toBe(24);
  expect(resolvePaletteCopy(CORE_OVERLAY, "studio")?.name).toBe("Estudio");
  expect(resolvePaletteCopy(CORE_OVERLAY, "hyperdrive")?.name).toBe(
    "Soles gemelos",
  );
  expect(resolvePaletteCopy(CORE_OVERLAY, "clothbound")?.name).toBe(
    "Tela cosida",
  );
  expect(resolvePaletteCopy(CORE_OVERLAY, "nightfreq")?.name).toBe(
    "Frecuencia nocturna",
  );
  expect(resolvePaletteCopy(CORE_OVERLAY, "proscenium")?.name).toBe(
    "Luz de escenario",
  );
  expect(resolvePaletteCopy(CORE_OVERLAY, "chiaroscuro")?.name).toBe(
    "Dado dorado",
  );
  expect(resolvePaletteCopy(CORE_OVERLAY, "nocturne")?.name).toBe(
    "Encrucijada",
  );
});

test("core overlay resolvers cover settings, choices, commands, submenus, key labels and whyNot", () => {
  expect(
    resolveSettingLabel(
      CORE_OVERLAY,
      "appearance.language",
      "Interface language",
    ),
  ).toBe("Idioma de la interfaz");
  expect(
    resolveSettingDescription(CORE_OVERLAY, "appearance.language", "Fallback"),
  ).toContain("idioma");
  expect(
    resolveSettingChoiceLabel(
      CORE_OVERLAY,
      "appearance.palette",
      "clothbound",
      "Clothbound",
    ),
  ).toBe("Tela cosida");
  expect(
    resolveSettingChoiceLabel(CORE_OVERLAY, "appearance.theme", "dark", "Dark"),
  ).toBe("Oscuro");
  expect(
    resolveCommandLabel(CORE_OVERLAY, "view.reflow", "Reflow", false),
  ).toBe("Vista continua");
  expect(
    resolveCommandLabel(
      CORE_OVERLAY,
      "app.preferencesDevice",
      "Preferences: This browser",
      true,
    ),
  ).toBe("Preferencias: Este dispositivo");
  expect(
    resolveCommandLabel(CORE_OVERLAY, "setting._turnOn", "turn on", false),
  ).toBe("activar");
  expect(
    resolveCommandLabel(CORE_OVERLAY, "setting._turnOff", "turn off", false),
  ).toBe("desactivar");
  expect(resolveWhyNot(CORE_OVERLAY, "needs edit access")).toBe(
    "requiere permiso de edición",
  );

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
    expect(
      resolveSubmenuLabel(CORE_OVERLAY, submenuId, "__MISSING__"),
    ).not.toBe("__MISSING__");
  }

  for (const key of [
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
    "Home",
    "End",
    "PageUp",
    "PageDown",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
  ]) {
    expect(CORE_OVERLAY.keyLabels[key]?.length).toBeGreaterThan(0);
  }
});

test("ADR 0032 Spanish token check catches banned words while allowing 'terror' and 'no genera'", () => {
  expect(findBannedTokens("error crítico", BANNED_ES_ADR0032_TOKENS)).toEqual([
    "error",
  ]);
  expect(
    findBannedTokens("falló la reconstrucción", BANNED_ES_ADR0032_TOKENS),
  ).toEqual(["fallo", "reconstruccion"]);
  expect(
    findBannedTokens("conflicto de generación", BANNED_ES_ADR0032_TOKENS),
  ).toEqual(["conflicto", "generacion"]);
  expect(
    findBannedTokens(
      "una escena de terror que no genera ruido",
      BANNED_ES_ADR0032_TOKENS,
    ),
  ).toEqual([]);
});

test("Spanish core overlay has zero ADR 0032 banned stems, zero RAE 'guión' typos, and neutral vocabulary", () => {
  const entries: Array<{ path: string; text: string }> = [];
  collectStrings(CORE_OVERLAY, "es.core", entries);
  collectStrings(desktopWordsFor("es"), "es.desktop", entries);
  expect(entries.length).toBeGreaterThan(500);

  const adrHits: string[] = [];
  const guionHits: string[] = [];
  const regionalHits: string[] = [];

  for (const { path, text } of entries) {
    const banned = findBannedTokens(text, BANNED_ES_ADR0032_TOKENS);
    if (banned.length > 0)
      adrHits.push(`${path}: [${banned.join(", ")}] "${text}"`);
    if (ACCENTED_GUION.test(text)) guionHits.push(`${path}: "${text}"`);
    const regional = findBannedTokens(text, FORBIDDEN_REGIONAL_TOKENS);
    if (regional.length > 0)
      regionalHits.push(`${path}: [${regional.join(", ")}] "${text}"`);
  }

  expect(adrHits).toEqual([]);
  expect(guionHits).toEqual([]);
  expect(regionalHits).toEqual([]);
});
