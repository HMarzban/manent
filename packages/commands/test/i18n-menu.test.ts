import { expect, test } from "bun:test";
import {
  EMPTY_CORE_OVERLAY,
  EN_RESOLVED,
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
  COMMANDS,
  SUBMENU_IDS,
  createCommandService,
  menuModel,
  submenuIdFor,
} from "../src/index.ts";
import type { CommandContext } from "../src/index.ts";

const CTX: CommandContext = {
  screen: "document",
  focus: "page",
  docOpen: true,
  role: "editor",
  online: false,
  platform: "mac",
  shell: "web",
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
  material: { caretInSpeech: true, alternates: 0, selection: true, cuts: 0 },
  rundown: null,
  prompter: null,
  inTrash: false,
  canDelete: false,
  focusMode: false,
  readingAloud: false,
  sprintRunning: false,
  production: {
    locked: true,
    canLock: true,
    canIssue: true,
    recallOpen: false,
    waiting: 0,
    activeName: "Blue",
    recallName: null,
    selection: null,
    mode: "collated",
    tint: false,
  },
};

const AR_OVERLAY: CoreLocaleOverlay = {
  ...EMPTY_CORE_OVERLAY,
  settings: {
    "appearance.theme": {
      label: "المظهر",
      choices: { system: "النظام", light: "فاتح", dark: "داكن" },
    },
    "writing.typewriterScrolling": {
      label: "تمرير الآلة الكاتبة",
    },
  },
  commands: {
    "setting._turnOn": { label: "تفعيل" },
    "setting._turnOff": { label: "إيقاف" },
    "doc.export": { label: "تصدير…" },
    "writing.forEveryone": { label: "الكتابة: للجميع" },
    "production.issue": { label: "إصدار {name}…" },
    "view.zoomFitWidth": { label: "التكبير: ملاءمة العرض" },
  },
  whyNot: {
    "needs a connection": "يتطلب اتصالاً",
  },
  submenus: {
    zoom: "التكبير",
    theme: "المظهر",
    writing: "الكتابة",
    revision_marks: "علامات المراجعة",
  },
  palettes: {
    hyperdrive: {
      name: "هايبر درايف",
      badge: "خيال علمي",
      tagline: "لوحة نيون زرقاء",
      whisper: "مدار",
    },
  },
};

const FR_OVERLAY: CoreLocaleOverlay = {
  ...EMPTY_CORE_OVERLAY,
  commands: {
    "view.zoomFitWidth": { label: "Zoom\u00a0: Ajuster à la largeur" },
  },
  submenus: {
    zoom: "Zoom",
  },
};

const makeBag = () => createMemoryBag({ initial: {}, writable: () => true });

