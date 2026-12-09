import { withDom } from "@manent/testkit/dom";
import { act } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { afterEach, expect, test } from "bun:test";
import {
  COMMANDS,
  createCommandService,
  resolveBindings,
} from "@manent/commands";
import type { CommandContext } from "@manent/commands";
import {
  EMPTY_CORE_OVERLAY,
  createI18nStore,
  resolveLocale,
} from "@manent/i18n";
import type { CoreLocaleOverlay } from "@manent/i18n";
import {
  SETTINGS,
  createMemoryBag,
  createSettingsStore,
} from "@manent/settings";
import {
  CommandPalette,
  CommandsProvider,
  GlobalKeys,
  I18nProvider,
  SettingRow,
  SettingsProvider,
  createCommandSource,
  createKeyResolver,
  createSettingSource,
  createValue,
  keyLabel,
  matchedRuns,
  matchesChordEvent,
  matchesQuery,
  normalizeDigits,
} from "../src/index.ts";
import type { UiLocaleCatalog } from "../src/index.ts";

withDom();

const CTX: CommandContext = {
  screen: "document",
  focus: "page",
  docOpen: true,
  role: "editor",
  online: true,
  platform: "mac",
  shell: "desktop",
  demo: false,
  signedIn: true,
  workspace: "writable",
  panelOpen: { left: false, side: false },
  historyPresent: true,
  format: "screenplay",
  rulerShown: false,
  layoutView: "page",
  spaceBeforeSet: false,
  zoom: 100,
  zoomPercent: 100,
  docKind: "script",
  projectKind: "film",
  outlineStart: false,
  writing: { position: "everyone", othersHaveAccess: false },
  material: null,
  rundown: null,
  prompter: null,
  inTrash: false,
  canDelete: false,
  focusMode: false,
  readingAloud: false,
  sprintRunning: false,
  production: null,
};

const AR_OVERLAY: CoreLocaleOverlay = {
  ...EMPTY_CORE_OVERLAY,
  settings: {
    "appearance.theme": {
      label: "المظهر",
      choices: { system: "النظام", light: "فاتح", dark: "داكن" },
    },
    "appearance.language": {
      label: "اللغة",
      description: "لغة القوائم وعناصر التحكم والتواريخ.",
    },
  },
  commands: {
    "doc.export": { label: "تصدير الملف…", keywords: ["حفظ", "بي دي إف"] },
    "app.preferences": { label: "الإعدادات" },
  },
  submenus: { theme: "المظهر" },
  keyLabels: {
    Mod: "Ctrl",
    Escape: "إلغاء",
    Enter: "إدخال",
    Shift: "تبديل",
  },
};

const AR_UI: UiLocaleCatalog = {
  palette: {
    scopes: {
      all: "الكل",
      commands: "الأوامر",
      settings: "الإعدادات",
      places: "الأماكن",
      documents: "النصوص",
    },
    keys: {
      move: "تحرك",
      choose: "اختر",
      change: "غيّر",
      open: "افتح",
      scope: "نطاق",
      back: "رجوع",
      close: "إغلاق",
    },
  },
  preferences: {
    systemNow: (label: string) => `النظام (الآن ${label})`,
  },
};

const SCOPE_WORDS = {
  personal: "لك",
  device: "هذا المتصفح",
  script: "هذا النص",
  project: "هذا المشروع",
} as const;

const roots: Root[] = [];
afterEach(() => {
  act(() => {
    for (const root of roots.splice(0)) root.unmount();
  });
  document.body.replaceChildren();
});

const render = (node: ReactNode): HTMLElement => {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => root.render(node));
  return host;
};

const makeBag = () => createMemoryBag({ initial: {}, writable: () => true });

const makeSettings = () =>
  createSettingsStore({
    registry: SETTINGS,
    bags: {
      personal: makeBag(),
      device: makeBag(),
      script: makeBag(),
      project: null,
    },
    beforeWrite: () => {},
    deferRemote: (apply) => apply(),
    locked: () => false,
  });

