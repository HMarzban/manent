import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, spyOn, test } from "bun:test";
import * as crdt from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import type { BlockJSON } from "@manent/schema";
import { createValue } from "@manent/ui";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { registerLiveEditor } from "../src/editor-host/live-editor.ts";
import type { LiveEditor } from "../src/editor-host/live-editor.ts";
import * as links from "../src/outline-doc/outline-link.ts";
import { useOutlineStartFacts } from "../src/outline-doc/start-fact.ts";
import { ServicesProvider } from "../src/services/context.tsx";
import type { PersonServices } from "../src/services/ports.ts";
import { outlineStartActions } from "../src/state/outline-start.store.ts";
import { fakeHandle } from "./sync.fixtures.ts";

withDom();

const stops: (() => void)[] = [];
afterEach(() => {
  for (const stop of stops.splice(0).toReversed()) stop();
});

const SCRIPT = "writing";
const OUTLINE = "outline";
const FIRST = "first-block-0001";
const SECOND = "other-block-0002";

function block(id: string, text: string, heading = false): BlockJSON {
  return {
    type: "block",
    attrs: { id, type: heading ? "scene_heading" : "action" },
    content: text === "" ? [] : [{ type: "text", text }],
  };
}

function script(blocks: readonly BlockJSON[]): CrdtDoc {
  const doc = crdt.createDoc();
  stops.push(() => doc.destroy());
  crdt.scriptBody(doc).write((writer) => writer.insertBlocks(null, blocks));
  return doc;
}

function Prompt({ onRender }: { onRender(): void }) {
  onRender();
  const facts = useOutlineStartFacts(SCRIPT);
  const first = facts[0];
  return first?.kind === "outline_start" ? String(first.beats) : null;
}

async function mount(
  doc: CrdtDoc,
  outline: CrdtDoc,
  options: {
    live?: boolean;
    liveOutline?: CrdtDoc;
    linked?: boolean;
    offline?: boolean;
  } = {},
) {
  const writing = fakeHandle(SCRIPT, doc);
  const beside = fakeHandle(OUTLINE, outline);
  const status = createValue({ access: "edit", server: "online" });
  const kind = createValue("script");
  const services = {
    library: { docKindOf: () => kind },
    documents: { open: () => ({ status }), close: () => {} },
    api: { role: async () => "edit" },
    openHandle: async (id: string) => {
      if (options.offline) throw new Error("sync unavailable");
      return id === SCRIPT ? writing : beside;
    },
  } as unknown as PersonServices;
  let setLink: (linked: boolean) => void;
  const link = spyOn(links, "watchOutlineLink").mockImplementation(
    ({ onChange }) => {
      setLink = (linked) =>
        onChange({
          outlineDocId: linked ? OUTLINE : null,
          canCreate: false,
          hasEpisode: false,
          projectKind: "film",
        });
      setLink(options.linked ?? true);
      return () => {};
    },
  );
  stops.push(() => link.mockRestore());
  if (options.live ?? true) {
    for (const handle of [writing, beside]) {
      stops.push(
        registerLiveEditor({
          docId: handle.docId,
          doc:
            handle === beside
              ? (options.liveOutline ?? handle.doc())
              : handle.doc(),
        } as LiveEditor),
      );
    }
  }
  const view = document.createElement("div");
  const root = createRoot(view);
  let renders = 0;
  stops.push(() => act(() => root.unmount()));
  await act(async () => {
    root.render(
      <ServicesProvider services={services}>
        <Prompt
          onRender={() => {
            renders++;
          }}
        />
      </ServicesProvider>,
    );
  });
  return {
    setLink: (linked: boolean) => setLink(linked),
    renders: () => renders,
    writing,
    beside,
    result: () => [view.textContent, outlineStartActions.get(SCRIPT)],
    status,
  };
}

test("the editor and handle read a long linked script once, never per keystroke", async () => {
  const doc = script(
    Array.from({ length: 500 }, (_, i) =>
      block(`action-${String(i).padStart(9, "0")}`, "Dawn."),
    ),
  );
  const outline = script([block(FIRST, "Outside", true)]);
  const body = crdt.scriptBody(doc);
  const reads = spyOn(crdt, "scriptBody");
  stops.push(() => reads.mockRestore());
  const { result } = await mount(doc, outline);
  const onOpen = reads.mock.calls.length;
  act(() => {
    for (let i = 0; i < 20; i++)
      body.write((writer) => writer.insertText("action-000000250", i, "x"));
  });
  expect([onOpen, reads.mock.calls.length, result()]).toEqual([
    1,
    1,
    ["", false],
  ]);
});

test("typing in a blank block of a populated script leaves the prompt alone", async () => {
  const doc = script([block(FIRST, "Already written"), block(SECOND, "")]);
  const outline = script([block(FIRST, "Outside", true)]);
  const { renders, result } = await mount(doc, outline);
  const before = renders();
  act(() =>
    crdt.scriptBody(doc).write((writer) => writer.insertText(SECOND, 0, "A")),
  );
  expect([renders() - before, result()]).toEqual([0, ["", false]]);
});

