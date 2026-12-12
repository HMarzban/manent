import { expect, test } from "bun:test";
import { createDoc } from "@manent/crdt";
import { LOCAL_CHECKPOINT_EVERY } from "../src/ports/defaults.ts";
import type {
  LoadedDocument,
  LocalStore,
  StoredEntry,
  StoredSetting,
  StoredUpdate,
} from "../src/ports/ports.ts";
import { freshMeta } from "../src/session/journal-meta.ts";
import { createJournal } from "../src/session/journal.ts";
import { createMemoryStore } from "../src/testing/index.ts";

const DOC = "0190f1a0-0000-7000-8000-000000000010";
const LARGE = 700_000;
const EMPTY = new Uint8Array();

function settingEntry(localSeq: number, acked = false): StoredSetting {
  return { kind: "set", localSeq, key: "script.paper", value: '"a4"', acked };
}

function serverUpdate(localSeq: number, applied: boolean): StoredUpdate {
  return {
    kind: "update",
    localSeq,
    update: EMPTY,
    own: false,
    acked: true,
    applied,
    elements: [],
  };
}

function makeJournal(
  entries: StoredEntry[],
  options: {
    store?: LocalStore;
    checkpointThrough?: number;
    append?: (entry: StoredEntry) => Promise<void>;
  } = {},
) {
  const store = options.store ?? createMemoryStore("user-1");
  const loaded: LoadedDocument = {
    meta: freshMeta(DOC, null),
    checkpoint:
      options.checkpointThrough === undefined
        ? null
        : {
            state: EMPTY,
            throughLocalSeq: options.checkpointThrough,
          },
    syncedBase: null,
    entries,
  };
  return createJournal({
    docId: DOC,
    store,
    loaded,
    create: null,
    stored() {},
    changed() {},
    sendable() {},
    lostLead() {},
    checkpoint: () => ({ state: EMPTY, synced: false }),
    append: options.append ?? (() => Promise.resolve()),
  });
}

test("waiting lines increment without rereading earlier edits and stay exact through acknowledgements and recovery", async () => {
  const update = createDoc({ clientId: 7 }).encodeState();
  let reads = 0;
  const first: StoredUpdate = {
    kind: "update",
    localSeq: 1,
    update,
    own: true,
    acked: false,
    applied: true,
    get elements() {
      reads += 1;
      return ["a", "b"];
    },
  };
  const store = createMemoryStore("user-1");
  await store.create(freshMeta(DOC, null));
  const journal = makeJournal([first, settingEntry(2), serverUpdate(3, true)], {
    store,
  });
  expect(journal.waiting()).toBe(3);
  reads = 0;
  for (let i = 0; i < 32; i++) {
    await journal.appendOwn({ update, elements: ["b", "c", "c"] });
    expect(journal.waiting()).toBe(4);
  }
  expect(reads).toBe(0);
  journal.acknowledge(1, 1, null);
  expect(journal.waiting()).toBe(3);
  expect(journal.refuse(2)).toEqual(settingEntry(2));
  expect(journal.waiting()).toBe(2);
  journal.acknowledge(34, 2, null);
  expect(journal.waiting()).toBe(2);
  journal.acknowledge(35, 3, null);
  expect(journal.waiting()).toBe(0);
  await journal.appendOwn({ update, elements: ["d"] });
  journal.appendSetting("script.paper", '"a4"');
  expect(journal.waiting()).toBe(2);
  journal.reset(update, freshMeta(DOC, null), []);
  expect(journal.waiting()).toBe(1);
  await journal.written();
});