const keyEvent = (init: KeyboardEventInit): KeyboardEvent =>
  new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });

test("French AZERTY Mod+6 never collides with Mod+- and physical BracketLeft/BracketRight match across layouts", () => {
  const azertyMod6 = keyEvent({ key: "-", code: "Digit6", metaKey: true });
  expect(matchesChordEvent(azertyMod6, "Mod+6", "mac")).toBe(true);
  expect(matchesChordEvent(azertyMod6, "Mod+-", "mac")).toBe(false);

  const realZoomOut = keyEvent({ key: "-", code: "Minus", metaKey: true });
  expect(matchesChordEvent(realZoomOut, "Mod+-", "mac")).toBe(true);

  const azertyBracketLeft = keyEvent({
    key: "^",
    code: "BracketLeft",
    metaKey: true,
    shiftKey: true,
  });
  const arabicBracketRight = keyEvent({
    key: "د",
    code: "BracketRight",
    metaKey: true,
    shiftKey: true,
  });
  const altGrBracket = keyEvent({
    key: "[",
    code: "BracketLeft",
    ctrlKey: true,
    altKey: true,
  });
  expect(matchesChordEvent(azertyBracketLeft, "Mod+Shift+[", "mac")).toBe(true);
  expect(matchesChordEvent(arabicBracketRight, "Mod+Shift+]", "mac")).toBe(
    true,
  );
  // Windows AltGr (Ctrl+Alt) must never misfire a Mod+Shift+[ chord
  expect(matchesChordEvent(altGrBracket, "Mod+Shift+[", "windows")).toBe(false);

  const resolver = createKeyResolver({
    platform: "mac",
    table: () => [
      { id: "view.zoomOut", chord: "Mod+-" },
      { id: "element.transition", chord: "Mod+6" },
      { id: "production.clearRevised", chord: "Mod+Shift+[" },
      { id: "production.markRevised", chord: "Mod+Shift+]" },
    ],
  });
  expect(resolver(azertyMod6)).toBe("element.transition");
  expect(resolver(realZoomOut)).toBe("view.zoomOut");
  expect(resolver(azertyBracketLeft)).toBe("production.clearRevised");
  expect(resolver(arabicBracketRight)).toBe("production.markRevised");

  // GlobalKeys guards Mod+- against AZERTY Digit6
  const ran: string[] = [];
  const settings = makeSettings();
  const service = createCommandService({
    commands: COMMANDS,
    handlers: Object.fromEntries(
      COMMANDS.map((c) => [c.id, () => ran.push(c.id)]),
    ),
    context: () => CTX,
    settings,
    bindings: () =>
      resolveBindings({
        commands: COMMANDS,
        custom: [],
        platform: "mac",
        shell: "desktop",
        findings: { failsHere: new Set() },
      }).effective,
    onDisabled: () => {},
  });
  const resolved = createValue(
    resolveBindings({
      commands: COMMANDS,
      custom: [],
      platform: "mac",
      shell: "desktop",
      findings: { failsHere: new Set() },
    }),
  );
  render(
    <CommandsProvider service={service} resolved={resolved} platform="mac">
      <GlobalKeys />
    </CommandsProvider>,
  );
  act(() => {
    document.dispatchEvent(
      keyEvent({ key: "-", code: "Digit6", metaKey: true }),
    );
  });
  expect(ran).toEqual([]);
  act(() => {
    document.dispatchEvent(
      keyEvent({ key: "-", code: "Minus", metaKey: true }),
    );
  });
  expect(ran).toEqual(["view.zoomOut"]);
});

