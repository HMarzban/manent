import { expect, test } from "bun:test";
import { createDoc, jsonMap, scriptBody } from "@manent/crdt";
import type { JsonMapView } from "@manent/crdt";
import { ConnectError } from "@manent/sync-client";
import type { DocHandle } from "@manent/sync-client";
import { indexDocId, projectHome } from "@manent/sync-protocol";
import { createValue } from "@manent/ui";
import fc from "fast-check";
import {
  continueItems,
  projectItems,
  readContinueMap,
  readWorkspace,
} from "../src/services/sync/index-entries.ts";
import { createShelves } from "../src/services/sync/index-shelves.ts";
import { createLaterLibrary } from "../src/services/sync/later-index.ts";
import { checkCleared } from "../src/services/sync/on-device.ts";
import { openPrivateIndex } from "../src/services/sync/private-index.ts";
import { DANA, SAM, createIndexWorld } from "./index.fixtures.ts";
import type { TabServices } from "./index.fixtures.ts";
import { mostly } from "./arbitraries.ts";
import { MemoryStorage } from "./services.fixtures.ts";
import { until } from "./sync.fixtures.ts";

const MEDIUM = "medium";
const MINUTE_MS = 60_000;

/** Dana and Sam, each in a tab of their own, both members of the Writers' room. */
async function writersRoom() {
  const w = await createIndexWorld();
  await w.seedWorkspace(MEDIUM, [
    ["dana", "owner"],
    ["sam", "edit"],
  ]);
  const dana = await w.personServices({ person: DANA });
  const sam = await w.personServices({ person: SAM });
  return { ...w, dana, sam };
}

/** Types at the start of the first block of a document, as the person. */
async function typeInto(person: TabServices, docId: string, text: string) {
  const handle = await person.sync.client.open(docId);
  const body = scriptBody(handle.doc());
  const id = body.materialize().content?.[0]?.content?.[0]?.attrs?.id;
  if (typeof id !== "string") throw new RangeError("no first block");
  body.write((w) => w.insertText(id, 0, text));
  await handle.close();
}

test("a script Dana makes in the Writers' room is fetched to Sam's device while he is online, and his row reads Synced", async () => {
  const { dana, sam, settleAll, serverHomeOf } = await writersRoom();
  sam.library.projects(MEDIUM);
  const made = await dana.library.createProject(MEDIUM, "film");
  await settleAll();
  expect(serverHomeOf(made.docId)).toBe(projectHome(made.projectId));
  const rows = sam.library.projects(MEDIUM);
  await until(() => rows.get()[0]?.place.kind === "synced");
  expect(rows.get()).toMatchObject([
    {
      title: "Untitled film",
      kind: "film",
      firstDocId: made.docId,
      place: { kind: "synced" },
    },
  ]);
});

test("a Library refresh finishes before later background reads, which share one next read", async () => {
  const { dana, settleAll } = await writersRoom();
  await dana.ready;
  await settleAll();
  const { sync, userId } = dana;
  const privateIndex = await openPrivateIndex({
    sync,
    userId,
    memory: sync.memory,
  });
  const reads = [Promise.withResolvers<void>(), Promise.withResolvers<void>()];
  let started = 0;
  let drawn = 0;
  const shelves = createShelves({
    sync,
    userId,
    privateIndex,
    workspaces: createValue([]),
    localWorkspaceId: null,
    drawn: () => drawn++,
  });
  sync.client.documents = async () => {
    await reads[started++]?.promise;
    return [];
  };
  const first = shelves.refresh();
  const later = [shelves.refresh(), shelves.refresh()];
  expect(started).toBe(1);
  reads[0]!.resolve();
  await until(() => started === 2);
  expect(drawn).toBe(1);
  await first;
  reads[1]!.resolve();
  await Promise.all(later);
  expect([started, drawn]).toEqual([2, 2]);
  await privateIndex.close();
});

test("a device that cannot open its index stops reporting a pending Library", async () => {
  const start = Promise.withResolvers<null>();
  const library = createLaterLibrary({
    library: start.promise,
    newId: () => "unused",
  });
  const state = library.loadState(MEDIUM);
  expect(state.get()).toBe("opening");
  start.resolve(null);
  await library.readProjects(MEDIUM);
  expect(state.get()).toBe("problem");
});

