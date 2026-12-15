import { withDom } from "@manent/testkit/dom";
import { expect, test } from "bun:test";
import {
  IMPORT_MAP,
  IMPORT_RECORD_KEY,
  NOTES_MAP,
  jsonMap,
  scriptBody,
} from "@manent/crdt";
import { readFdx, readMarkdown } from "@manent/formats";
import type { ImportedScript } from "@manent/formats";
import { counter, fixtureBytes } from "@manent/formats/testing";
import { blockText, blockView, blocksOf } from "@manent/schema";
import { indexDocId, projectHome } from "@manent/sync-protocol";
import { domXml } from "../src/import/dom-xml.ts";
import { importRecordOf } from "../src/import/import-record.ts";
import { readInkFile } from "../src/import/ink-reader.ts";
import {
  importPrivateProject,
  privateImportTitle,
  watchPrivateFolder,
} from "../src/services/sync/private-folder.ts";
import { DANA, SAM, createIndexWorld } from "./index.fixtures.ts";

withDom();
const PROJECT = "00000000-0000-4000-8000-000000000020";
const ROOM = "medium";
const KEY = "a".repeat(32);
const AT = 1_767_225_600_000;

async function owner() {
  const w = await createIndexWorld();
  await w.seedWorkspace(ROOM, [
    ["dana", "owner"],
    ["sam", "edit"],
  ]);
  const dana = await w.personServices({ person: DANA });
  const sam = await w.personServices({ person: SAM, device: "other" });
  await Promise.all([dana.ready, sam.ready]);
  const client = dana.favourites.client;
  const folder = watchPrivateFolder(client, DANA.userId);
  const others = sam.library.projects(ROOM);
  const local = await dana.sync.client.open(indexDocId("user", DANA.userId));
  const rows = jsonMap(local.doc(), "private_folder");
  await w.settleAll();
  const options = {
    client,
    userId: DANA.userId,
    language: "en-GB",
    now: () => AT,
    newId: () => PROJECT,
    current: () => true,
  };
  return { w, dana, sam, folder, rows, others, options };
}

function payload(script: ImportedScript) {
  const record = importRecordOf(
    script,
    { name: "Draft." + script.from, sha256: "b".repeat(64) },
    "Draft",
    { importedAt: AT, userId: DANA.userId },
    { pages: 4, scenes: 5, notes: script.notes.length },
    [],
    script.production ? KEY : null,
  );
  return { title: "Draft", script, record };
}

for (const input of ["locked", "notes", "book", "ink"] as const)
  test(
    "Private keeps the original " +
      input +
      " import away from the workspace and its members",
    async () => {
      const { w, dana, sam, folder, rows, others, options } = await owner();
      const script =
        input === "ink"
          ? await readInkFile(
              new TextEncoder().encode("=== station ===\nRain.\n-> END"),
              counter(),
            )
          : input === "book"
            ? {
                ...readMarkdown("A long afternoon.", {
                  ids: counter(),
                }),
                direction: "rtl" as const,
                paper: "letter" as const,
              }
            : readFdx(
                fixtureBytes(
                  input === "locked"
                    ? "fdx/locked.fdx"
                    : "fdx/notes-ranged.fdx",
                ),
                { parseXml: domXml, ids: counter() },
              );
      const imported = payload(script);
      const made = await importPrivateProject(
        options,
        input === "ink"
          ? { title: imported.title, blocks: script.blocks }
          : imported,
      );
      const { docId, projectId } = made;
      const held = await dana.sync.client.open(docId);
      if (input === "book")
        expect(held.settings.get()).toMatchObject({
          "script.format": "manuscript",
          "script.direction": "rtl",
          "script.paper": "letter",
        });
      if (input === "ink")
        expect(held.settings.get()["script.format"]).toBe("ink");
      await w.settleAll();
      const kind =
        input === "book" ? "book" : input === "ink" ? "game" : "film";
      const docKind = input === "ink" ? "ink" : "script";
      expect(rows.get(projectId)).toEqual({
        title: "Draft",
        kind,
        createdAt: AT,
        createdByUserId: DANA.userId,
        folderId: null,
      });
      expect(rows.get(docId)).toEqual({
        title: "Draft",
        kind: docKind,
        projectId,
        createdAt: AT,
        editedAt: null,
        editedByUserId: null,
        airDate: null,
        rundownId: null,
        trashedAt: null,
        trashedByUserId: null,
      });
      expect(folder.get().map((p) => [p.title, p.firstDocId])).toEqual([
        ["Draft", docId],
      ]);
      expect(
        await privateImportTitle(options.client, options.userId, docId),
      ).toBe("Draft");
      expect(others.get()).toEqual([]);
      expect(w.serverHomeOf(docId)).toBe(projectHome(projectId));
      expect(w.world.storage.directory.roleOf(docId, SAM.userId)).toBeNull();
      expect(w.world.storage.directory.roleOf(docId, DANA.userId)?.role).toBe(
        "owner",
      );
      expect(w.serverHomeOf(indexDocId("project", projectId))).toBeNull();
      expect(
        blocksOf(scriptBody(held.doc()).materialize()).map(blockText),
      ).toEqual(script.blocks.map((b) => blockText(blockView(b))));
      const notes = jsonMap(held.doc(), NOTES_MAP);
      if (input === "notes") expect(script.notes.length).toBeGreaterThan(0);
      for (const { id, note } of script.notes)
        expect(notes.get(id)).toEqual(note);
      if (input === "locked")
        expect(imported.record.production?.anchors.length).toBe(4);
      expect(jsonMap(held.doc(), IMPORT_MAP).get(IMPORT_RECORD_KEY)).toEqual(
        input === "ink" ? null : imported.record,
      );
      await held.close();
      dana.dispose();
      sam.dispose();
    },
  );

