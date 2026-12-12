import { expect, test } from "bun:test";
import type { StoredSetting, StoredUpdate } from "@manent/sync-client";
import { blankMeta, localStoreContract } from "@manent/sync-client/testing";
import { IDBFactory, IDBKeyRange as FakeRange } from "fake-indexeddb";
import { openIdbStore, openLocalDatabase } from "../src/index.ts";

const DOC = "01a1e81d-c6f2-7301-a0f6-5c345eb6c7cd";

function own(n: number): StoredUpdate {
  return {
    kind: "update",
    localSeq: n,
    update: new Uint8Array([n, n + 1, n + 2]),
    own: true,
    acked: false,
    applied: true,
    elements: [`b${n}`],
  };
}

/** Calls each method of `target` with `target` as `this`, and passes every other read through. */
function forwarding<T extends object>(
  target: T,
  get: (key: string | symbol) => unknown,
): T {
  return new Proxy(target, {
    get(real, key) {
      const replaced = get(key);
      if (replaced !== undefined) return replaced;
      const value: unknown = Reflect.get(real, key, real);
      return typeof value === "function" ? value.bind(real) : value;
    },
    set: (real, key, value) => Reflect.set(real, key, value, real),
  });
}

type TransactionArgs = [
  stores: string | string[],
  mode: IDBTransactionMode | undefined,
  options: IDBTransactionOptions | undefined,
];

/** A fake-indexeddb factory whose databases hand every new transaction to `wrap`. */
function wrappedFactory(
  wrap: (
    transaction: IDBTransaction,
    ...args: TransactionArgs
  ) => IDBTransaction,
): IDBFactory {
  const real = new IDBFactory();
  return forwarding(real, (key) => {
    if (key !== "open") return undefined;
    return (name: string, version?: number) => {
      const request = real.open(name, version);
      return forwarding(request, (requestKey) => {
        if (requestKey !== "result") return undefined;
        const db = request.result;
        return forwarding(db, (dbKey) =>
          dbKey === "transaction"
            ? (...args: TransactionArgs) =>
                wrap(db.transaction(...args), ...args)
            : undefined,
        );
      });
    };
  });
}

/** Readwrite transactions abort with an error of that name as soon as their first request succeeds. */
function abortingFactory(errorName: string): IDBFactory {
  return wrappedFactory((transaction, _stores, mode) => {
    if (mode !== "readwrite") return transaction;
    let error: DOMException | null = null;
    const abortAfter = (request: IDBRequest): IDBRequest => {
      request.addEventListener("success", () => {
        error = new DOMException("the disk said no", errorName);
        transaction.abort();
      });
      return request;
    };
    return forwarding(transaction, (key) => {
      if (key === "error") return error ?? undefined;
      if (key !== "objectStore") return undefined;
      return (name: string) => {
        const store = transaction.objectStore(name);
        return forwarding(store, (storeKey) =>
          storeKey === "put" || storeKey === "get" || storeKey === "delete"
            ? (...args: unknown[]) =>
                abortAfter(Reflect.apply(store[storeKey], store, args))
            : undefined,
        );
      };
    });
  });
}

/** Records the store names, mode and options of every transaction. */
function recordingFactory(seen: unknown[]): IDBFactory {
  return wrappedFactory((transaction, stores, mode, options) => {
    seen.push({ stores, mode, options });
    return transaction;
  });
}

/** An open request that fails, as a private window's does. */
function failingOpen() {
  return {
    error: new DOMException("no storage here", "InvalidStateError"),
    addEventListener(type: string, listener: () => void) {
      if (type === "error") queueMicrotask(listener);
    },
  };
}

function failingFactory(): IDBFactory {
  return { open: failingOpen } as unknown as IDBFactory;
}

localStoreContract({ test, expect }, async () => {
  const indexedDb = new IDBFactory();
  return {
    open: (userId) => openIdbStore({ userId, indexedDb }),
    dispose: async () => {},
  };
});

test("two people on one origin never see each other's documents", async () => {
  const indexedDb = new IDBFactory();
  const dana = await openIdbStore({ userId: "dana", indexedDb });
  const sam = await openIdbStore({ userId: "sam", indexedDb });
  await dana.create(blankMeta(DOC));
  await dana.append(DOC, own(1));
  expect(await sam.load(DOC)).toBeNull();
  expect(await sam.documents()).toEqual([]);
  expect((await indexedDb.databases()).map((d) => d.name).toSorted()).toEqual([
    "manent:dana",
    "manent:sam",
  ]);
});

