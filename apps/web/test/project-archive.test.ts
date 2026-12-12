import { expect, test } from "bun:test";
import { createDoc, jsonMap, scriptBody } from "@manent/crdt";
import type { DocStatus } from "@manent/sync-client";
import { readZipEntry } from "@manent/testkit";
import { indexDocId } from "@manent/sync-protocol";
import type { HistorySource } from "../src/history/source.ts";
import { discoverCachedProjects } from "../src/archive/backup-projects.ts";
import { writeProjectArchive } from "../src/archive/project-archive.ts";
import { backupEverythingInBrowser } from "../src/pwa/export-all.ts";
import { createDeviceMemory } from "../src/services/sync/device-memory.ts";
import { createPrivateProject } from "../src/services/sync/private-folder.ts";
import { DANA, createIndexWorld } from "./index.fixtures.ts";
import { MemoryStorage, fakeApi } from "./services.fixtures.ts";
import { SYNCED_STATUS, fakeHandle } from "./sync.fixtures.ts";

const USER = "0b1c2d3e-4f50-4617-8293-a4b5c6d7e8f9";
const PROJECT = "project-tidewater";
const SCRIPT = "5d6e7f80-9123-4456-8789-9abcdef01234";
const now = () => Date.UTC(2026, 10, 27);

async function offlineWriter() {
  const world = await createIndexWorld();
  await world.seedWorkspace("medium", [["dana", "owner"]]);
  const services = await world.personServices({ person: DANA });
  await world.settleAll();
  services.sync.client.setOnline(false);
  return services;
}

async function privateFilm() {
  const services = await offlineWriter();
  const made = await createPrivateProject({
    client: Promise.resolve(services.sync.client),
    userId: DANA.userId,
    language: "en",
    kind: "film",
    newId: () => PROJECT,
    now,
  });
  return { services, made };
}

test("a Private-only offline backup contains the actual script in its project ZIP", async () => {
  const { services, made } = await privateFilm();
  const script = await services.openHandle(made.docId);
  const body = scriptBody(script.doc());
  const id = body.materialize().content?.[0]?.content?.[0]?.attrs?.id;
  if (typeof id !== "string") throw new RangeError("missing start");
  body.write((writer) => writer.insertText(id, 0, "The tide turns."));
  await script.close();
  const downloads: Uint8Array<ArrayBuffer>[] = [];
  const result = await backupEverythingInBrowser({
    services,
    now,
    download: (bytes) => downloads.push(bytes),
  });
  expect(result.kind).toBe("exported");
  const zip = readZipEntry(downloads[0]!, "Untitled film.zip");
  const text = readZipEntry(zip, "Untitled script/Untitled script.fountain");
  expect(new TextDecoder().decode(text).trim()).toContain("The tide turns.");
  expect((await writeProjectArchive(services, made.docId, now)).bytes).toEqual(
    zip,
  );
});

test("desktop discovery reads both indexes after a cold start with no scripts in the window's memory store", async () => {
  const { services, made } = await privateFilm();
  const film = await services.library.createProject("medium", "film");
  const cold = {
    ...services,
    onDevice: async () => new Set<string>(),
    library: { ...services.library, readProjects: async () => [] },
  };
  expect(await discoverCachedProjects(cold, "desktop")).toEqual({
    projects: [
      {
        workspaceId: "medium",
        projectId: film.projectId,
        firstDocId: film.docId,
      },
      { workspaceId: null, projectId: made.projectId, firstDocId: made.docId },
    ],
    unreadableWorkspaceIds: [],
  });
  expect(await discoverCachedProjects(cold, "browser")).toEqual({
    projects: [],
    unreadableWorkspaceIds: [],
  });
});

test("an unrelated unreadable workspace cannot block a standalone Private export", async () => {
  const { services, made } = await privateFilm();
  const archive = await writeProjectArchive(
    {
      ...services,
      openHandle: async (docId) => {
        if (docId === indexDocId("workspace", DANA.userId))
          throw new Error("Unavailable workspace");
        return services.openHandle(docId);
      },
    },
    made.docId,
    now,
  );
  expect(archive.name).toBe("Untitled film.zip");
});

