import { withDom } from "@manent/testkit/dom";
import { CommandPalette, CommandsProvider } from "@manent/ui";
import type { PaletteRow } from "@manent/ui";
import { afterEach, expect, test } from "bun:test";
import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ServicesProvider, useServices } from "../src/services/context.tsx";
import { createShellDom } from "../src/shell/regions.tsx";
import { paletteLoader } from "../src/shell/palette-opening.tsx";
import type { ShellPaletteProps } from "../src/shell/palette-opening.tsx";
import { bindGuard, createGuard } from "../src/state/guard.ts";
import { paletteActions, usePaletteOpen } from "../src/state/palette.store.ts";
import { testServices } from "./services.fixtures.ts";

withDom();
bindGuard(createGuard({ flavour: "test" }));

const label = "Script settings";
const row: PaletteRow = {
  id: "doc.scriptSettings",
  label,
  enabled: true,
  kind: "command",
  home: null,
  scopeWord: null,
  whyNot: null,
  keys: null,
  checked: null,
  value: null,
};

let stop: () => void;
afterEach(() => {
  act(() => stop());
  document.body.replaceChildren();
});

const input = () =>
  document.querySelector<HTMLInputElement>('input[role="combobox"]');

async function setup(rows: PaletteRow[] = [row]) {
  const ready = Promise.withResolvers<void>();
  const runs: string[] = [];
  const { Component } = paletteLoader(async () => {
    await ready.promise;
    return function Ready({ close, opening }: ShellPaletteProps) {
      const current = useServices();
      return (
        <CommandPalette
          open={usePaletteOpen() !== null}
          filter={usePaletteOpen() ?? "all"}
          opening={opening}
          sources={[{ kind: "command", rows: () => rows }]}
          recent={[]}
          onRun={(r) => runs.push(current.userId + " " + r.id)}
          onClose={close}
        />
      );
    };
  });
  const owner = createShellDom(document);
  const previous = document.createElement("button");
  document.body.append(previous);
  previous.focus();
  owner.rememberFocus();
  const editor = document.createElement("textarea");
  editor.value = "The bell rings.";
  document.body.append(editor);
  editor.focus();
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const services = testServices({ userId: "dana" });
  const close = (restore = true) => {
    paletteActions.close();
    owner.restoreFocus(restore);
  };
  stop = () => {
    root.unmount();
    paletteActions.close();
    services.dispose();
  };
  const render = async (docId: string, current = services) =>
    act(async () =>
      root.render(
        <StrictMode>
          <ServicesProvider services={current}>
            <CommandsProvider
              service={current.commands}
              resolved={current.resolved}
              platform="mac"
            >
              <Component docId={docId} close={close} />
            </CommandsProvider>
          </ServicesProvider>
        </StrictMode>,
      ),
    );
  await render("doc");
  const open = () =>
    act(() => {
      owner.rememberFocus();
      paletteActions.open("all");
    });
  open();
  return {
    owner,
    previous,
    editor,
    runs,
    ready,
    close,
    render,
    open,
    unmount: () => root.unmount(),
  };
}

function type(text: string) {
  const target = document.activeElement;
  if (!(
    target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
  ))
    throw Error("no input");
  target.value = text;
  target.dispatchEvent(new Event("input", { bubbles: true }));
}

test("typing before the palette loads reaches its command field and an exact Enter runs once", async () => {
  const { editor, runs, ready } = await setup();
  expect(input()).not.toBeNull();
  expect(document.activeElement === input()).toBe(true);
  act(() => {
    type(label);
    enter();
  });
  expect(runs).toEqual([]);
  await act(async () => ready.resolve());
  expect(editor.value).toBe("The bell rings.");
  expect(runs).toEqual(["dana doc.scriptSettings"]);
  expect(document.activeElement === editor).toBe(true);
});

test("composition keeps the first field and selection until the input method commits", async () => {
  const { editor, ready, runs } = await setup();
  const field = input()!;
  act(() => {
    field.dispatchEvent(
      new CompositionEvent("compositionstart", { bubbles: true }),
    );
    type("سطر");
    field.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        isComposing: true,
      }),
    );
  });
  await act(async () => ready.resolve());
  expect(document.activeElement === field).toBe(true);
  act(() => {
    type("سطر من النص");
    field.setSelectionRange(1, 3, "backward");
    field.dispatchEvent(
      new CompositionEvent("compositionend", { bubbles: true }),
    );
  });
  expect(document.activeElement === input()).toBe(true);
  expect(input()!.value).toBe("سطر من النص");
  expect([
    input()!.selectionStart,
    input()!.selectionEnd,
    input()!.selectionDirection,
  ]).toEqual([1, 3, "backward"]);
  expect(editor.value).toBe("The bell rings.");
  expect(runs).toEqual([]);
});

function enter(modifiers: KeyboardEventInit = {}) {
  input()!.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
      ...modifiers,
    }),
  );
}

for (const modifier of [
  "ctrlKey",
  "altKey",
  "metaKey",
  "shiftKey",
  "isComposing",
] as const)
  test(`an early Enter with ${modifier} cannot activate an unseen command`, async () => {
    const { runs, ready } = await setup();
    act(() => {
      type(label);
      enter({ [modifier]: true });
    });
    await act(async () => ready.resolve());
    expect(runs).toEqual([]);
    expect(input()?.value).toBe(label);
  });

