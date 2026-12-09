import { expect, test } from "bun:test";
import { createFormatters, loadCoreLocale, resolveLocale } from "@manent/i18n";
import type { FullUiLocaleCatalog, TrustEvent } from "../src/index.ts";
import {
  formatSettingValue,
  historyMessage,
  loadUiLocale,
  messageFor,
  receiptText,
  suggestionDecidedMessage,
  versionRef,
} from "../src/index.ts";

const TUE_17_NOV_2026_14_10 = new Date(2026, 10, 17, 14, 10, 0).getTime();

test("project.targetPages formats counted pages and null target natively across en, ar, fa, fr, es with zero hybrid leaks", async () => {
  expect(formatSettingValue("project.targetPages", 120)).toBe("120 pages");
  expect(formatSettingValue("project.targetPages", null)).toBe("No target");

  const expected = {
    ar: { counted: "120 صفحة", one: "صفحة واحدة", none: "بلا هدف" },
    fa: { counted: "۱۲۰ صفحه", one: "۱ صفحه", none: "بدون هدف" },
    fr: { counted: "120 pages", one: "1 page", none: "Aucun objectif" },
    es: { counted: "120 páginas", one: "1 página", none: "Sin objetivo" },
  } as const;

  for (const locale of ["ar", "fa", "fr", "es"] as const) {
    const [overlay, ui] = await Promise.all([
      loadCoreLocale(locale),
      loadUiLocale(locale) as Promise<FullUiLocaleCatalog>,
    ]);
    const formatters = createFormatters(resolveLocale(locale));
    const ctx = {
      overlay,
      formatters,
      readoutWords: ui.readout,
      prefsWords: ui.preferences,
      timingWords: ui.timing,
      projectWords: ui.project,
    };

    const counted = formatSettingValue("project.targetPages", 120, ctx);
    const single = formatSettingValue("project.targetPages", 1, ctx);
    const none = formatSettingValue("project.targetPages", null, ctx);

    expect(counted).toBe(expected[locale].counted);
    expect(single).toBe(expected[locale].one);
    expect(none).toBe(expected[locale].none);
    if (locale !== "fr") {
      expect(counted.includes(" pages")).toBe(false);
    }
    expect(none).not.toBe("No target");
  }
});

test("receiptText localises synced, overlap and unplaced counts across ar, fa, fr, es", async () => {
  for (const locale of ["ar", "fa", "fr", "es"] as const) {
    const ui = (await loadUiLocale(locale)) as FullUiLocaleCatalog;
    const full = receiptText(
      { synced: 340, overlaps: 2, unplaced: 3 },
      ui.messages.receipt,
    );
    const single = receiptText(
      { synced: 1, overlaps: 1, unplaced: 1 },
      ui.messages.receipt,
    );

    expect(full.length).toBeGreaterThan(0);
    expect(single.length).toBeGreaterThan(0);
    for (const english of [
      "changes synced",
      "change synced",
      "passages overlap",
      "passage overlaps",
      "could not be placed",
      "Recovered text",
    ]) {
      expect(full).not.toContain(english);
      expect(single).not.toContain(english);
    }
  }
});

