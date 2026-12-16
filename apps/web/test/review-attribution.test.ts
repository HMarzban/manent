import { expect, spyOn, test } from "bun:test";
import { jsonMap } from "@manent/crdt";
import { memoryTabs } from "@manent/sync-client/testing";
import { indexDocId } from "@manent/sync-protocol";
import { createApi } from "../src/api.ts";
import { entryOf } from "../src/services/sync/review-entries.ts";
import { SAM, createIndexWorld } from "./index.fixtures.ts";
import { sceneEight, overlapItem } from "./review.fixtures.ts";

async function waiting() {
  const w = await createIndexWorld();
  await w.seedWorkspace("medium", [["sam", "owner"]]);
  const tabs = memoryTabs();
  const requested = Promise.withResolvers<void>();
  const reply = Promise.withResolvers<Response>();
  const abort = new AbortController();
  const calls: unknown[] = [];
  const send = Object.assign(
    (url: RequestInfo | URL, init?: RequestInit) => {
      calls.push([
        url,
        init?.method,
        JSON.parse(String(init?.body)),
        init?.signal === abort.signal,
      ]);
      init?.signal?.addEventListener(
        "abort",
        () => reply.reject(init?.signal?.reason),
        { once: true },
      );
      requested.resolve();
      return reply.promise;
    },
    { preconnect: fetch.preconnect },
  );
  const { docClients } = createApi({ fetch: send, getToken: () => SAM.token });
  const sam = await w.personServices({
    person: SAM,
    leader: tabs.port("a"),
    api: { docClients },
  });
  const { docId } = await sceneEight(sam, "medium");
  const privateDoc = await sam.sync.client.open(indexDocId("user", "sam"));
  const item = overlapItem(docId, "one", {
    otherClientIds: [11],
    at: w.world.clock.clock.now(),
  });
  const store = w.space().store("sam");
  await w.settleAll();
  await store.markApplied(docId, 0, [item]);
  const timeout = spyOn(AbortSignal, "timeout").mockImplementation(
    () => abort.signal,
  );
  try {
    sam.documents.open(docId);
    await w.settleAll();
    // The simulated network can settle before the document's lazy imports finish.
    await requested.promise;
    expect(sam.review.entries(docId).get()).toEqual([]);
    expect(await store.recovered(docId)).toEqual([item]);
    return {
      w,
      tabs,
      sam,
      docId,
      privateDoc,
      item,
      store,
      calls,
      abort,
      scheduled: timeout.mock.calls.map(([ms]) => ms),
      answer: () =>
        reply.resolve(
          Response.json({
            clients: [{ clientId: 11, userId: "dana", name: "Dana" }],
          }),
        ),
    };
  } finally {
    timeout.mockRestore();
  }
}

test("a blocked writer lookup falls back to anonymous review and keeps the device copy until saved", async () => {
  const c = await waiting();
  const { w, sam, docId, store, item } = c;
  expect(c.calls).toEqual([
    ["/api/docs/clients", "POST", { docId, clientIds: [11] }, true],
  ]);
  expect(c.scheduled).toEqual([2_500]);
  w.refusePrivateIndex("sam", true);
  c.abort.abort();
  await w.settleAll();
  const listed = () => sam.review.entries(docId).get();
  expect(listed()).toMatchObject([
    {
      id: item.id,
      kind: "overlap",
      mine: item.mine,
      theirs: item.theirs,
      otherUserIds: [],
    },
  ]);
  expect(await store.recovered(docId)).toEqual([item]);
  w.refusePrivateIndex("sam", false);
  w.world.clock.advance(5_000);
  await w.settleAll();
  expect(await store.recovered(docId)).toEqual([]);
  sam.review.keepAsMerged(item.id);
  c.answer();
  await w.settleAll();
  expect(listed()).toEqual([]);
});

test("an available writer is named in the one saved review", async () => {
  const c = await waiting();
  c.answer();
  await c.w.settleAll();
  expect(c.sam.review.entries(c.docId).get()).toMatchObject([
    { id: c.item.id, otherUserIds: ["dana"] },
  ]);
  expect(await c.store.recovered(c.docId)).toEqual([]);
});

test("a concurrent settlement wins while names are pending", async () => {
  const c = await waiting();
  const other = await c.w.personServices({ person: SAM, device: "phone" });
  const privateDoc = await other.sync.client.open(indexDocId("user", "sam"));
  await c.w.settleAll();
  const phone = jsonMap(privateDoc.doc(), "review");
  phone.set(c.item.id, entryOf(c.item, ["dana"]));
  other.review.keepAsMerged(c.item.id);
  await c.w.settleAll();
  const map = jsonMap(c.privateDoc.doc(), "review");
  const settled = map.get(c.item.id);
  expect(settled).toMatchObject({ settled: true });
  c.answer();
  await c.w.settleAll();
  expect(map.get(c.item.id)).toEqual(settled);
  expect(c.sam.review.entries(c.docId).get()).toEqual([]);
});

test("a tab that lost its lease while waiting cannot publish a stale review", async () => {
  const c = await waiting();
  const names = Promise.withResolvers<{ clients: [] }>();
  const next = await c.w.personServices({
    person: SAM,
    leader: c.tabs.port("b"),
    api: { docClients: () => names.promise },
  });
  next.documents.open(c.docId);
  await c.w.settleAll();
  c.tabs.depose();
  await c.w.settleAll();
  expect(next.sync.link.get().leader).toBe(true);
  c.answer();
  await c.w.settleAll();
  expect(await c.store.recovered(c.docId)).toEqual([c.item]);
  expect(next.review.entries(c.docId).get()).toEqual([]);
  names.resolve({ clients: [] });
  await c.w.settleAll();
  expect(next.review.entries(c.docId).get()).toMatchObject([{ id: c.item.id }]);
  expect(await c.store.recovered(c.docId)).toEqual([]);
});
