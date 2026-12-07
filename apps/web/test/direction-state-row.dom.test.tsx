import { withDom } from "@manent/testkit/dom";
import { expect, afterEach, test } from "bun:test";
import {
  DEFAULT_LAYOUT_SETTINGS,
  engineFor,
  profileFor,
  profileFromSettings,
} from "@manent/pagination";
import {
  I18nProvider,
  LAYOUT_SETTINGS_WORDS,
  SettingsProvider,
} from "@manent/ui";
import { createI18nStore } from "@manent/i18n";
import { act } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { EditorHost } from "../src/editor-host/editor-host.tsx";
import { DirectionStateRow } from "../src/screens/document/direction-state-row.tsx";
import { SCRIPT_SETTING_ROWS } from "../src/screens/document/script-setting-rows.ts";
import { resolveExportDirection } from "../src/send/book-export-meta.ts";
import { outsideFontSentence } from "../src/send/output-checks.tsx";
import { PageTiles } from "../src/send/page-tiles.tsx";
import { ServicesProvider } from "../src/services/context.tsx";
import { bindGuard } from "../src/state/guard.ts";
import { layoutViewActions } from "../src/state/layout-view.store.ts";
import {
  createClock,
  testEnvironment,
  testServices,
} from "./services.fixtures.ts";

withDom();

const DOC_ID = "00000000-0000-4000-8000-0000000000d3";
const roots: Root[] = [];

afterEach(() => {
  act(() => {
    for (const root of roots.splice(0)) root.unmount();
  });
  document.body.replaceChildren();
  document.documentElement.dir = "ltr";
});

function mountDirectionRow(settingKey: "script.direction" | "script.paper") {
  const clock = createClock();
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    frame: (fn) => clock.schedule(fn, 16),
  });
  bindGuard(environment.guard);
  layoutViewActions.set("page");
  const services = testServices({ userId: "sara", environment });
  const ran: [string, string][] = [];
  const baseRun = services.commands.run.bind(services.commands);
  const patchedServices = {
    ...services,
    commands: {
      ...services.commands,
      run(id: string, via: Parameters<typeof baseRun>[1]) {
        ran.push([id, via]);
        if (id === "view.reflow") layoutViewActions.set("reflow");
        return baseRun(id, via);
      },
    },
  };
  const store = services.openScriptStore(DOC_ID);
  const i18nStore = createI18nStore({ preference: "en" });
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  roots.push(root);
  act(() => {
    root.render(
      <I18nProvider store={i18nStore}>
        <ServicesProvider services={patchedServices}>
          <SettingsProvider store={store}>
            <DirectionStateRow settingKey={settingKey} docId={DOC_ID} />
          </SettingsProvider>
        </ServicesProvider>
      </I18nProvider>,
    );
  });
  return { container, store, ran };
}

test("DirectionStateRow is registered in SCRIPT_SETTING_ROWS and only renders for RTL in Paged view (< engine v4)", () => {
  expect(
    SCRIPT_SETTING_ROWS.some(
      (row) => row.kind === "state" && row.id === "direction-note",
    ),
  ).toBe(true);

  const wrongKey = mountDirectionRow("script.paper");
  expect(wrongKey.container.textContent).toBe("");

  const { container, store, ran } = mountDirectionRow("script.direction");
  // Default "ltr" -> renders nothing
  expect(container.textContent).toBe("");

  // "auto" -> renders nothing
  act(() => {
    store.set("script.direction", "auto");
  });
  expect(container.textContent).toBe("");

  // "rtl" in Paged view (engine < 4) -> renders note + CTA button
  act(() => {
    store.set("script.direction", "rtl");
  });
  expect(container.textContent).toContain(
    LAYOUT_SETTINGS_WORDS.directionReflowNote,
  );
  const button = container.querySelector("button");
  expect(button?.textContent).toBe(LAYOUT_SETTINGS_WORDS.switchToReflowView);

  // Clicking CTA runs "view.reflow" and hides the note once in Reflow view
  act(() => {
    button!.click();
  });
  expect(ran).toEqual([["view.reflow", "control"]]);
  expect(container.textContent).toBe("");
});