test("messageFor resolves every TrustEvent and action label natively across ar, fa, fr, es", async () => {
  const events: readonly TrustEvent[] = [
    { kind: "reconnected", synced: 340, overlaps: 2, unplaced: 3 },
    {
      kind: "offline_data_cleared",
      restored: 2,
      lostTitles: ["Low Tide", "Harbour"],
    },
    { kind: "offline_data_cleared", restored: 1, lostTitles: [] },
    { kind: "rebuilt", reapplied: 0 },
    { kind: "rebuilt", reapplied: 1 },
    { kind: "rebuilt", reapplied: 14 },
    { kind: "old_offline_work", before: "12 Aug" },
    { kind: "old_offline_work", before: null },
    { kind: "access_removed", title: "Low Tide", notSent: 5 },
    {
      kind: "deleted_while_offline",
      title: "Low Tide",
      byName: "Dana",
      on: "12 Nov",
      notSent: 5,
    },
    { kind: "changes_refused", reapplied: 0 },
    { kind: "changes_refused", reapplied: 3 },
    { kind: "crash_recovered", count: 1 },
    { kind: "crash_recovered", count: 3 },
    {
      kind: "setting_changed",
      byName: "Sam",
      noun: "paper size",
      valueLabel: "A4",
      pagesBefore: 12,
      pagesAfter: 11,
    },
    {
      kind: "setting_changed",
      byName: null,
      noun: "paper size",
      valueLabel: "A4",
      pagesBefore: 12,
      pagesAfter: 11,
    },
    { kind: "setting_refused", noun: "paper size" },
    {
      kind: "command_unavailable",
      label: "Print…",
      reason: "test-reason",
    },
    { kind: "preferences_reset", count: 1 },
    { kind: "preferences_reset", count: 3 },
    { kind: "past_comfort_limit", title: "Low Tide" },
    {
      kind: "review_settled",
      choice: "theirs",
      names: "Dana",
      scene: "Sc. 4",
    },
    { kind: "review_settled", choice: "other", names: null, scene: null },
    { kind: "review_settled", choice: "mine", names: null, scene: "Sc. 4" },
    { kind: "review_settled", choice: "merged", names: null, scene: null },
    { kind: "review_settled", choice: "recovered", names: null, scene: null },
  ];

  const englishActions = new Set([
    "Review",
    "See what changed",
    "Open beside",
    "Open them",
    "Export",
    "Script settings",
    "Undo",
    "Split into parts",
  ]);

  for (const locale of ["ar", "fa", "fr", "es"] as const) {
    const ui = (await loadUiLocale(locale)) as FullUiLocaleCatalog;
    for (const event of events) {
      const enMsg = messageFor(event);
      const locMsg = messageFor(event, { words: ui });

      expect(locMsg.id).toBe(enMsg.id);
      expect(locMsg.lifetime).toBe(enMsg.lifetime);
      expect(locMsg.ownWork).toBe(enMsg.ownWork);
      if (event.kind === "command_unavailable") {
        expect(locMsg.text).toBe(
          ui.dialog.disabledLine(event.label, event.reason),
        );
      } else {
        expect(locMsg.text).not.toBe(enMsg.text);
      }
      if (locale !== "fr") {
        expect(locMsg.text.includes(" pages")).toBe(false);
      }
      expect(locMsg.actions.map((a) => a.commandId)).toEqual(
        enMsg.actions.map((a) => a.commandId),
      );
      for (const action of locMsg.actions) {
        expect(
          englishActions.has(action.label),
          `English action leak in ${locale} (${event.kind}): ${action.label}`,
        ).toBe(false);
      }
    }
  }

  // Exact spot-checks across all 4 non-English locales for setting_changed and preferences_reset.
  const settingEvent: TrustEvent = {
    kind: "setting_changed",
    byName: "Sam",
    noun: "A4",
    valueLabel: "A4",
    pagesBefore: 12,
    pagesAfter: 11,
  };
  const [arUi, faUi, frUi, esUi] = await Promise.all([
    loadUiLocale("ar") as Promise<FullUiLocaleCatalog>,
    loadUiLocale("fa") as Promise<FullUiLocaleCatalog>,
    loadUiLocale("fr") as Promise<FullUiLocaleCatalog>,
    loadUiLocale("es") as Promise<FullUiLocaleCatalog>,
  ]);
  expect([
    messageFor(settingEvent, { words: arUi }).text,
    messageFor(settingEvent, { words: faUi }).text,
    messageFor(settingEvent, { words: frUi }).text,
    messageFor(settingEvent, { words: esUi }).text,
  ]).toEqual([
    "غيّر \u2068Sam\u2069 A4 إلى A4 · من 12 إلى 11 صفحة.",
    "\u2068Sam\u2069 تنظیم A4 را به A4 تغییر داد · از ۱۲ به ۱۱ صفحه.",
    "Sam a réglé A4 sur A4 · 12 → 11 pages.",
    "Sam cambió A4 a A4 · 12 → 11 páginas.",
  ]);
  expect([
    messageFor({ kind: "preferences_reset", count: 2 }, { words: arUi }),
    messageFor({ kind: "preferences_reset", count: 2 }, { words: faUi }),
    messageFor({ kind: "preferences_reset", count: 1 }, { words: frUi }),
    messageFor({ kind: "preferences_reset", count: 2 }, { words: esUi }),
  ]).toEqual([
    {
      id: "preferences_reset",
      text: "تمت إعادة تعيين تفضيلين.",
      actions: [{ label: "تراجع", commandId: "settings.undo" }],
      lifetime: "reverse",
      ownWork: false,
    },
    {
      id: "preferences_reset",
      text: "۲ ترجیح بازنشانی شد.",
      actions: [{ label: "واگرد", commandId: "settings.undo" }],
      lifetime: "reverse",
      ownWork: false,
    },
    {
      id: "preferences_reset",
      text: "1 préférence réinitialisée.",
      actions: [{ label: "Annuler", commandId: "settings.undo" }],
      lifetime: "reverse",
      ownWork: false,
    },
    {
      id: "preferences_reset",
      text: "Se restablecieron 2 preferencias.",
      actions: [{ label: "Deshacer", commandId: "settings.undo" }],
      lifetime: "reverse",
      ownWork: false,
    },
  ]);
});

test("versionRef, historyMessage and suggestionDecidedMessage resolve natively across ar, fa, fr, es", async () => {
  const unnamedVersion = {
    kind: "auto",
    name: null,
    createdByUserId: "u1",
    createdAt: TUE_17_NOV_2026_14_10,
    onDevice: false,
  };

  for (const locale of ["ar", "fa", "fr", "es"] as const) {
    const ui = (await loadUiLocale(locale)) as FullUiLocaleCatalog;
    const formatters = createFormatters(resolveLocale(locale));

    const ref = versionRef(unnamedVersion, () => "Dana", {
      words: ui.history,
      formatters,
    });
    expect(ref).not.toContain("the version from");

    const restoredBy = historyMessage(
      { kind: "restored_by", name: "Dana", ref, time: "14:10" },
      "history.restored_by",
      ui.history,
    );
    expect(restoredBy.actions[0]?.label).not.toBe("See what changed");

    const decided = suggestionDecidedMessage(
      { choice: "used", name: "Dana", scene: null },
      ui.suggestions,
    );
    expect(decided.text).toBe(ui.suggestions.used("Dana", null));
    expect(decided.actions[0]?.label).not.toBe("Undo");
  }
});
