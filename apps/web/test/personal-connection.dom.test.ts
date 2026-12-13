import { withDom } from "@manent/testkit/dom";
import { expect, spyOn, test } from "bun:test";
import { IDBFactory } from "fake-indexeddb";
import { clearManentData, openIdbStore } from "@manent/client-web";
import { blankMeta } from "@manent/sync-client/testing";
import { indexDocId } from "@manent/sync-protocol";
import {
  clearDemoStorageState,
  readPerson,
  writePerson,
} from "../src/session.ts";
import { createPersonStore } from "../src/state/person.store.ts";
import { MemoryStorage } from "./services.fixtures.ts";

withDom();

test("returning to Demo cannot restore a stale signed-in personal session", async () => {
  const indexedDb = new IDBFactory();
  const store = await openIdbStore({ userId: "you", indexedDb });
  const id = "0193b1f4-2c1e-7a00-8000-00000000000a";
  await store.create({
    ...blankMeta(id),
    neverSynced: false,
    lastServerSeq: 1,
    generation: 1,
  });
  await store.append(id, {
    kind: "update",
    localSeq: 1,
    update: new Uint8Array([3]),
    acked: false,
    own: true,
    applied: true,
    elements: ["b"],
  });
  const original = await store.load(id);
  await store.close();
  const local = window.localStorage;
  const session = new MemoryStorage();
  const you = { userId: "you", token: "previous", name: "You" };
  local.setItem("manent.seed", "original");
  writePerson(session, you);
  const tab = createPersonStore(session);
  expect(tab.getState().person?.token).toBe("previous");
  clearDemoStorageState({ local, session });
  expect(local.getItem("manent.seed")).toBeNull();
  const { confirmPersonalSeed } =
    await import("../src/services/sync/personal-desk.ts");
  expect(await confirmPersonalSeed({ indexedDb, local }, "different")).toBe(
    false,
  );
  expect(createPersonStore(session).getState().person).toEqual({
    ...you,
    token: null,
  });
  expect(readPerson(session)?.token).toBeNull();
  const reopened = await openIdbStore({ userId: "you", indexedDb });
  expect(await reopened.load(id)).toEqual(original);
  await reopened.close();
  await clearManentData({ indexedDb, local, session });
  expect(await indexedDb.databases()).toEqual([]);
  expect(await confirmPersonalSeed({ indexedDb, local }, "different")).toBe(
    true,
  );
  local.clear();
});

test("a fresh personal desk with only its indexes can connect to the new studio", async () => {
  const indexedDb = new IDBFactory();
  const local = window.localStorage;
  const store = await openIdbStore({ userId: "you", indexedDb });
  for (const kind of ["user", "workspace"] as const)
    await store.create(blankMeta(indexDocId(kind, "you")));
  await store.close();
  local.setItem("manent.seed", "a");
  const { confirmPersonalSeed } =
    await import("../src/services/sync/personal-desk.ts");
  expect(await confirmPersonalSeed({ indexedDb, local }, "b")).toBe(true);
  local.clear();
});

test("an offline boot must verify the personal studio before reconnect, create or replay", async () => {
  const { personalTransport } =
    await import("../src/services/sync/personal-desk.ts");
  const device = await import("../src/services/sync/device-memory.ts");
  const indexedDb = new IDBFactory();
  const local = window.localStorage;
  const db = await openIdbStore({ userId: "you", indexedDb });
  await db.create(blankMeta("draft"));
  await db.close();
  local.setItem("manent.seed", "first");
  const stores = spyOn(device, "browserStores").mockReturnValue({
    local,
    indexedDb,
    session: null,
  });
  const fetcher = spyOn(globalThis, "fetch")
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValue(Response.json({ demo: true, seedId: "second" }));
  const calls: string[] = [];
  const never = async (operation: string): Promise<never> => {
    calls.push(operation);
    throw new Error("stale " + operation);
  };
  const transport = personalTransport(
    {
      connect: () => never("connect"),
      createDocument: () => never("create"),
      replay: () => never("replay"),
    },
    "http://localhost",
  );
  const socket = { onFrame() {}, onClose() {} };
  try {
    await expect(transport.connect(socket)).rejects.toMatchObject({
      code: "unreachable",
    });
    await expect(
      transport.createDocument({
        docId: "draft",
        kind: "script",
        home: "project:test",
        workspaceId: null,
      }),
    ).rejects.toMatchObject({ code: "sign_in" });
    await expect(
      transport.replay({
        docId: "draft",
        generation: 1,
        key: "one",
        updates: [],
        lastServerSeq: 1,
      }),
    ).rejects.toMatchObject({ code: "sign_in" });
    await expect(transport.connect(socket)).rejects.toMatchObject({
      code: "sign_in",
    });
    expect(calls).toEqual([]);
  } finally {
    fetcher.mockRestore();
    stores.mockRestore();
    local.clear();
  }
});

