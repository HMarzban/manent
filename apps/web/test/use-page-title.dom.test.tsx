import "@manent/testkit/dom";
import {
  EMPTY_CORE_OVERLAY,
  createI18nStore,
  resolveLocale,
} from "@manent/i18n";
import { I18nProvider } from "@manent/ui";
import { afterEach, expect, test } from "bun:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { initialsOf } from "../src/initials.ts";
import { usePageTitle } from "../src/shell/use-page-title.ts";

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

function Screen({
  title,
  person,
}: {
  readonly title: string;
  readonly person: string | null;
}) {
  usePageTitle(title, person);
  return null;
}

test("usePageTitle updates document.title on mount and when props or locale change", () => {
  const store = createI18nStore();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);

  act(() => {
    root!.render(
      <I18nProvider store={store}>
        <Screen title="Library" person="Dana Reyes" />
      </I18nProvider>,
    );
  });
  expect(document.title).toBe("Library — Dana Reyes — Manent demo");

  act(() => {
    store.applyLocale("ar", resolveLocale("ar"), EMPTY_CORE_OVERLAY);
    root!.render(
      <I18nProvider store={store}>
        <Screen title="المكتبة" person="دانا" />
      </I18nProvider>,
    );
  });
  expect(document.title).toBe("المكتبة — دانا — Manent demo");
});

test("apps/web initialsOf delegates cleanly to Arabic-safe @manent/i18n helper", () => {
  expect(
    ["Dana Reyes", "محمد بن راشد", "سارة العتيبي", "Dr. محمد"].map(initialsOf),
  ).toEqual(["DR", "م", "س", "D"]);
});
