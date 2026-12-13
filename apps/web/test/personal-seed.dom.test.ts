import { withDom } from "@manent/testkit/dom";
import { expect, spyOn, test } from "bun:test";
import { IDBFactory } from "fake-indexeddb";
import {
  clearManentData,
  createIdbProductionCache,
  openIdbAssetStore,
  openIdbStore,
} from "@manent/client-web";
import { createDoc, scriptBody } from "@manent/crdt";
import { blankMeta } from "@manent/sync-client/testing";
import {
  enterCleanWorkspace,
  isCleanWorkspace,
  restoreDemoMode,
} from "../src/demo/demo-mode.ts";
import { choosePerson, readPerson, writePerson } from "../src/session.ts";
import * as memory from "../src/services/sync/device-memory.ts";
import { followSeed } from "../src/services/sync/device-trust.ts";
import { MemoryStorage, fakeApi } from "./services.fixtures.ts";

withDom();

test("after returning to Demo, a new seed clears the studio but keeps the personal script and its pending image", async () => {
  const indexedDb = new IDBFactory();
  const local = window.localStorage;
  const session = window.sessionStorage;
  const stores = { indexedDb, local, session };
  const device = spyOn(memory, "browserStores").mockReturnValue(stores);
  const reloaded = Promise.withResolvers<void>();
  const reload = spyOn(location, "reload").mockImplementation(reloaded.resolve);
  const replace = spyOn(location, "replace").mockImplementation(() =>
    reloaded.resolve(),
  );
  try {
    const api = fakeApi({
      demo: async () => ({ demo: true, seedId: "new", control: null }),
      signIn: async (userId) => ({
        ok: true,
        person: { userId, token: "demo-only", name: "Dana" },
      }),
    });
    const choice = { userId: "you", name: "You", title: "", registered: false };
    const enter = () =>
      enterCleanWorkspace({
        choice,
        api,
        desktop: null,
        mayLeave: async () => true,
        setPerson: (person) => writePerson(session, person),
        navigateHome: async () => {},
      });
    await enter();
    expect(readPerson(session)?.userId).toBe("you");
    const personal = await openIdbStore({ userId: "you", indexedDb });
    const docId = "01a1e81d-c6f2-7301-a0f6-5c345eb6c7cd";
    const script = createDoc({ clientId: 42 });
    scriptBody(script).write((w) =>
      w.insertBlocks(null, [
        {
          type: "block",
          attrs: { id: "b000000000000001", type: "action" },
          content: [{ type: "text", text: "A local sentence." }],
        },
      ]),
    );
    const update = script.encodeState();
    script.destroy();
    await personal.create({
      ...blankMeta(docId),
      create: { kind: "script", home: "project:" + docId, workspaceId: null },
    });
    await personal.append(docId, {
      kind: "update",
      localSeq: 1,
      own: true,
      acked: false,
      applied: true,
      elements: ["b000000000000001"],
      update,
    });
    const original = await personal.load(docId);
    expect(original?.entries[0]).toMatchObject({ acked: false, update });
    await personal.close();
    const assets = await openIdbAssetStore({ userId: "you", indexedDb });
    const picture = await assets.putPendingAsset({
      assetId: "cover",
      projectId: docId,
      mime: "image/png",
      width: 1,
      height: 1,
      bytes: new Uint8Array([8, 6, 5]),
    });
    await assets.close();
    restoreDemoMode(null);
    expect(isCleanWorkspace()).toBe(false);
    const dana = await choosePerson(
      { ...choice, userId: "dana", name: "Dana", registered: true },
      api,
    );
    if (!dana.ok) throw new Error("Dana did not sign in");
    writePerson(session, dana.person);
    const studio = await openIdbStore({
      userId: dana.person.userId,
      indexedDb,
    });
    expect(await studio.load(docId)).toBeNull();
    await studio.create(blankMeta(docId));
    await studio.close();
    await createIdbProductionCache({ userId: "you", indexedDb }).read(docId);
    const previousTab = new MemoryStorage();
    writePerson(previousTab, { userId: "you", token: "stale", name: "You" });
    local.setItem("manent.seed", "old");
    void followSeed({ api, storage: local }).catch(reloaded.reject);
    await reloaded.promise;
    expect([local.getItem("manent.seed"), readPerson(session)]).toEqual([
      "new",
      null,
    ]);
    expect((await indexedDb.databases()).map((db) => db.name)).toEqual([
      "manent:you",
    ]);
    expect(readPerson(previousTab)?.token).toBeNull();
    await enter();
    const returned = await openIdbStore({ userId: "you", indexedDb });
    expect(await returned.load(docId)).toEqual(original);
    await returned.close();
    const images = await openIdbAssetStore({ userId: "you", indexedDb });
    expect(await images.listPendingAssets()).toEqual([picture]);
    await images.close();
    await clearManentData(stores);
    expect(await indexedDb.databases()).toEqual([]);
  } finally {
    reload.mockRestore();
    replace.mockRestore();
    device.mockRestore();
    restoreDemoMode(null);
    local.clear();
    session.clear();
  }
});
