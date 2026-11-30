import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import { join } from "node:path";
import { readBlocks, scriptBody } from "@manent/crdt";
import { clearMarks, readMarks, setMarksEnabled } from "@manent/perf";
import { createValue } from "@manent/ui";
import type { StatusFacts } from "@manent/ui";
import { createEditorControl } from "../src/editor-host/control.ts";
import {
  editorDemoPort,
  registerEditorDemoPort,
  subscribeEditorDemoPorts,
} from "../src/editor-host/demo-port.ts";
import type { EditorDemoPort } from "../src/editor-host/demo-port.ts";
import { createEditorMount } from "../src/editor-host/editor-mount.ts";
import type { OpenEditor } from "../src/editor-host/editor-mount.ts";
import {
  clearEditFence,
  createBlockScanMatcher,
  createEditFence,
  isFenceBlockTainted,
  minimalDiff,
  planFenceRevert,
  recordFenceInsert,
  recordFenceWrite,
} from "../src/editor-host/editor-demo-fence.ts";
import { createLocalSessions } from "../src/editor-host/editor-sessions.ts";
import { liveEditor } from "../src/editor-host/live-editor.ts";
import {
  lastTypingActivityAt,
  noteTypingActivity,
  resetTypingActivity,
} from "../src/editor-host/typing-activity.ts";
import type { PersonServices } from "../src/services/ports.ts";
import { bindGuard, createGuard } from "../src/state/guard.ts";
import { createClock, testServices } from "./services.fixtures.ts";
import { until } from "./sync.fixtures.ts";

withDom();

const DOC_ID = "8f0d1c2e-3a4b-4c5d-8e6f-7a8b9c0d1e2f";
const noop = (): void => {};

function stubPort(docId: string): EditorDemoPort {
  return {
    docId,
    findBlock: () => null,
    placeCaret: () => null,
    selectText: () => null,
    insertBlockAfter: () => null,
    insertText: () => false,
    deleteBack: () => false,
    replaceRange: () => false,
    acceptAutocomplete: () => false,
    scrollToPage: async () => false,
    beginEditFence: () => ({ docId, blocks: new Map() }),
    revertEditFence: noop,
  };
}

let disposers: (() => void)[] = [];
afterEach(() => {
  for (const dispose of disposers.splice(0).toReversed()) dispose();
  resetTypingActivity();
  clearMarks();
  setMarksEnabled(false);
  document.body.replaceChildren();
});

function createFrames(): { request(fn: () => void): () => void; fire(): void } {
  let queued: (() => void)[] = [];
  return {
    request(fn) {
      queued.push(fn);
      return () => {
        queued = queued.filter((f) => f !== fn);
      };
    },
    fire() {
      const due = queued;
      queued = [];
      for (const fn of due) fn();
    },
  };
}

const PORTS = {
  fonts: { add: noop },
  makeFace: () => ({ load: () => new Promise<never>(noop) }),
  wait: () => new Promise<never>(noop),
  defer: (run: () => void) => run(),
  whenIdle: noop,
  userAgent: "test",
};

