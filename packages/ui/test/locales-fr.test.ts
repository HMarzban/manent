import { expect, test } from "bun:test";
import { COMMANDS } from "@manent/commands";
import {
  CORE_PALETTE_IDS,
  loadCoreLocale,
  resolvePaletteCopy,
  resolveSettingChoiceLabel,
} from "@manent/i18n";
import { SETTINGS } from "@manent/settings";
import { UI_WORDS_EN, resolveWordDomain } from "../src/i18n-react/catalog.ts";
import type { UiWordDomain } from "../src/i18n-react/catalog.ts";
import {
  FR_REVISION_COLOURS,
  deFr,
  frPlural,
  frRevisionColour,
} from "../src/locales/fr/grammar.ts";
import { UI_LOCALE } from "../src/locales/fr/index.ts";
import { STUDIO_PALETTE_COPY } from "../src/words/appearance.ts";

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

function assertStructuralParity(
  enVal: unknown,
  frVal: unknown,
  path: string,
  staticStrings: Array<{ path: string; text: string }>,
): void {
  expect(typeof frVal).toBe(typeof enVal);
  if (typeof enVal === "string") {
    const frText = frVal as string;
    if (enVal.length === 0) {
      expect(frText).toBe("");
    } else {
      expect(frText.length, `empty French string at ${path}`).toBeGreaterThan(
        0,
      );
      staticStrings.push({ path, text: frText });
    }
    return;
  }
  if (typeof enVal === "function") {
    expect((frVal as (...args: never[]) => unknown).length).toBe(
      (enVal as (...args: never[]) => unknown).length,
    );
    return;
  }
  if (Array.isArray(enVal)) {
    expect(Array.isArray(frVal)).toBe(true);
    const frArr = frVal as readonly unknown[];
    expect(frArr.length).toBe(enVal.length);
    for (let i = 0; i < enVal.length; i += 1) {
      assertStructuralParity(
        enVal[i],
        frArr[i],
        `${path}[${i}]`,
        staticStrings,
      );
    }
    return;
  }
  if (enVal !== null && typeof enVal === "object") {
    const enRec = enVal as Record<string, unknown>;
    const frRec = frVal as Record<string, unknown>;
    expect(Object.keys(frRec).toSorted()).toEqual(
      Object.keys(enRec).toSorted(),
    );
    for (const key of Object.keys(enRec)) {
      assertStructuralParity(
        enRec[key],
        frRec[key],
        `${path}.${key}`,
        staticStrings,
      );
    }
  }
}

test("UI_LOCALE matches UI_WORDS_EN exhaustively across all 81 domains with zero banned French words", () => {
  const enDomains = Object.keys(UI_WORDS_EN).toSorted() as UiWordDomain[];
  const frDomains = Object.keys(UI_LOCALE).toSorted() as UiWordDomain[];
  expect(frDomains).toEqual(enDomains);
  expect(frDomains.length).toBe(81);

  const staticStrings: Array<{ path: string; text: string }> = [];
  for (const domain of enDomains) {
    assertStructuralParity(
      UI_WORDS_EN[domain],
      UI_LOCALE[domain],
      `ui.${domain}`,
      staticStrings,
    );
    expect(resolveWordDomain(UI_LOCALE, domain)).toEqual(UI_LOCALE[domain]);
  }

  expect(staticStrings.length).toBeGreaterThan(900);
  const violations: string[] = [];
  for (const { path, text } of staticStrings) {
    const hits = findBannedFrenchTokens(text);
    if (hits.length > 0)
      violations.push(`${path}: ${hits.join(", ")} in "${text}"`);
  }
  expect(violations).toEqual([]);
});

