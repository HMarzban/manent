import { expect, test } from "bun:test";
import { loadDoc, scriptBody } from "@manent/crdt";
import { memoryTabs } from "../src/testing/index.ts";
import type { MemoryTabs } from "../src/testing/index.ts";
import { STORE_RETRY_MS, StoreError, tabMessage } from "../src/index.ts";
import type { LocalStore, SyncClient } from "../src/index.ts";
import {
  B1,
  B2,
  DOC,
  fakeFrames,
  setup,
  textAfter,
  textOf,
  type,
  typeIn,
} from "./scripted-server.ts";
import type { FakeFrames, World } from "./scripted-server.ts";

/** One user's tabs over one memoryTabs, one store space and one network; each tab has frames of its own. */
async function tabWorld(): Promise<{
  w: World;
  tabs: MemoryTabs;
  tab(id: string): SyncClient;
  /** Runs the animation frames that tab asked for. */
  fire(id: string): void;
  ackAll(): Promise<void>;
}> {
  const w = await setup();
  const tabs = memoryTabs();
  const frames = new Map<string, FakeFrames>();
  return {
    w,
    tabs,
    tab(id) {
      const own = fakeFrames();
      frames.set(id, own);
      return w.makeClient({ leader: tabs.port(id), frames: own });
    },
    fire: (id) => frames.get(id)?.fire(),
    async ackAll() {
      const last = w.server.got("PUSH").at(-1);
      if (last !== undefined) w.server.ack(DOC, last.clientSeq, 10);
      await w.settle();
    },
  };
}

function occurrences(text: string, part: string): number {
  return text.split(part).length - 1;
}

const pushedText = (w: World): string[] =>
  w.server.got("PUSH").map((p) => textAfter([p.update]));

/**
 * `store` as one tab sees it: its reads wait while `gates.reading` is set, as
 * a slow browser store's do, and its entry writes are refused once
 * `gates.fenced`, as the store refuses a tab that no longer leads.
 */
