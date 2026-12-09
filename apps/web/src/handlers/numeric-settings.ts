// Inline PaletteAsk flows for numeric script and project settings, with validation, messages and Undo.
import { EMPTY_CORE_OVERLAY, resolveSettingLabel } from "@manent/i18n";
import {
  defaultLinesPerPage,
  maxLinesPerPage,
  parsePaper,
} from "@manent/pagination";
import { SETTINGS } from "@manent/settings";
import { EMPTY_UI_CATALOG, messageFor, resolveWordDomain } from "@manent/ui";
import { announcing } from "../screens/document/setting-messages.ts";
import { paletteActions } from "../state/palette.store.ts";
import type { HandlerDeps } from "./index.ts";

const WHOLE_NUMBER = /^\d+$/;
const DECIMAL_NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;
const RESET_WORDS: ReadonlySet<string> = new Set([
  "",
  "default",
  "reset",
  "none",
]);

let pendingPrefill: { commandId: string; value: string } | null = null;

/** Supplies a one-shot initial input value for the next inline numeric setting prompt (e.g. from `"lines 50"`). */
export function setPendingNumericInitial(
  commandId: string,
  value: string,
): void {
  pendingPrefill = { commandId, value };
}

function consumePendingInitial(commandId: string): string | null {
  if (pendingPrefill === null || pendingPrefill.commandId !== commandId)
    return null;
  const { value } = pendingPrefill;
  pendingPrefill = null;
  return value;
}

function localeOf(deps: HandlerDeps) {
  const catalog = deps.i18n?.uiCatalog.get() ?? EMPTY_UI_CATALOG;
  const snap = deps.i18n?.store.getSnapshot();
  const overlay = snap?.overlay ?? EMPTY_CORE_OVERLAY;
  const formatters = snap?.formatters;
  return {
    catalog,
    overlay,
    palette: resolveWordDomain(catalog, "palette"),
    layout: resolveWordDomain(catalog, "layoutSettings"),
    project: resolveWordDomain(catalog, "project"),
    timing: resolveWordDomain(catalog, "timing"),
    settingWords: {
      catalog,
      document: resolveWordDomain(catalog, "document"),
      layoutSettings: resolveWordDomain(catalog, "layoutSettings"),
      settingContext: {
        overlay,
        formatters,
        readoutWords: resolveWordDomain(catalog, "readout"),
        timingWords: resolveWordDomain(catalog, "timing"),
        projectWords: resolveWordDomain(catalog, "project"),
      },
    },
  };
}

function pushBrief(deps: HandlerDeps, id: string, text: string): void {
  deps.services.messages.push({
    id,
    text,
    actions: [],
    lifetime: "brief",
    ownWork: false,
  });
}

function pushUnavailable(
  deps: HandlerDeps,
  label: string,
  reason: string,
): void {
  deps.services.messages.push(
    messageFor(
      { kind: "command_unavailable", label, reason },
      { words: deps.i18n?.uiCatalog.get() },
    ),
  );
}

/** Opens the inline ask prompt for `script.linesPerPage` on the active script. */
export function askLinesPerPage(deps: HandlerDeps): void {
  const { docId } = deps.shellState();
  if (docId === null) return;
  const loc = localeOf(deps);
  const store = announcing(
    deps.services.openScriptStore(docId),
    deps.services,
    loc.settingWords,
  );
  const linesLabel = resolveSettingLabel(
    loc.overlay,
    "script.linesPerPage",
    SETTINGS.get("script.linesPerPage").label,
  );
  if (!store.explain("script.linesPerPage").writable) {
    pushUnavailable(
      deps,
      linesLabel,
      "can't change while page numbers are locked",
    );
    return;
  }
  const current = store.get("script.linesPerPage");
  const format = store.get("script.format");
  const engineVersion = store.get("script.engineVersion");
  const paper = parsePaper(store.get("script.paper"), engineVersion);
  const defaultLines = defaultLinesPerPage(format, paper, engineVersion);
  const maxLines = maxLinesPerPage(format, paper, engineVersion);
  const prefill = consumePendingInitial("doc.linesPerPage");

  paletteActions.ask({
    prompt: loc.palette.ask.linesPerPage(defaultLines, maxLines),
    choices: null,
    initial: prefill ?? (current === null ? "" : String(current)),
    placeholder: loc.layout.formatFigure(defaultLines),
    allowEmpty: true,
    submit(raw) {
      const trimmed = raw.trim().toLocaleLowerCase();
      if (RESET_WORDS.has(trimmed)) {
        store.set("script.linesPerPage", null);
        return;
      }
      if (!WHOLE_NUMBER.test(trimmed)) {
        pushBrief(
          deps,
          "lines_per_page_invalid",
          loc.layout.linesRangeError(maxLines),
        );
        return;
      }
      const value = Number(trimmed);
      if (value < 10 || value > maxLines) {
        pushBrief(
          deps,
          "lines_per_page_invalid",
          loc.layout.linesRangeError(maxLines),
        );
        return;
      }
      const result = store.set("script.linesPerPage", value);
      if (!result.ok) {
        pushUnavailable(
          deps,
          linesLabel,
          "can't change while page numbers are locked",
        );
      }
    },
  });
}