test("a quota abort is seen, not swallowed", async () => {
  const store = await openIdbStore({
    userId: "dana",
    indexedDb: abortingFactory("QuotaExceededError"),
  });
  await expect(store.append(DOC, own(1))).rejects.toMatchObject({
    name: "StoreError",
    code: "quota",
  });
});

test("any other abort is a refused write", async () => {
  const store = await openIdbStore({
    userId: "dana",
    indexedDb: abortingFactory("UnknownError"),
  });
  await expect(store.append(DOC, own(1))).rejects.toMatchObject({
    name: "StoreError",
    code: "write_failed",
  });
});

const edit = (n: number, ...elements: string[]) => ({ ...own(n), elements });

function watchJournalWrites(watch: (key: string | symbol) => void): IDBFactory {
  return wrappedFactory((tx, _stores, mode) =>
    mode !== "readwrite"
      ? tx
      : forwarding(tx, (key) => {
          if (key !== "objectStore") return undefined;
          return (name: string) => {
            const store = tx.objectStore(name);
            return name !== "entries"
              ? store
              : forwarding(store, (method) => {
                  watch(method);
                  return undefined;
                });
          };
        }),
  );
}

test("consecutive edits to a waiting line keep every edit without scanning the journal again", async () => {
  let scans = 0;
  const indexedDb = watchJournalWrites((method) => {
    if (method === "openCursor" || method === "getAll") scans++;
  });
  const store = await openIdbStore({ userId: "dana", indexedDb });
  await store.create(blankMeta(DOC));
  const pending = async () => (await store.summaries?.())?.[0]?.waiting;
  const first = edit(1, "a", "b");
  await store.append(DOC, first);
  scans = 0;
  const rest = Array.from({ length: 32 }, (_, i) => edit(i + 2, "a"));
  await Promise.all(rest.map((entry) => store.append(DOC, entry)));
  expect(scans).toBe(0);
  expect(await pending()).toBe(2);
  expect((await store.load(DOC))?.entries).toEqual([first, ...rest]);
  await store.append(DOC, edit(34, "a", "c"));
  expect(await pending()).toBe(3);
  await store.append(DOC, edit(34, "a"));
  expect(await pending()).toBe(2);
  await store.acknowledge(DOC, 34, {});
  expect(await pending()).toBe(0);
  await store.append(DOC, edit(35, "a"));
  expect(await pending()).toBe(1);
  await store.close();
});

test("first edits, settings and edits without a line maintain their summary without scans", async () => {
  let scans = 0;
  const indexedDb = watchJournalWrites((method) => {
    if (method === "openCursor" || method === "getAll") scans++;
  });
  const store = await openIdbStore({ userId: "dana", indexedDb });
  await store.create(blankMeta(DOC));
  await store.append(DOC, edit(1, "a", "a", "b"));
  await store.append(DOC, edit(2));
  await store.append(DOC, {
    kind: "set",
    localSeq: 3,
    key: "paper",
    value: '"a4"',
    acked: false,
  });
  expect((await store.summaries?.())?.[0]?.waiting).toBe(3);
  expect(scans).toBe(0);
  await store.close();
});

