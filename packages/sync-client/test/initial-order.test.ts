import { expect, test } from "bun:test";
import { CODE } from "@manent/sync-protocol";
import { DOC, setup, subscribed, textOf, type } from "./scripted-server.ts";

test("an old confirmation during a reopened script's creation cannot consume its first retry", async () => {
  const w = await setup();
  const transport = w.network.transport("dana");
  const gate = Promise.withResolvers<void>();
  let requests = 0;
  const client = w.makeClient({
    transport: {
      connect: (handlers) => transport.connect(handlers),
      async createDocument(request) {
        if (++requests === 2) await gate.promise;
        return transport.createDocument(request);
      },
      replay: (request) => transport.replay(request),
    },
  });
  w.server.answer.subscribe = false;
  const h = await client.create({
    kind: "script",
    home: `project:${DOC}`,
    workspaceId: null,
  });
  const id = h.docId;
  type(h, "The lamp turns.");
  await w.online();
  expect(w.server.got("SUBSCRIBE")).toHaveLength(1);
  await h.close();
  await w.settle();
  expect(w.server.got("UNSUBSCRIBE").map((m) => m.docId)).toEqual([id]);
  const next = await client.open(id);
  await w.settle();
  expect(requests).toBe(2);
  w.server.send(subscribed(id, 0));
  await w.settle();
  gate.resolve();
  await w.settle();
  expect(w.server.got("SUBSCRIBE")).toHaveLength(2);
  w.server.send({
    type: "SYNC",
    docId: id,
    generation: 1,
    step: "step2",
    data: w.server.doc(id).encodeState(),
  });
  await w.settle();
  expect(w.server.got("SUBSCRIBE")).toHaveLength(3);
  expect(w.server.got("PUSH")).toHaveLength(0);
  w.server.subscribedWithState(id, w.server.doc(id).encodeState());
  await w.settle();
  w.server.ackAll(id);
  await w.settle();
  expect([
    textOf(next.doc()),
    textOf(w.server.doc(id)),
    next.status.get().synced,
  ]).toEqual(["The lamp turns.", "The lamp turns.", true]);
  await client.close();
});

test("four busy subscriptions keep the exact writing until the fifth is confirmed", async () => {
  const w = await setup();
  const client = w.makeClient();
  w.server.answer.subscribe = false;
  const h = await client.create({
    kind: "script",
    home: `project:${DOC}`,
    workspaceId: null,
  });
  type(h, "Opening");
  await w.online();
  const retry = { permanent: false, clientSeq: null };
  for (let attempt = 1; attempt <= 4; attempt++) {
    w.server.error(h.docId, {
      ...retry,
      code: CODE.RATE_LIMITED,
      message: "busy",
      retryAfterMs: 1_000,
    });
    w.server.error(h.docId, {
      ...retry,
      code: CODE.FORBIDDEN,
      message: "not_subscribed",
    });
    await w.settle();
    type(h, ` ${attempt}`);
    await w.settle();
    w.fake.advance(999);
    await w.settle();
    expect(w.server.got("SUBSCRIBE")).toHaveLength(attempt);
    expect(w.server.got("PUSH")).toHaveLength(0);
    expect(h.status.get()).toMatchObject({ saved: true, synced: false });
    if (attempt === 4) w.server.answer.subscribe = true;
    w.fake.advance(1);
    await w.settle();
  }
  expect(w.server.got("SUBSCRIBE")).toHaveLength(5);
  expect(w.server.got("PUSH")).toHaveLength(1);
  expect(h.status.get().synced).toBe(false);
  w.server.ackAll(h.docId);
  await w.settle();
  const expected = "Opening 1 2 3 4";
  expect(textOf(h.doc())).toBe(expected);
  expect(textOf(w.server.doc(h.docId))).toBe(expected);
  expect(h.status.get()).toMatchObject({
    saved: true,
    synced: true,
    waiting: 0,
  });
  await client.close();
});

test("a refusal's retry delay survives the stray response to the first state vector", async () => {
  const w = await setup();
  const client = w.makeClient();
  w.server.answer.subscribe = false;
  const h = await client.create({
    kind: "script",
    home: `project:${DOC}`,
    workspaceId: null,
  });
  type(h, "One line.");
  await w.online();
  const shared = { permanent: false, clientSeq: null };
  w.server.error(h.docId, {
    ...shared,
    code: CODE.RATE_LIMITED,
    message: "rate_limited",
    retryAfterMs: 3_000,
  });
  w.server.error(h.docId, {
    ...shared,
    code: CODE.FORBIDDEN,
    message: "not_subscribed",
  });
  await w.settle();
  w.server.answer.subscribe = true;
  w.fake.advance(2_999);
  await w.settle();
  expect(w.server.got("SUBSCRIBE")).toHaveLength(1);
  expect(w.server.got("PUSH")).toHaveLength(0);
  w.fake.advance(1);
  await w.settle();
  expect(w.server.got("SUBSCRIBE")).toHaveLength(2);
  expect(w.server.got("PUSH")).toHaveLength(1);
  w.server.ackAll(h.docId);
  await w.settle();
  expect(textOf(w.server.doc(h.docId))).toBe("One line.");
  expect(h.status.get().synced).toBe(true);
  await client.close();
});
