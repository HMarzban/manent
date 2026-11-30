import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import { act, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { FIND_WORDS, FindBar } from "../src/index.ts";

withDom();

const roots: Root[] = [];
afterEach(() => {
  act(() => {
    for (const root of roots.splice(0)) root.unmount();
  });
  document.body.replaceChildren();
});

function render(node: ReactNode): { el: HTMLElement } {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => root.render(node));
  const el = host.firstElementChild;
  if (!(el instanceof HTMLElement)) throw new TypeError("nothing rendered");
  return { el };
}

test("FindBar exposes search landmark label, clear button, polite No matches status, collapsible Replace and Escape close", () => {
  let closed = 0;
  const steps: number[] = [];

  function Harness(): ReactNode {
    const [find, setFind] = useState("harbour");
    return (
      <FindBar
        find={find}
        onFindChange={setFind}
        count={0}
        current={null}
        focusKey={1}
        replaceable={true}
        onStep={(dir) => steps.push(dir)}
        onReplace={() => {}}
        onReplaceAll={() => {}}
        onClose={() => {
          closed += 1;
        }}
      />
    );
  }

  const { el } = render(<Harness />);
  expect(el.getAttribute("role")).toBe("search");
  expect(el.getAttribute("aria-label")).toBe(FIND_WORDS.find);

  const status = el.querySelector('[role="status"]');
  expect([
    status?.textContent,
    status?.className.includes("tabular-nums"),
    status?.className.includes("text-attention"),
  ]).toEqual(["No matches", true, true]);

  const clearBtn = el.querySelector<HTMLButtonElement>(
    `button[aria-label="${FIND_WORDS.clearFind}"]`,
  );
  expect(clearBtn).not.toBeNull();
  act(() => {
    clearBtn!.click();
  });
  expect(
    el.querySelector<HTMLInputElement>('input[type="search"]')?.value,
  ).toBe("");

  const replaceToggle = [...el.querySelectorAll("button")].find(
    (b) => b.textContent === FIND_WORDS.replace,
  )!;
  expect(replaceToggle.getAttribute("aria-expanded")).toBe("false");
  act(() => {
    replaceToggle.click();
  });
  expect(replaceToggle.getAttribute("aria-expanded")).toBe("true");
  expect(
    el.querySelector(`input[aria-label="${FIND_WORDS.replaceWith}"]`),
  ).not.toBeNull();

  act(() => {
    replaceToggle.click();
  });
  expect(replaceToggle.getAttribute("aria-expanded")).toBe("false");
  expect(
    el.querySelector(`input[aria-label="${FIND_WORDS.replaceWith}"]`),
  ).toBeNull();

  act(() => {
    el.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
  });
  expect(closed).toBe(1);
});

test("FindBar renders as a compact floating overlay card with 2-row Replace and keyboard navigation", () => {
  const steps: number[] = [];
  const replaced: string[] = [];
  const replacedAll: string[] = [];

  const { el } = render(
    <FindBar
      find="harbour"
      onFindChange={() => {}}
      count={11}
      current={2}
      focusKey={1}
      replaceable={true}
      onStep={(dir) => steps.push(dir)}
      onReplace={(text) => replaced.push(text)}
      onReplaceAll={(text) => replacedAll.push(text)}
      onClose={() => {}}
    />,
  );

  // Floating Chrome-style overlay card surface classes
  expect([
    el.className.includes("pointer-events-auto"),
    el.className.includes("max-w-full"),
    el.className.includes("rounded-surface"),
    el.className.includes("border-line"),
    el.className.includes("bg-overlay"),
    el.className.includes("shadow-overlay"),
    el.className.includes("py-1.5"),
    el.className.includes("flex-col"),
  ]).toEqual([true, true, true, true, true, true, true, true]);

  const status = el.querySelector('[role="status"]');
  expect([
    status?.textContent,
    status?.className.includes("text-fg-muted"),
    status?.className.includes("text-attention"),
  ]).toEqual(["2 of 11", true, false]);

  const searchInput = el.querySelector<HTMLInputElement>(
    'input[type="search"]',
  )!;
  act(() => {
    searchInput.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    );
    searchInput.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        shiftKey: true,
        bubbles: true,
      }),
    );
  });
  expect(steps).toEqual([1, -1]);

  // Expand Row 2 (Replace) cleanly in a separate second row
  expect(el.children.length).toBe(1);
  const replaceToggle = [...el.querySelectorAll("button")].find(
    (b) => b.textContent === FIND_WORDS.replace,
  )!;
  act(() => {
    replaceToggle.click();
  });
  expect(el.children.length).toBe(2);

  const row2 = el.children[1]!;
  const replaceBtns = [...row2.querySelectorAll("button")];
  expect(replaceBtns.map((b) => b.textContent)).toEqual([
    FIND_WORDS.replace,
    FIND_WORDS.replaceAll,
  ]);
  act(() => {
    replaceBtns[0]!.click();
    replaceBtns[1]!.click();
  });
  expect(replaced).toEqual([""]);
  expect(replacedAll).toEqual([""]);
});
