import "@manent/testkit/dom";
import { useDirection } from "@base-ui/react/direction-provider";
import {
  CORE_PALETTE_IDS,
  EMPTY_CORE_OVERLAY,
  createI18nStore,
  resolveLocale,
} from "@manent/i18n";
import { afterEach, expect, test } from "bun:test";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import {
  EMPTY_UI_CATALOG,
  I18nProvider,
  horizontalStep,
  isRtlElement,
  loadLocaleSafe,
  useEdgeResize,
  useI18n,
  useStudioPalettes,
  useWords,
} from "../src/index.ts";
import type { UiLocaleCatalog } from "../src/index.ts";

let root: Root | null = null;
let host: HTMLDivElement | null = null;

afterEach(() => {
  if (root !== null) {
    act(() => root!.unmount());
    root = null;
  }
  host?.remove();
  host = null;
});

function renderIntoHost(element: React.ReactNode): HTMLDivElement {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root!.render(element));
  return host;
}

function Probe() {
  const { locale, dir } = useI18n();
  const baseUiDir = useDirection();
  const prefs = useWords("preferences");
  const palettes = useStudioPalettes();
  const hyperdrive = palettes.find((p) => p.id === "hyperdrive");
  return (
    <div
      data-locale={locale}
      data-dir={dir}
      data-base-dir={baseUiDir}
      data-lang-label={prefs.language}
      data-title={prefs.title}
      data-palette-count={String(palettes.length)}
      data-hyperdrive={hyperdrive?.name ?? ""}
    />
  );
}

test("useI18n and useWords fall back to canonical English outside I18nProvider", () => {
  const container = renderIntoHost(<Probe />);
  const el = container.firstElementChild!;
  expect([
    el.getAttribute("data-locale"),
    el.getAttribute("data-dir"),
    el.getAttribute("data-lang-label"),
    el.getAttribute("data-title"),
    el.getAttribute("data-palette-count"),
    el.getAttribute("data-hyperdrive"),
  ]).toEqual([
    "en",
    "ltr",
    "Language",
    "Preferences",
    String(CORE_PALETTE_IDS.length),
    "Twin suns",
  ]);
});

test("I18nProvider propagates Base UI DirectionProvider, reactive store updates, word overrides and studio palettes", () => {
  const store = createI18nStore();
  const arUi: UiLocaleCatalog = {
    preferences: { title: "التفضيلات", language: "اللغة" },
  };
  const arOverlay = {
    ...EMPTY_CORE_OVERLAY,
    palettes: {
      hyperdrive: {
        name: "شمسان توأمان",
        badge: "فيلم",
        tagline: "شعار",
        whisper: "همسة",
      },
    },
  };

  const container = renderIntoHost(
    <I18nProvider store={store} uiCatalog={arUi}>
      <Probe />
    </I18nProvider>,
  );

  act(() => {
    store.applyLocale("ar", resolveLocale("ar"), arOverlay);
  });

  const el = container.firstElementChild!;
  expect([
    el.getAttribute("data-locale"),
    el.getAttribute("data-dir"),
    el.getAttribute("data-base-dir"),
    el.getAttribute("data-lang-label"),
    el.getAttribute("data-title"),
    el.getAttribute("data-hyperdrive"),
  ]).toEqual(["ar", "rtl", "rtl", "اللغة", "التفضيلات", "شمسان توأمان"]);
});

test("loadLocaleSafe returns eager English immediately, loads stubs cleanly and recovers from failure or timeout", async () => {
  const en = await loadLocaleSafe("en");
  expect(en).toEqual({
    ok: true,
    locale: "en",
    core: EMPTY_CORE_OVERLAY,
    ui: EMPTY_UI_CATALOG,
  });

  const ar = await loadLocaleSafe("ar");
  expect(ar.ok).toBe(true);

  const rejected = await loadLocaleSafe("ar", {
    loadCore: () => Promise.reject(new Error("offline")),
    loadUi: () => Promise.resolve(EMPTY_UI_CATALOG),
  });
  expect(rejected.ok).toBe(false);
  if (!rejected.ok) expect(rejected.reason).toBe("unavailable");

  const timedOut = await loadLocaleSafe("fr", {
    timeoutMs: 15,
    loadCore: () => new Promise(() => {}),
    loadUi: () => new Promise(() => {}),
  });
  expect(timedOut.ok).toBe(false);
  if (!timedOut.ok) expect(timedOut.reason).toBe("timeout");
});

