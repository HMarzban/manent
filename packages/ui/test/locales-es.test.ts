import { expect, test } from "bun:test";
import { COMMANDS } from "@manent/commands";
import {
  loadCoreLocale,
  resolvePaletteCopy,
  resolveSettingChoiceLabel,
} from "@manent/i18n";
import { POINTERS, SETTINGS, STUDIO_PALETTE_IDS } from "@manent/settings";
import { UI_WORDS_EN } from "../src/i18n-react/catalog.ts";
import { loadUiLocale } from "../src/i18n-react/loader.ts";
import { UI_LOCALE } from "../src/locales/es/index.ts";

const BANNED_ES_ADR0032_TOKENS = new Set(
  "error errores fallo fallos falla fallas fallido fallida fallidos fallidas fallar fracaso fracasos fracasar conflicto conflictos conflictivo conflictiva reconstruir reconstruido reconstruida reconstruccion reconstrucciones generacion generaciones".split(
    " ",
  ),
);

const FORBIDDEN_REGIONAL_TOKENS = new Set(
  "fichero ficheros ordenador ordenadores computadora computadoras vosotros vosotras vuestro vuestra vuestros vuestras".split(
    " ",
  ),
);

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

function assertShapeParity(
  enVal: unknown,
  esVal: unknown,
  path: string,
  issues: string[],
): void {
  if (typeof enVal === "string") {
    if (typeof esVal !== "string") {
      issues.push(`${path}: expected string, got ${typeof esVal}`);
    } else if (enVal.length > 0 && esVal.trim().length === 0) {
      issues.push(`${path}: empty Spanish string`);
    }
    return;
  }
  if (typeof enVal === "function") {
    if (typeof esVal !== "function") {
      issues.push(`${path}: expected function, got ${typeof esVal}`);
    } else if (enVal.length !== esVal.length) {
      issues.push(
        `${path}: arity mismatch (en=${enVal.length}, es=${esVal.length})`,
      );
    }
    return;
  }
  if (Array.isArray(enVal)) {
    if (!Array.isArray(esVal)) {
      issues.push(`${path}: expected array`);
      return;
    }
    if (enVal.length !== esVal.length) {
      issues.push(
        `${path}: array length mismatch (en=${enVal.length}, es=${esVal.length})`,
      );
      return;
    }
    for (let i = 0; i < enVal.length; i += 1) {
      assertShapeParity(enVal[i], esVal[i], `${path}[${i}]`, issues);
    }
    return;
  }
  if (typeof enVal === "object" && enVal !== null) {
    if (typeof esVal !== "object" || esVal === null || Array.isArray(esVal)) {
      issues.push(`${path}: expected object`);
      return;
    }
    const enRecord = enVal as Record<string, unknown>;
    const esRecord = esVal as Record<string, unknown>;
    for (const key of Object.keys(enRecord)) {
      if (!(key in esRecord)) {
        issues.push(`${path}.${key}: missing in Spanish catalog`);
      } else {
        assertShapeParity(
          enRecord[key],
          esRecord[key],
          `${path}.${key}`,
          issues,
        );
      }
    }
    for (const key of Object.keys(esRecord)) {
      if (!(key in enRecord)) {
        issues.push(`${path}.${key}: extra key not in English catalog`);
      }
    }
  }
}

function collectStaticStrings(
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
      collectStaticStrings(value[i], `${path}[${i}]`, out);
    }
    return;
  }
  if (typeof value === "object" && value !== null) {
    for (const [key, entry] of Object.entries(value)) {
      collectStaticStrings(entry, `${path}.${key}`, out);
    }
  }
}

