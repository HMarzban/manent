import { afterEach, expect, test } from "bun:test";
import { parseDoc, sectionize } from "@manent/schema";
import { registerLiveEditor } from "../src/editor-host/live-editor.ts";
import type { LiveEditor } from "../src/editor-host/live-editor.ts";
import { historyHandlers } from "../src/handlers/history.ts";
import type { HandlerDeps } from "../src/handlers/index.ts";
import type { HistoryRow } from "../src/history/history-rows.ts";
import { historyView } from "../src/history/history-view.ts";

afterEach(() => historyView.set(null));

function draft(id: string): HistoryRow {
  return {
    item: {
      id,
      name: id,
      kind: "named",
      createdByUserId: "sam",
      createdAt: 1,
      position: null,
      engineVersion: null,
      onDevice: true,
      summary: null,
    },
    title: id,
    day: "",
    time: "",
    local: null,
  };
}

function fixture() {
  let docId = "script";
  let beforeId = "before";
  let afterDispatch: (() => void) | undefined;
  const restored: unknown[][] = [];
  const ready = Promise.withResolvers<void>();
  const commands = historyHandlers({
    shellState: () => ({ docId }),
    router: { here: () => ({ routeId: "/s/$docId/history" }) },
    services: {
      userId: "sam",
      messages: { push() {} },
      review: { docOf: () => null },
      history: {
        rows: () => ({
          get: () => ({
            othersCanOpen: false,
            rows: [{ item: { ...draft(beforeId).item, kind: "pre_restore" } }],
          }),
        }),
        restore: async (...args: unknown[]) => {
          restored.push(args);
          return { ok: true, beforeVersionId: "before" };
        },
        save: async () => {
          afterDispatch?.();
          ready.resolve();
          return { ok: true };
        },
      },
    },
  } as unknown as HandlerDeps);
  function show(id: string, script = "script") {
    docId = script;
    const selected = draft(id);
    historyView.set({
      docId,
      rows: [selected],
      selected,
      baseline: null,
      mode: "page",
      step: null,
      filter: { sceneIds: null, authorUserIds: null },
      blockIds: null,
    });
  }
  show("draft");
  // The next command uses the same lazy module and hence runs after the first dispatch.
  async function drain(after?: () => void) {
    afterDispatch = after;
    commands["history.markVersion"]();
    await ready.promise;
    await import("../src/editor-host/changes.ts");
  }
  return {
    commands,
    show,
    restored,
    drain,
    replaceBefore: () => {
      beforeId = "newer";
    },
  };
}

for (const changes of [false, true])
  test(`Restore before stays bound to the original snapshot (changed: ${changes})`, async () => {
    const { commands, restored, drain, replaceBefore } = fixture();
    commands["history.restoreBefore"]();
    if (changes) replaceBefore();
    await drain();
    expect(restored).toEqual(
      changes ? [] : [["script", "before", { kind: "script" }]],
    );
  });

test("Restore never takes a different version while the command loads", async () => {
  const { commands, show, restored, drain } = fixture();
  commands["history.restore"]();
  show("other");
  await drain();
  expect(restored).toEqual([]);
});

for (const command of ["history.restore", "history.restoreBefore"] as const)
  test(`${command} never follows the person into another document`, async () => {
    const { commands, show, restored, drain } = fixture();
    commands[command]();
    show("draft", "another");
    await drain();
    expect(restored).toEqual([]);
  });

test("a refreshed list retaining the selected version permits exactly one restore", async () => {
  const { commands, show, restored, drain } = fixture();
  commands["history.restore"]();
  show("draft");
  await drain();
  expect(restored).toEqual([["script", "draft", { kind: "script" }]]);
});

for (const change of ["caret", "version", "none"]) {
  test(`scene restore requires the same caret and draft after both imports (changed ${change})`, async () => {
    const { commands, restored, drain, show } = fixture();
    const doc = parseDoc(
      sectionize(
        ["heading1", "heading2"].map((id) => ({
          type: "block" as const,
          attrs: { id, type: "scene_heading" as const },
          content: [{ type: "text" as const, text: id }],
        })),
      ),
    );
    const view = { state: { doc, selection: { head: 2 } } };
    const leave = registerLiveEditor({
      docId: "script",
      view,
    } as unknown as LiveEditor);
    try {
      commands["history.restoreScene"]();
      if (change === "caret")
        view.state = { doc, selection: { head: doc.content.size - 2 } };
      await drain(change === "version" ? () => show("other") : undefined);
      expect(restored).toEqual(
        change !== "none"
          ? []
          : [["script", "draft", { kind: "scene", headingId: "heading1" }]],
      );
    } finally {
      leave();
    }
  });
}