test("line switches reuse only rows that still witness the full pending count in this transaction", async () => {
  let scans = 0;
  const indexedDb = watchJournalWrites((method) => {
    if (method === "openCursor" || method === "getAll") scans++;
  });
  const open = () => openIdbStore({ userId: "dana", indexedDb });
  const first = await open();
  const other = await open();
  const pending = async () => (await first.summaries?.())?.[0]?.waiting;
  await first.create(blankMeta(DOC));
  await first.append(DOC, edit(1, "a"));
  await first.append(DOC, edit(2, "a"));
  await first.append(DOC, edit(3, "b"));
  expect(await pending()).toBe(2);
  expect(scans).toBe(0);

  // A peer acknowledged only the first edit of line a. The old witness no
  // longer counts, so the other edit of a has to be found in the journal.
  await other.acknowledge(DOC, 1, {});
  scans = 0;
  await first.append(DOC, edit(4, "c"));
  expect(scans).toBe(1);
  expect(await pending()).toBe(3);

  // Replace a line as a v2 writer would, leaving the numeric count unchanged.
  const legacy = await openLocalDatabase(indexedDb, "dana");
  const tx = legacy.transaction("entries", "readwrite");
  tx.objectStore("entries").put({ docId: DOC, ...edit(2, "d") });
  await new Promise<void>((resolve, reject) => {
    tx.addEventListener("complete", () => resolve());
    tx.addEventListener("abort", () => reject(tx.error));
  });
  legacy.close();
  scans = 0;
  await first.append(DOC, edit(5, "a"));
  expect(await pending()).toBe(4);
  expect(scans).toBe(0);
  await Promise.all([
    first.append(DOC, edit(6, "d")),
    other.append(DOC, edit(7, "e")),
  ]);
  expect(await pending()).toBe(5);
  await first.append(DOC, edit(7, "d"));
  expect(await pending()).toBe(4);
  // A removed sequence comes back out of order. Reading its newly written
  // value as an old witness would miss the peer's pending edit.
  await first.create(blankMeta("retry"));
  await first.append("retry", {
    kind: "set",
    localSeq: 1,
    key: "paper",
    value: '"a4"',
    acked: false,
  });
  await other.refuse("retry", 1);
  await other.append("retry", edit(2, "b"));
  await first.append("retry", edit(1, "a"));
  expect((await first.summaries?.())?.map((s) => s.waiting)).toEqual([4, 2]);
  await first.close();
  await other.close();
});

test("replacing a pending row with a settled update removes its line from the summary", async () => {
  const indexedDb = new IDBFactory();
  const store = await openIdbStore({ userId: "dana", indexedDb });
  await store.create(blankMeta(DOC));
  await store.append(DOC, edit(1, "a"));
  await store.append(DOC, edit(2, "b"));
  const settled = { ...edit(1, "a"), acked: true };
  await store.append(DOC, settled);
  expect((await store.summaries?.())?.[0]?.waiting).toBe(1);
  await store.append(DOC, edit(3, "a"));
  expect((await store.summaries?.())?.[0]?.waiting).toBe(2);
  expect((await store.load(DOC))?.entries).toEqual([
    settled,
    edit(2, "b"),
    edit(3, "a"),
  ]);
  await store.close();
});

test("switching lines and pruning read bounded pages, preserving pending updates and neighbouring documents", async () => {
  const savedRange = Object.getOwnPropertyDescriptor(globalThis, "IDBKeyRange");
  Reflect.set(globalThis, "IDBKeyRange", FakeRange);
  try {
    const scans = { cursors: 0, pages: 0, deletes: 0 };
    const indexedDb = watchJournalWrites((method) => {
      if (method === "openCursor") scans.cursors++;
      if (method === "getAll") scans.pages++;
      if (method === "delete") scans.deletes++;
    });
    const store = await openIdbStore({ userId: "dana", indexedDb });
    for (const id of ["0", DOC, "1"]) {
      await store.create(blankMeta(id));
      await store.append(id, edit(1, "a"));
    }
    const rest = Array.from({ length: 514 }, (_, i) => edit(i + 2, "a"));
    await Promise.all(rest.map((entry) => store.append(DOC, entry)));
    await store.close();
    const cold = await openIdbStore({ userId: "dana", indexedDb });
    const last = edit(516, "a", "b", "c");
    await cold.append(DOC, last);
    expect(scans).toEqual({ cursors: 0, pages: 3, deletes: 0 });
    await cold.acknowledge(DOC, 256, { neverSynced: false });
    await cold.checkpoint(DOC, new Uint8Array([1]), 516, false);
    expect(scans).toEqual({ cursors: 0, pages: 9, deletes: 1 });
    await cold.close();
    const reopened = await openIdbStore({ userId: "dana", indexedDb });
    expect((await reopened.load(DOC))?.entries).toEqual([
      ...rest.slice(255),
      last,
    ]);
    for (const id of ["0", "1"])
      expect((await reopened.load(id))?.entries).toEqual([edit(1, "a")]);
    expect((await reopened.summaries?.())?.map((s) => s.waiting)).toEqual([
      1, 3, 1,
    ]);
    // Two settled runs have a pending edit between them. The last server
    // update is outside the checkpoint and must survive as well.
    const remote = (n: number) => ({ ...edit(n), own: false, acked: true });
    const middle = edit(518, "a");
    const beyond = remote(520);
    for (const row of [remote(517), middle, remote(519), beyond])
      await reopened.append(DOC, row);
    await reopened.checkpoint(DOC, new Uint8Array([2]), 519, false);
    expect(scans.deletes).toBe(3);
    expect((await reopened.load(DOC))?.entries).toEqual([
      ...rest.slice(255),
      last,
      middle,
      beyond,
    ]);
    await reopened.close();
  } finally {
    if (savedRange)
      Object.defineProperty(globalThis, "IDBKeyRange", savedRange);
    else Reflect.deleteProperty(globalThis, "IDBKeyRange");
  }
});