test("a checkpoint need not read through prior offline edits to find a held server update", async () => {
  const checkpoints: number[] = [];
  const store = createMemoryStore("user-1");
  store.checkpoint = async (_docId, _state, through) => {
    checkpoints.push(through);
  };
  let reads = 0;
  const first = {
    ...serverUpdate(1, true),
    own: true,
    acked: false,
    get applied() {
      reads += 1;
      return true;
    },
  };
  const journal = makeJournal(
    [first, serverUpdate(2, false), serverUpdate(3, false)],
    { store },
  );
  const checkpoint = () => {
    reads = 0;
    for (let i = 0; i < LOCAL_CHECKPOINT_EVERY; i++)
      journal.appendSetting("script.paper", '"a4"');
    expect(reads).toBe(0);
  };
  checkpoint();
  expect(journal.applied(2)).toBe(true);
  checkpoint();
  expect(journal.applied(3)).toBe(true);
  checkpoint();
  journal.appendServer(EMPTY, false);
  for (let i = 1; i < LOCAL_CHECKPOINT_EVERY; i++)
    journal.appendServer(EMPTY, true);
  expect(checkpoints).toEqual([1, 2, 1503, 1503]);
  await journal.written();

  // A stored own update with no applied mark cannot be covered by applying
  // later server updates. Leave the checkpoint before that row.
  const held = makeJournal(
    [
      { ...serverUpdate(1, false), own: true, acked: false },
      serverUpdate(2, false),
    ],
    { store },
  );
  expect(held.applied(2)).toBe(true);
  for (let i = 0; i < LOCAL_CHECKPOINT_EVERY; i++)
    held.appendServer(EMPTY, true);
  expect(checkpoints.at(-1)).toBe(0);
  await held.written();
});

test("journal constructor scales past spread argument limits for loaded entries", () => {
  const entries: StoredEntry[] = [];
  for (let seq = 1; seq <= LARGE; seq++) entries.push(serverUpdate(seq, true));

  const below = makeJournal(entries, { checkpointThrough: 50 });
  expect(below.appendServer(EMPTY, true)).toBe(LARGE + 1);

  const above = makeJournal(entries, { checkpointThrough: LARGE + 500 });
  expect(above.appendServer(EMPTY, true)).toBe(LARGE + 501);
});

test("journal healSeq scales past spread argument limits for waiting settings", () => {
  const entries: StoredEntry[] = [];
  for (let seq = 10; seq < 10 + LARGE; seq++)
    entries.push(settingEntry(seq, false));

  const journal = makeJournal(entries);
  expect(journal.healSeq()).toBe(9);
});

test("journal healSeq and outbox scale past spread argument limits for unsettled writes and preserve Infinity when empty", () => {
  const ready = makeJournal([settingEntry(1, false), settingEntry(2, false)]);
  expect(ready.outbox(0)).toEqual([
    { kind: "set", clientSeq: 1, key: "script.paper", value: '"a4"' },
    { kind: "set", clientSeq: 2, key: "script.paper", value: '"a4"' },
  ]);
  expect(ready.healSeq()).toBe(0);

  const never = new Promise<void>(() => {});
  const quietStore = createMemoryStore("user-1");
  quietStore.checkpoint = () => Promise.resolve();
  const large = makeJournal([settingEntry(1, false), settingEntry(2, false)], {
    store: quietStore,
    append: () => never,
  });
  for (let i = 0; i < LARGE; i++) large.appendSetting("script.paper", '"a4"');
  expect(large.unsavedWrites()).toBe(LARGE);
  expect(large.healSeq()).toBe(0);
  expect(large.outbox(0).map((item) => item.clientSeq)).toEqual([1, 2]);
}, 30_000);

test("journal checkpoint calculation scales past spread argument limits for unapplied server updates", () => {
  const entries: StoredEntry[] = [];
  for (let seq = 20; seq < 20 + LARGE; seq++)
    entries.push(serverUpdate(seq, false));
  const checkpoints: number[] = [];
  const store = createMemoryStore("user-1");
  store.checkpoint = async (_docId, _state, throughLocalSeq) => {
    checkpoints.push(throughLocalSeq);
  };
  const journal = makeJournal(entries, { store });
  for (let i = 0; i < LOCAL_CHECKPOINT_EVERY; i++)
    journal.appendServer(EMPTY, true);
  expect(checkpoints).toEqual([19]);
});