test("Spanish core overlay covers 100% of live SETTINGS, POINTERS, COMMANDS and 24 palettes", async () => {
  const esCore = await loadCoreLocale("es");

  const missingSettings: string[] = [];
  const missingDescriptions: string[] = [];
  const missingNouns: string[] = [];
  const missingChoices: string[] = [];
  for (const def of SETTINGS.all) {
    const entry = esCore.settings[def.key];
    if (entry === undefined) {
      missingSettings.push(def.key);
      continue;
    }
    expect(entry.label?.trim().length).toBeGreaterThan(0);
    if (
      typeof def.description === "string" &&
      def.description.length > 0 &&
      (entry.description === undefined || entry.description.trim().length === 0)
    ) {
      missingDescriptions.push(def.key);
    }
    if (
      typeof def.noun === "string" &&
      def.noun.length > 0 &&
      (entry.noun === undefined || entry.noun.trim().length === 0)
    ) {
      missingNouns.push(def.key);
    }
    if (def.type.choices !== null) {
      for (const choice of def.type.choices) {
        const resolved = resolveSettingChoiceLabel(
          esCore,
          def.key,
          choice.value,
          "__MISSING__",
        );
        if (resolved === "__MISSING__") {
          missingChoices.push(`${def.key}:${choice.value}`);
        }
      }
    }
  }
  expect(missingSettings).toEqual([]);
  expect(missingDescriptions).toEqual([]);
  expect(missingNouns).toEqual([]);
  expect(missingChoices).toEqual([]);

  const missingPointers: string[] = [];
  for (const pointer of POINTERS) {
    const entry = esCore.pointers[pointer.label];
    if (entry === undefined) {
      missingPointers.push(pointer.label);
      continue;
    }
    expect(entry.label?.trim().length).toBeGreaterThan(0);
    expect(entry.says).toBeDefined();
    if (typeof entry.says === "string") {
      expect(entry.says.trim().length).toBeGreaterThan(0);
    } else if (entry.says !== undefined) {
      expect(entry.says.desktop.trim().length).toBeGreaterThan(0);
      expect(entry.says.web.trim().length).toBeGreaterThan(0);
    }
  }
  expect(missingPointers).toEqual([]);

  const missingCommands: string[] = [];
  const missingActiveLabels: string[] = [];
  for (const cmd of COMMANDS) {
    if (cmd.setting !== null && cmd.setting.value !== null) {
      const resolvedChoice = resolveSettingChoiceLabel(
        esCore,
        cmd.setting.key,
        String(cmd.setting.value),
        "__MISSING__",
      );
      if (resolvedChoice === "__MISSING__") {
        missingChoices.push(`${cmd.setting.key}:${cmd.setting.value}`);
      }
      continue;
    }
    const entry = esCore.commands[cmd.id];
    if (entry === undefined) {
      missingCommands.push(cmd.id);
      continue;
    }
    expect(entry.label?.trim().length).toBeGreaterThan(0);
    if (cmd.setting !== null && entry.labelActive === undefined) {
      missingActiveLabels.push(cmd.id);
    }
  }
  expect(missingCommands).toEqual([]);
  expect(missingActiveLabels).toEqual([]);
  expect(missingChoices).toEqual([]);

  for (const paletteId of STUDIO_PALETTE_IDS) {
    expect(resolvePaletteCopy(esCore, paletteId)).toBeDefined();
  }
});

test("loadUiLocale('es') covers 100% of all 81 UI_WORDS_EN domains with exact key, type and arity parity", async () => {
  const loaded = await loadUiLocale("es");
  expect(loaded).toBe(UI_LOCALE);
  expect(Object.keys(UI_LOCALE).length).toBe(Object.keys(UI_WORDS_EN).length);

  const issues: string[] = [];
  assertShapeParity(UI_WORDS_EN, UI_LOCALE, "UI_LOCALE", issues);
  expect(issues).toEqual([]);
});

test("Spanish brand invariants, collision-free glossary and palette alignment hold", async () => {
  const esCore = await loadCoreLocale("es");

  expect(UI_LOCALE.brand.name).toBe("Manent");
  expect(UI_LOCALE.brand.ligatureTail).toBe("anent");
  expect(UI_LOCALE.brand.motto).toBe("Scripta manent");

  expect(UI_LOCALE.showcase.controls.paletteStudio).toBe(
    resolvePaletteCopy(esCore, "studio")?.name ?? "",
  );
  expect(UI_LOCALE.showcase.controls.paletteClothbound).toBe(
    resolvePaletteCopy(esCore, "clothbound")?.name ?? "",
  );
  expect(UI_LOCALE.showcase.controls.paletteNightfreq).toBe(
    resolvePaletteCopy(esCore, "nightfreq")?.name ?? "",
  );

  expect(UI_LOCALE.formatPaletteLabels.screenplay).toBe("Guion de cine");
  expect(UI_LOCALE.formatPaletteLabels.game).toBe("Guion de juego");
  expect(UI_LOCALE.search.docKinds.script).toBe("Guion");
  expect(UI_LOCALE.search.docKinds.outline).toBe("Esquema");
  expect(UI_LOCALE.search.docKinds.rundown).toBe("Escaleta");
  expect(UI_LOCALE.productionOutputs.sides).toBe("Separatas");
  expect(UI_LOCALE.writing.handIn).toBe("Entregar");
  expect(UI_LOCALE.material.cuts).toBe("Descartes");
  expect(UI_LOCALE.library.trashHeading).toBe("Papelera");
  expect(UI_LOCALE.editor.stagePlay.action).toBe("Acotación escénica");
  expect(UI_LOCALE.editor.elements.parenthetical).toBe("Paréntesis");
  expect(UI_LOCALE.graphics.kinds.lower_third).toBe("Rótulo inferior");
  expect(UI_LOCALE.showcase.captions["commandsThemes.gem"]).toBe("Vitrina");
  expect(esCore.settings["writing.checkSpelling"]?.description).toContain(
    "faltas de ortografía",
  );
});