test("outbox writes ask for strict durability and resolve on completion", async () => {
  const seen: unknown[] = [];
  const store = await openIdbStore({
    userId: "dana",
    indexedDb: recordingFactory(seen),
  });
  await store.create(blankMeta(DOC));
  await store.append(DOC, own(1));
  expect(
    seen
      .filter((t) => (t as { mode: string }).mode === "readwrite")
      .every(
        (t) =>
          (t as { options: { durability: string } }).options.durability ===
          "strict",
      ),
  ).toBe(true);
  expect(seen).toEqual([
    { stores: ["meta"], mode: "readwrite", options: { durability: "strict" } },
    {
      stores: ["meta", "entries"],
      mode: "readwrite",
      options: { durability: "strict" },
    },
  ]);
  expect((await store.load(DOC))!.entries).toEqual([own(1)]);
});

test("metadata, remote and checkpoint writes use relaxed durability and summaries never read blobs", async () => {
  const seen: {
    stores: string | string[];
    mode?: string;
    options?: { durability?: string };
  }[] = [];
  const store = await openIdbStore({
    userId: "dana",
    indexedDb: recordingFactory(seen),
  });
  await store.create(blankMeta(DOC));
  await store.append(DOC, own(1));
  await store.append(DOC, {
    kind: "update",
    localSeq: 2,
    update: new Uint8Array([4, 5]),
    own: false,
    acked: true,
    applied: false,
    elements: [],
  });
  await store.markApplied(DOC, 2, []);
  await store.patchMeta(DOC, { generation: 1 });
  await store.checkpoint(DOC, new Uint8Array([9, 9]), 2, true);
  seen.length = 0;
  expect(await store.summaries?.()).toEqual([
    { docId: DOC, neverSynced: true, waiting: 1, parked: null, recovered: 0 },
  ]);
  expect(
    seen.every((t) => {
      const list = Array.isArray(t.stores) ? t.stores : [t.stores];
      return !list.includes("checkpoints") && !list.includes("bases");
    }),
  ).toBe(true);
  seen.length = 0;
  await store.acknowledge(DOC, 1, { neverSynced: false });
  await store.patchMeta(DOC, { lastServerSeq: 5 });
  await store.checkpoint(DOC, new Uint8Array([8]), 2, true);
  expect(seen.every((t) => t.options?.durability === "relaxed")).toBe(true);
  seen.length = 0;
  await store.markApplied(DOC, 2, [
    {
      id: "rec-1",
      docId: DOC,
      blockId: "b1",
      nearBlockId: null,
      text: "recovered line",
      recoveredAt: 10,
      cause: "merge",
      mine: null,
      theirs: null,
      otherClientIds: [],
    },
  ]);
  expect(seen.map((t) => t.options?.durability)).toEqual(["strict"]);
  expect(await store.summaries?.()).toEqual([
    { docId: DOC, neverSynced: false, waiting: 0, parked: null, recovered: 1 },
  ]);
});

test("a store that cannot be opened is its own outcome", async () => {
  await expect(
    openIdbStore({ userId: "dana", indexedDb: failingFactory() }),
  ).rejects.toMatchObject({ name: "StoreError", code: "unavailable" });
});

test("a reset never issues again the sequence of a refused setting", async () => {
  const store = await openIdbStore({
    userId: "dana",
    indexedDb: new IDBFactory(),
  });
  const paper: StoredSetting = {
    kind: "set",
    localSeq: 2,
    key: "script.paper",
    value: '"a4"',
    acked: false,
  };
  await store.create(blankMeta(DOC));
  await store.append(DOC, own(1));
  await store.append(DOC, paper);
  await store.refuse(DOC, 2);
  await store.reset(DOC, new Uint8Array([5]), blankMeta(DOC));
  expect(await store.load(DOC)).toEqual({
    meta: blankMeta(DOC),
    checkpoint: { state: new Uint8Array([5]), throughLocalSeq: 2 },
    syncedBase: new Uint8Array([5]),
    entries: [],
  });
});