test("a Private folder cannot export a project belonging to another person", async () => {
  const { services, made } = await privateFilm();
  const index = await services.openHandle(indexDocId("user", DANA.userId));
  jsonMap(index.doc(), "private_folder").set(PROJECT, {
    title: "Another person's project",
    kind: "film",
    createdAt: now(),
    createdByUserId: "sam",
  });
  await index.close();
  await expect(writeProjectArchive(services, made.docId, now)).rejects.toThrow(
    `no index lists ${made.docId}`,
  );
  const downloads: string[] = [];
  expect(
    await backupEverythingInBrowser({
      services,
      now,
      download: (_, name) => downloads.push(name),
    }),
  ).toEqual({ kind: "empty" });
  expect(downloads).toEqual([]);
});

test("a live rundown cannot count as a complete project ZIP with no rundown", async () => {
  const services = await offlineWriter();
  const made = await services.library.createProject("medium", "news");
  await expect(writeProjectArchive(services, made.docId, now)).rejects.toThrow(
    "Incomplete project archive",
  );
  await services.library.createProject("medium", "film");
  const downloads: Uint8Array<ArrayBuffer>[] = [];
  expect(
    await backupEverythingInBrowser({
      services,
      now,
      download: (bytes) => downloads.push(bytes),
    }),
  ).toEqual({
    kind: "partial",
    count: 1,
    expected: 2,
    unreadableWorkspaces: 0,
  });
  const manifest = readZipEntry(downloads[0]!, "manifest.json");
  expect(
    JSON.parse(new TextDecoder().decode(manifest)).omittedProjectIds,
  ).toEqual([made.projectId]);
});

test("backup filenames remain distinct after normalisation and truncation, including pre-existing suffixes", async () => {
  const services = await offlineWriter();
  const long = "🎬".repeat(115);
  const names = ["Café", "Café (2)", "Cafe\u0301", long + "A", long + "B"];
  for (let i = 0; i < names.length; i++)
    await services.library.createProject("medium", "film");
  const downloads: Uint8Array<ArrayBuffer>[] = [];
  let index = 0;
  const result = await backupEverythingInBrowser({
    services,
    now,
    download: (bytes) => downloads.push(bytes),
    writeProject: async () => ({
      name: `${names[index++]}.zip`,
      bytes: new Uint8Array([index]),
    }),
  });
  expect(result.kind).toBe("exported");
  const zip = downloads[0]!;
  const manifest = JSON.parse(
    new TextDecoder().decode(readZipEntry(zip, "manifest.json")),
  );
  const expected = [
    "Café.zip",
    "Café (2).zip",
    "Café (3).zip",
    `${"🎬".repeat(49)}.zip`,
    `${"🎬".repeat(48)} (2).zip`,
  ];
  expect(manifest.projects.map((item: { file: string }) => item.file)).toEqual(
    expected,
  );
  for (const [i, name] of expected.entries())
    expect(readZipEntry(zip, name)).toEqual(new Uint8Array([i + 1]));
});

test("an offline series with only a later episode cached is incomplete, never empty", async () => {
  const services = await offlineWriter();
  const made = await services.library.createProject("medium", "series");
  const handle = await services.openHandle(indexDocId("workspace", "medium"));
  jsonMap(handle.doc(), "documents").set(SCRIPT, {
    projectId: made.projectId,
    title: "Remote pilot",
    kind: "script",
    createdAt: -1,
    editedAt: null,
    editedByUserId: null,
  });
  await handle.close();
  expect((await services.library.readProjects("medium"))[0]?.place.kind).toBe(
    "not_on_device",
  );
  expect(await backupEverythingInBrowser({ services, now })).toEqual({
    kind: "refused",
  });
});

const unread = (): never => {
  throw new RangeError("history is not read for a script that cannot be read");
};

