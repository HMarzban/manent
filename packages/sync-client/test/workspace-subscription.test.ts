import { expect, test } from "bun:test";
import { jsonMap } from "@manent/crdt";
import { indexDocId, workspaceHome } from "@manent/sync-protocol";
import {
  BACKOFF_BASE_MS,
  HANDSHAKE_TIMEOUT_MS,
  PROBE_TIMEOUT_MS,
  HEARTBEAT_MS,
  PONG_TIMEOUT_MS,
} from "../src/index.ts";
import { memoryTabs } from "../src/testing/index.ts";
import {
  setup,
  subscribed,
  subscribedWithUnknownRole,
} from "./scripted-server.ts";

const workspace = "demo-ws-fa";
const id = indexDocId("workspace", workspace);
const create = {
  kind: "index",
  home: workspaceHome(workspace),
  workspaceId: null,
};
const title = "ایستگاه آخر باران";

for (const silent of [true, false]) {
  test(
    silent
      ? "a silent socket after workspace creation is replaced on the first unanswered probe"
      : "a delayed workspace subscription keeps a responsive socket and its private index",
    async () => {
      const w = await setup();
      const client = w.makeClient();
      const own = await client.open(indexDocId("user", "dana"), {
        create: { kind: "index", home: "user", workspaceId: null },
      });
      await w.online();
      expect(own.status.get().synced).toBe(true);

      jsonMap(w.server.doc(id), "projects").set("film", title);
      w.server.answer.subscribe = false;
      w.server.answer.ping = !silent;
      const studio = await client.open(id, { create });
      await w.settle();
      expect(w.server.created.at(-1)).toEqual({
        userId: "dana",
        docId: id,
        kind: "index",
        home: workspaceHome(workspace),
      });
      expect((await w.store.load(id))?.meta).toMatchObject({
        neverSynced: true,
        lastServerSeq: 0,
      });
      expect(client.link.get().state).toBe("online");
      // The Library can open several indexes together. They share one link.
      const another = await client.open(indexDocId("workspace", "medium"), {
        create: { ...create, home: workspaceHome("medium") },
      });
      await w.settle();
      w.fake.advance(HANDSHAKE_TIMEOUT_MS - 1);
      await w.settle();
      expect(w.server.got("PING")).toEqual([]);
      if (!silent) w.server.answer.subscribe = true;
      w.fake.advance(1);
      await w.settle();
      expect(w.server.got("PING")).toHaveLength(1);
      w.fake.advance(PROBE_TIMEOUT_MS);
      await w.settle();
      w.server.answer.subscribe = true;
      w.server.answer.ping = true;
      w.fake.advance(BACKOFF_BASE_MS);
      await w.settle();
      expect([w.connects(), w.closes()]).toEqual(silent ? [2, 1] : [1, 0]);
      expect(own.status.get().synced).toBe(true);
      expect(another.status.get().synced).toBe(true);
      expect(jsonMap(studio.doc(), "projects").get("film")).toBe(title);
      expect((await w.store.load(id))?.meta).toMatchObject({
        neverSynced: false,
        lastServerSeq: 1,
      });
      await client.close();
    },
  );
}

