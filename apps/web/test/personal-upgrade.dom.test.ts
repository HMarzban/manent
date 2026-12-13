import { withDom } from "@manent/testkit/dom";
import {
  clearManentData,
  openIdbAssetStore,
  openIdbStore,
} from "@manent/client-web";
import { blankMeta } from "@manent/sync-client/testing";
import { indexDocId } from "@manent/sync-protocol";
import { expect, spyOn, test } from "bun:test";
import { IDBFactory } from "fake-indexeddb";
import { PERSONAL_SEED_KEY } from "../src/session.ts";
import * as device from "../src/services/sync/device-memory.ts";
import {
  checkPersonalStudio,
  confirmPersonalSeed,
} from "../src/services/sync/personal-desk.ts";
import { MemoryStorage } from "./services.fixtures.ts";

withDom();

const id = "0193b1f4-2c1e-7a00-8000-00000000000c";
const pending = {
  kind: "update" as const,
  localSeq: 1,
  update: new Uint8Array([42]),
  own: true,
  acked: false,
  applied: true,
  elements: ["b"],
};
const draft = {
  ...blankMeta(id),
  create: { kind: "script", home: "project:" + id, workspaceId: null },
};

function oldProfile() {
  return {
    indexedDb: new IDBFactory(),
    local: new MemoryStorage(),
    session: null,
  };
}

test("a legacy Clean desk with no studio markers cannot place a previously synced script or a pending shared edit on another server", async () => {
  const stores = oldProfile();
  const { indexedDb, local } = stores;
  const store = await openIdbStore({ indexedDb, userId: "you" });
  await store.create({
    ...draft,
    neverSynced: false,
    lastServerSeq: 7,
    generation: 1,
  });
  await store.create({
    ...blankMeta("shared"),
    neverSynced: false,
    lastServerSeq: 6,
    generation: 2,
  });
  await store.append("shared", pending);
  const original = await store.load("shared");
  await store.close();
  expect(await confirmPersonalSeed(stores, "replacement")).toBe(false);
  expect(local.getItem(PERSONAL_SEED_KEY)).toBe("");
  const again = await openIdbStore({ indexedDb, userId: "you" });
  expect(await again.load("shared")).toEqual(original);
  await again.close();
  await clearManentData(stores);
  expect(await indexedDb.databases()).toEqual([]);
  expect(await confirmPersonalSeed(stores, "replacement")).toBe(true);
  expect(local.getItem(PERSONAL_SEED_KEY)).toBe("replacement");
});

test("a missing demo endpoint cannot rebind a previously placed legacy script", async () => {
  const stores = oldProfile();
  const { indexedDb, local } = stores;
  const store = await openIdbStore({ indexedDb, userId: "you" });
  await store.create({ ...draft, generation: 1 });
  await store.append(id, pending);
  await store.close();
  const browser = spyOn(device, "browserStores").mockReturnValue(stores);
  const fetcher = spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(null, { status: 404 }),
  );
  try {
    await expect(checkPersonalStudio("http://localhost")).rejects.toMatchObject(
      { code: "sign_in" },
    );
    expect(local.getItem(PERSONAL_SEED_KEY)).toBe("");
  } finally {
    fetcher.mockRestore();
    browser.mockRestore();
  }
});

test("first sync still accepts a new local script, its index and a pending image", async () => {
  const stores = oldProfile();
  const { indexedDb, local } = stores;
  const store = await openIdbStore({ indexedDb, userId: "you" });
  const index = indexDocId("user", "you");
  await store.create({
    ...blankMeta(index),
    create: { kind: "index", home: "user", workspaceId: null },
  });
  await store.append(index, pending);
  await store.create(draft);
  await store.append(id, pending);
  await store.close();
  const assets = await openIdbAssetStore({ indexedDb, userId: "you" });
  await assets.putPendingAsset({
    assetId: "cover",
    projectId: id,
    mime: "image/png",
    width: 1,
    height: 1,
    bytes: new Uint8Array([1]),
  });
  await assets.close();
  expect(await confirmPersonalSeed(stores, "new")).toBe(true);
  expect(local.getItem(PERSONAL_SEED_KEY)).toBe("new");
});

test("an unplaced shared script with no local creation request cannot silently send its pending edits", async () => {
  const stores = oldProfile();
  const store = await openIdbStore({
    indexedDb: stores.indexedDb,
    userId: "you",
  });
  await store.create(blankMeta("shared"));
  await store.append("shared", pending);
  await store.close();
  expect(await confirmPersonalSeed(stores, "new")).toBe(false);
  expect(stores.local.getItem(PERSONAL_SEED_KEY)).toBe("");
});

test("an unbound desk cannot rely on a project index, a shared workspace or an orphaned image to prove local creation", async () => {
  for (const kind of ["index", "shared", "image", "comments"]) {
    const stores = oldProfile();
    const { local, indexedDb } = stores;
    if (kind === "image") {
      const assets = await openIdbAssetStore({ indexedDb, userId: "you" });
      await assets.putPendingAsset({
        assetId: "cover",
        projectId: id,
        mime: "image/png",
        width: 1,
        height: 1,
        bytes: new Uint8Array([1]),
      });
      await assets.close();
    } else {
      const store = await openIdbStore({ indexedDb, userId: "you" });
      const create =
        kind === "shared"
          ? { ...draft.create, workspaceId: "other" }
          : { ...draft.create, kind };
      await store.create({ ...draft, create });
      await store.append(id, pending);
      await store.close();
    }
    expect([kind, await confirmPersonalSeed(stores, "new")]).toEqual([
      kind,
      false,
    ]);
    expect(local.getItem(PERSONAL_SEED_KEY)).toBe("");
  }
});