test("the prompt counts heading text and synopses and follows changes to both documents", async () => {
  const doc = script([block(FIRST, "   ")]);
  const outline = script([
    block(FIRST, "Outside", true),
    block(SECOND, "", true),
  ]);
  const body = crdt.scriptBody(doc);
  const beats = crdt.scriptBody(outline);
  const { result, status } = await mount(doc, outline);
  expect(result()).toEqual(["1", true]);
  const reads = spyOn(crdt, "scriptBody");
  stops.push(() => reads.mockRestore());
  act(() =>
    beats.write((writer) =>
      writer.setBlockAttrs(SECOND, { synopsis: "A meeting" }),
    ),
  );
  expect(result()).toEqual(["2", true]);
  act(() =>
    beats.write((writer) => writer.setBlockAttrs(FIRST, { type: "action" })),
  );
  expect(result()).toEqual(["1", true]);
  act(() => beats.write((writer) => writer.deleteBlock(SECOND)));
  expect(result()).toEqual(["", false]);
  act(() =>
    beats.write((writer) =>
      writer.insertBlocks(FIRST, [block(SECOND, "Inside", true)]),
    ),
  );
  expect(result()).toEqual(["1", true]);
  expect(reads).toHaveBeenCalledTimes(0);
  act(() =>
    body.write((writer) => writer.setBlockAttrs(FIRST, { synopsis: "A note" })),
  );
  expect(result()).toEqual(["", false]);
  await act(async () =>
    body.write((writer) => writer.setBlockAttrs(FIRST, { synopsis: "" })),
  );
  expect(result()).toEqual(["1", true]);
  act(() => status.set({ access: "view", server: "online" }));
  expect(result()).toEqual(["", false]);
  act(() => status.set({ access: "edit", server: "online" }));
  expect(result()).toEqual(["1", true]);
});

test("a replaced script stops publishing changes from the old document", async () => {
  const old = script([block(FIRST, "A")]);
  const current = script([block(SECOND, "")]);
  const outline = script([block(FIRST, "Inside", true)]);
  const { writing, result } = await mount(old, outline, { live: false });
  expect(result()).toEqual(["", false]);
  await act(async () => {
    writing.replaceDoc(current);
    writing.emit({ type: "replaced", reason: "rejected" });
  });
  expect(result()).toEqual(["1", true]);
  act(() =>
    crdt.scriptBody(old).write((writer) => writer.insertText(FIRST, 1, "b")),
  );
  expect(result()).toEqual(["1", true]);
  act(() =>
    crdt
      .scriptBody(current)
      .write((writer) => writer.insertText(SECOND, 0, "c")),
  );
  expect(result()).toEqual(["", false]);
  await act(async () =>
    crdt.scriptBody(current).write((writer) => writer.deleteText(SECOND, 0, 1)),
  );
  expect(result()).toEqual(["1", true]);
});

test("the prompt follows the copy displayed beside the script when its sync handle differs", async () => {
  const doc = script([block(FIRST, "")]);
  const held = script([block(SECOND, "", true)]);
  const liveOutline = script([block(SECOND, "Inside", true)]);
  const { result } = await mount(doc, held, { liveOutline });
  expect(result()).toEqual(["1", true]);
  act(() =>
    crdt
      .scriptBody(liveOutline)
      .write((writer) => writer.deleteText(SECOND, 0, 6)),
  );
  expect(result()).toEqual(["", false]);
  act(() =>
    crdt
      .scriptBody(held)
      .write((writer) => writer.insertText(SECOND, 0, "Outside")),
  );
  expect(result()).toEqual(["", false]);
});

test("an unlinked script does no outline work until linked and stops again on unlink", async () => {
  const doc = script([block(FIRST, "")]);
  const outline = script([block(SECOND, "Outside", true)]);
  const reads = spyOn(crdt, "scriptBody");
  stops.push(() => reads.mockRestore());
  const { setLink, writing, beside, result } = await mount(doc, outline, {
    linked: false,
  });
  expect([reads.mock.calls.length, result()]).toEqual([0, ["", false]]);
  await act(async () => setLink(true));
  expect([reads.mock.calls.length, result()]).toEqual([2, ["1", true]]);
  act(() => setLink(false));
  expect([writing.closes(), beside.closes(), result()]).toEqual([
    1,
    1,
    ["", false],
  ]);
});

test("offline editors follow remote text arriving and being removed without an open handle", async () => {
  const doc = script([block(FIRST, "")]);
  const outline = script([block(SECOND, "Inside", true)]);
  const peer = crdt.loadDoc(doc.encodeState());
  stops.push(() => peer.destroy());
  const { result } = await mount(doc, outline, { offline: true });
  expect(result()).toEqual(["1", true]);
  const body = crdt.scriptBody(peer);
  body.write((writer) => writer.insertText(FIRST, 0, "x"));
  act(() => doc.applyUpdate(peer.diff(doc.encodeStateVector())));
  expect(result()).toEqual(["", false]);
  body.write((writer) => writer.deleteText(FIRST, 0, 1));
  await act(async () => doc.applyUpdate(peer.diff(doc.encodeStateVector())));
  expect(result()).toEqual(["1", true]);
});

test("ambiguous block ids fall back to the document until a change restores unique ids", async () => {
  const doc = script([block(FIRST, "")]);
  const outline = script([block(SECOND, "Inside", true)]);
  const body = crdt.scriptBody(outline);
  const { result } = await mount(doc, outline);
  act(() =>
    body.write((writer) =>
      writer.insertBlocks(null, [block(SECOND, "Outside", true)]),
    ),
  );
  expect(result()).toEqual(["2", true]);
  act(() => body.write((writer) => writer.deleteBlock(SECOND)));
  expect(result()).toEqual(["1", true]);
  const reads = spyOn(crdt, "scriptBody");
  stops.push(() => reads.mockRestore());
  act(() => body.write((writer) => writer.deleteText(SECOND, 0, 6)));
  expect([reads.mock.calls.length, result()]).toEqual([0, ["", false]]);
});