test("an unopened workspace distinguishes a pending list from a genuinely empty one", async () => {
  const { sam, settleAll } = await writersRoom();
  const state = sam.library.loadState(MEDIUM);
  expect(state.get()).toBe("opening");
  await settleAll();
  expect(state.get()).toBe("cached");
  expect(sam.library.projects(MEDIUM).get()).toEqual([]);
  sam.sync.client.setOnline(false);
  await settleAll();
  expect(state.get()).toBe("cached");
});

test("a project made offline is in the Library at once and on the server after the next connection", async () => {
  const { dana, settleAll, serverHomeOf } = await writersRoom();
  await settleAll();
  dana.sync.client.setOnline(false);
  const made = await dana.library.createProject(MEDIUM, "series");
  await until(() => dana.library.projects(MEDIUM).get().length === 1);
  expect(dana.library.projects(MEDIUM).get()).toMatchObject([
    {
      title: "Untitled series",
      kind: "series",
      place: { kind: "waiting", count: 3 },
    },
  ]);
  await settleAll();
  expect(serverHomeOf(made.docId)).toBeNull();
  dana.sync.client.setOnline(true);
  await settleAll();
  expect(serverHomeOf(made.docId)).toBe(`project:${made.projectId}`);
});

test("Continue lists what this person opened, newest first, in that workspace", async () => {
  const { dana, sam, world, settleAll } = await writersRoom();
  const first = await dana.library.createProject(MEDIUM, "film");
  const second = await dana.library.createProject(MEDIUM, "podcast");
  const own = await sam.library.createProject("sam", "book");
  await settleAll();
  for (const { docId } of [second, own, first]) {
    sam.documents.open(docId);
    await settleAll();
    world.clock.advance(MINUTE_MS);
  }
  await until(() => sam.library.continueList(MEDIUM).get().length === 2);
  expect(sam.library.continueList(MEDIUM).get()).toEqual([
    {
      docId: first.docId,
      title: "Untitled script",
      projectTitle: "Untitled film",
      kind: "film",
      place: { kind: "synced" },
    },
    {
      docId: second.docId,
      title: "Untitled script",
      projectTitle: "Untitled podcast",
      kind: "podcast",
      place: { kind: "synced" },
    },
  ]);
  const desk = sam.library.continueList("sam");
  await until(() => desk.get().length > 0);
  expect(desk.get().map((i) => i.docId)).toEqual([own.docId]);
  expect(dana.library.continueList(MEDIUM).get()).toEqual([]);
});

test("Continue lists a script opened here and left before it had loaded", async () => {
  const { sam, settleAll } = await writersRoom();
  const made = await sam.library.createProject(MEDIUM, "film");
  await settleAll();
  sam.documents.open(made.docId);
  sam.documents.close(made.docId);
  await settleAll();
  expect(
    sam.library
      .continueList(MEDIUM)
      .get()
      .map((item) => item.docId),
  ).toEqual([made.docId]);
});

test("a script someone else edited since you opened it says so", async () => {
  const { dana, sam, world, settleAll } = await writersRoom();
  const made = await dana.library.createProject(MEDIUM, "film");
  dana.documents.open(made.docId);
  const project = dana.library.documentProject(made.docId);
  await until(() => project.get() === made.projectId);
  expect(project.get()).toBe(made.projectId);
  expect(dana.library.documentProject("unknown-doc").get()).toBeNull();
  await settleAll();
  await typeInto(dana, made.docId, "INT. ");
  await settleAll();
  sam.documents.open(made.docId);
  await settleAll();
  expect((await sam.library.readProjects(MEDIUM))[0]?.lastEdited).toEqual({
    byName: "Dana",
    at: expect.any(Number),
  });
  sam.documents.close(made.docId);
  world.clock.advance(10 * MINUTE_MS);
  await typeInto(dana, made.docId, "DAY ");
  await settleAll();
  expect((await sam.library.readProjects(MEDIUM))[0]?.lastEdited).toEqual({
    changedSinceOpened: true,
  });
});