function makeSettings() {
  return createSettingsStore({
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
}

test("submenuIdFor maps every canonical submenu heading to a stable SubmenuId", () => {
  expect(SUBMENU_IDS).toEqual([
    "zoom",
    "theme",
    "interface_size",
    "revision_marks",
    "writing",
    "tools",
    "start_from",
    "outline",
  ]);
  expect([
    submenuIdFor("Zoom"),
    submenuIdFor("Theme"),
    submenuIdFor("Interface size"),
    submenuIdFor("Revision marks"),
    submenuIdFor("Writing"),
    submenuIdFor("Tools"),
    submenuIdFor("Start a … from this…"),
    submenuIdFor("Outline"),
    submenuIdFor(null),
  ]).toEqual([
    "zoom",
    "theme",
    "interface_size",
    "revision_marks",
    "writing",
    "tools",
    "start_from",
    "outline",
    null,
  ]);
});

test("CommandService resolves live localized labels, single-table palettes, dynamic tokens and whyNot on i18n switch", () => {
  const settings = makeSettings();
  const store = createI18nStore();
  const disabled: [string, string][] = [];
  const service = createCommandService({
    commands: COMMANDS,
    handlers: Object.fromEntries(COMMANDS.map((c) => [c.id, () => {}])),
    context: () => CTX,
    settings,
    bindings: () => new Map(),
    onDisabled: (label, reason) => disabled.push([label, reason]),
    overlay: () => store.getSnapshot().overlay,
  });

  let notifications = 0;
  const unsubI18n = store.subscribe(() => service.notify());
  const unsubSvc = service.subscribe(() => {
    notifications += 1;
  });

  expect(service.state("doc.export").label).toBe("Export…");
  expect(service.state("production.issue").whyNot).toBe("needs a connection");
  expect(service.state("setting.appearance.palette.hyperdrive").label).toBe(
    "App theme: Twin suns",
  );

  store.applyLocale("ar", resolveLocale("ar", ["en"]), AR_OVERLAY);
  expect(notifications).toBe(1);
  expect(service.state("doc.export").label).toBe("تصدير…");
  expect(service.state("production.issue").label).toBe("إصدار Blue…");
  expect(service.state("production.issue").whyNot).toBe("يتطلب اتصالاً");
  expect(service.state("setting.appearance.theme.dark").label).toBe(
    "المظهر: داكن",
  );
  expect(service.state("setting.appearance.palette.hyperdrive").label).toBe(
    "App theme: هايبر درايف",
  );
  expect(service.state("setting.writing.typewriterScrolling").label).toBe(
    "تمرير الآلة الكاتبة: تفعيل",
  );
  settings.set("writing.typewriterScrolling", true);
  expect(service.state("setting.writing.typewriterScrolling").label).toBe(
    "تمرير الآلة الكاتبة: إيقاف",
  );

  expect(service.run("production.issue", "menu")).toBe("disabled");
  expect(disabled).toEqual([["إصدار Blue…", "يتطلب اتصالاً"]]);

  store.applyLocale("en", EN_RESOLVED, EMPTY_CORE_OVERLAY);
  expect(service.state("doc.export").label).toBe("Export…");

  unsubSvc();
  unsubI18n();
});

test("menuModel emits stable submenuId and localized labels without English regex toggle stripping", () => {
  const settings = makeSettings();
  const store = createI18nStore({
    preference: "ar",
    resolved: resolveLocale("ar", ["en"]),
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

  const viewItems = menuModel("view", COMMANDS, service).groups.flat();
  const typewriter = viewItems.find(
    (item) => item.id === "setting.writing.typewriterScrolling",
  );
  const darkTheme = viewItems.find(
    (item) => item.id === "setting.appearance.theme.dark",
  );
  const zoomFit = viewItems.find((item) => item.id === "view.zoomFitWidth");
  expect(typewriter).toMatchObject({
    label: "تمرير الآلة الكاتبة",
    checked: false,
    submenu: null,
  });
  expect(darkTheme).toMatchObject({
    label: "داكن",
    submenu: "المظهر",
    submenuId: "theme",
  });
  expect(zoomFit).toMatchObject({
    label: "ملاءمة العرض",
    submenu: "التكبير",
    submenuId: "zoom",
  });

  const editItems = menuModel("edit", COMMANDS, service).groups.flat();
  expect(editItems.find((i) => i.id === "writing.forEveryone")).toMatchObject({
    label: "للجميع",
    submenu: "الكتابة",
    submenuId: "writing",
  });

  // French narrow/regular NBSP before colon ("Zoom\u00a0: Ajuster à la largeur") strips cleanly too
  store.applyLocale("fr", resolveLocale("fr", ["en"]), FR_OVERLAY);
  const frZoomFit = menuModel("view", COMMANDS, service)
    .groups.flat()
    .find((item) => item.id === "view.zoomFitWidth");
  expect(frZoomFit).toMatchObject({
    label: "Ajuster à la largeur",
    submenu: "Zoom",
    submenuId: "zoom",
  });

  // When submenus.interface_size is omitted, submenu falls back to device.interfaceSize setting label
  const partialOverlay: CoreLocaleOverlay = {
    ...EMPTY_CORE_OVERLAY,
    settings: {
      "device.interfaceSize": {
        label: "حجم الواجهة",
        choices: { "100": "100 %" },
      },
    },
  };
  store.applyLocale("ar", resolveLocale("ar", ["en"]), partialOverlay);
  const uiSizeItem = menuModel("view", COMMANDS, service)
    .groups.flat()
    .find((item) => item.id === "setting.device.interfaceSize.100");
  expect(uiSizeItem).toMatchObject({
    submenu: "حجم الواجهة",
    submenuId: "interface_size",
  });
});