test("palette ranking folds Arabic/diacritics/Eastern digits and keeps Arabic highlights cursive-safe", () => {
  expect(normalizeDigits("مشهد ١٢٣ و ۴۵")).toBe("مشهد 123 و 45");
  expect(matchesQuery("اعدادات", ["الإعدادات"])).toBe(true);
  expect(matchesQuery("edition", ["Édition"])).toBe(true);
  expect(matchesQuery("١٢", ["12. INT. STUDIO"])).toBe(true);

  // Arabic word highlight wraps the ENTIRE word rather than splitting mid-glyph (including "ال"-prefixed matches)
  expect(matchedRuns("تصد", "تصدير الملف")).toEqual([
    { text: "تصدير", matched: true },
    { text: " الملف", matched: false },
  ]);
  expect(matchedRuns("اعدادات", "الإعدادات")).toEqual([
    { text: "الإعدادات", matched: true },
  ]);

  // Latin prefix highlight still highlights the prefix cleanly
  expect(matchedRuns("ex", "Export file")).toEqual([
    { text: "Ex", matched: true },
    { text: "port file", matched: false },
  ]);
});

test("bilingual palette search finds Arabic/French commands via active locale, English fallback, and autonyms", () => {
  const settings = makeSettings();
  const service = createCommandService({
    commands: COMMANDS,
    handlers: Object.fromEntries(COMMANDS.map((c) => [c.id, () => {}])),
    context: () => CTX,
    settings,
    bindings: () => new Map(),
    onDisabled: () => {},
    overlay: () => AR_OVERLAY,
  });
  const commandSource = createCommandSource({
    commands: COMMANDS,
    service,
    platform: "mac",
    shell: "desktop",
    overlay: AR_OVERLAY,
    uiCatalog: AR_UI,
  });
  const settingSource = createSettingSource({
    commands: COMMANDS,
    service,
    settings,
    platform: "mac",
    shell: "desktop",
    scopeWords: SCOPE_WORDS,
    overlay: AR_OVERLAY,
    uiCatalog: AR_UI,
  });

  // Arabic query without hamza matches Arabic label
  expect(commandSource.rows("تصدير").map((r) => r.id)).toContain("doc.export");
  // English fallback query still finds the Arabic-labelled command
  expect(commandSource.rows("export").map((r) => r.id)).toContain("doc.export");
  // Arabic query finds localized setting choice, and autonym query finds language choice
  expect(settingSource.rows("داكن").map((r) => r.id)).toContain(
    "setting.appearance.theme.dark",
  );
  expect(settingSource.rows("dark").map((r) => r.id)).toContain(
    "setting.appearance.theme.dark",
  );
  expect(settingSource.rows("العربية").map((r) => r.id)).toContain(
    "setting.appearance.language.ar",
  );
  expect(settingSource.rows("français").map((r) => r.id)).toContain(
    "setting.appearance.language.fr",
  );
});