const KINDS = ["film", "book", "radio"] as const;

/** Writes each entry the map can hold into it, and returns those; what it refuses (a __proto__ key) never reaches a reader. */
function storeEach(
  map: JsonMapView,
  entries: Readonly<Record<string, unknown>>,
): [string, unknown][] {
  return Object.entries(entries).filter(([key, value]) => {
    try {
      map.set(key, value);
      return true;
    } catch (error) {
      if (error instanceof TypeError) return false;
      throw error;
    }
  });
}

const isFieldsValue = (
  value: unknown,
): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** A project entry near the shape the Library reads: each field valid, of another type, or absent. */
const nearProject = fc.record(
  {
    title: fc.oneof(fc.string({ maxLength: 4 }), fc.constant(7)),
    kind: fc.constantFrom(...KINDS),
    createdAt: fc.oneof(fc.integer(), fc.constant(1.5), fc.constant("1")),
    createdByUserId: fc.oneof(fc.constant("dana"), fc.constant(null)),
  },
  { requiredKeys: [] },
);

const isReadable = (entry: Readonly<Record<string, unknown>>): boolean =>
  typeof entry.title === "string" &&
  (entry.kind === "film" || entry.kind === "book") &&
  Number.isSafeInteger(entry.createdAt) &&
  typeof entry.createdByUserId === "string";

test("the Library lists every project entry whose shape it reads, passes over the rest, and keeps them all", () => {
  fc.assert(
    fc.property(
      fc.dictionary(
        fc.string({ minLength: 1, maxLength: 3 }),
        fc.oneof(nearProject, fc.jsonValue()),
        { maxKeys: 6 },
      ),
      (entries) => {
        const doc = createDoc({ clientId: 1 });
        const projects = jsonMap(doc, "projects");
        const stored = storeEach(projects, entries);
        const index = readWorkspace({
          projects,
          documents: jsonMap(doc, "documents"),
        });
        const listed = projectItems(index, {
          userId: "sam",
          signedIn: true,
          online: false,
          summaries: new Map(),
          fetched: new Set(),
          refused: new Set(),
          continued: new Map(),
          nameOf: (userId) => userId,
        }).map((item) => item.projectId);
        const readable = stored.flatMap(([key, value]) =>
          isFieldsValue(value) && isReadable(value) ? [key] : [],
        );
        expect(listed.toSorted()).toEqual(readable.toSorted());
        expect(projects.keys()).toEqual(stored.map(([key]) => key).toSorted());
      },
    ),
    { numRuns: 300 },
  );
});

/** A document entry near the shape the Library reads: each field valid, or of another type. */
const nearDocument = fc.record({
  projectId: mostly(fc.constant("p1"), fc.constant(7)),
  title: mostly(fc.string({ maxLength: 4 }), fc.constant(7)),
  kind: mostly(fc.constantFrom("script", "index"), fc.constant("film")),
  createdAt: mostly(fc.integer(), fc.constant(1.5), fc.constant("1")),
  editedAt: mostly(
    fc.oneof(fc.integer({ min: 0 }), fc.constant(null)),
    fc.constant(1.5),
  ),
  editedByUserId: mostly(fc.constantFrom("dana", null), fc.constant(7)),
});

const isReadableDocument = (entry: Readonly<Record<string, unknown>>) =>
  typeof entry.projectId === "string" &&
  typeof entry.title === "string" &&
  (entry.kind === "script" || entry.kind === "index") &&
  Number.isSafeInteger(entry.createdAt) &&
  (entry.editedAt === null || Number.isSafeInteger(entry.editedAt)) &&
  (entry.editedByUserId === null || typeof entry.editedByUserId === "string");

/** The one project every generated document names. */
const P1 = Object.freeze({
  title: "Night Shift",
  kind: "film",
  createdAt: 1,
  createdByUserId: "dana",
});