for (const outcome of ["created", "refused", "leader closed"] as const) {
  test(`a second language in a following tab waits for studio creation: ${outcome}`, async () => {
    const w = await setup();
    const tabs = memoryTabs();
    const transport = w.network.transport("dana");
    const held = Promise.withResolvers<void>();
    const leader = w.makeClient({
      leader: tabs.port("fr"),
      transport: {
        ...transport,
        async createDocument(request) {
          if (request.docId !== id) return transport.createDocument(request);
          const result =
            outcome === "refused"
              ? ({ ok: false, code: "forbidden" } as const)
              : await transport.createDocument(request);
          await held.promise;
          return result;
        },
      },
    });
    const other = w.makeClient({ leader: tabs.port("fa") });
    const french = "demo-ws-fr";
    await leader.open(indexDocId("workspace", french), {
      create: { ...create, home: workspaceHome(french) },
    });
    await w.online();
    jsonMap(w.server.doc(id), "projects").set("film", title);
    const studio = await other.open(id, { create });
    await w.settle();
    const requests = () =>
      w.server.got("SUBSCRIBE").filter((m) => m.docId === id);
    if (outcome !== "refused") expect(w.server.created.at(-1)?.docId).toBe(id);
    expect(requests()).toEqual([]);
    if (outcome === "leader closed") {
      await leader.close();
      await w.settle();
      expect(other.link.get().leader).toBe(true);
    }
    held.resolve();
    await w.settle();
    if (outcome === "refused") {
      expect(requests()).toEqual([]);
      expect(studio.status.get().side).toEqual(["access_removed"]);
      await other.close();
      await leader.close();
      return;
    }
    w.frames.fire();
    expect(requests()).toHaveLength(1);
    expect(requests()[0]?.clientIds).toContain(studio.doc().clientId);
    expect(jsonMap(studio.doc(), "projects").get("film")).toBe(title);
    if (outcome === "created") await leader.close();
    await w.settle();
    expect(other.link.get().leader).toBe(true);
    expect(studio.status.get().synced).toBe(true);
    expect(jsonMap(studio.doc(), "projects").get("film")).toBe(title);
    await other.close();
  });
}

for (const heartbeat of [false, true]) {
  test(
    heartbeat
      ? "subscription progress cannot cancel an unanswered regular heartbeat"
      : "a successful retry keeps the socket when its probe reply runs two seconds late",
    async () => {
      const w = await setup();
      const client = w.makeClient();
      const own = await client.open(indexDocId("user", "dana"), {
        create: { kind: "index", home: "user", workspaceId: null },
      });
      await w.online();
      if (heartbeat) w.fake.advance(HEARTBEAT_MS - HANDSHAKE_TIMEOUT_MS);
      w.server.answer.subscribe = false;
      w.server.answer.ping = false;
      const studio = await client.open(id, { create });
      await w.settle();
      w.server.answer.subscribe = true;
      w.fake.advance(HANDSHAKE_TIMEOUT_MS);
      await w.settle();
      expect(studio.status.get().synced).toBe(true);
      const ping = w.server.got("PING")[0]!;
      w.fake.advance(2_000);
      await w.settle();
      expect([
        client.link.get().state,
        w.closes(),
        own.status.get().synced,
      ]).toEqual(["online", 0, true]);
      if (!heartbeat) {
        w.server.send({ type: "PONG", nonce: ping.nonce });
        await w.settle();
      }
      w.fake.advance(PONG_TIMEOUT_MS - 2_000);
      await w.settle();
      expect(w.closes()).toBe(heartbeat ? 1 : 0);
      await client.close();
    },
  );
}

test("a late subscription probe reply cannot answer the next heartbeat", async () => {
  const w = await setup();
  const client = w.makeClient();
  await w.online();
  w.fake.advance(HEARTBEAT_MS - HANDSHAKE_TIMEOUT_MS - 1_000);
  w.server.answer.subscribe = false;
  w.server.answer.ping = false;
  const studio = await client.open(id, { create });
  await w.settle();
  w.server.answer.subscribe = true;
  w.fake.advance(HANDSHAKE_TIMEOUT_MS);
  await w.settle();
  expect(studio.status.get().synced).toBe(true);
  w.fake.advance(2_000);
  await w.settle();
  const probes = w.server.got("PING");
  expect(probes).toHaveLength(2);
  w.server.send({ type: "PONG", nonce: probes[0]!.nonce });
  await w.settle();
  w.fake.advance(PONG_TIMEOUT_MS - 1_001);
  expect(w.closes()).toBe(0);
  w.fake.advance(1);
  expect(w.closes()).toBe(1);
  await client.close();
});

