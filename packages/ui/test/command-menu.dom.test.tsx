import "@manent/testkit/dom";
import { COMMANDS } from "@manent/commands";
import { afterEach, expect, test } from "bun:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import {
  CommandMenuIcon,
  commandIconFor,
  isDestructiveCommand,
  submenuIconFor,
} from "../src/index.ts";

const roots: Root[] = [];
afterEach(() => {
  act(() => {
    for (const root of roots.splice(0)) root.unmount();
  });
  document.body.replaceChildren();
});

test("every command placed in an in-window or native menu has a semantic Lucide icon", () => {
  const missing: string[] = [];
  for (const command of COMMANDS) {
    if (command.menus.length === 0) continue;
    if (commandIconFor(command.id) === null) missing.push(command.id);
  }
  expect(missing).toEqual([]);
});

test("every CommandMenu submenu label maps to a semantic icon and destructive actions are marked", () => {
  for (const label of [
    "Zoom",
    "Theme",
    "Interface size",
    "Revision marks",
    "Writing",
    "Start a … from this…",
  ]) {
    expect(submenuIconFor(label)).not.toBeNull();
  }
  expect([
    isDestructiveCommand("doc.moveToTrash"),
    isDestructiveCommand("app.signOut"),
    isDestructiveCommand("rundown.deleteRows"),
    isDestructiveCommand("doc.rename"),
  ]).toEqual([true, true, true, false]);
});

function renderIcon(id: string): SVGElement {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => root.render(<CommandMenuIcon id={id} />));
  return host.querySelector("svg")!;
}

test("CommandMenuIcon mirrors directional icons with mn-dir-icon while keeping ListOrderedIcon unmirrored", () => {
  // ListOrderedIcon draws digits 1/2/3 — mirroring it in RTL reverses the digits
  expect(
    renderIcon("production.renumber").classList.contains("mn-dir-icon"),
  ).toBe(false);
  // Directional navigation/history/layout icons carry mn-dir-icon
  for (const id of ["edit.undo", "edit.redo", "view.scenes", "app.signOut"]) {
    expect(
      renderIcon(id).classList.contains("mn-dir-icon"),
      `Expected mn-dir-icon on ${id}`,
    ).toBe(true);
  }
});