test("every document entry the Library reads is listed in Continue and dates its project, and the rest are passed over and kept", () => {
  fc.assert(
    fc.property(
      fc.dictionary(
        fc.string({ minLength: 1, maxLength: 3 }),
        fc.oneof(nearDocument, fc.jsonValue()),
        { maxKeys: 6 },
      ),
      (entries) => {
        const doc = createDoc({ clientId: 1 });
        const projects = jsonMap(doc, "projects");
        projects.set("p1", P1);
        const documents = jsonMap(doc, "documents");
        const stored = storeEach(documents, entries);
        const index = readWorkspace({ projects, documents });
        const readable = stored.flatMap(([key, value]) =>
          isFieldsValue(value) && isReadableDocument(value)
            ? [{ key, value }]
            : [],
        );
        const facts = {
          userId: "sam",
          signedIn: true,
          online: false,
          summaries: new Map(),
          fetched: new Set<string>(),
          refused: new Set<string>(),
          continued: new Map(
            stored.map(([key]) => [
              key,
              { workspaceId: MEDIUM, openedAt: Number.MAX_SAFE_INTEGER },
            ]),
          ),
          nameOf: (userId: string) => userId,
        };
        const continued = continueItems(MEDIUM, index, facts);
        const edits = readable.flatMap(({ value }) =>
          typeof value.editedAt === "number" &&
          typeof value.editedByUserId === "string"
            ? [value.editedAt]
            : [],
        );
        expect([
          continued.map((item) => item.docId).toSorted(),
          projectItems(index, facts)[0]?.lastEdited,
          documents.keys(),
        ]).toEqual([
          readable.map(({ key }) => key).toSorted(),
          {
            byName: "dana",
            at: edits.length === 0 ? P1.createdAt : Math.max(...edits),
          },
          stored.map(([key]) => key).toSorted(),
        ]);
      },
    ),
    { numRuns: 300 },
  );
});

/** A Continue entry near the shape the Library reads. */
const nearContinue = fc.record({
  workspaceId: mostly(fc.constantFrom(MEDIUM, "other"), fc.constant(7)),
  openedAt: mostly(fc.integer({ min: 0 }), fc.constant(1.5), fc.constant("1")),
});

const CONTINUED = ["d1", "d2", "d3", "d4"] as const;

test("every Continue entry the Library reads of a workspace is listed, newest first, and the rest are passed over and kept", () => {
  fc.assert(
    fc.property(
      fc.dictionary(
        fc.constantFrom(...CONTINUED),
        fc.oneof(nearContinue, fc.jsonValue()),
      ),
      (entries) => {
        const doc = createDoc({ clientId: 1 });
        const projects = jsonMap(doc, "projects");
        projects.set("p1", P1);
        const documents = jsonMap(doc, "documents");
        for (const docId of CONTINUED)
          documents.set(docId, {
            projectId: "p1",
            title: docId,
            kind: "script",
            createdAt: 1,
            editedAt: null,
            editedByUserId: null,
          });
        const map = jsonMap(doc, "continue");
        const stored = storeEach(map, entries);
        const listed = continueItems(
          MEDIUM,
          readWorkspace({ projects, documents }),
          {
            userId: "sam",
            signedIn: true,
            online: false,
            summaries: new Map(),
            fetched: new Set(),
            refused: new Set(),
            continued: readContinueMap(map),
            nameOf: (userId) => userId,
          },
        ).map((item) => item.docId);
        const openedAt = new Map(
          stored.flatMap(([key, value]) =>
            isFieldsValue(value) &&
            value.workspaceId === MEDIUM &&
            typeof value.openedAt === "number" &&
            Number.isSafeInteger(value.openedAt)
              ? [[key, value.openedAt]]
              : [],
          ),
        );
        const times = listed.map((docId) => openedAt.get(docId));
        expect([listed.toSorted(), times, map.keys()]).toEqual([
          [...openedAt.keys()].toSorted(),
          times.toSorted((a = 0, b = 0) => b - a),
          stored.map(([key]) => key).toSorted(),
        ]);
      },
    ),
    { numRuns: 300 },
  );
});

/** An entry of what a device holds, near the shape the cleared check reads. */
const nearOnDevice = fc.record({
  title: mostly(fc.string({ maxLength: 4 }), fc.constant(7)),
  synced: mostly(fc.boolean(), fc.constant("yes")),
  at: fc.oneof(fc.integer(), fc.constant(null)),
});

