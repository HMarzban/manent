import { expect, test } from "bun:test";
import { ConnectError } from "@manent/sync-client";
import {
  createFakeClock,
  createMemoryNetwork,
} from "@manent/sync-client/testing";
import type { ServerEnd } from "@manent/sync-client/testing";
import {
  SLOW_DELAY_MS,
  connectionTransport,
  throughConnection,
} from "../src/demo/connection-transport.ts";
import type { ConnectionMode } from "../src/services/sync/device-memory.ts";
import { createDeviceMemory } from "../src/services/sync/device-memory.ts";
import { createPersonSync } from "../src/services/sync/create-sync.ts";
import { V1 } from "./services.fixtures.ts";
import { SAM, createIndexWorld } from "./index.fixtures.ts";
import { openWith, overlapItem, sceneEight } from "./review.fixtures.ts";
import { DANA, START, createSyncWorld, settle } from "./sync.fixtures.ts";

const F1 = new Uint8Array([1]);
const F2 = new Uint8Array([2]);
const F3 = new Uint8Array([3]);

/** A server over the memory network that keeps every frame it is sent, and the transport of one tab before it. */
function slowWorld() {
  const fake = createFakeClock(START);
  const network = createMemoryNetwork({ random: () => 0 });
  const ends: ServerEnd[] = [];
  const received: Uint8Array[] = [];
  network.serve({
    connected(end) {
      ends.push(end);
      end.onFrame = (frame) => received.push(frame);
    },
    createDocument: () => ({ ok: true }),
  });
  let mode: ConnectionMode = "online";
  const transport = connectionTransport({
    transport: network.transport("dana"),
    clock: fake.clock,
    delayMs: SLOW_DELAY_MS,
    control: { mode: () => mode },
  });
  return {
    fake,
    ends,
    received,
    transport,
    set(next: ConnectionMode) {
      mode = next;
    },
    /** Everything the network holds, delivered. */
    deliver() {
      while (network.step());
    },
  };
}

const refusal = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => (error instanceof ConnectError ? error.code : error),
  );

for (const phase of ["open", "connecting", "refused"] as const) {
  test(`Stop waits for socket closure or refusal (${phase})`, async () => {
    const world = createSyncWorld();
    const ready = Promise.withResolvers<void>();
    let confirm!: () => void;
    const transport = connectionTransport({
      clock: world.fake.clock,
      delayMs: 0,
      control: { mode: () => "online" },
      transport: {
        ...world.ports().transport,
        async connect(handlers) {
          await ready.promise;
          if (phase === "refused") throw new ConnectError("unreachable");
          return {
            send() {},
            close(code, reason) {
              confirm = () => handlers.onClose(code, reason);
            },
          };
        },
      },
    });
    const opening = transport.connect({ onFrame() {}, onClose() {} });
    if (phase === "open") {
      ready.resolve();
      const socket = await opening;
      expect(transport.closing()).toBeUndefined();
      socket.close(1000, "offline");
    }
    const pending = transport.closing();
    expect(pending).toBeInstanceOf(Promise);
    ready.resolve();
    if (phase === "refused") expect(await refusal(opening)).toBe("unreachable");
    else {
      if (phase === "connecting") (await opening).close(1000, "replaced");
      let closed = false;
      void pending!.then(() => {
        closed = true;
      });
      await Promise.resolve();
      expect(closed).toBe(false);
      confirm();
    }
    await pending;
    expect(transport.closing()).toBeUndefined();
  });
}