function mountTestEditor(
  blocks: readonly {
    id: string;
    type: string;
    text: string;
    attrs?: Record<string, unknown>;
  }[],
) {
  const frames = createFrames();
  const clock = createClock();
  const guard = createGuard({ flavour: "test" });
  bindGuard(guard);
  const base = testServices({ userId: "sam" });
  const status = createValue<StatusFacts>({
    ...base.documents.open(DOC_ID).status.get(),
    access: "edit",
  });
  base.documents.close(DOC_ID);
  const services: PersonServices = {
    ...base,
    documents: {
      open: (docId) => ({ ...base.documents.open(docId), status }),
      close: (docId) => base.documents.close(docId),
    },
  };
  let seq = 0;
  const ids = () => `demo-gen-${String(++seq).padStart(4, "0")}`;
  const sessions = createLocalSessions({ frames, clock, ids });
  let open: OpenEditor | null = null;
  const control = createEditorControl();
  const mount = createEditorMount({
    sessions,
    services: () => services,
    control,
    observe: (next) => {
      open = next;
    },
    keys: { resolve: () => null, run: () => false },
    ports: PORTS,
    frames,
    timers: clock,
    platform: "mac",
    ids,
    random: ids,
  });

  const scroller = document.createElement("div");
  scroller.dataset.region = "page";
  const host = document.createElement("div");
  scroller.append(host);
  document.body.append(scroller);

  const rawDispose = mount.mount({
    docId: DOC_ID,
    element: host,
    facts: { publish: noop },
    outline: { publish: noop, publishCurrent: noop },
    settings: { get: () => null, subscribe: () => noop },
    guard,
  });
  let disposed = false;
  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    rawDispose();
  };
  disposers.push(dispose);

  const live = liveEditor(DOC_ID)!;
  scriptBody(live.doc).write((writer) => {
    const existing = (scriptBody(live.doc).materialize().content ?? []).flatMap(
      (section) => section.content ?? [],
    );
    writer.insertBlocks(
      null,
      blocks.map((block) => ({
        type: "block",
        attrs: { id: block.id, type: block.type, ...block.attrs },
        ...(block.text === ""
          ? {}
          : { content: [{ type: "text", text: block.text }] }),
      })),
    );
    for (const old of existing) {
      const id = old?.attrs?.id;
      if (typeof id === "string") writer.deleteBlock(id);
    }
  });
  // Flush autocomplete's 250 ms name collector after fixture load.
  clock.advance(300);
  frames.fire();

  return {
    doc: live.doc,
    host,
    editor: () => open!,
    frames,
    clock,
    dispose,
  };
}

test("typing-activity leaf tracks timestamps and resets cleanly with zero imports", async () => {
  resetTypingActivity();
  expect(lastTypingActivityAt()).toBe(0);
  noteTypingActivity(1234.5);
  expect(lastTypingActivityAt()).toBe(1234.5);
  resetTypingActivity();
  expect(lastTypingActivityAt()).toBe(0);

  const leafSource = await Bun.file(
    join(import.meta.dir, "..", "src/editor-host/typing-activity.ts"),
  ).text();
  expect(leafSource).not.toMatch(/^\s*import\s/m);
});

test("demo-port registry isolates ProseMirror/editor imports and unregisters safely", async () => {
  const portSource = await Bun.file(
    join(import.meta.dir, "..", "src/editor-host/demo-port.ts"),
  ).text();
  expect(portSource).not.toMatch(
    /@manent\/editor|@manent\/crdt-binding|prosemirror-/,
  );

  let notifications = 0;
  const unsub = subscribeEditorDemoPorts(() => {
    notifications += 1;
  });
  disposers.push(unsub);

  const first = stubPort("doc-reg");
  const second = stubPort("doc-reg");
  const stopFirst = registerEditorDemoPort(first);
  expect([editorDemoPort("doc-reg") === first, notifications]).toEqual([
    true,
    1,
  ]);
  const stopSecond = registerEditorDemoPort(second);
  expect([editorDemoPort("doc-reg") === second, notifications]).toEqual([
    true,
    2,
  ]);
  // Stopping an already-replaced registration never removes the newer port.
  stopFirst();
  expect([editorDemoPort("doc-reg") === second, notifications]).toEqual([
    true,
    2,
  ]);
  stopSecond();
  expect([editorDemoPort("doc-reg"), notifications]).toEqual([null, 3]);
});