/** Opens the inline ask prompt for `project.readRate` on the active document's project. */
export function askReadRate(deps: HandlerDeps): void {
  const { docId } = deps.shellState();
  if (docId === null) return;
  const loc = localeOf(deps);
  const store = announcing(
    deps.services.openScriptStore(docId),
    deps.services,
    loc.settingWords,
  );
  const rateLabel = resolveSettingLabel(
    loc.overlay,
    "project.readRate",
    SETTINGS.get("project.readRate").label,
  );
  if (!store.explain("project.readRate").writable) {
    pushUnavailable(
      deps,
      rateLabel,
      "only the project's owner can change this",
    );
    return;
  }
  const current = store.get("project.readRate");
  const prefill = consumePendingInitial("project.readRate");
  paletteActions.ask({
    prompt: loc.palette.ask.readRate,
    choices: null,
    initial: prefill ?? String(Number(current.toFixed(2))),
    placeholder: loc.timing.readRateValue(11.25),
    allowEmpty: false,
    submit(raw) {
      const trimmed = raw.trim();
      if (!DECIMAL_NUMBER.test(trimmed)) {
        pushBrief(
          deps,
          "read_rate_invalid",
          loc.timing.readRateRefused(trimmed),
        );
        return;
      }
      const parsed = SETTINGS.get("project.readRate").type.parse(
        Number(trimmed),
      );
      if (!parsed.ok || typeof parsed.value !== "number") {
        pushBrief(
          deps,
          "read_rate_invalid",
          loc.timing.readRateRefused(trimmed),
        );
        return;
      }
      store.set("project.readRate", parsed.value);
    },
  });
}

/** Opens the inline ask prompt for `project.targetPages` on the active document's project. */
export function askTargetPages(deps: HandlerDeps): void {
  const { docId } = deps.shellState();
  if (docId === null) return;
  const loc = localeOf(deps);
  const store = announcing(
    deps.services.openScriptStore(docId),
    deps.services,
    loc.settingWords,
  );
  const targetLabel = resolveSettingLabel(
    loc.overlay,
    "project.targetPages",
    SETTINGS.get("project.targetPages").label,
  );
  if (!store.explain("project.targetPages").writable) {
    pushUnavailable(
      deps,
      targetLabel,
      "only the project's owner can change this",
    );
    return;
  }
  const current = store.get("project.targetPages");
  const prefill = consumePendingInitial("project.targetPages");
  paletteActions.ask({
    prompt: loc.palette.ask.targetPages,
    choices: null,
    initial: prefill ?? (current === null ? "" : String(current)),
    placeholder: loc.project.targetNone,
    allowEmpty: true,
    submit(raw) {
      const trimmed = raw.trim().toLocaleLowerCase();
      if (RESET_WORDS.has(trimmed)) {
        store.set("project.targetPages", null);
        return;
      }
      if (!WHOLE_NUMBER.test(trimmed)) {
        pushBrief(
          deps,
          "target_pages_invalid",
          loc.palette.ask.targetPagesRange,
        );
        return;
      }
      const parsed = SETTINGS.get("project.targetPages").type.parse(
        Number(trimmed),
      );
      if (!parsed.ok || typeof parsed.value !== "number") {
        pushBrief(
          deps,
          "target_pages_invalid",
          loc.palette.ask.targetPagesRange,
        );
        return;
      }
      store.set("project.targetPages", parsed.value);
    },
  });
}