test("Offline closes this tab's socket and lets nothing out", async () => {
  const world = createSyncWorld();
  const sync = await world.personSync();
  await settle(world.network);
  expect(sync.link.get().state).toBe("online");
  const heard = world.server.got("HELLO", "SUBSCRIBE", "SYNC", "PING").length;
  const connects = world.connects();

  sync.connection.set("offline");
  await settle(world.network);
  expect(sync.link.get().state).toBe("offline");
  expect(sync.network.get()).toBe(false);
  world.fake.advance(120_000);
  await settle(world.network);
  expect(world.connects()).toBe(connects);
  expect(world.server.got("HELLO", "SUBSCRIBE", "SYNC", "PING").length).toBe(
    heard,
  );

  // the transport itself refuses at once, and a socket left open sends nothing
  const slow = slowWorld();
  const conn = await slow.transport.connect({
    onFrame() {},
    onClose() {},
  });
  slow.set("offline");
  conn.send(F1);
  slow.deliver();
  expect(slow.received).toEqual([]);
  const request = { docId: "d", kind: "script", home: "h", workspaceId: null };
  expect(
    await Promise.all([
      refusal(slow.transport.connect({ onFrame() {}, onClose() {} })),
      refusal(slow.transport.createDocument(request)),
      refusal(
        slow.transport.replay({
          docId: "d",
          generation: 1,
          lastServerSeq: 0,
          key: "k",
          updates: [],
        }),
      ),
    ]),
  ).toEqual(["unreachable", "unreachable", "unreachable"]);

  // nor do the requests the person's sync makes to the app's own routes
  const w = await createIndexWorld();
  await w.seedWorkspace("medium", [["sam", "owner"]]);
  const asked: string[] = [];
  const sam = await w.personServices({
    person: SAM,
    api: {
      docClients: async () => {
        asked.push("clients");
        return { clients: [] };
      },
      removedDoc: async () => {
        asked.push("removed");
        return null;
      },
    },
  });
  const { docId } = await sceneEight(sam, "medium");
  await w.settleAll();
  (await sam.connection).set("offline");
  await openWith(sam, docId, [
    overlapItem(docId, "item-1", { otherClientIds: [11] }),
  ]);
  await w.settleAll();
  const removed = await refusal(
    throughConnection({ mode: () => "offline" }, async () => {
      asked.push("removed");
    }),
  );
  expect([asked, removed]).toEqual([[], "unreachable"]);
});

test("Slow delays every frame both ways, in order", async () => {
  const slow = slowWorld();
  const received: Uint8Array[] = [];
  const conn = await slow.transport.connect({
    onFrame: (frame) => received.push(frame),
    onClose() {},
  });
  slow.set("slow");
  conn.send(F1);
  conn.send(F2);
  slow.fake.advance(1_499);
  slow.deliver();
  expect(slow.received).toEqual([]);
  slow.fake.advance(1);
  slow.deliver();
  expect(slow.received).toEqual([F1, F2]);

  slow.ends[0]?.send(F3);
  slow.deliver();
  expect(received).toEqual([]);
  slow.fake.advance(1_500);
  expect(received).toEqual([F3]);

  // a frame sent once the Connection is Online again still waits behind one delayed before it
  conn.send(F1);
  slow.set("online");
  conn.send(F2);
  slow.deliver();
  expect(slow.received).toEqual([F1, F2]);
  slow.fake.advance(1_500);
  slow.deliver();
  expect(slow.received).toEqual([F1, F2, F1, F2]);
});

for (const leader of [false, true]) {
  test(`a prompter reconnects while its hidden ${leader ? "leader" : "follower"} tab still sees a stopped demo`, async () => {
    const world = createSyncWorld();
    const ports = world.ports();
    const sync = await createPersonSync({
      person: DANA,
      baseUrl: "http://manent.test",
      deviceId: "popup",
      build: "test",
      versions: V1,
      minServer: V1,
      ports: leader
        ? ports
        : {
            ...ports,
            leader: { ...ports.leader, campaign: () => () => {} },
          },
      memory: createDeviceMemory({ local: world.storage, session: null }),
      onlineEvents: world.events,
      visible: () => false,
      now: world.fake.clock.now,
    });
    const feed = sync.client.prompter("00000000-0000-4000-8000-000000000001");
    const subscriptions = () =>
      world.server.got("SUBSCRIBE").map((message) => message.mode);
    try {
      await settle(world.network);
      expect([sync.link.get().leader, subscriptions()]).toEqual([
        leader,
        ["prompter"],
      ]);
      world.network.partition(true);
      await settle(world.network);
      sync.connection.serverStopped?.(true);
      const initial = world.connects();
      world.network.partition(false);
      world.fake.advance(500);
      await settle(world.network);
      expect([world.connects(), subscriptions()]).toEqual([
        initial + 1,
        ["prompter", "prompter"],
      ]);
      // Close the popup while a retry is pending. Even a recovered network
      // must not subscribe a feed which the reader has closed.
      world.network.partition(true);
      await settle(world.network);
      feed.close();
      world.network.partition(false);
      await settle(world.network);
      world.fake.advance(30_000);
      await settle(world.network);
      expect(world.connects()).toBe(initial + 1);
    } finally {
      feed.close();
      await sync.dispose();
    }
  });
}