test("scripted inserts, typing, autocomplete and revertEditFence leave zero Y.UndoManager entries", async () => {
  setMarksEnabled(true);
  clearMarks();
  const mounted = mountTestEditor([
    { id: "b-scene", type: "scene_heading", text: "INT. HALL - NIGHT" },
    { id: "b-char-lily", type: "character", text: "LILY" },
    { id: "b-diag-lily", type: "dialogue", text: "Wait." },
    { id: "b-char-mira", type: "character", text: "MIRA" },
    {
      id: "b-diag-mira",
      type: "dialogue",
      text: "Two strings that have stopped arguing.",
    },
  ]);

  const port = editorDemoPort(DOC_ID);
  expect(port).not.toBeNull();
  const found = port!.findBlock({
    blockType: "dialogue",
    includes: "Two strings",
  });
  expect(found?.blockId).toBe("b-diag-mira");
  expect(mounted.editor().undoDepth()).toBe(0);

  const fence = port!.beginEditFence();
  const charId = port!.insertBlockAfter("b-diag-mira", "character", fence);
  expect(charId).not.toBeNull();
  expect(port!.insertText(charId!, "L", fence)).toBe(true);
  expect(lastTypingActivityAt()).toBeGreaterThan(0);
  expect(mounted.editor().undoDepth()).toBe(0);

  // Selection-only dispatch opens the real complete-plugin.ts listbox offering LILY.
  const options = [
    ...mounted.host.querySelectorAll('[role="listbox"] [role="option"]'),
  ].map((el) => el.textContent);
  expect(options).toContain("LILY");

  expect(port!.acceptAutocomplete(charId!, "ILY", fence)).toBe(true);
  const listboxAfter =
    mounted.host.querySelector<HTMLElement>('[role="listbox"]');
  expect(listboxAfter === null || listboxAfter.hidden).toBe(true);
  expect(mounted.editor().undoDepth()).toBe(0);

  const diagId = port!.insertBlockAfter(charId!, "dialogue", fence);
  expect(diagId).not.toBeNull();
  expect(port!.insertText(diagId!, "Play the top C stpo", fence)).toBe(true);
  expect(port!.deleteBack(diagId!, 2, fence)).toBe(true);
  expect(port!.insertText(diagId!, "op.", fence)).toBe(true);
  expect(mounted.editor().undoDepth()).toBe(0);

  const readAfter = readBlocks(mounted.doc, new Set([charId!, diagId!]));
  expect(
    readAfter
      .get(charId!)
      ?.content?.map((r) => r.text)
      .join(""),
  ).toBe("LILY");
  expect(
    readAfter
      .get(diagId!)
      ?.content?.map((r) => r.text)
      .join(""),
  ).toBe("Play the top C stop.");

  port!.revertEditFence(fence);
  expect(mounted.editor().undoDepth()).toBe(0);
  expect(readBlocks(mounted.doc, new Set([charId!, diagId!])).size).toBe(0);

  // Wait for afterNextPaint to record editor.keystroke perf marks cleanly even under heavy parallel load.
  await until(() => readMarks("editor.keystroke").length > 0);
  expect(readMarks("editor.keystroke").length).toBeGreaterThan(0);

  mounted.dispose();
  expect(editorDemoPort(DOC_ID)).toBeNull();
});

test("findBlock matches sceneNumber, afterCharacter and visible body paragraphs cleanly", async () => {
  mountTestEditor([
    { id: "b-sc1", type: "scene_heading", text: "INT. QUAY - DAY" },
    { id: "b-c1", type: "character", text: "IDA" },
    { id: "b-d1", type: "dialogue", text: "Scene one speech." },
    {
      id: "b-sc6",
      type: "scene_heading",
      text: "INT. WHEELHOUSE - DAY",
      attrs: { num: "6" },
    },
    { id: "b-c6", type: "character", text: "IDA (CONT'D)" },
    { id: "b-d6", type: "dialogue", text: "He can sit in the wheelhouse." },
    { id: "b-body", type: "body", text: "A deep book paragraph." },
  ]);
  const port = editorDemoPort(DOC_ID)!;

  expect(
    port.findBlock({
      blockType: "dialogue",
      includes: "",
      sceneNumber: 6,
      afterCharacter: "IDA",
    })?.blockId,
  ).toBe("b-d6");

  expect(
    port.findBlock({
      blockType: "body",
      includes: "",
      visible: true,
    })?.blockId,
  ).toBe("b-body");

  expect(await port.scrollToPage(1)).toBe(true);
});