test("isRtlElement and horizontalStep honour nested dir boundaries in HappyDOM", () => {
  const outer = document.createElement("div");
  outer.setAttribute("dir", "rtl");
  const rtlChild = document.createElement("span");
  const ltrIsland = document.createElement("div");
  ltrIsland.setAttribute("dir", "ltr");
  const ltrChild = document.createElement("span");
  ltrIsland.append(ltrChild);
  outer.append(rtlChild, ltrIsland);
  document.body.append(outer);
  try {
    expect([
      isRtlElement(null),
      isRtlElement(rtlChild),
      isRtlElement(ltrChild),
      horizontalStep("ArrowRight", ltrChild),
      horizontalStep("ArrowLeft", ltrChild),
      horizontalStep("ArrowRight", rtlChild),
      horizontalStep("ArrowLeft", rtlChild),
      horizontalStep("ArrowUp", rtlChild),
    ]).toEqual([false, true, false, 1, -1, -1, 1, 0]);
  } finally {
    outer.remove();
  }
});

function ResizeHarness({
  dir,
  edge,
}: {
  readonly dir: "ltr" | "rtl";
  readonly edge: "start" | "end";
}) {
  const [size, setSize] = useState(200);
  const handlers = useEdgeResize({
    edge,
    value: size,
    min: 100,
    max: 300,
    step: 10,
    onChange: setSize,
    onReset: () => setSize(200),
  });
  return (
    <div dir={dir}>
      <div
        role="separator"
        tabIndex={0}
        data-size={String(size)}
        {...handlers}
      />
    </div>
  );
}

function pressKey(el: HTMLElement, key: string): void {
  act(() => {
    el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });
}

test("useEdgeResize obeys the unified start/end sign law in LTR and RTL", () => {
  // edge="end" in LTR: ArrowRight widens (+10); in RTL: ArrowLeft widens (+10)
  let container = renderIntoHost(<ResizeHarness dir="ltr" edge="end" />);
  let sep = container.querySelector<HTMLElement>("[role='separator']")!;
  pressKey(sep, "ArrowRight");
  expect(sep.getAttribute("data-size")).toBe("210");
  pressKey(sep, "Home");
  expect(sep.getAttribute("data-size")).toBe("100");
  pressKey(sep, "End");
  expect(sep.getAttribute("data-size")).toBe("300");

  act(() => root!.unmount());
  host?.remove();

  container = renderIntoHost(<ResizeHarness dir="rtl" edge="end" />);
  sep = container.querySelector<HTMLElement>("[role='separator']")!;
  pressKey(sep, "ArrowLeft");
  expect(sep.getAttribute("data-size")).toBe("210");
  pressKey(sep, "ArrowRight");
  expect(sep.getAttribute("data-size")).toBe("200");

  act(() => root!.unmount());
  host?.remove();

  // edge="start" in LTR: ArrowLeft widens (+10); in RTL: ArrowRight widens (+10)
  container = renderIntoHost(<ResizeHarness dir="ltr" edge="start" />);
  sep = container.querySelector<HTMLElement>("[role='separator']")!;
  pressKey(sep, "ArrowLeft");
  expect(sep.getAttribute("data-size")).toBe("210");

  act(() => root!.unmount());
  host?.remove();

  container = renderIntoHost(<ResizeHarness dir="rtl" edge="start" />);
  sep = container.querySelector<HTMLElement>("[role='separator']")!;
  pressKey(sep, "ArrowRight");
  expect(sep.getAttribute("data-size")).toBe("210");
});