test("CommandPalette supports Arabic comma `،` settings scope, localized AskFooter platform keys, and SettingRow language autonyms", async () => {
  expect(keyLabel("ArrowLeft", "mac")).toBe("←");
  expect(keyLabel("ArrowRight", "windows")).toBe("→");
  expect(keyLabel("Mod+Shift+Z", "windows", AR_OVERLAY.keyLabels)).toBe(
    "Ctrl+تبديل+Z",
  );

  const settings = makeSettings();
  const store = createI18nStore({
    preference: "ar",
    resolved: resolveLocale("ar", ["ar-AE"]),
    overlay: AR_OVERLAY,
  });
  const service = createCommandService({
    commands: COMMANDS,
    handlers: Object.fromEntries(COMMANDS.map((c) => [c.id, () => {}])),
    context: () => CTX,
    settings,
    bindings: () => new Map(),
    onDisabled: () => {},
    overlay: () => store.getSnapshot().overlay,
  });
  const resolved = createValue(
    resolveBindings({
      commands: COMMANDS,
      custom: [],
      platform: "windows",
      shell: "web",
      findings: { failsHere: new Set() },
    }),
  );

  // AskFooter honours Windows platform + localized key labels (never hardcoded mac "↵")
  const askHost = render(
    <I18nProvider store={store} uiCatalog={AR_UI}>
      <CommandsProvider
        service={service}
        resolved={resolved}
        platform="windows"
      >
        <CommandPalette
          open
          filter="all"
          sources={[]}
          recent={[]}
          onRun={() => {}}
          onClose={() => {}}
          ask={{
            prompt: "اختر",
            choices: ["العربية", "English"],
            initial: "",
            submit: () => {},
          }}
        />
      </CommandsProvider>
    </I18nProvider>,
  );
  const askKbds = [...askHost.querySelectorAll("kbd")].map((el) => ({
    text: el.textContent,
    dir: el.getAttribute("dir"),
  }));
  expect(askKbds).toEqual([
    { text: "↑", dir: "ltr" },
    { text: "↓", dir: "ltr" },
    { text: "إدخال", dir: "ltr" },
    { text: "إلغاء", dir: "ltr" },
  ]);

  // Arabic comma "،" selects the settings scope pill
  const sources = [
    createCommandSource({
      commands: COMMANDS,
      service,
      platform: "windows",
      shell: "web",
      overlay: AR_OVERLAY,
      uiCatalog: AR_UI,
    }),
    createSettingSource({
      commands: COMMANDS,
      service,
      settings,
      platform: "windows",
      shell: "web",
      scopeWords: SCOPE_WORDS,
      overlay: AR_OVERLAY,
      uiCatalog: AR_UI,
    }),
  ];
  const palHost = render(
    <I18nProvider store={store} uiCatalog={AR_UI}>
      <CommandsProvider
        service={service}
        resolved={resolved}
        platform="windows"
      >
        <CommandPalette
          open
          enableScopes
          filter="all"
          sources={sources}
          recent={[]}
          onRun={() => {}}
          onClose={() => {}}
        />
      </CommandsProvider>
    </I18nProvider>,
  );
  // Palette menu chevron carries mn-dir-icon without conflicting rtl:rotate-180 double-mirroring
  const menuChevron = palHost.querySelector("svg.mn-palette-chevron");
  expect(menuChevron?.classList.contains("mn-dir-icon")).toBe(true);
  expect(menuChevron?.classList.contains("rtl:rotate-180")).toBe(false);

  const input = palHost.querySelector<HTMLInputElement>(
    '[data-demo-target="palette-input"]',
  )!;
  await act(async () => {
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "،", bubbles: true }),
    );
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!;
    setter.call(input, "،");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(
      new KeyboardEvent("keyup", { key: "،", bubbles: true }),
    );
  });
  const settingsPill = palHost.querySelector('[data-palette-scope="settings"]');
  expect(settingsPill?.getAttribute("aria-pressed")).toBe("true");
  expect(settingsPill?.textContent).toBe("الإعدادات");

  // SettingRow for appearance.language renders localized label, systemNow(autonym), and native autonyms
  const rowHost = render(
    <I18nProvider store={store} uiCatalog={AR_UI}>
      <SettingsProvider store={settings}>
        <SettingRow
          settingKey="appearance.language"
          deviceName={null}
          persisted
        />
      </SettingsProvider>
    </I18nProvider>,
  );
  expect(rowHost.textContent).toContain("اللغة");
  expect(rowHost.textContent).toContain("النظام (الآن العربية)");

  // interface_size submenu fallback resolves device.interfaceSize when submenus.interface_size is absent
  const partialOverlay: CoreLocaleOverlay = {
    ...EMPTY_CORE_OVERLAY,
    settings: {
      "device.interfaceSize": { label: "حجم الواجهة" },
    },
  };
  const uiSizeCmd = COMMANDS.find(
    (c) => c.id === "setting.device.interfaceSize.100",
  )!;
  const menuBackedCmd = { ...uiSizeCmd, setting: null, home: null };
  const partialCmdSource = createCommandSource({
    commands: [menuBackedCmd],
    service,
    platform: "windows",
    shell: "web",
    overlay: partialOverlay,
    uiCatalog: AR_UI,
  });
  expect(partialCmdSource.rows("")[0]?.home).toContain("حجم الواجهة");
});