test("French core overlay covers 100% of settings, pointers, manual commands and 24 palettes", async () => {
  const overlay = await loadCoreLocale("fr");

  for (const setting of SETTINGS.all) {
    const entry = overlay.settings[setting.key];
    expect(entry, `missing setting ${setting.key}`).toBeDefined();
    expect(entry!.label?.length).toBeGreaterThan(0);
    if (setting.description !== null && setting.description.length > 0) {
      expect(
        entry!.description?.length,
        `missing description for ${setting.key}`,
      ).toBeGreaterThan(0);
    }
    if (setting.noun !== null) {
      expect(
        entry!.noun?.length,
        `missing noun for ${setting.key}`,
      ).toBeGreaterThan(0);
    }
    if (
      setting.type.choices !== null &&
      setting.key !== "appearance.palette" &&
      setting.key !== "appearance.language"
    ) {
      for (const choice of setting.type.choices) {
        const resolved = resolveSettingChoiceLabel(
          overlay,
          setting.key,
          choice.value,
          "FALLBACK",
        );
        expect(
          resolved,
          `missing choice ${setting.key}.${choice.value}`,
        ).not.toBe("FALLBACK");
      }
    }
  }

  for (const pointer of SETTINGS.pointers) {
    const entry = overlay.pointers[pointer.label];
    expect(entry, `missing pointer ${pointer.label}`).toBeDefined();
    expect(entry!.label?.length).toBeGreaterThan(0);
    expect(entry!.says).toBeDefined();
  }

  for (const command of COMMANDS) {
    if (command.setting !== null) continue;
    const entry = overlay.commands[command.id];
    expect(entry, `missing command ${command.id}`).toBeDefined();
    expect(entry!.label?.length).toBeGreaterThan(0);
  }
  expect(overlay.settings["writing.checkSpelling"]?.description).toContain(
    "fautes d’orthographe",
  );

  for (const id of CORE_PALETTE_IDS) {
    const frCopy = resolvePaletteCopy(overlay, id);
    const enCopy = STUDIO_PALETTE_COPY[id];
    expect(frCopy).not.toBeNull();
    expect(frCopy!.tagline).not.toBe(enCopy.tagline);
    expect(frCopy!.whisper).not.toBe(enCopy.whisper);
    if (id !== "studio") expect(frCopy!.name).not.toBe(enCopy.name);
  }
});

test("French grammar helpers: vowel-only deFr, singular 0/1 plurals and 10 gendered WGA revision colours", () => {
  expect(deFr("Ana")).toBe("d’Ana");
  expect(deFr("Éric")).toBe("d’Éric");
  expect(deFr("Olivier")).toBe("d’Olivier");
  expect(deFr("Yves")).toBe("d’Yves");
  expect(deFr("Hassan")).toBe("de Hassan");
  expect(deFr("Hamza")).toBe("de Hamza");
  expect(deFr("Dana")).toBe("de Dana");
  expect(deFr("Yuki")).toBe("de Yuki");
  expect(deFr("Youssef")).toBe("de Youssef");

  expect(frPlural(0, "page", "pages")).toBe("0 page");
  expect(frPlural(1, "page", "pages")).toBe("1 page");
  expect(frPlural(2, "page", "pages")).toBe("2 pages");

  expect(Object.keys(FR_REVISION_COLOURS).length).toBe(10);
  expect(frRevisionColour("White", "masc")).toBe("Blanc");
  expect(frRevisionColour("White", "fem")).toBe("Blanche");
  expect(frRevisionColour("Blue", "masc")).toBe("Bleu");
  expect(frRevisionColour("Blue", "fem")).toBe("Bleue");
  expect(frRevisionColour("Green", "masc")).toBe("Vert");
  expect(frRevisionColour("Green", "fem")).toBe("Verte");
  expect(frRevisionColour("Goldenrod", "masc")).toBe("Doré");
  expect(frRevisionColour("Goldenrod", "fem")).toBe("Dorée");
  expect(frRevisionColour("Custom", "fem")).toBe("Custom");
});