const origin = "http://localhost:6644";
const unseeded = (mode: "ordinary" | "blank") =>
  mode === "ordinary"
    ? new Response(null, { status: 404 })
    : Response.json({ demo: true, seedId: null });

for (const mode of ["ordinary", "blank"] as const) {
  test(`a first personal sign-in on the ${mode} server can reconnect after saving`, async () => {
    const stores = oldProfile();
    const store = await openIdbStore({
      userId: "you",
      indexedDb: stores.indexedDb,
    });
    await store.create(draft);
    const browser = spyOn(device, "browserStores").mockReturnValue(stores);
    const fetched = spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(unseeded(mode))
      .mockResolvedValueOnce(unseeded(mode));
    try {
      await checkPersonalStudio(origin);
      await store.patchMeta(id, {
        generation: 1,
        lastServerSeq: 1,
        neverSynced: false,
      });
      await checkPersonalStudio(origin);
      expect(stores.local.getItem(PERSONAL_SEED_KEY)).toBe(
        "urn:manent:local-source:" + mode + ":" + origin,
      );
      expect(stores.local.getItem("manent.seed")).toBeNull();
    } finally {
      fetched.mockRestore();
      browser.mockRestore();
      await store.close();
    }
  });
  test(`an unbound legacy journal cannot resume on the ${mode} server`, async () => {
    const stores = oldProfile();
    const store = await openIdbStore({
      userId: "you",
      indexedDb: stores.indexedDb,
    });
    await store.create({
      ...draft,
      generation: 1,
      lastServerSeq: 2,
      neverSynced: false,
    });
    await store.append(id, pending);
    const prior = await store.load(id);
    const browser = spyOn(device, "browserStores").mockReturnValue(stores);
    const fetched = spyOn(globalThis, "fetch").mockResolvedValueOnce(
      unseeded(mode),
    );
    try {
      await expect(checkPersonalStudio(origin)).rejects.toMatchObject({
        code: "sign_in",
      });
      expect(stores.local.getItem(PERSONAL_SEED_KEY)).toBe("");
      expect(await store.load(id)).toEqual(prior);
    } finally {
      fetched.mockRestore();
      browser.mockRestore();
      await store.close();
    }
  });
}

for (const change of [
  "ordinary",
  "another origin",
  "named",
  "reserved",
] as const)
  test(`a previously saved blank-studio desk cannot send after switching to ${change}`, async () => {
    const stores = oldProfile();
    const held = "urn:manent:local-source:blank:" + origin;
    stores.local.setItem(PERSONAL_SEED_KEY, held);
    const store = await openIdbStore({
      indexedDb: stores.indexedDb,
      userId: "you",
    });
    await store.create({
      ...draft,
      generation: 1,
      lastServerSeq: 1,
      neverSynced: false,
    });
    await store.append(id, pending);
    const original = await store.load(id);
    const response =
      change === "ordinary"
        ? unseeded("ordinary")
        : change === "another origin"
          ? unseeded("blank")
          : Response.json({
              demo: true,
              seedId: change === "reserved" ? held : "new",
            });
    const browser = spyOn(device, "browserStores").mockReturnValue(stores);
    const fetched = spyOn(globalThis, "fetch").mockResolvedValue(response);
    try {
      await expect(
        checkPersonalStudio(
          change === "another origin" ? "http://localhost:6645" : origin,
        ),
      ).rejects.toMatchObject({
        code: change === "reserved" ? "unreachable" : "sign_in",
      });
      expect(stores.local.getItem(PERSONAL_SEED_KEY)).toBe(
        change === "reserved" ? held : "",
      );
      expect(await store.load(id)).toEqual(original);
    } finally {
      fetched.mockRestore();
      browser.mockRestore();
      await store.close();
    }
  });

test("an unavailable, malformed or reserved demo identity cannot claim a fresh desk", async () => {
  const stores = oldProfile();
  const reserved = "urn:manent:local-source:ordinary:" + origin;
  const browser = spyOn(device, "browserStores").mockReturnValue(stores);
  const fetched = spyOn(globalThis, "fetch")
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(Response.json({ seedId: null }))
    .mockResolvedValueOnce(Response.json({ seedId: "  ", demo: true }))
    .mockResolvedValueOnce(Response.json({ seedId: reserved, demo: true }));
  try {
    for (let n = 0; n < 4; n++) {
      await expect(checkPersonalStudio(origin)).rejects.toMatchObject({
        code: "unreachable",
      });
      expect(stores.local.getItem(PERSONAL_SEED_KEY)).toBeNull();
    }
    expect(await confirmPersonalSeed(stores, reserved)).toBe(false);
    expect(stores.local.getItem(PERSONAL_SEED_KEY)).toBeNull();
  } finally {
    fetched.mockRestore();
    browser.mockRestore();
  }
});