test("a cleared browser is told of every entry of this device it reads, and only the lost ones are removed", async () => {
  const w = await createIndexWorld();
  const you = await w.personServices({
    person: { token: null, userId: "you", name: "You" },
  });
  await you.ready;
  const privateIndex = await openPrivateIndex({
    sync: you.sync,
    userId: "you",
    memory: you.sync.memory,
  });
  const { onDevice } = privateIndex;
  await fc.assert(
    fc.asyncProperty(
      fc.dictionary(
        fc.constantFrom("d1|a", "d1|b", "d1|c", "d2|a"),
        fc.oneof(nearOnDevice, fc.jsonValue()),
      ),
      async (entries) => {
        for (const key of onDevice.keys()) onDevice.delete(key);
        storeEach(onDevice, entries);
        const held = Object.entries(onDevice.entries()).flatMap(
          ([key, value]) =>
            key.startsWith("d1|") &&
            isFieldsValue(value) &&
            typeof value.title === "string" &&
            typeof value.synced === "boolean"
              ? [{ key, title: value.title, synced: value.synced }]
              : [],
        );
        const lost = held.filter((entry) => !entry.synced);
        const kept = onDevice
          .keys()
          .filter((key) => !lost.some((entry) => entry.key === key));
        const told = await checkCleared({
          hadDatabase: false,
          privateIndex,
          deviceId: "d1",
          documents: async () => [],
        });
        expect([told, onDevice.keys()]).toEqual([
          held.length === 0
            ? null
            : {
                kind: "offline_data_cleared",
                restored: held.length - lost.length,
                lostTitles: lost.map((entry) => entry.title),
              },
          kept,
        ]);
      },
    ),
    { numRuns: 200 },
  );
});

/** The value `key` holds in the map `map` of the handle's document, as stored: its fields in their order. */
const stored = (handle: DocHandle, map: string, key: string): string =>
  JSON.stringify(jsonMap(handle.doc(), map).get(key));

test("the Library writes each value of the indexes with its fields in their stored order", async () => {
  const w = await createIndexWorld();
  await w.seedWorkspace(MEDIUM, [["dana", "owner"]]);
  const storage = new MemoryStorage();
  storage.setItem("manent.device.id", "device-desk");
  const dana = await w.personServices({ person: DANA, storage });
  await w.settleAll();
  const at = w.world.clock.clock.now();
  const made = await dana.library.createProject(MEDIUM, "film");
  dana.documents.open(made.docId);
  const project = dana.library.documentProject(made.docId);
  await until(() => project.get() === made.projectId);
  expect(project.get()).toBe(made.projectId);
  expect(dana.library.documentProject("unknown-doc").get()).toBeNull();
  const workspace = await dana.sync.client.open(
    indexDocId("workspace", MEDIUM),
  );
  const own = await dana.sync.client.open(indexDocId("user", "dana"));
  const onDevice = `device-desk|${made.docId}`;
  await until(() => jsonMap(own.doc(), "on_device").get(onDevice) !== null);
  expect([
    stored(workspace, "projects", made.projectId),
    stored(workspace, "documents", made.docId),
    stored(own, "continue", made.docId),
    stored(own, "on_device", onDevice),
  ]).toEqual([
    `{"title":"Untitled film","kind":"film","createdAt":${at},"createdByUserId":"dana"}`,
    `{"projectId":"${made.projectId}","title":"Untitled script","kind":"script","createdAt":${at},"editedAt":null,"editedByUserId":null,"airDate":null,"rundownId":null}`,
    `{"workspaceId":"medium","openedAt":${at}}`,
    `{"title":"Untitled script","synced":false,"at":${at}}`,
  ]);
});