test("revertEditFence preserves human edits made after Your turn while reverting untouched demo edits", () => {
  const mounted = mountTestEditor([
    { id: "b-scene", type: "scene_heading", text: "INT. LIGHTHOUSE - NIGHT" },
    {
      id: "b-ink",
      type: "action",
      text: "Four hours of turning a handle, and my daughter turning it with me.",
    },
  ]);
  const port = editorDemoPort(DOC_ID)!;
  const fence = port.beginEditFence();

  const addedId = port.insertBlockAfter("b-ink", "action", fence)!;
  expect(port.insertText(addedId, "Scripted beat.", fence)).toBe(true);
  expect(port.replaceRange("b-ink", "Four hours", "Five hours", fence)).toBe(
    true,
  );
  expect(mounted.editor().undoDepth()).toBe(0);

  // Human takes over and appends text to `addedId` via real ProseMirror dispatch.
  const { view } = mounted.editor().editor;
  let addedEndPos = -1;
  view.state.doc.descendants((node, pos) => {
    if (node.type.name === "block" && node.attrs.id === addedId) {
      addedEndPos = pos + node.nodeSize - 1;
      return false;
    }
    return true;
  });
  expect(addedEndPos).toBeGreaterThan(0);
  view.dispatch(view.state.tr.insertText(" Human note.", addedEndPos));
  expect(mounted.editor().undoDepth()).toBe(1);

  port.revertEditFence(fence);
  expect(mounted.editor().undoDepth()).toBe(1);
  const after = readBlocks(mounted.doc, new Set([addedId, "b-ink"]));
  expect(
    after
      .get(addedId)
      ?.content?.map((r) => r.text)
      .join(""),
  ).toBe("Scripted beat. Human note.");
  expect(
    after
      .get("b-ink")
      ?.content?.map((r) => r.text)
      .join(""),
  ).toBe("Four hours of turning a handle, and my daughter turning it with me.");
});

test("Ch. 05 locked-page insert leaves neighbour block attrs untouched and collapses cleanly", () => {
  const filler = Array.from({ length: 24 }, (_, i) => ({
    id: `b-fill-${i}`,
    type: "action",
    text: `Stairwell line ${i + 1}: torchlight sweeps over the damp concrete landing and metal banister.`,
  }));
  const mounted = mountTestEditor([
    { id: "b-s1", type: "scene_heading", text: "INT. STAIRWELL - NIGHT" },
    ...filler,
    { id: "b-char-adeyemi", type: "character", text: "MRS. ADEYEMI" },
    {
      id: "b-adeyemi",
      type: "dialogue",
      text: "Dr. Feld phoned his spare ones through to the pharmacy before the lights went.",
    },
    { id: "b-next-page", type: "action", text: "Page two anchor action." },
  ]);

  const live = liveEditor(DOC_ID)!;
  const adeyemiBefore = JSON.stringify(
    readBlocks(mounted.doc, new Set(["b-adeyemi"])).get("b-adeyemi"),
  );

  const port = editorDemoPort(DOC_ID)!;
  const fence = port.beginEditFence();
  const a1 = port.insertBlockAfter("b-adeyemi", "action", fence)!;
  port.insertText(
    a1,
    "Jane checks her watch by the torch beam. Ten past ten. Somewhere deep in the shaft, a cable creaks.",
    fence,
  );
  const a2 = port.insertBlockAfter(a1, "character", fence)!;
  port.insertText(a2, "MRS. ADEYEMI", fence);
  const a3 = port.insertBlockAfter(a2, "dialogue", fence)!;
  port.insertText(
    a3,
    "He takes them at eight, Jane. Not ten. Not when the fire brigade finds a ladder.",
    fence,
  );

  expect(
    JSON.stringify(
      readBlocks(mounted.doc, new Set(["b-adeyemi"])).get("b-adeyemi"),
    ),
  ).toBe(adeyemiBefore);
  expect(mounted.editor().undoDepth()).toBe(0);
  expect(live.pagination()?.pages.length).toBeGreaterThanOrEqual(2);

  port.revertEditFence(fence);
  expect(mounted.editor().undoDepth()).toBe(0);
  expect(readBlocks(mounted.doc, new Set([a1, a2, a3])).size).toBe(0);
  expect(
    JSON.stringify(
      readBlocks(mounted.doc, new Set(["b-adeyemi"])).get("b-adeyemi"),
    ),
  ).toBe(adeyemiBefore);
});

