import { expect, test } from "bun:test";
import { loadCoreLocale } from "@manent/i18n";
import {
  SETTINGS,
  createMemoryBag,
  createSettingsStore,
} from "@manent/settings";
import { COMMANDS, createCommandService, waitingReason } from "../src/index.ts";
import type { CommandContext } from "../src/index.ts";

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

function makeCtx(overrides: Partial<CommandContext> = {}): CommandContext {
  return {
    screen: "document",
    focus: "page",
    docOpen: true,
    role: "editor",
    online: true,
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
      recallOpen: true,
      waiting: 0,
      activeName: "Blue",
      recallName: "Blue",
      selection: null,
      mode: "collated",
      tint: false,
    },
    ...overrides,
  };
}

test("CommandService resolves zoom-limit whyNot across en, ar, fa, fr, es", async () => {
  const expected = {
    en: {
      min: "isn't available at 50\u00a0%",
      max: "isn't available at 300\u00a0%",
    },
    ar: {
      min: "غير متاح عند 50%",
      max: "غير متاح عند 300%",
    },
    fa: {
      min: "در بزرگ‌نمایی ۵۰٪ در دسترس نیست",
      max: "در بزرگ‌نمایی ۳۰۰٪ در دسترس نیست",
    },
    fr: {
      min: "indisponible à 50\u00a0%",
      max: "indisponible à 300\u00a0%",
    },
    es: {
      min: "no está disponible al 50\u00a0%",
      max: "no está disponible al 300\u00a0%",
    },
  } as const;

  for (const locale of ["en", "ar", "fa", "fr", "es"] as const) {
    const overlay = await loadCoreLocale(locale);
    let ctx = makeCtx({ zoomPercent: 50, zoom: 50 });
    const service = createCommandService({
      commands: COMMANDS,
      handlers: Object.fromEntries(COMMANDS.map((c) => [c.id, () => {}])),
      context: () => ctx,
      settings: makeSettings(),
      bindings: () => new Map(),
      onDisabled: () => {},
      overlay: () => overlay,
    });

    expect(service.state("view.zoomOut").whyNot).toBe(expected[locale].min);
    ctx = makeCtx({ zoomPercent: 300, zoom: 300 });
    expect(service.state("view.zoomIn").whyNot).toBe(expected[locale].max);
  }
});

test("CommandService resolves production waitingReason(n) for singular and plural across all 5 locales", async () => {
  const expected = {
    en: {
      one: "needs this device's 1 waiting change synced first",
      many: "needs this device's 1,200 waiting changes synced first",
    },
    ar: {
      one: "يتطلب مزامنة تغيير واحد قيد الانتظار على هذا الجهاز أولاً",
      many: "يتطلب مزامنة 1,200 تغيير قيد الانتظار على هذا الجهاز أولاً",
    },
    fa: {
      one: "نیازمند همگام‌سازی ۱ تغییر در انتظار روی این دستگاه است",
      many: "نیازمند همگام‌سازی ۱٬۲۰۰ تغییر در انتظار روی این دستگاه است",
    },
    fr: {
      one: "nécessite d’abord la synchronisation de 1 modification en attente sur cet appareil",
      many: "nécessite d’abord la synchronisation des 1\u202f200 modifications en attente sur cet appareil",
    },
    es: {
      one: "requiere sincronizar primero 1 cambio pendiente de este dispositivo",
      many: "requiere sincronizar primero 1200 cambios pendientes de este dispositivo",
    },
  } as const;

  for (const locale of ["en", "ar", "fa", "fr", "es"] as const) {
    const overlay = await loadCoreLocale(locale);
    let waiting = 1;
    const service = createCommandService({
      commands: COMMANDS,
      handlers: Object.fromEntries(COMMANDS.map((c) => [c.id, () => {}])),
      context: () =>
        makeCtx({
          production: {
            locked: true,
            canLock: true,
            canIssue: true,
            recallOpen: true,
            waiting,
            activeName: "Blue",
            recallName: "Blue",
            selection: null,
            mode: "collated",
            tint: false,
          },
        }),
      settings: makeSettings(),
      bindings: () => new Map(),
      onDisabled: () => {},
      overlay: () => overlay,
    });

    expect(service.state("production.issue").whyNot).toBe(expected[locale].one);
    expect(service.state("production.recall").whyNot).toBe(
      expected[locale].one,
    );
    waiting = 1200;
    expect(service.state("production.issue").whyNot).toBe(
      expected[locale].many,
    );
    expect(service.state("production.recall").whyNot).toBe(
      expected[locale].many,
    );
    expect(waitingReason(1, overlay)).toBe(expected[locale].one);
    expect(waitingReason(1200, overlay)).toBe(expected[locale].many);
    expect(waitingReason(1)).toBe(expected.en.one);
    expect(waitingReason(1200)).toBe(expected.en.many);
  }
});

test("CommandService resolves room.pitch speaker-caret whyNot across en, ar, fa, fr, es", async () => {
  const expectedNamed = {
    en: "needs Dana's caret in a speech",
    ar: "يتطلب وجود مؤشر \u2068Dana\u2069 داخل حوار",
    fa: "نیازمند قرار گرفتن مکان‌نمای \u2068Dana\u2069 در یک دیالوگ است",
    fr: "nécessite le curseur de Dana dans une réplique",
    es: "requiere el cursor de Dana en una intervención",
  } as const;

  const expectedUnnamed = {
    en: "needs the driver's caret in a speech",
    ar: "يتطلب وجود مؤشر المتحكم داخل حوار",
    fa: "نیازمند قرار گرفتن مکان‌نمای گرداننده در یک دیالوگ است",
    fr: "nécessite le curseur de la personne qui pilote dans une réplique",
    es: "requiere el cursor de quien guía en una intervención",
  } as const;

  for (const locale of ["en", "ar", "fa", "fr", "es"] as const) {
    const overlay = await loadCoreLocale(locale);
    let driverName: string | undefined = "Dana";
    const service = createCommandService({
      commands: COMMANDS,
      handlers: Object.fromEntries(COMMANDS.map((c) => [c.id, () => {}])),
      context: () =>
        makeCtx({
          driver: {
            active: true,
            isSelf: false,
            ...(driverName === undefined ? {} : { name: driverName }),
            caretInSpeech: false,
          },
        }),
      settings: makeSettings(),
      bindings: () => new Map(),
      onDisabled: () => {},
      overlay: () => overlay,
    });

    expect(service.state("room.pitch").whyNot).toBe(expectedNamed[locale]);
    driverName = "O'Brien";
    expect(service.state("room.pitch").whyNot).toContain("O'Brien");
    if (locale !== "en") {
      expect(service.state("room.pitch").whyNot).not.toContain(
        "caret in a speech",
      );
    }
    driverName = undefined;
    expect(service.state("room.pitch").whyNot).toBe(expectedUnnamed[locale]);
  }
});