test("a private import cannot overwrite another private project", async () => {
  const { w, rows, options, dana, sam } = await owner();
  const existing = {
    title: "Earlier",
    kind: "film",
    createdAt: AT - 1,
    createdByUserId: DANA.userId,
    folderId: null,
  };
  rows.set(PROJECT, existing);
  const before = await w.space().store("dana").documents();
  await expect(
    importPrivateProject(options, { title: "Draft", blocks: [] }),
  ).rejects.toThrow();
  expect(rows.entries()).toEqual({ [PROJECT]: existing });
  expect(await w.space().store("dana").documents()).toEqual(before);
  dana.dispose();
  sam.dispose();
});

test("a private import cancelled while the client opens writes nothing", async () => {
  const { w, rows, options, dana, sam } = await owner();
  const gate = Promise.withResolvers<typeof dana.sync.client>();
  let current = true;
  const before = await w.space().store("dana").documents();
  const pending = importPrivateProject(
    { ...options, client: gate.promise, current: () => current },
    { title: "Draft", blocks: [] },
  );
  current = false;
  gate.resolve(dana.sync.client);
  await expect(pending).rejects.toThrow();
  expect(rows.keys()).toEqual([]);
  expect(await w.space().store("dana").documents()).toEqual(before);
  dana.dispose();
  sam.dispose();
});

test("a private title needs both live rows of the same person", async () => {
  const { rows, options, dana, sam } = await owner();
  const { docId } = await importPrivateProject(options, {
    title: "Draft",
    blocks: [],
  });
  const title = () => privateImportTitle(options.client, "dana", docId);
  const doc = rows.get(docId) as Record<string, unknown>;
  const project = rows.get(PROJECT) as Record<string, unknown>;
  expect(await title()).toBe("Draft");
  rows.set(docId, { ...doc, trashedAt: AT, trashedByUserId: "dana" });
  expect(await title()).toBeNull();
  rows.set(docId, doc);
  rows.set(PROJECT, { ...project, createdByUserId: "sam" });
  expect(await title()).toBeNull();
  rows.set(PROJECT, { ...project, trashedAt: AT });
  expect(await title()).toBeNull();
  rows.delete(PROJECT);
  expect(await title()).toBeNull();
  rows.set(PROJECT, project);
  rows.delete(docId);
  expect(await title()).toBeNull();
  dana.dispose();
  sam.dispose();
});

test("a switch during creation leaves no private file text or listing", async () => {
  const { dana, sam, options, rows, w } = await owner();
  const sync = await options.client;
  let current = true;
  let created = "";
  const client = Promise.resolve({
    ...sync,
    create: async (request: Parameters<typeof sync.create>[0]) => {
      const handle = await sync.create(request);
      current = false;
      created = handle.docId;
      return handle;
    },
  });
  await expect(
    importPrivateProject(
      { ...options, client, current: () => current },
      payload(readMarkdown("A private line.", { ids: counter() })),
    ),
  ).rejects.toThrow();
  expect(created).not.toBe("");
  expect(rows.keys()).toEqual([]);
  expect((await w.space().store("dana").load(created))?.entries).toEqual([]);
  dana.dispose();
  sam.dispose();
});