/** Puts a record as an earlier build wrote it, with raw IndexedDB calls. */
async function putOlder(
  indexedDb: IDBFactory,
  store: "meta" | "recovered" | "versions",
  record: Record<string, unknown>,
): Promise<void> {
  const opening = indexedDb.open("manent:dana");
  const db = await new Promise<IDBDatabase>((resolve) =>
    opening.addEventListener("success", () => resolve(opening.result)),
  );
  const tx = db.transaction([store], "readwrite");
  tx.objectStore(store).put(record);
  await new Promise((resolve) => tx.addEventListener("complete", resolve));
  db.close();
}

test("a document stored before moves existed reads as not moving", async () => {
  const indexedDb = new IDBFactory();
  const store = await openIdbStore({ userId: "dana", indexedDb });
  const { moving: _moving, ...older } = blankMeta(DOC);
  await putOlder(indexedDb, "meta", {
    ...older,
    recovering: { versionId: "v1", heal: true },
    highestLocalSeq: 0,
  });
  const meta = {
    ...blankMeta(DOC),
    recovering: { versionId: "v1", heal: true, replaying: false },
  };
  expect((await store.load(DOC))!.meta).toEqual(meta);
  expect(await store.documents()).toEqual([meta]);
});

test("a document stored before creates named a workspace reads as having none", async () => {
  const indexedDb = new IDBFactory();
  const store = await openIdbStore({ userId: "dana", indexedDb });
  await putOlder(indexedDb, "meta", {
    ...blankMeta(DOC),
    create: { kind: "script", home: "user" },
    highestLocalSeq: 0,
  });
  const meta = {
    ...blankMeta(DOC),
    create: { kind: "script", home: "user", workspaceId: null },
  };
  expect((await store.load(DOC))!.meta).toEqual(meta);
  expect(await store.documents()).toEqual([meta]);
});

test("a recovered item stored before overlaps carried wordings reads with none", async () => {
  const indexedDb = new IDBFactory();
  const store = await openIdbStore({ userId: "dana", indexedDb });
  const older = {
    id: "item-1",
    docId: DOC,
    blockId: "b1",
    nearBlockId: null,
    text: "kept",
    recoveredAt: 5,
    cause: "merge" as const,
  };
  await putOlder(indexedDb, "recovered", older);
  expect(await store.recovered(DOC)).toEqual([
    { ...older, mine: null, theirs: null, otherClientIds: [] },
  ]);
});

test("a device version keeps its name", async () => {
  const indexedDb = new IDBFactory();
  const store = await openIdbStore({ userId: "dana", indexedDb });
  const content = { type: "doc" as const };
  const older = {
    id: "version-1",
    docId: DOC,
    kind: "device" as const,
    label: "manual" as const,
    createdAt: 5,
    content,
    uploaded: false,
  };
  await putOlder(indexedDb, "versions", older);
  const named = {
    ...older,
    id: "version-2",
    label: "named" as const,
    name: "Table read draft",
  };
  await store.addVersion(named);
  expect(await store.versions(DOC)).toEqual([{ ...older, name: null }, named]);
});

test("a burst on one line shares bounded strict commits, keeping every sequence and read barrier", async () => {
  const seen: unknown[] = [];
  const store = await openIdbStore({
    webLock: true,
    userId: "dana",
    indexedDb: recordingFactory(seen),
  });
  await store.create(blankMeta(DOC));
  seen.length = 0;
  const edits = Array.from({ length: 65 }, (_, i) => edit(i + 1, "a"));
  const pending = edits.map((entry) => store.append(DOC, entry));
  const before = store.load(DOC);
  const next = edit(66, "a");
  const last = store.append(DOC, next);
  await Promise.all([...pending, last]);
  const strict = {
    stores: ["meta", "entries"],
    mode: "readwrite",
    options: { durability: "strict" },
  };
  expect(seen).toEqual([
    strict,
    strict,
    strict,
    {
      stores: ["meta", "entries", "checkpoints", "bases"],
      mode: "readonly",
      options: {},
    },
    strict,
  ]);
  expect((await before)?.entries).toEqual(edits);
  expect((await store.load(DOC))?.entries).toEqual([...edits, next]);
  expect((await store.summaries?.())?.[0]?.waiting).toBe(1);
  await store.close();
});