test("invariant brand tokens, collision-free French studio glossary and template outputs", () => {
  expect(UI_LOCALE.brand.name).toBe("Manent");
  expect(UI_LOCALE.brand.ligatureTail).toBe("anent");
  expect(UI_LOCALE.brand.motto).toBe("Scripta manent");
  expect(UI_LOCALE.brand.tagline).not.toBe(UI_WORDS_EN.brand.tagline);

  // Collision-free studio terminology checks
  expect(UI_LOCALE.outline.outline).toBe("Séquencier");
  expect(UI_LOCALE.editor.elements.shot).toBe("Plan");
  expect(UI_LOCALE.rundown.rundownScope).toBe("Conducteur");
  expect(UI_LOCALE.rundown.columns.prompter).toBe("Prompteur");
  expect(UI_LOCALE.graphics.kinds.lower_third).toBe("Bandeau");
  expect(UI_LOCALE.productionOutputs.sides).toBe("Pages de tournage");
  expect(UI_LOCALE.productionOutputs.sides.toLowerCase()).not.toContain(
    "feuille de service",
  );
  expect(UI_LOCALE.writing.handIn).toBe("Remettre");
  expect(UI_LOCALE.material.cuts).toBe("Coupes");
  expect(UI_LOCALE.library.trashHeading).toBe("Corbeille");
  expect(UI_LOCALE.comments.commentLabel).toBe("Commentaire");
  expect(UI_LOCALE.comments.noteLabel).toBe("Note d’auteur");
  expect(UI_LOCALE.document.bookToolbar.footnote).toBe("Note de bas de page");
  expect(UI_LOCALE.rundown.showColumns.segment).toBe("Séquence");
  expect(UI_LOCALE.rundown.newsColumns.story).toBe("Sujet");
  expect(UI_LOCALE.editor.elements.slug).toBe("Rubrique");
  expect(UI_LOCALE.writing.handedIn(1, 0)).toContain("1 scène remise.");
  expect(UI_LOCALE.writing.handedIn(2, 1)).toContain("2 scènes remises.");

  // Representative template function outputs: singular 0/1, plural 2+, deFr, gendered copies, zero banned tokens
  const evaluated: string[] = [
    UI_LOCALE.comments.resolvedMessage("Hassan", "addressed"),
    UI_LOCALE.comments.resolvedMessage("Ana", "declined"),
    UI_LOCALE.comments.resolvedMessage(null, null),
    UI_LOCALE.comments.reopenedMessage("Hassan"),
    UI_LOCALE.comments.gutterLabel(0, 0),
    UI_LOCALE.comments.gutterLabel(1, 1),
    UI_LOCALE.comments.gutterLabel(3, 2),
    UI_LOCALE.suggestions.suggested("Sc. 4", null),
    UI_LOCALE.suggestions.suggested(null, "Hassan"),
    UI_LOCALE.suggestions.used("Hassan", "Sc. 4"),
    UI_LOCALE.suggestions.used("Ana", null),
    UI_LOCALE.suggestions.kept(null),
    UI_LOCALE.suggestions.kept("Sc. 4"),
    UI_LOCALE.review.useNamed(["Hassan"]),
    UI_LOCALE.review.useNamed(["Ana", "Sam"]),
    UI_LOCALE.copies.startedFromBook("film", "Le Port", 12),
    UI_LOCALE.copies.startedFromBook("episode", "Le Port", 1),
    UI_LOCALE.copies.startedFromBook("stage_play", "Le Port", 0),
    UI_LOCALE.copies.startFromRefused("stage_play", "Le Port"),
    UI_LOCALE.material.movedToCuts(0),
    UI_LOCALE.material.movedToCuts(1),
    UI_LOCALE.material.movedToCuts(4),
    UI_LOCALE.material.restoredFromCuts(1, true),
    UI_LOCALE.material.restoredFromCuts(3, false),
    UI_LOCALE.production.issueTitle("Blue"),
    UI_LOCALE.production.waitingReason(1),
    UI_LOCALE.production.waitingReason(1200),
    UI_LOCALE.project.lockedLine("series", 1, 6),
    UI_LOCALE.project.lockedLine("show", 2, 6),
    UI_LOCALE.project.fromProjectSettings("Le Port"),
    UI_LOCALE.rundownSend.exportTitle(0),
    UI_LOCALE.rundownSend.exportTitle(1),
    UI_LOCALE.rundownSend.exportTitle(3),
    UI_LOCALE.rundownSend.printTitle(1),
    UI_LOCALE.rundownSend.printTitle(14),
    UI_LOCALE.account.exportingFiles(0),
    UI_LOCALE.account.exportingFiles(1),
    UI_LOCALE.account.exportingFiles(2),
    UI_LOCALE.tour.inWindow("Hassan"),
    UI_LOCALE.tour.inWindow("Ana"),
    UI_LOCALE.tour.windows(1),
    UI_LOCALE.tour.windows(2),
    UI_LOCALE.import.fdrNotReadable("ancien.fdr"),
    UI_LOCALE.ink.problemsCount(0),
    UI_LOCALE.ink.problemsCount(1),
    UI_LOCALE.ink.problemsCount(5),
  ];

  expect(evaluated[0]).toContain("de Hassan");
  expect(evaluated[1]).toContain("d’Ana");
  expect(evaluated[4]).toBe("0 commentaire");
  expect(evaluated[5]).toBe("1 commentaire, 1 note d’auteur");
  expect(evaluated[15]).toContain("Film créé");
  expect(evaluated[17]).toContain("Pièce de théâtre créée");
  expect(evaluated[17]).toContain("0 en-tête de scène");
  expect(evaluated[18]).toContain("une pièce de théâtre");
  expect(evaluated[19]).toBe("0 élément déplacé vers les coupes.");
  expect(evaluated[20]).toBe("1 élément déplacé vers les coupes.");
  expect(evaluated[21]).toBe("4 éléments déplacés vers les coupes.");
  expect(evaluated[24]).toBe("Diffuser Bleue");
  expect(evaluated[38]).toBe("Dans la fenêtre de Hassan");
  expect(evaluated[39]).toBe("Dans la fenêtre d’Ana");

  const violations = evaluated.flatMap((line) =>
    findBannedFrenchTokens(line).map((hit) => `${hit} in "${line}"`),
  );
  expect(violations).toEqual([]);
});