test("a hidden leader reports a single lost link, never the person’s Offline choice", async () => {
  const world = createSyncWorld();
  world.visible.now = false;
  const sync = await world.personSync();
  await settle(world.network);
  let lost = 0;
  const off = sync.connection.onLinkLost?.(() => {
    lost++;
  });
  sync.connection.set("offline");
  await settle(world.network);
  expect(lost).toBe(0);
  sync.connection.set("online");
  await settle(world.network);
  world.network.partition(true);
  await settle(world.network);
  world.fake.advance(500);
  await settle(world.network);
  expect(lost).toBe(1);
  off?.();
  world.network.partition(false);
  world.fake.advance(30_000);
  await settle(world.network);
  world.network.partition(true);
  await settle(world.network);
  expect(lost).toBe(1);
  await sync.dispose();
});

test("a stopped demo holds reconnects without changing the tab's connection choice", async () => {
  const world = createSyncWorld();
  world.network.partition(true);
  const sync = await world.personSync();
  await settle(world.network);
  const initial = world.connects();
  sync.connection.serverStopped?.(true);
  world.fake.advance(30_000);
  await settle(world.network);
  expect([
    world.connects(),
    sync.connection.mode.get(),
    sync.network.get(),
  ]).toEqual([initial, "online", true]);
  world.network.partition(false);
  sync.connection.serverStopped?.(false);
  world.fake.advance(500);
  await settle(world.network);
  expect([world.connects(), sync.link.get().state]).toEqual([
    initial + 1,
    "online",
  ]);
  await sync.dispose();
});

test("restarting the demo leaves a deliberately offline connection alone", async () => {
  const world = createSyncWorld();
  const sync = await world.personSync();
  await settle(world.network);
  sync.connection.set("offline");
  const initial = world.connects();
  sync.connection.serverStopped?.(true);
  sync.connection.serverStopped?.(false);
  world.fake.advance(30_000);
  await settle(world.network);
  expect([
    world.connects(),
    sync.connection.mode.get(),
    sync.link.get().state,
  ]).toEqual([initial, "offline", "offline"]);
  await sync.dispose();
});

test("a late demo stop leaves a live link alone and cannot revive a closed tab", async () => {
  const world = createSyncWorld();
  const sync = await world.personSync();
  await settle(world.network);
  const initial = world.connects();
  sync.connection.serverStopped?.(true);
  await settle(world.network);
  expect(sync.link.get().state).toBe("online");
  world.network.partition(true);
  await settle(world.network);
  world.network.partition(false);
  world.fake.advance(30_000);
  await settle(world.network);
  expect([world.connects(), sync.link.get().state]).toEqual([
    initial,
    "offline",
  ]);
  await sync.dispose();
  sync.connection.serverStopped?.(false);
  world.fake.advance(30_000);
  await settle(world.network);
  expect(world.connects()).toBe(initial);
});

test("Online again connects at once", async () => {
  const world = createSyncWorld();
  const sync = await world.personSync();
  await settle(world.network);
  sync.connection.set("offline");
  await settle(world.network);
  const connects = world.connects();

  sync.connection.set("online");
  await settle(world.network);
  expect(world.connects()).toBe(connects + 1);
  expect(sync.link.get().state).toBe("online");
  expect(sync.network.get()).toBe(true);
});