test("a partial command remains a query and does not run the first suggestion", async () => {
  const { runs, ready } = await setup();
  act(() => {
    type("Script");
    enter();
  });
  await act(async () => ready.resolve());
  expect(runs).toEqual([]);
  expect(input()?.value).toBe("Script");
});

test("a press outside the waiting field dismisses it and later loading cannot take focus", async () => {
  const { runs, ready, editor } = await setup();
  act(() => {
    type(label);
    enter();
  });
  act(() => {
    editor.dispatchEvent(new Event("pointerdown", { bubbles: true }));
  });
  await act(async () => ready.resolve());
  expect(runs).toEqual([]);
  expect(input() === null).toBe(true);
  expect(document.activeElement === editor).toBe(true);
});

test("a pointer selection cancels a waiting Enter without losing the query", async () => {
  const { runs, ready } = await setup();
  act(() => {
    type(label);
    enter();
  });
  act(() => {
    input()!.dispatchEvent(new Event("pointerdown", { bubbles: true }));
  });
  await act(async () => ready.resolve());
  expect(runs).toEqual([]);
  expect(input()?.value).toBe(label);
});

test("closing and reopening before the module arrives discards any old command", async () => {
  const { runs, ready, close, open } = await setup();
  act(() => {
    type(label);
    enter();
  });
  act(() => close());
  open();
  await act(async () => ready.resolve());
  expect(runs).toEqual([]);
  expect(input()?.value).toBe("");
  expect(document.activeElement === input()).toBe(true);
});

test("when the list cannot load, the text remains in its field and the script stays intact", async () => {
  const { runs, ready, editor, close } = await setup();
  act(() => type(label));
  await act(async () => ready.reject(new TypeError("offline")));
  expect(input()?.value).toBe(label);
  expect(document.querySelector('[role="status"]')?.textContent).toBe(
    "This isn't available",
  );
  expect(editor.value).toBe("The bell rings.");
  act(() => close());
  expect(document.activeElement === editor).toBe(true);
  expect(runs).toEqual([]);
});

test("an early command cannot cross into a different script", async () => {
  const { runs, ready, render } = await setup();
  act(() => {
    type(label);
    enter();
  });
  await render("elsewhere");
  await act(async () => ready.resolve());
  expect(runs).toEqual([]);
  expect(input() === null).toBe(true);
});

for (const [kind, rows] of [
  ["disabled", [{ ...row, enabled: false }]],
  ["ambiguous", [row, { ...row, id: "other" }]],
] as const)
  test(`an early Enter leaves a ${kind} command visible without running it`, async () => {
    const { runs, ready } = await setup([...rows]);
    act(() => {
      type(label);
      enter();
    });
    await act(async () => ready.resolve());
    expect(runs).toEqual([]);
    expect(input()?.value).toBe(label);
  });

for (const reason of ["window blur", "visibility change"] as const)
  test(`a delayed command cannot run after a ${reason}`, async () => {
    const { runs, ready } = await setup();
    act(() => {
      type(label);
      enter();
    });
    act(() => {
      if (reason === "window blur") window.dispatchEvent(new Event("blur"));
      else document.dispatchEvent(new Event("visibilitychange"));
    });
    await act(async () => ready.resolve());
    expect(runs).toEqual([]);
    expect(input()?.value).toBe(label);
  });

for (const filter of ["places", "beside"] as const)
  test(`a switch to ${filter} discards the old command and keeps new text out of the script`, async () => {
    const { runs, ready, editor } = await setup();
    act(() => {
      type(label);
      enter();
    });
    act(() => paletteActions.open(filter));
    expect(input()?.value).toBe("");
    act(() => {
      type("Light");
      enter();
    });
    await act(async () => ready.resolve());
    expect(runs).toEqual([]);
    expect(input()?.value).toBe("Light");
    expect(editor.value).toBe("The bell rings.");
  });

test("losing focus during a load releases only this opener and never moves focus back", async () => {
  const { ready, previous, owner } = await setup();
  const target = document.createElement("button");
  document.body.append(target);
  target.focus();
  await act(async () => ready.resolve());
  expect(document.activeElement === target).toBe(true);
  owner.restoreFocus();
  expect(document.activeElement === previous).toBe(true);
});

for (const userId of ["sam", "dana"]) {
  test(`a queued command cannot follow a change of services on the same script to ${userId}`, async () => {
    const { runs, ready, render, editor } = await setup();
    const replacement = testServices({ userId });
    try {
      act(() => {
        type(label);
        enter();
      });
      await render("doc", replacement);
      await act(async () => ready.resolve());
      expect(runs).toEqual([]);
      expect(input() === null).toBe(true);
      expect(editor.value).toBe("The bell rings.");
    } finally {
      replacement.dispose();
    }
  });
}

test("unmounting while the list is loading cannot run a command or reclaim focus", async () => {
  const { runs, ready, previous, unmount } = await setup();
  act(() => {
    type(label);
    enter();
  });
  act(() => unmount());
  previous.focus();
  await act(async () => ready.resolve());
  expect(runs).toEqual([]);
  expect(document.activeElement === previous).toBe(true);
  expect(input() === null).toBe(true);
});