test("Export helpers exempt French U+202F, keep Arabic out-of-font active, and resolve script.direction", () => {
  const engine = engineFor(1)!;
  const profile = profileFor("screenplay")!;
  const frOnly = engine.paginate(
    [
      {
        id: "b1",
        type: "action",
        kind: null,
        text: "Bonjour\u202f! «\u00a0Ça va\u202f?\u00a0»",
        styles: null,
        dual: null,
        num: null,
        align: null,
        indent: null,
        width: null,
        spaceBefore: null,
        noContd: false,
      },
    ],
    profile,
  );
  expect(outsideFontSentence(frOnly)).toBeNull();

  const arBlock = engine.paginate(
    [
      {
        id: "b2",
        type: "action",
        kind: null,
        text: "مرحبا",
        styles: null,
        dual: null,
        num: null,
        align: null,
        indent: null,
        width: null,
        spaceBefore: null,
        noContd: false,
      },
    ],
    profile,
  );
  expect(outsideFontSentence(arBlock)).not.toBeNull();

  expect(resolveExportDirection("rtl", [])).toBe("rtl");
  expect(resolveExportDirection("ltr", [])).toBe("ltr");
  expect(
    resolveExportDirection("auto", [
      {
        type: "block",
        attrs: { id: "a1", type: "body" },
        content: [{ type: "text", text: "كان البحر هادئاً." }],
      },
    ]),
  ).toBe("rtl");
  expect(
    resolveExportDirection("auto", [
      {
        type: "block",
        attrs: { id: "l1", type: "body" },
        content: [{ type: "text", text: "The harbour slept." }],
      },
    ]),
  ).toBe("ltr");
});

test("EditorHost and PageTiles isolate LTR page geometry and facing spreads under html[dir=rtl]", () => {
  document.documentElement.dir = "rtl";
  const hostEl = document.body.appendChild(document.createElement("div"));
  const hostRoot = createRoot(hostEl);
  roots.push(hostRoot);
  act(() => {
    hostRoot.render(
      <EditorHost
        docId={null}
        covered={false}
        mount={{ mount: () => () => {} }}
        ports={{} as never}
      />,
    );
  });
  const desk = hostEl.querySelector<HTMLElement>("[data-editor-host]");
  expect(desk?.getAttribute("dir")).toBe("ltr");
  expect(desk?.style.unicodeBidi).toBe("isolate");

  // Engine 3 facing spreads keep LTR flex order under html[dir="rtl"]
  const engine3 = engineFor(3)!;
  const bookProfile = profileFromSettings(engine3, {
    ...DEFAULT_LAYOUT_SETTINGS,
    format: "manuscript",
    paper: "trade_6x9",
    mirrorMargins: true,
  })!;
  const p = engine3.paginate(
    [
      {
        id: "c1",
        type: "chapter",
        kind: null,
        text: "Chapter One",
        styles: null,
        dual: null,
        num: null,
        align: null,
        indent: null,
        width: null,
        spaceBefore: null,
        noContd: false,
      },
      {
        id: "b1",
        type: "body",
        kind: null,
        text: "Opening words.",
        styles: null,
        dual: null,
        num: null,
        align: null,
        indent: null,
        width: null,
        spaceBefore: null,
        noContd: false,
      },
    ],
    bookProfile,
  );
  const tilesEl = document.body.appendChild(document.createElement("div"));
  const tilesRoot = createRoot(tilesEl);
  roots.push(tilesRoot);
  act(() => {
    tilesRoot.render(<PageTiles p={p} />);
  });
  const spreadRow = tilesEl.querySelector<HTMLElement>(
    '[data-view="spread"] li > div',
  );
  expect(spreadRow?.getAttribute("dir")).toBe("ltr");
  expect(spreadRow?.style.unicodeBidi).toBe("isolate");
});