test("the Library resolves, renames and edits Private scripts from private_folder without adding them to Continue", async () => {
  const w = await createIndexWorld();
  await w.seedWorkspace(MEDIUM, [["dana", "owner"]]);
  const dana = await w.personServices({ person: DANA });
  await w.settleAll();
  const at = w.world.clock.clock.now();
  const own = await dana.sync.client.open(indexDocId("user", "dana"));
  const privateProjectId = "private-project-1";
  const privateDocId = "private-doc-1";
  jsonMap(own.doc(), "private_folder").set(privateProjectId, {
    title: "The Winter Timetable",
    kind: "series",
    createdAt: at,
    createdByUserId: "dana",
    folderId: null,
  });
  jsonMap(own.doc(), "private_folder").set(privateDocId, {
    projectId: privateProjectId,
    title: "The Winter Timetable",
    kind: "script",
    createdAt: at,
    editedAt: at,
    editedByUserId: "dana",
    airDate: null,
    rundownId: null,
    trashedAt: null,
    trashedByUserId: null,
  });

  const title = dana.library.documentTitle(privateDocId);
  const kind = dana.library.documentKind(privateDocId);
  const projectId = dana.library.documentProject(privateDocId);
  dana.documents.open(privateDocId);
  await until(() => title.get() === "The Winter Timetable");
  expect([title.get(), kind.get(), projectId.get()]).toEqual([
    "The Winter Timetable",
    "series",
    privateProjectId,
  ]);
  expect(jsonMap(own.doc(), "continue").get(privateDocId)).toBeNull();

  dana.library.renameDocument(privateDocId, "The Winter Timetable — Pass 2");
  await until(() => title.get() === "The Winter Timetable — Pass 2");
  expect(title.get()).toBe("The Winter Timetable — Pass 2");
  expect(jsonMap(own.doc(), "documents").get(privateDocId)).toBeNull();
});

test("a new film stores its four groups and template together in one project update", async () => {
  const { dana, sam, settleAll } = await writersRoom();
  await settleAll();
  dana.sync.client.setOnline(false);
  const { projectId } = await dana.library.createProject(MEDIUM, "film");
  const id = indexDocId("project", projectId);
  const saved = await dana.sync.store.load(id);
  expect(saved?.entries.map((entry) => entry.kind)).toEqual(["update"]);
  expect(saved?.meta.clientIds.length).toBe(1);
  dana.sync.client.setOnline(true);
  await settleAll();
  const index = await sam.sync.client.open(id);
  try {
    await settleAll();
    expect(jsonMap(index.doc(), "groups").keys()).toEqual([
      "guests",
      "producers",
      "readers",
      "room",
    ]);
    expect(jsonMap(index.doc(), "template").get("project.template")).toBe(
      "screenplay",
    );
  } finally {
    await index.close();
  }
});

test("the Library distinguishes an index awaiting sign-in from an empty studio", async () => {
  const { world, seedWorkspace, personServices, settleAll } =
    await createIndexWorld();
  const workspace = "second";
  await seedWorkspace(MEDIUM, [["sam", "owner"]]);
  await seedWorkspace(workspace, [["sam", "owner"]]);
  const transport = world.network.transport.bind(world.network);
  let refused = true;
  world.network.transport = (userId) => {
    const inner = transport(userId);
    return {
      ...inner,
      async createDocument(request) {
        if (refused && request.docId === indexDocId("workspace", workspace))
          throw new ConnectError("sign_in");
        return inner.createDocument(request);
      },
    };
  };
  const sam = await personServices({ person: SAM });
  const existing = sam.library.loadState(MEDIUM);
  await settleAll();
  expect(existing.get()).toBe("cached");
  const studio = sam.library.loadState(workspace);
  expect(studio.get()).toBe("opening");
  await settleAll();
  expect(sam.sync.link.get().state).toBe("online");
  expect([existing.get(), studio.get()]).toEqual(["cached", "problem"]);
  refused = false;
  sam.sync.client.setOnline(false);
  await settleAll();
  sam.sync.client.setOnline(true);
  await settleAll();
  expect(studio.get()).toBe("cached");
  const index = await sam.sync.client.open(indexDocId("workspace", workspace));
  expect(index.status.get().synced).toBe(true);
  await index.close();
});

test("a personal Library without a sign-in opens its local project list", async () => {
  const { personServices, settleAll } = await createIndexWorld();
  const you = await personServices({
    person: { token: null, userId: "you", name: "You" },
  });
  await you.ready;
  const state = you.library.loadState("you");
  await settleAll();
  expect(you.sync.signedIn).toBe(false);
  expect(state.get()).toBe("cached");
});