test("Spanish template functions handle singular/plural, grammatical gender and edge branches", () => {
  const samples: string[] = [
    UI_LOCALE.copies.startedFromBook("film", "El faro", 12),
    UI_LOCALE.copies.startedFromBook("episode", "El faro", 1),
    UI_LOCALE.copies.startedFromBook("stage_play", "El faro", 5),
    UI_LOCALE.copies.startedFromScript("film", "El faro"),
    UI_LOCALE.copies.startedFromScript("episode", "El faro"),
    UI_LOCALE.copies.startedFromScript("stage_play", "El faro"),
    UI_LOCALE.production.changedPages(1, 1, ""),
    UI_LOCALE.production.changedPages(4, 2, "18A"),
    UI_LOCALE.production.packet(1, "Azul"),
    UI_LOCALE.production.packet(5, "Rosa"),
    UI_LOCALE.production.changeLayoutBody(1, 0, "Azul"),
    UI_LOCALE.production.changeLayoutBody(2, 1, "Rosa"),
    UI_LOCALE.production.changeLayoutBody(0, 0, "Amarillo"),
    UI_LOCALE.comments.resolvedMessage("Dana", "addressed"),
    UI_LOCALE.comments.resolvedMessage("Dana", "declined"),
    UI_LOCALE.comments.resolvedMessage("Dana", null),
    UI_LOCALE.suggestions.suggested("Esc. 4", "Sam"),
    UI_LOCALE.suggestions.suggested(null, null),
    UI_LOCALE.suggestions.used("Dana", "Esc. 4"),
    UI_LOCALE.suggestions.used("Dana", null),
    UI_LOCALE.suggestions.kept("Esc. 4"),
    UI_LOCALE.suggestions.kept(null),
    UI_LOCALE.rundown.overUnderText("-0:15"),
    UI_LOCALE.rundown.overUnderText("+0:20"),
    UI_LOCALE.rundownSend.exportTitle(0),
    UI_LOCALE.rundownSend.exportTitle(1),
    UI_LOCALE.rundownSend.exportTitle(3),
    UI_LOCALE.rundownSend.missingOnDevice([{ kind: "numbered", number: 4 }]),
    UI_LOCALE.rundownSend.missingOnDevice([
      { kind: "numbered", number: 4 },
      { kind: "numbered", number: 7 },
    ]),
    UI_LOCALE.rundownSend.missingOnDevice([
      { kind: "numbered", number: 4 },
      { kind: "unnumbered", title: "Cierre" },
    ]),
    UI_LOCALE.timing.unreadTime("T=99", "malformed", false),
    UI_LOCALE.timing.unreadTime("T=0:10", "repeated", true),
    UI_LOCALE.timing.unreadTime("T=0:10", "repeated", false),
    UI_LOCALE.prompter.waitingChanges(1),
    UI_LOCALE.prompter.waitingChanges(5),
    UI_LOCALE.prompterFiles.replacedMessage(1, "Windows-1252"),
    UI_LOCALE.prompterFiles.replacedMessage(12, "Windows-1256"),
    UI_LOCALE.demo.writersTyping(1),
    UI_LOCALE.demo.writersTyping(5),
    UI_LOCALE.demo.stats(6.0, 8.2, 1),
    UI_LOCALE.demo.stats(6.0, 8.2, 200),
    UI_LOCALE.tour.windows(1),
    UI_LOCALE.tour.windows(2),
    UI_LOCALE.tour.progress(4, 4),
    UI_LOCALE.tour.progress(2, 4),
    UI_LOCALE.showcase.feedback.writersJoined(1),
    UI_LOCALE.showcase.feedback.writersJoined(4),
    UI_LOCALE.library.waiting(1212),
  ];

  expect(UI_LOCALE.copies.startedFromScript("film", "El faro")).toBe(
    "Se creó una película a partir de «El faro». El original sigue intacto.",
  );
  expect(UI_LOCALE.copies.startedFromScript("episode", "El faro")).toBe(
    "Se creó un episodio a partir de «El faro». El original sigue intacto.",
  );
  expect(UI_LOCALE.copies.startedFromScript("stage_play", "El faro")).toBe(
    "Se creó una obra de teatro a partir de «El faro». El original sigue intacto.",
  );
  expect(UI_LOCALE.production.packet(1, "Azul")).toBe(
    "PAQUETE · nota + 1 página · Azul",
  );
  expect(UI_LOCALE.production.packet(5, "Rosa")).toBe(
    "PAQUETE · nota + 5 páginas · Rosa",
  );
  expect(UI_LOCALE.rundown.overUnderText("-0:15")).toBe("Faltante 0:15");
  expect(UI_LOCALE.rundown.overUnderText("+0:20")).toBe("Exceso +0:20");
  expect(UI_LOCALE.tour.windows(1)).toBe("1 ventana");
  expect(UI_LOCALE.tour.windows(2)).toBe("2 ventanas");
  expect(UI_LOCALE.library.waiting(1212)).toBe("1212 pendientes");

  for (const sample of samples) {
    expect(sample.trim().length).toBeGreaterThan(0);
    expect(findBannedTokens(sample, BANNED_ES_ADR0032_TOKENS)).toEqual([]);
    expect(ACCENTED_GUION.test(sample)).toBe(false);
    expect(findBannedTokens(sample, FORBIDDEN_REGIONAL_TOKENS)).toEqual([]);
  }
});

test("all static strings across the 81 Spanish UI domains pass ADR 0032, RAE 2010 and neutral register checks", () => {
  const entries: Array<{ path: string; text: string }> = [];
  collectStaticStrings(UI_LOCALE, "UI_LOCALE", entries);
  expect(entries.length).toBeGreaterThan(1200);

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
