import { withDom } from "@manent/testkit/dom";
import { expect, spyOn, test } from "bun:test";
import { fixtureBytes, counter } from "@manent/formats/testing";
import { readFountain, decodeText } from "@manent/formats";
import { blockText, blocksOf, blockView } from "@manent/schema";
import {
  IMPORT_MAP,
  IMPORT_RECORD_KEY,
  jsonMap,
  scriptBody,
} from "@manent/crdt";
import { indexDocId } from "@manent/sync-protocol";
import { bindGuard, createGuard } from "../src/state/guard.ts";
import {
  publishSelection,
  forgetSelection,
} from "../src/handlers/shown-workspace.ts";
import { readyFileOpener, sha256 } from "../src/import/open-files.ts";
import { useFileDrop } from "../src/import/file-drop.ts";
import type { DragEvent } from "react";
import { createIndexWorld, DANA, SAM } from "./index.fixtures.ts";
import { createNavigation } from "./services.fixtures.ts";
import { until } from "./sync.fixtures.ts";
withDom();
bindGuard(createGuard({ flavour: "test" }));
const room = "medium";
const input = {
  name: "elements.fountain",
  bytes: fixtureBytes("fountain/elements.fountain"),
};
const expected = readFountain(decodeText(input.bytes), {
  ids: counter(),
  titlePage: true,
}).blocks.map((b) => blockText(blockView(b)));
async function example() {
  const w = await createIndexWorld();
  await w.seedWorkspace(room, [
    [DANA.userId, "owner"],
    [SAM.userId, "edit"],
  ]);
  const partner = await w.personServices({ person: SAM, device: "other" });
  const source = {
    routeId: "/",
    href: "/?view=private",
    search: {} as { view?: string; w?: string },
  };
  const route = createNavigation(source);
  const writer = await w.personServices({
    person: DANA,
    navigation: route.navigation,
  });
  const show = (personal: boolean) => {
    forgetSelection(writer);
    source.search = personal ? { view: "private" } : {};
    source.href = personal ? "/?view=private" : "/";
    publishSelection(writer, room, room);
  };
  show(true);
  await Promise.all([partner.ready, writer.ready]);
  const other = partner.library.projects(room);
  const personal = await writer.sync.client.open(
    indexDocId("user", DANA.userId),
  );
  const shared = await writer.sync.client.open(indexDocId("workspace", room));
  await w.settleAll();
  const opener = await readyFileOpener();
  if (!opener) throw Error("opener not ready");
  const file = new File([new Uint8Array(input.bytes)], input.name);
  const last = () => route.visited.at(-1)?.split("/s/")[1];
  const inspect = async (docId: string, privateView: boolean) => {
    const held = await writer.sync.client.open(docId);
    try {
      await w.settleAll();
      const entry = await w.space().store(DANA.userId).load(docId);
      const privateRow = jsonMap(personal.doc(), "private_folder").get(docId);
      const sharedRow = jsonMap(shared.doc(), "documents").get(docId);
      const role =
        w.world.storage.directory.roleOf(docId, SAM.userId)?.role ?? null;
      const text = (d: typeof held) =>
        blocksOf(scriptBody(d.doc()).materialize()).map(blockText);
      expect(text(held)).toEqual(expected);
      const record = jsonMap(held.doc(), IMPORT_MAP).get(IMPORT_RECORD_KEY);
      expect(record).toMatchObject({
        fileSha256: await sha256(input.bytes),
        importedByUserId: DANA.userId,
      });
      let read = false;
      if (role !== null) {
        const witness = await partner.sync.client.open(docId);
        try {
          await w.settleAll();
          expect(text(witness)).toEqual(expected);
          read = witness.status.get().synced;
        } finally {
          await witness.close();
        }
      }
      expect([
        entry?.meta.create?.workspaceId,
        privateRow !== null,
        sharedRow !== null,
        other.get().some((p) => p.firstDocId === docId),
        role,
        read,
      ]).toEqual(
        privateView
          ? [null, true, false, false, null, false]
          : [room, false, true, true, "edit", true],
      );
    } finally {
      await held.close();
    }
  };
  return {
    writer,
    route,
    source,
    file,
    last,
    show,
    inspect,
    opener,
    settle: () => w.settleAll(),
    async close() {
      await personal.close();
      await shared.close();
      forgetSelection(writer);
      writer.dispose();
      partner.dispose();
    },
  };
}