function gatedStore(
  store: LocalStore,
  gates: {
    reading: Promise<void> | null;
    fenced: boolean;
    writing?: Promise<void>;
  },
): LocalStore {
  return new Proxy(store, {
    get(target, key) {
      const held = gates.reading;
      if (key === "load" && held !== null)
        return async (docId: string) => {
          await held;
          return target.load(docId);
        };
      if (key === "append" && gates.fenced)
        return () => Promise.reject(new StoreError("lost_lead"));
      if (key === "append" && gates.writing) return () => gates.writing;
      const value: unknown = Reflect.get(target, key);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

test("two tabs on one script share one connection and never duplicate or lose an edit", async () => {
  const { w, tab, ackAll } = await tabWorld();
  const [a, b] = [tab("a"), tab("b")];
  const [ha, hb] = [await a.open(DOC), await b.open(DOC)];
  await w.online();
  expect(w.server.ends()).toBe(1);
  expect(a.link.get().leader).toBe(true);
  expect(b.link.get().leader).toBe(false);
  type(ha, "from a ");
  type(hb, "from b ");
  await w.settle();
  await ackAll();
  w.fake.advance(50);
  expect(textOf(ha.doc())).toBe(textOf(hb.doc()));
  expect(occurrences(textOf(ha.doc()), "from b ")).toBe(1);
  expect(occurrences(textOf(ha.doc()), "from a ")).toBe(1);
  expect(hb.status.get()).toMatchObject({ saved: true, synced: true });
  expect(new Set(w.server.got("SUBSCRIBE").at(-1)!.clientIds)).toEqual(
    new Set([ha.doc().clientId, hb.doc().clientId]),
  );
});

test("when the leader tab closes, a follower takes over with nothing lost", async () => {
  const { w, tabs, tab } = await tabWorld();
  const [a, b] = [tab("a"), tab("b")];
  await a.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  tabs.dropMessagesTo("a");
  type(hb, "typed as the leader died");
  await w.settle();
  expect(hb.status.get().saved).toBe(false);
  tabs.closeTab("a");
  await w.settle();
  await w.online();
  expect(b.link.get().leader).toBe(true);
  expect(hb.status.get().saved).toBe(true);
  expect(
    pushedText(w).some((text) => text.includes("typed as the leader died")),
  ).toBe(true);
});

test("text typed while a follower takes the lead and reads the store is saved and sent", async () => {
  const { w, tabs } = await tabWorld();
  const gates = { reading: null as Promise<void> | null, fenced: false };
  const a = w.makeClient({ leader: tabs.port("a"), frames: fakeFrames() });
  const b = w.makeClient({
    leader: tabs.port("b"),
    frames: fakeFrames(),
    store: gatedStore(w.store, gates),
  });
  await a.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  const held = Promise.withResolvers<void>();
  gates.reading = held.promise;
  tabs.closeTab("a");
  await w.turn();
  expect(b.link.get().leader).toBe(true);
  type(hb, "typed as the lead changed");
  held.resolve();
  await w.settle();
  await w.online();
  expect([
    hb.status.get().saved,
    pushedText(w).some((text) => text.includes("typed as the lead changed")),
  ]).toEqual([true, true]);
});

test("closing a leader waits for its pending local open before releasing the store", async () => {
  const { w, tabs } = await tabWorld();
  const held = Promise.withResolvers<void>();
  const a = w.makeClient({
    leader: tabs.port("a"),
    store: gatedStore(w.store, { reading: held.promise, fenced: false }),
  });
  await w.turn();
  const opened = a.open(DOC);
  await w.turn();
  let closed = false;
  const closing = a.close().then(() => {
    closed = true;
  });
  await w.turn();
  expect([closed, tabs.leader()]).toEqual([false, "a"]);
  held.resolve();
  await Promise.all([opened, closing]);
  expect([closed, tabs.leader()]).toEqual([true, null]);
});

test("closing a follower never waits for a missing leader's first state", async () => {
  const { w, tabs, tab } = await tabWorld();
  const [a, b] = [tab("a"), tab("b")];
  await a.open(DOC);
  tabs.dropMessagesTo("a");
  void b.open(DOC);
  await w.turn();
  await b.close();
  expect(
    tabs
      .posted()
      .flatMap((m) => (m.t === "close" && m.from === "b" ? [m.docId] : [])),
  ).toEqual([DOC]);
});

test("a background open cannot start another local session once shutdown begins", async () => {
  const { w, tab } = await tabWorld();
  const a = tab("a");
  await a.open(DOC);
  await w.online();
  const closing = a.close();
  await expect(a.open(DOC)).rejects.toMatchObject({ code: "unavailable" });
  await closing;
  await expect(a.open(DOC)).rejects.toMatchObject({ code: "unavailable" });
});

test("a tab that loses the lead while a script is opening follows it, and what it types is saved and sent", async () => {
  const { w, tabs, tab } = await tabWorld();
  const gates = { reading: null as Promise<void> | null, fenced: false };
  const a = w.makeClient({
    leader: tabs.port("a"),
    frames: fakeFrames(),
    store: gatedStore(w.store, gates),
  });
  const b = tab("b");
  await w.online();
  const held = Promise.withResolvers<void>();
  gates.reading = held.promise;
  const opening = a.open(DOC);
  await w.turn();
  gates.fenced = true;
  tabs.depose();
  await w.online();
  held.resolve();
  const ha = await opening;
  await w.online();
  type(ha, "typed after the lead went");
  await w.settle();
  w.fake.advance(50);
  await w.online();
  expect([
    a.link.get().leader,
    b.link.get().leader,
    ha.status.get().saved,
    pushedText(w).some((text) => text.includes("typed after the lead went")),
  ]).toEqual([false, true, true, true]);
});

test("a following tab waits for its own frame before reporting Synced", async () => {
  const { w, tab, fire } = await tabWorld();
  const [a, b] = [tab("a"), tab("b")];
  const ha = await a.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  fire("b");
  expect(hb.status.get().synced).toBe(true);
  w.server.syncUpdate(
    DOC,
    w.server.write(DOC, (writer) => writer.insertText(B2, 0, "news")),
  );
  await w.settle();
  fire("a");
  await w.settle();
  expect([
    ha.status.get().synced,
    textOf(hb.doc()),
    hb.status.get().docSync,
  ]).toEqual([true, "\n", "syncing"]);
  fire("b");
  expect([textOf(hb.doc()), hb.status.get().synced]).toEqual(["\nnews", true]);
});

test("a hidden leader still shows a follower the server's updates within 50 ms", async () => {
  const { w, tab } = await tabWorld();
  const [a, b] = [tab("a"), tab("b")];
  await a.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  w.server.syncUpdate(
    DOC,
    w.server.write(DOC, (writer) => writer.insertText(B2, 0, "news")),
  );
  await w.settle();
  expect([w.server.ends(), textOf(hb.doc())]).toEqual([1, "\n"]);
  w.fake.advance(50);
  expect(textOf(hb.doc())).toBe("\nnews");
});

test("a follower's text that reaches the leader after a remote delete is found, once", async () => {
  const { w, tab, fire } = await tabWorld();
  const [a, b] = [tab("a"), tab("b")];
  const ha = await a.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  w.server.syncUpdate(
    DOC,
    w.server.write(DOC, (writer) => writer.deleteBlock(B1)),
  );
  await w.settle();
  fire("a");
  typeIn(hb, B1, " late");
  await w.settle();
  w.fake.advance(50);
  await w.settle();
  expect(ha.recovered.get().map((r) => r.text)).toEqual([" late"]);
  expect(hb.recovered.get()).toEqual(ha.recovered.get());
  expect(await w.store.recovered(DOC)).toHaveLength(1);
});

test("a deposed leader steps down and re-sends what it had not saved", async () => {
  const { w, tabs, tab } = await tabWorld();
  const [a, b] = [tab("a"), tab("b")];
  const ha = await a.open(DOC);
  await b.open(DOC);
  await w.online();
  w.store.holdWrites();
  type(ha, "unsaved in a");
  await w.settle();
  expect(w.server.got("PUSH")).toEqual([]);
  tabs.depose();
  await w.settle();
  expect([a.link.get().leader, w.closes()]).toEqual([false, 1]);
  w.store.releaseWrites();
  await w.settle();
  await w.online();
  expect(b.link.get().leader).toBe(true);
  expect(
    pushedText(w).filter((text) => text.includes("unsaved in a")),
  ).toHaveLength(1);
  expect(textOf(ha.doc())).toBe("unsaved in a\n");
});

test("a leader whose store says another tab leads steps down and re-sends what it had not saved", async () => {
  const { w, tab } = await tabWorld();
  const [a, b] = [tab("a"), tab("b")];
  const ha = await a.open(DOC);
  await b.open(DOC);
  await w.online();
  w.store.refuseWrites("lost_lead");
  a.link.subscribe((facts) => {
    if (!facts.leader) w.store.refuseWrites(null);
  });
  type(ha, "fenced");
  await w.settle();
  expect(a.link.get().leader).toBe(false);
  await w.online();
  expect(b.link.get().leader).toBe(true);
  expect(pushedText(w).filter((text) => text.includes("fenced"))).toHaveLength(
    1,
  );
});

test("an edit a follower sends again to the same leader is stored once", async () => {
  const { w, tab } = await tabWorld();
  const [a, b] = [tab("a"), tab("b")];
  await a.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  w.store.holdWrites();
  type(hb, "once");
  await w.settle();
  // a tab that opens asks who leads, and the leader's answer makes the follower send again
  await tab("c").open(DOC);
  await w.settle();
  w.store.releaseWrites();
  await w.settle();
  const own = (await w.store.load(DOC))!.entries.filter(
    (e) => e.kind === "update" && e.own,
  );
  expect(own).toHaveLength(1);
  expect(hb.status.get().saved).toBe(true);
});

test("a third tab opening mid-edit gets the leader's state, waiting edits included", async () => {
  const { w, tab } = await tabWorld();
  const [a, b] = [tab("a"), tab("b")];
  await a.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  w.store.holdWrites();
  type(hb, "waiting");
  await w.settle();
  const c = tab("c");
  const hc = await c.open(DOC);
  expect(textOf(hc.doc())).toBe("waiting\n");
  expect(hc.status.get()).toMatchObject({ saved: false, waiting: 1 });
  w.store.releaseWrites();
});

/** The text of every own entry stored, and of every push, each applied in order to the seed. */
const ownText = async (w: World): Promise<string> =>
  textAfter(
    (await w.store.load(DOC))!.entries.flatMap((e) =>
      e.kind === "update" && e.own ? [e.update] : [],
    ),
  );
const allPushed = (w: World): string =>
  textAfter(w.server.got("PUSH").map((p) => p.update));

for (const outcome of ["retry", "takeover", "resend and takeover"]) {
  test(`a refused offline follower edit survives ${outcome} and reports the actual commit`, async () => {
    const { w, tabs, tab } = await tabWorld();
    const [a, b] = [tab("a"), tab("b")];
    await a.open(DOC);
    const hb = await b.open(DOC);
    await w.online();
    a.setOnline(false);
    b.setOnline(false);
    await w.settle();
    w.store.refuseWrites("quota");
    type(hb, "before dawn");
    await w.settle();
    expect(hb.status.get()).toMatchObject({
      saved: false,
      side: ["not_saved"],
    });
    expect(await ownText(w)).toBe("\n");
    // Earlier followers discard a numbered edit even on a negative receipt.
    expect(tabs.posted().filter((m) => m.t === "saved")).toEqual([]);
    if (outcome === "resend and takeover") {
      // A third client asks who leads. A repeated edit is still unsaved.
      await tab("c").open(DOC);
      await w.settle();
    }
    w.store.refuseWrites(null);
    if (outcome === "retry") w.fake.advance(STORE_RETRY_MS);
    else tabs.closeTab("a");
    await w.settle();
    expect(b.link.get().leader).toBe(outcome !== "retry");
    expect(await ownText(w)).toBe("before dawn\n");
    expect(hb.status.get()).toMatchObject({
      saved: true,
      side: [],
      waiting: 1,
    });
  });
}

test("a duplicate request for an unfinished follower edit cannot pre-empt its write", async () => {
  const { w, tabs, tab } = await tabWorld();
  const a = pausedWrites(w, tabs, "a");
  const b = tab("b");
  await a.client.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  // The dead tab's write never reaches the shared store.
  a.pause();
  type(hb, "held");
  await w.settle();
  await tab("c").open(DOC);
  await w.settle();
  expect(hb.status.get().saved).toBe(false);
  tabs.closeTab("a");
  await w.settle();
  expect(await ownText(w)).toBe("held\n");
  expect(hb.status.get().saved).toBe(true);
});

function pausedWrites(w: World, tabs: MemoryTabs, id: string) {
  const gates = {
    reading: null,
    fenced: false,
    writing: undefined as Promise<void> | undefined,
  };
  const client = w.makeClient({
    leader: tabs.port(id),
    store: gatedStore(w.store, gates),
  });
  return {
    client,
    pause() {
      gates.writing = new Promise<void>(() => {});
    },
    resume() {
      gates.writing = undefined;
    },
  };
}

test("a previous build can acknowledge a duplicate even before its original write", async () => {
  const { w, tabs, tab } = await tabWorld();
  const a = pausedWrites(w, tabs, "a");
  const b = tab("b");
  await a.client.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  a.pause();
  type(hb, "before dawn");
  await w.settle();
  tabs.port("x").post(tabMessage("x", { t: "who" }));
  await w.settle();
  tabs.port("a").post(
    tabMessage("a", {
      t: "saved",
      to: "b",
      docId: DOC,
      n: 1,
      refused: false,
    }),
  );
  await w.settle();
  tabs.closeTab("a");
  await w.settle();
  expect(await ownText(w)).toBe("before dawn\n");
});

test("an older leader's status after retry requires matching bytes in the journal", async () => {
  const { w, tabs, tab } = await tabWorld();
  const a = tab("a");
  const port = tabs.port("b");
  const b = w.makeClient({
    leader: {
      ...port,
      listen: (hear) =>
        port.listen((m) => {
          if (
            Reflect.get(Object(m), "t") !== "saved" ||
            Reflect.get(Object(m), "refused")
          )
            hear(m);
        }),
    },
  });
  await a.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  a.setOnline(false);
  b.setOnline(false);
  await w.settle();
  w.store.refuseWrites("quota");
  type(hb, "retry");
  await w.settle();
  const refusal = tabMessage("a", {
    t: "saved",
    to: "b",
    docId: DOC,
    n: 1,
    refused: true,
  });
  tabs.port("a").post(refusal);
  await w.settle();
  expect(hb.status.get().side).toEqual(["not_saved"]);
  w.store.refuseWrites(null);
  w.fake.advance(STORE_RETRY_MS);
  await w.settle();
  expect(await ownText(w)).toBe("retry\n");
  expect(hb.status.get().saved).toBe(true);
});

test("a later commit cannot acknowledge a follower's earlier unfinished edit", async () => {
  const { w, tabs, tab } = await tabWorld();
  const a = pausedWrites(w, tabs, "a");
  const b = tab("b");
  await a.client.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  a.client.setOnline(false);
  b.setOnline(false);
  await w.settle();
  a.pause();
  type(hb, "first");
  await w.settle();
  a.resume();
  type(hb, " second");
  await w.settle();
  expect(tabs.posted().filter((m) => m.t === "saved")).toEqual([]);
  tabs.closeTab("a");
  await w.settle();
  expect(await ownText(w)).toBe("first second\n");
  expect(hb.status.get().saved).toBe(true);
});

test("the leader publishes a follower's local write immediately, until it commits", async () => {
  const { w, tabs, tab } = await tabWorld();
  const a = pausedWrites(w, tabs, "a");
  const b = tab("b");
  const ha = await a.client.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  a.pause();
  type(hb, "pending");
  await w.settle();
  expect(textOf(ha.doc())).toBe("pending\n");
  expect(ha.status.get().saved).toBe(false);
});

for (const delayed of ["success", "refusal"] as const) {
  test(`a previous leader's delayed ${delayed} cannot change the new leader's save`, async () => {
    const { w, tabs, tab } = await tabWorld();
    const a = tab("a");
    const c = pausedWrites(w, tabs, "c");
    const b = tab("b");
    await a.open(DOC);
    const hb = await b.open(DOC);
    await w.online();
    for (const client of [a, b, c.client]) client.setOnline(false);
    await w.settle();
    const oldSuccess = tabs
      .posted()
      .findLast((m) => m.t === "status" && m.from === "a" && m.status.saved);
    w.store.refuseWrites("quota");
    type(hb, "still here");
    await w.settle();
    const oldRefusal = tabs
      .posted()
      .findLast((m) => m.t === "status" && m.from === "a" && !m.status.saved);
    w.store.refuseWrites(null);
    if (delayed === "success") c.pause();
    tabs.closeTab("a");
    await w.settle();
    tabs.port("a").post(delayed === "success" ? oldSuccess : oldRefusal);
    await w.settle();
    expect(hb.status.get().saved).toBe(delayed === "refusal");
    tabs.closeTab("c");
    await w.settle();
    expect(await ownText(w)).toBe("still here\n");
  });
}

test("an initial status from a re-elected leader and a stranger's receipt prove no commit", async () => {
  const { w, tabs } = await tabWorld();
  const a = pausedWrites(w, tabs, "a");
  const b = w.makeClient({
    leader: { ...tabs.port("b"), campaign: () => () => {} },
  });
  const hb = await b.open(DOC);
  await w.online();
  a.client.setOnline(false);
  b.setOnline(false);
  await w.settle();
  w.store.refuseWrites("quota");
  type(hb, "original");
  await w.settle();
  a.pause();
  w.store.refuseWrites(null);
  tabs.depose();
  await w.settle();
  expect(tabs.leader()).toBe("a");
  expect(hb.status.get().saved).toBe(false);
  tabs.port("x").post(
    tabMessage("x", {
      t: "saved",
      docId: DOC,
      to: "b",
      n: 1,
      refused: false,
    }),
  );
  await w.settle();
  expect(hb.status.get().saved).toBe(false);
  expect(await ownText(w)).toBe("\n");
});

test("typing before a successor announces itself replays the missing prefix first", async () => {
  const { w, tabs, tab } = await tabWorld();
  const a = tab("a");
  const c = tab("c");
  const port = tabs.port("b");
  let wait = false;
  const queued: (() => void)[] = [];
  const b = w.makeClient({
    leader: {
      ...port,
      listen: (hear) =>
        port.listen((message) => {
          if (wait && Reflect.get(Object(message), "from") === "c")
            queued.push(() => hear(message));
          else hear(message);
        }),
    },
  });
  await a.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  for (const client of [a, b, c]) client.setOnline(false);
  await w.settle();
  wait = true;
  tabs.dropMessagesTo("a");
  type(hb, "first");
  await w.settle();
  tabs.closeTab("a");
  await w.settle();
  type(hb, " second");
  await w.settle();
  wait = false;
  for (const deliver of queued) deliver();
  await w.settle();
  expect(await ownText(w)).toBe("first second\n");
  expect(hb.status.get().saved).toBe(true);
});

test("a delayed election announcement cannot suppress the actual leader's receipts", async () => {
  const { w, tabs, tab } = await tabWorld();
  const a = tab("a");
  const c = tab("c");
  const b = tab("b");
  await a.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  for (const client of [a, b, c]) client.setOnline(false);
  await w.settle();
  tabs.closeTab("a");
  await w.settle();
  expect(tabs.leader()).toBe("c");
  tabs.port("a").post(tabMessage("a", { t: "leader" }));
  await w.settle();
  type(hb, "after the election");
  await w.settle();
  expect(await ownText(w)).toBe("after the election\n");
  expect(hb.status.get().saved).toBe(true);
});

test("two answers during a lease handover cannot cause a loop of immediate leader probes", async () => {
  const { w, tabs, tab } = await tabWorld();
  const a = tab("a");
  const b = tab("b");
  await a.open(DOC);
  await b.open(DOC);
  await w.settle();
  const second = tabs.port("c");
  const claim = () => second.post(tabMessage("c", { t: "leader" }));
  let probes = 0;
  const stop = second.listen((m) => {
    if (Reflect.get(Object(m), "t") === "who" && ++probes < 8) claim();
  });
  claim();
  await w.settle();
  expect(probes).toBe(1);
  w.fake.advance(500);
  await w.settle();
  expect(probes).toBe(2);
  await b.close();
  w.fake.advance(1000);
  await w.settle();
  expect(probes).toBe(2);
  stop();
});

test("a following tab that closes a script and opens it again has every later edit stored", async () => {
  const { w, tab } = await tabWorld();
  const [a, b] = [tab("a"), tab("b")];
  await a.open(DOC);
  const first = await b.open(DOC);
  await w.online();
  type(first, "one");
  await w.settle();
  await first.close();
  await w.settle();
  const again = await b.open(DOC);
  await w.settle();
  type(again, " two");
  await w.settle();
  expect([await ownText(w), allPushed(w)]).toEqual(["one two\n", "one two\n"]);
  expect(again.status.get().saved).toBe(true);
});

test("a following tab keeps every edit stored after the lead goes to it and comes back", async () => {
  const { w, tabs, tab } = await tabWorld();
  const [a, b] = [tab("a"), tab("b")];
  await a.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  type(hb, "one");
  await w.settle();
  tabs.depose();
  await w.settle();
  await w.online();
  expect(b.link.get().leader).toBe(true);
  tabs.depose();
  await w.settle();
  await w.online();
  expect(a.link.get().leader).toBe(true);
  type(hb, " two");
  await w.settle();
  expect(allPushed(w)).toBe("one two\n");
  expect(hb.status.get().saved).toBe(true);
});

test("the leader lets a script go once no tab holds it open", async () => {
  const { w, tab } = await tabWorld();
  const a = tab("a");
  await w.settle();
  const [b, c] = [tab("b"), tab("c")];
  const [hb, hc] = [await b.open(DOC), await c.open(DOC)];
  await w.online();
  expect(a.link.get().leader).toBe(true);
  const sent = (): number => w.server.got("UNSUBSCRIBE").length;
  const subscribed = sent();
  await hb.close();
  await w.settle();
  expect(sent()).toBe(subscribed);
  await hc.close();
  await w.settle();
  expect(sent()).toBe(subscribed + 1);
  expect(w.server.got("SUBSCRIBE")).toHaveLength(subscribed + 1);
});

test("a leader whose app closes a script another tab holds, and opens it again, follows it as before", async () => {
  const { w, tab } = await tabWorld();
  const [a, b] = [tab("a"), tab("b")];
  const ha = await a.open(DOC);
  await b.open(DOC);
  await w.online();
  const subscribed = w.server.got("UNSUBSCRIBE").length;
  await ha.close();
  await w.settle();
  expect(w.server.got("UNSUBSCRIBE")).toHaveLength(subscribed);
  const again = await a.open(DOC);
  type(again, "back");
  await w.settle();
  expect(again.status.get()).toMatchObject({ saved: true, waiting: 1 });
});

test("a deposed leader lets go of a script only another tab held", async () => {
  const { w, tabs, tab } = await tabWorld();
  const a = tab("a");
  await w.settle();
  const b = tab("b");
  const hb = await b.open(DOC);
  await w.online();
  tabs.depose();
  await w.settle();
  await w.online();
  expect(b.link.get().leader).toBe(true);
  const subscribed = w.server.got("UNSUBSCRIBE").length;
  await hb.close();
  await w.settle();
  expect(w.server.got("UNSUBSCRIBE")).toHaveLength(subscribed + 1);
  expect(a.link.get().leader).toBe(false);
});

/** The leader's last push is refused for good, and the server answers its fresh subscription with what it holds. */
async function rejectLastPush(w: World): Promise<void> {
  w.server.answer.subscribe = false;
  w.server.error(DOC, {
    code: 4422,
    message: "invalid",
    permanent: true,
    clientSeq: w.server.got("PUSH").at(-1)!.clientSeq,
  });
  await w.settle();
  w.server.subscribedWithState(DOC, w.server.doc(DOC).encodeState());
  await w.settle();
}

test("a following tab's edit the leader never stored is kept as Recovered text when the script is replaced", async () => {
  const { w, tabs, tab } = await tabWorld();
  const [a, b] = [tab("a"), tab("b")];
  const ha = await a.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  type(ha, "from a");
  await w.settle();
  tabs.dropMessagesTo("a");
  typeIn(hb, B2, "only in b");
  await w.settle();
  await rejectLastPush(w);
  w.fake.advance(50);
  expect(hb.recovered.get().map((r) => [r.blockId, r.text, r.cause])).toEqual([
    [B2, "only in b", "rejected"],
  ]);
  expect(textOf(hb.doc())).toBe("from a\n");
});

test("a following tab's edit the leader received is kept as Recovered text once when the script is replaced", async () => {
  const { w, tab } = await tabWorld();
  const [a, b] = [tab("a"), tab("b")];
  const ha = await a.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  type(ha, "from a");
  await w.settle();
  w.store.holdWrites();
  typeIn(hb, B2, "seen by a");
  await w.settle();
  await rejectLastPush(w);
  expect(ha.recovered.get()).toEqual([]);
  expect(hb.recovered.get().map((r) => r.text)).toEqual(["seen by a"]);
  w.store.releaseWrites();
  await w.settle();
  w.fake.advance(50);
  await w.settle();
  expect([textOf(ha.doc()), textOf(hb.doc())]).toEqual([
    "from a\nseen by a",
    "from a\nseen by a",
  ]);
});

test("a follower's edit made before it saw the move is merged into the new document", async () => {
  const { w, tabs, tab } = await tabWorld();
  const [a, b] = [tab("a"), tab("b")];
  const ha = await a.open(DOC);
  const hb = await b.open(DOC);
  await w.online();
  const left = ha.doc();
  const heard: Uint8Array[] = [];
  left.subscribe((update) => heard.push(update));
  w.server.answer.subscribe = false;
  w.server.moved(DOC, 1, 2);
  await w.settle();
  w.server.subscribedWithState(DOC, w.server.doc(DOC).encodeState(), {
    generation: 2,
    headSeq: 1,
  });
  while (w.network.step());
  typeIn(hb, B2, "late");
  w.server.answer.subscribe = true;
  await w.settle();
  w.fake.advance(50);
  await w.settle();
  expect(textOf(ha.doc())).toBe("\nlate");
  expect(textOf(hb.doc())).toBe("\nlate");
  const edit = tabs.posted().find((m) => m.t === "edit");
  expect(edit).toMatchObject({ generation: 1 });
  const opened = tabs.posted().find((m) => m.t === "opened");
  expect(opened).toEqual({
    v: 1,
    from: "b",
    t: "opened",
    docId: DOC,
    generation: 2,
    clientId: hb.doc().clientId,
  });
  expect((await w.store.load(DOC))!.meta.clientIds).toContain(
    hb.doc().clientId,
  );
  expect(w.server.got("PUSH").map((p) => p.generation)).toEqual([2]);
  expect(textAfter2(w, w.server.got("PUSH")[0]!.update)).toBe("\nlate");
  // released: what is written into the document the move left is heard by nobody
  const before = heard.length;
  scriptBody(left).write((writer) => writer.insertText(B1, 0, "?"));
  expect(heard.length).toBe(before);
});

/** The server's text once the update is applied to its copy. */
function textAfter2(w: World, update: Uint8Array): string {
  const doc = loadDoc(w.server.doc(DOC).encodeState());
  doc.applyUpdate(update);
  return textOf(doc);
}

test("a following tab opening a script starts with the leader's current status", async () => {
  const { w, tab } = await tabWorld();
  const a = tab("a");
  const ha = await a.open(DOC);
  await w.online();
  expect(ha.status.get()).toMatchObject({
    link: "online",
    docSync: "synced",
    synced: true,
  });

  const b = tab("b");
  const hb = await b.open(DOC);
  expect(hb.status.get()).toEqual(ha.status.get());

  w.fake.advance(100);
  a.setOnline(false);
  await w.settle();
  expect(ha.status.get()).toMatchObject({
    link: "offline",
    wentOfflineAt: 100,
  });

  const c = tab("c");
  const hc = await c.open(DOC);
  expect(hc.status.get()).toEqual(ha.status.get());
});