for (const progress of ["subscribed only", "missing step 2", "late step 2"]) {
  test(`a retry confirms the link while waiting for studio data: ${progress}`, async () => {
    const w = await setup();
    const client = w.makeClient();
    const own = await client.open(indexDocId("user", "dana"), {
      create: { kind: "index", home: "user", workspaceId: null },
    });
    await w.online();
    w.server.answer.subscribe = false;
    w.server.answer.ping = false;
    const studio = await client.open(id, { create });
    await w.settle();
    w.fake.advance(HANDSHAKE_TIMEOUT_MS);
    await w.settle();
    const ping = w.server.got("PING")[0]!;
    const doc = w.server.doc(id);
    jsonMap(doc, "projects").set("film", title);
    const sync = { type: "SYNC", docId: id, generation: 1 } as const;
    w.server.send(subscribed(id, w.server.head));
    if (progress !== "subscribed only")
      w.server.send({ ...sync, step: "step1", data: doc.encodeStateVector() });
    await w.settle();
    w.fake.advance(2_000);
    await w.settle();
    expect([
      w.closes(),
      own.status.get().synced,
      studio.status.get().synced,
    ]).toEqual([0, true, false]);
    if (progress === "late step 2") {
      w.server.send({ ...sync, step: "step2", data: doc.encodeState() });
      w.server.send({ type: "PONG", nonce: ping.nonce });
      await w.settle();
      expect(jsonMap(studio.doc(), "projects").get("film")).toBe(title);
      expect(studio.status.get().synced).toBe(true);
    }
    w.fake.advance(HANDSHAKE_TIMEOUT_MS - 2_001);
    await w.settle();
    expect(w.closes()).toBe(0);
    w.fake.advance(1);
    expect(w.closes()).toBe(progress === "late step 2" ? 0 : 1);
    await client.close();
  });
}

for (const initial of ["missing", "acknowledged", "skipped"]) {
  test(`step 1 before a retry's SUBSCRIBED when the first reply was ${initial}`, async () => {
    const w = await setup();
    const client = w.makeClient();
    await w.online();
    w.server.answer.subscribe = false;
    const studio = await client.open(id, { create });
    await w.settle();
    const doc = w.server.doc(id);
    jsonMap(doc, "projects").set("film", title);
    const sync = { type: "SYNC", docId: id, generation: 1 } as const;
    const step = {
      ...sync,
      step: "step1",
      data: doc.encodeStateVector(),
    } as const;
    if (initial === "acknowledged")
      w.server.send(subscribed(id, w.server.head));
    if (initial === "skipped")
      w.server.sendFrame(subscribedWithUnknownRole(id));
    w.server.send(step);
    await w.settle();
    expect(w.closes()).toBe(0);
    if (initial !== "skipped") w.fake.advance(HANDSHAKE_TIMEOUT_MS);
    await w.settle();
    expect(w.server.got("PING")).toHaveLength(initial === "skipped" ? 0 : 1);
    expect(w.server.got("SUBSCRIBE")).toHaveLength(2);

    // Late data does not prove that the retry was accepted.
    w.server.send({ ...sync, step: "step2", data: doc.encodeState() });
    await w.settle();
    expect(w.closes()).toBe(0);
    expect(jsonMap(studio.doc(), "projects").get("film")).toBeNull();
    if (initial !== "skipped") w.server.send(step);
    await w.settle();
    if (initial === "missing") {
      expect(w.closes()).toBe(1);
      w.server.answer.subscribe = true;
      w.fake.advance(BACKOFF_BASE_MS);
    } else {
      expect(w.closes()).toBe(0);
      w.server.subscribedWithState(id, doc.encodeState());
    }
    await w.settle();
    expect(studio.status.get().synced).toBe(true);
    expect(jsonMap(studio.doc(), "projects").get("film")).toBe(title);
    await client.close();
  });
}