test("a later replacement in a burst recounts waiting lines and never crosses an acknowledgement", async () => {
  const store = await openIdbStore({
    webLock: true,
    userId: "dana",
    indexedDb: new IDBFactory(),
  });
  await store.create(blankMeta(DOC));
  await store.append(DOC, edit(3, "b"));
  await Promise.all([1, 2, 3].map((n) => store.append(DOC, edit(n, "a"))));
  expect((await store.summaries?.())?.[0]?.waiting).toBe(1);
  await Promise.all([
    store.append(DOC, edit(4, "a")),
    store.acknowledge(DOC, 5, {}),
    store.append(DOC, edit(5, "a")),
  ]);
  expect((await store.load(DOC))?.entries.map((e) => e.acked)).toEqual([
    true,
    true,
    true,
    true,
    false,
  ]);
  await store.close();
});

test("every edit in a refused burst rejects and no edit reaches the store", async () => {
  let abort = false;
  const indexedDb = wrappedFactory((tx, _, mode) => {
    if (abort && mode === "readwrite") queueMicrotask(() => tx.abort());
    return tx;
  });
  const store = await openIdbStore({
    webLock: true,
    userId: "dana",
    indexedDb,
  });
  await store.create(blankMeta(DOC));
  abort = true;
  const refused = await Promise.allSettled(
    [1, 2, 3].map((n) => store.append(DOC, edit(n, "a"))),
  );
  expect(refused.map((r) => r.status)).toEqual([
    "rejected",
    "rejected",
    "rejected",
  ]);
  expect((await store.load(DOC))?.entries).toEqual([]);
  abort = false;
  await store.append(DOC, edit(4, "a"));
  expect((await store.load(DOC))?.entries).toEqual([edit(4, "a")]);
  await store.close();
});

test("independent stores keep transaction order across a read and an acknowledgement", async () => {
  const options = { indexedDb: new IDBFactory(), userId: "dana" };
  const a = await openIdbStore(options);
  const b = await openIdbStore(options);
  await a.create(blankMeta(DOC));
  const first = a.append(DOC, edit(1, "a"));
  const snapshot = b.load(DOC);
  const ack = b.acknowledge(DOC, 2, {});
  await Promise.all([first, ack, a.append(DOC, edit(2, "a"))]);
  expect((await snapshot)?.entries).toEqual([edit(1, "a")]);
  expect((await a.load(DOC))?.entries.map((e) => e.acked)).toEqual([
    true,
    false,
  ]);
  await Promise.all([a.close(), b.close()]);
});

test("a queued lease transfer fences the next edit even on the same line", async () => {
  const indexedDb = new IDBFactory();
  const lease = await openLocalDatabase(indexedDb, "dana");
  const appoint = (tabId: string) =>
    new Promise<void>((resolve) => {
      const tx = lease.transaction(["lease"], "readwrite");
      tx.objectStore("lease").put({ name: "leader", tabId });
      tx.oncomplete = () => resolve();
    });
  await appoint("leader");
  const store = await openIdbStore({
    userId: "dana",
    indexedDb,
    leaseTabId: "leader",
  });
  await store.create(blankMeta(DOC));
  const first = store.append(DOC, edit(1, "a"));
  const transfer = appoint("next");
  await expect(store.append(DOC, edit(2, "a"))).rejects.toMatchObject({
    code: "lost_lead",
  });
  await Promise.all([first, transfer]);
  expect((await store.load(DOC))?.entries).toEqual([edit(1, "a")]);
  lease.close();
  await store.close();
});

test("large updates never share a strict commit above one MiB", async () => {
  const seen: unknown[] = [];
  const store = await openIdbStore({
    userId: "dana",
    indexedDb: recordingFactory(seen),
    webLock: true,
  });
  await store.create(blankMeta(DOC));
  seen.length = 0;
  const update = new Uint8Array(524289);
  await Promise.all(
    [1, 2].map((n) => store.append(DOC, { ...edit(n, "a"), update })),
  );
  expect(seen.length).toBe(2);
  await store.close();
});