/** The archive of a one-script project whose script's handle has `status`. */
function exportWith(
  status: DocStatus,
  history: Pick<HistorySource, "archiveDrafts" | "content"> = {
    archiveDrafts: unread,
    content: unread,
  },
  userId = USER,
  personSignedIn = false,
): Promise<unknown> {
  const index = createDoc();
  jsonMap(index, "projects").set(PROJECT, {
    title: "Tidewater",
    kind: "series",
    createdAt: 1,
    createdByUserId: userId,
  });
  jsonMap(index, "documents").set(SCRIPT, {
    projectId: PROJECT,
    title: "Low Water",
    kind: "script",
    createdAt: 1,
    editedAt: null,
    editedByUserId: null,
  });
  const script = fakeHandle(SCRIPT, createDoc());
  script.status.set(status);
  return writeProjectArchive(
    {
      api: fakeApi(),
      userId,
      personSignedIn,
      openHandle: async (docId) =>
        docId === indexDocId("workspace", userId)
          ? fakeHandle(docId, index)
          : script,
      history,
    },
    SCRIPT,
    () => Date.UTC(2026, 10, 27),
  );
}

test("only the local desk can back up saved personal work with no sign-in", async () => {
  const local: DocStatus = {
    ...SYNCED_STATUS,
    link: "offline",
    synced: false,
    docSync: "local",
    side: ["sign_in"],
    neverSynced: true,
    waiting: 2,
  };
  const history = { archiveDrafts: async () => [], content: unread };
  const refusal = `${SCRIPT} cannot be read whole on this device`;
  await expect(exportWith(local, history, "you")).resolves.toMatchObject({
    name: "Tidewater.zip",
  });
  await expect(exportWith(local, history)).rejects.toThrow(refusal);
  await expect(exportWith(local, history, "you", true)).rejects.toThrow(
    refusal,
  );
  for (const status of [
    { ...local, waiting: 0 },
    { ...local, neverSynced: false },
    { ...local, saved: false },
    { ...local, side: ["sign_in", "access_removed"] as const },
  ])
    await expect(exportWith(status, history, "you")).rejects.toThrow(refusal);
});

test("a script the device cannot read whole stops the export instead of being written empty", async () => {
  const neverFetched: DocStatus = {
    ...SYNCED_STATUS,
    synced: false,
    link: "offline",
    docSync: "local",
    neverSynced: true,
  };
  const removed: DocStatus = {
    ...SYNCED_STATUS,
    synced: false,
    docSync: "local",
    side: ["access_removed"],
  };
  const refusal = `${SCRIPT} cannot be read whole on this device`;
  await expect(exportWith(neverFetched)).rejects.toThrow(refusal);
  await expect(exportWith(removed)).rejects.toThrow(refusal);
});

test("a known named draft cannot be silently dropped when its contents are unavailable", async () => {
  await expect(
    exportWith(SYNCED_STATUS, {
      archiveDrafts: async () => [{ id: "v1", name: "First" }],
      content: async () => null,
    }),
  ).rejects.toThrow("Incomplete named draft");
});

test.each(["en", "fa"])(
  "offline team project archive falls back to DeviceMemory.workspaces for %s when api.me() is unreachable",
  async (locale) => {
    const TEAM = "workspace-team-alpha";
    const storage = new MemoryStorage();
    createDeviceMemory({ local: storage, session: null }).setWorkspaces(
      USER,
      [{ id: TEAM, name: "Team Alpha", seeding: null }],
      locale,
    );
    const index = createDoc();
    jsonMap(index, "projects").set(PROJECT, {
      title: "Tidewater",
      kind: "series",
      createdAt: 1,
      createdByUserId: USER,
    });
    jsonMap(index, "documents").set(SCRIPT, {
      projectId: PROJECT,
      title: "Low Water",
      kind: "script",
      createdAt: 1,
      editedAt: null,
      editedByUserId: null,
    });
    const script = fakeHandle(SCRIPT, createDoc());
    script.status.set({ ...SYNCED_STATUS, link: "offline" });
    const archive = await writeProjectArchive(
      {
        api: fakeApi({
          me: async () => ({ ok: false, reason: "unreachable" }),
        }),
        userId: USER,
        storage,
        openHandle: async (docId) =>
          docId === indexDocId("workspace", TEAM)
            ? fakeHandle(docId, index)
            : docId === SCRIPT
              ? script
              : fakeHandle(docId, createDoc()),
        history: {
          archiveDrafts: async () => [],
          content: async () => null,
        },
      },
      SCRIPT,
      () => Date.UTC(2026, 10, 27),
    );
    expect(archive.name).toBe("Tidewater.zip");
    expect(archive.bytes.byteLength).toBeGreaterThan(0);
  },
);