test("a private index can have unsent material after its script is gone", async () => {
  const indexedDb = new IDBFactory(),
    local = window.localStorage;
  const store = await openIdbStore({ userId: "you", indexedDb });
  const id = indexDocId("user", "you");
  await store.create(blankMeta(id));
  await store.append(id, {
    kind: "update",
    localSeq: 1,
    update: new Uint8Array([4]),
    acked: false,
    own: true,
    applied: true,
    elements: [],
  });
  await store.close();
  const { confirmPersonalSeed } =
    await import("../src/services/sync/personal-desk.ts");
  local.setItem("manent.seed", "one");
  try {
    expect(await confirmPersonalSeed({ indexedDb, local }, "two")).toBe(false);
  } finally {
    local.clear();
  }
});
test("a missing or blank seed cannot change an existing desk binding", async () => {
  const indexedDb = new IDBFactory(),
    local = window.localStorage;
  const { confirmPersonalSeed, deskBinding } =
    await import("../src/services/sync/personal-desk.ts");
  local.setItem("manent.seed", "one");
  try {
    expect(await confirmPersonalSeed({ indexedDb, local }, "  ")).toBe(false);
    expect(deskBinding(local)).toBe("one");
  } finally {
    local.clear();
  }
});
test("a personal journal awaiting explicit removal stays separated until it closes", async () => {
  const indexedDb = new IDBFactory(),
    local = window.localStorage;
  const { PERSONAL_SEED_KEY } = await import("../src/session.ts");
  local.setItem(PERSONAL_SEED_KEY, "");
  const opening = indexedDb.open("manent:you");
  const db = await new Promise<IDBDatabase>(
    (r) => (opening.onsuccess = () => r(opening.result)),
  );
  const blocked = Promise.withResolvers<void>();
  const clearing = clearManentData({
    indexedDb,
    local,
    session: null,
    onBlocked: () => blocked.resolve(),
  });
  await blocked.promise;
  try {
    expect(local.getItem(PERSONAL_SEED_KEY)).toBe("");
  } finally {
    db.close();
    await clearing;
  }
  expect(local.getItem(PERSONAL_SEED_KEY)).toBeNull();
  expect(await indexedDb.databases()).toEqual([]);
});

test("an unsuccessful clear cannot detach the studio binding from a surviving journal", async () => {
  const indexedDb = new IDBFactory(),
    local = window.localStorage;
  const { PERSONAL_SEED_KEY } = await import("../src/session.ts");
  const store = await openIdbStore({ indexedDb, userId: "you" });
  await store.create(blankMeta("draft"));
  await store.close();
  local.setItem(PERSONAL_SEED_KEY, "");
  local.setItem("manent.last.session", "previous");
  const deletion = spyOn(indexedDb, "deleteDatabase").mockImplementation(() => {
    const request = new EventTarget();
    queueMicrotask(() => request.dispatchEvent(new Event("error")));
    return request as IDBOpenDBRequest;
  });
  try {
    await clearManentData({ indexedDb, local, session: null });
    expect((await indexedDb.databases()).map((db) => db.name)).toEqual([
      "manent:you",
    ]);
    expect(local.getItem("manent.last.session")).toBeNull();
    expect(local.getItem(PERSONAL_SEED_KEY)).toBe("");
  } finally {
    deletion.mockRestore();
    local.clear();
  }
});