test("placeCaret, selectText and post-unmount revertEditFence work cleanly without UndoManager entries", () => {
  const mounted = mountTestEditor([
    { id: "blk-scene-01", type: "scene_heading", text: "INT. PIER - DAWN" },
    {
      id: "blk-line-01",
      type: "dialogue",
      text: "Four hours of turning a handle.",
    },
  ]);
  const port = editorDemoPort(DOC_ID)!;
  const { view } = mounted.editor().editor;

  expect(port.placeCaret("blk-line-01", "start")).not.toBeNull();
  expect(view.state.selection.$head.parentOffset).toBe(0);

  expect(
    port.placeCaret("blk-line-01", "afterMatch", "Four hours"),
  ).not.toBeNull();
  expect(view.state.selection.$head.parentOffset).toBe(10);

  expect(port.placeCaret("blk-line-01", "end")).not.toBeNull();
  expect(view.state.selection.$head.parentOffset).toBe(31);

  expect(port.selectText("blk-line-01", "Four hours")).not.toBeNull();
  expect([
    view.state.selection.$anchor.parentOffset,
    view.state.selection.$head.parentOffset,
  ]).toEqual([0, 10]);

  const fence = port.beginEditFence();
  expect(
    port.replaceRange("blk-line-01", "Four hours", "Five hours", fence),
  ).toBe(true);
  expect(mounted.editor().undoDepth()).toBe(0);

  // Unmount the editor first — revertEditFence still reverts cleanly via CrdtDoc directly.
  mounted.dispose();
  expect(editorDemoPort(DOC_ID)).toBeNull();
  port.revertEditFence(fence);
  expect(
    readBlocks(mounted.doc, new Set(["blk-line-01"]))
      .get("blk-line-01")
      ?.content?.map((r) => r.text)
      .join(""),
  ).toBe("Four hours of turning a handle.");
});

test("findBlock prefers the active caret block over earlier duplicate cues and resolves visible blocks from caret window", () => {
  mountTestEditor([
    { id: "blk-sc-01", type: "scene_heading", text: "INT. EARLY - DAY" },
    { id: "blk-lily-early", type: "character", text: "LILY" },
    { id: "blk-lily-early-d", type: "dialogue", text: "Earlier line." },
    { id: "blk-adeyemi-early", type: "character", text: "MRS. ADEYEMI" },
    {
      id: "blk-adeyemi-early-d",
      type: "dialogue",
      text: "Earlier stairwell line.",
    },
    { id: "blk-sc-14", type: "scene_heading", text: "INT. HALL - NIGHT" },
    { id: "blk-mira-14", type: "character", text: "MIRA" },
    {
      id: "blk-mira-14-d",
      type: "dialogue",
      text: "Two strings that have stopped arguing.",
    },
    { id: "blk-body-01", type: "body", text: "First chapter paragraph." },
    { id: "blk-body-deep", type: "body", text: "Deep page 1400 paragraph." },
  ]);

  const port = editorDemoPort(DOC_ID)!;
  const fence = port.beginEditFence();

  // Ch. 01 regression: newly inserted LILY at caret wins over earlier seeded LILY.
  const newLilyId = port.insertBlockAfter("blk-mira-14-d", "character", fence)!;
  expect(port.insertText(newLilyId, "L", fence)).toBe(true);
  expect(port.acceptAutocomplete(newLilyId, "ILY", fence)).toBe(true);
  expect(
    port.findBlock({ blockType: "character", includes: "LILY" })?.blockId,
  ).toBe(newLilyId);

  // Ch. 05 regression: newly inserted MRS. ADEYEMI at caret wins over earlier seeded cue.
  const newAdeyemiId = port.insertBlockAfter(newLilyId, "character", fence)!;
  expect(port.insertText(newAdeyemiId, "MRS. ADEYEMI", fence)).toBe(true);
  expect(
    port.findBlock({ blockType: "character", includes: "MRS. ADEYEMI" })
      ?.blockId,
  ).toBe(newAdeyemiId);

  // Ch. 10 regression: visible body search begins from the caret's window (after scrollToPage).
  expect(port.placeCaret("blk-body-deep", "start")).not.toBeNull();
  expect(
    port.findBlock({ blockType: "body", includes: "", visible: true })?.blockId,
  ).toBe("blk-body-deep");

  port.revertEditFence(fence);
});