for (const action of ["picker", "drop"] as const)
  test(
    "Private keeps an import from the " + action + " out of the shared studio",
    async () => {
      const x = await example();
      const click = spyOn(
        HTMLInputElement.prototype,
        "click",
      ).mockImplementation(function (this: HTMLInputElement) {
        Object.defineProperty(this, "files", { value: [x.file] });
        this.dispatchEvent(new Event("change"));
      });
      const open = spyOn(x.opener, "open");
      try {
        if (action === "picker") {
          expect(x.writer.commands.run("file.import", "control")).toBe("ran");
          expect(click).toHaveBeenCalledTimes(1);
        } else {
          let stopped = false;
          await useFileDrop(x.writer).onDrop({
            dataTransfer: { files: [x.file] },
            preventDefault() {
              stopped = true;
            },
          } as unknown as DragEvent);
          expect(stopped).toBe(true);
        }
        await until(() => open.mock.calls.length === 1);
        await open.mock.results[0]!.value;
        expect(x.route.visited).toHaveLength(1);
        await x.inspect(x.last()!, true);
      } finally {
        open.mockRestore();
        click.mockRestore();
        await x.close();
      }
    },
  );

test("reopening the same bytes stays in Private or in the studio where requested", async () => {
  const x = await example();
  try {
    x.show(false);
    await x.opener.open([input]);
    const shared = x.last()!;
    await x.inspect(shared, false);
    x.show(true);
    await x.opener.open([input]);
    const privateId = x.last()!;
    expect(privateId).not.toBe(shared);
    await x.inspect(privateId, true);
    await x.opener.open([input]);
    expect(x.route.visited).toEqual([
      "/s/" + shared,
      "/s/" + privateId,
      "/s/" + privateId,
    ]);
    await x.opener.importAgain();
    const again = x.last()!;
    expect(new Set([again, privateId, shared]).size).toBe(3);
    await x.inspect(again, true);
    x.show(false);
    await x.opener.open([input]);
    expect(x.last()).toBe(shared);
  } finally {
    await x.close();
  }
});

for (const personal of [true, false])
  test(
    "an import from an editor keeps the open document's location, private = " +
      String(personal),
    async () => {
      const x = await example();
      try {
        x.show(personal);
        await x.opener.open([
          {
            name: "first.fountain",
            bytes: fixtureBytes("fountain/title-notes.fountain"),
          },
        ]);
        const parent = x.last()!;
        await x.settle();
        forgetSelection(x.writer);
        x.source.routeId = "/s/$docId";
        x.source.href = "/s/" + parent;
        x.source.search = {};
        await useFileDrop(x.writer).onDrop({
          dataTransfer: { files: [x.file] },
          preventDefault() {},
        } as unknown as DragEvent);
        expect(x.route.visited).toHaveLength(2);
        expect(x.last()).not.toBe(parent);
        await x.inspect(x.last()!, personal);
      } finally {
        await x.close();
      }
    },
  );

test("an address alone cannot assign an import to an unknown editor's workspace", async () => {
  const x = await example();
  try {
    forgetSelection(x.writer);
    x.source.href = "/s/01a1e81d-c6f2-7301-a0f6-5c345eb6c7cd?w=medium";
    x.source.routeId = "/s/$docId";
    x.source.search = { w: "medium" };
    await x.opener.open([input]);
    await x.settle();
    expect(x.route.visited).toEqual([]);
    expect(x.writer.messages.current()?.id).toBe("import_refused");
  } finally {
    await x.close();
  }
});