test("resumed scripted writes after a human edit during Your turn never re-sync the block for deletion", () => {
  const mounted = mountTestEditor([
    { id: "blk-scene-99", type: "scene_heading", text: "INT. QUAY - NIGHT" },
    { id: "blk-anchor-99", type: "action", text: "The fog horn sounds." },
  ]);
  const port = editorDemoPort(DOC_ID)!;
  const fence = port.beginEditFence();

  const addedId = port.insertBlockAfter("blk-anchor-99", "action", fence)!;
  expect(port.insertText(addedId, "Scripted start.", fence)).toBe(true);
  expect(mounted.editor().undoDepth()).toBe(0);

  // Human edits the fenced block during "Your turn".
  const { view } = mounted.editor().editor;
  let endPos = -1;
  view.state.doc.descendants((node, pos) => {
    if (node.type.name === "block" && node.attrs.id === addedId) {
      endPos = pos + node.nodeSize - 1;
      return false;
    }
    return true;
  });
  expect(endPos).toBeGreaterThan(0);
  view.dispatch(view.state.tr.insertText(" Human edit.", endPos));
  expect(mounted.editor().undoDepth()).toBe(1);

  // Visitor clicks Resume and scripted playback appends more text to the same block.
  expect(port.placeCaret(addedId, "end")).not.toBeNull();
  expect(port.insertText(addedId, " Resumed.", fence)).toBe(true);
  expect(mounted.editor().undoDepth()).toBe(1);

  // Teardown must NOT delete the block containing the human's edit!
  port.revertEditFence(fence);
  expect(mounted.editor().undoDepth()).toBe(1);
  expect(
    readBlocks(mounted.doc, new Set([addedId]))
      .get(addedId)
      ?.content?.map((r) => r.text)
      .join(""),
  ).toBe("Scripted start. Human edit. Resumed.");
});

test("editor-demo-fence stays ProseMirror/DOM-free and handles minimalDiff, LIFO revert plans, tainting, and block scan matching", async () => {
  const fenceSource = await Bun.file(
    join(import.meta.dir, "..", "src/editor-host/editor-demo-fence.ts"),
  ).text();
  expect(fenceSource).not.toMatch(
    /@manent\/editor|@manent\/crdt|prosemirror-|document\.|window\./,
  );

  expect(minimalDiff("Five hours of rain.", "Four hours of rain.")).toEqual({
    at: 1,
    deleteCount: 3,
    insert: "our",
  });
  expect(minimalDiff("Hello world", "Hello")).toEqual({
    at: 5,
    deleteCount: 6,
    insert: "",
  });
  expect(minimalDiff("Same", "Same")).toEqual({
    at: 4,
    deleteCount: 0,
    insert: "",
  });

  const fence = createEditFence("doc-pure");
  recordFenceWrite(fence, "b-orig", "Four hours", "Five hours");
  recordFenceInsert(fence, "b-ins-1");
  recordFenceWrite(fence, "b-ins-1", "", "Scripted A");
  recordFenceInsert(fence, "b-ins-2");
  recordFenceWrite(fence, "b-ins-2", "", "Scripted B");
  // Simulate human edit on b-ins-1 followed by resumed scripted append -> must taint permanently.
  recordFenceWrite(
    fence,
    "b-ins-1",
    "Scripted A + human",
    "Scripted A + human + resumed",
  );
  expect(isFenceBlockTainted(fence, "b-ins-1")).toBe(true);
  expect(isFenceBlockTainted(fence, "b-ins-2")).toBe(false);

  const live = new Map<string, string>([
    ["b-orig", "Five hours"],
    ["b-ins-1", "Scripted A + human + resumed"],
    ["b-ins-2", "Scripted B"],
  ]);
  const plan = planFenceRevert(fence, (id) => live.get(id) ?? null);
  expect(plan).toEqual({
    deleteBlockIds: ["b-ins-2"],
    restoreText: [{ blockId: "b-orig", at: 1, deleteCount: 3, insert: "our" }],
  });

  clearEditFence(fence);
  expect(fence.blocks.size).toBe(0);
  expect(isFenceBlockTainted(fence, "b-ins-1")).toBe(false);

  const matchScene6Ida = createBlockScanMatcher({
    blockType: "dialogue",
    includes: "",
    sceneNumber: 6,
    afterCharacter: "IDA",
  });
  expect(matchScene6Ida("scene_heading", "INT. QUAY - DAY", "1")).toBe(false);
  expect(matchScene6Ida("character", "IDA", null)).toBe(false);
  expect(matchScene6Ida("dialogue", "Scene one.", null)).toBe(false);
  expect(matchScene6Ida("scene_heading", "INT. WHEELHOUSE", "6")).toBe(false);
  expect(matchScene6Ida("character", "IDA (CONT'D)", null)).toBe(false);
  expect(matchScene6Ida("dialogue", "Scene six.", null)).toBe(true);
  expect(matchScene6Ida("action", "Waves crash.", null)).toBe(false);
  expect(matchScene6Ida("dialogue", "After action.", null)).toBe(false);
});
