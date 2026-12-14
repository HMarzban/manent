import { expect, test } from "bun:test";
import { createDoc, scriptSettings } from "@manent/crdt";
import type { Handoff } from "../src/index.ts";
import { nodeDocOf } from "../src/relay/follow.ts";
import { snapshotForHandoff } from "../src/node/core-helpers.ts";
import { DOC, HOME, nodeWorld, typeInto } from "./relay-world.ts";

const PAPER = "script.paper";
const KEY = "0193b1f4-2c1e-7a00-8000-00000000000a";
const FIRST = "The curtain rises.";
async function desk() {
  const w = nodeWorld();
  w.records.setSeedId("seed-1");
  const token = await w.chooses("you");
  const window = await w.open("you", DOC, true);
  w.windowTypes("you", DOC, FIRST);
  await w.settle();
  const sync = async () => {
    expect(
      (await w.request("POST", "/api/local/sign-in-to-sync", { token })).status,
    ).toBe(200);
    await w.settle();
  };
  const current = () => {
    const copy = nodeDocOf(w.nodeStorage, DOC)!;
    try {
      return scriptSettings(copy).entries()[PAPER] ?? null;
    } finally {
      copy.destroy();
    }
  };
  const keepOld = () => {
    const { state, kind, home, workspaceId } = snapshotForHandoff(
      w.nodeStorage,
      w.records,
      DOC,
    );
    const old: Handoff = {
      docId: DOC,
      key: KEY,
      kind,
      home,
      workspaceId,
      snapshot: state,
      startedAt: w.clock.clock.now(),
      refused: null,
    };
    w.records.startHandoff(old);
    expect(w.records.docState(DOC)).toBeNull();
    return old;
  };
  const close = async () => {
    await w.drive(w.core.close());
    await w.cloud.service.shutdown();
  };
  return { w, sync, current, keepOld, close, window, token };
}
test("a first transfer waits for a setting that has not reached the log", async () => {
  const { w, sync, current, close, window } = await desk();
  try {
    w.deferred.held = true;
    w.windowSets("you", DOC, PAPER, "letter");
    await w.settle();
    expect(w.core.server.sync!.pendingForHandoff(DOC)).toBe(true);
    expect(current()).toBeNull();
    await sync();
    expect(w.records.handoff(DOC)).toBeNull();
    expect(w.cloudHas(DOC)).toBe(false);
    w.deferred.held = false;
    await w.settle();
    w.clock.advance(60_000);
    await w.settle();
    expect([current(), w.cloudSettings(DOC)[PAPER]]).toEqual([
      "letter",
      "letter",
    ]);
    expect(window.status.get()).toMatchObject({
      saved: true,
      synced: true,
      waiting: 0,
    });
    expect(w.cloud.refusals).toEqual([]);
  } finally {
    w.deferred.held = false;
    await close();
  }
});

test("an interrupted older desktop keeps an acknowledged setting and text through first sync", async () => {
  const { w, sync, current, keepOld, close, window } = await desk();
  try {
    const old = keepOld();
    w.cloud.api.down(true);
    w.cloudNet.partition(true);
    await w.restartNode();
    w.windowSets("you", DOC, PAPER, "letter");
    w.windowTypes("you", DOC, " Music starts.");
    await w.settle();
    expect(window.status.get()).toMatchObject({
      saved: true,
      synced: false,
      waiting: 0,
    });
    expect([window.settings.get()[PAPER], current()]).toEqual([
      "letter",
      "letter",
    ]);
    expect(w.records.handoff(DOC)).toEqual(old);
    w.cloud.api.down(false);
    w.cloudNet.partition(false);
    await sync();
    const reader = await w.browserHandle("you", DOC);
    await w.settle();
    await w.restartNode();
    expect([
      window.settings.get()[PAPER],
      current(),
      w.cloudSettings(DOC)[PAPER],
      reader.settings.get()[PAPER],
    ]).toEqual(["letter", "letter", "letter", "letter"]);
    expect(w.cloudText(DOC)).toEqual([FIRST + " Music starts."]);
    expect(w.nodeText(DOC)).toEqual(w.cloudText(DOC));
    expect(window.status.get()).toMatchObject({
      saved: true,
      synced: true,
      waiting: 0,
    });
    expect(w.cloud.refusals).toEqual([]);
    expect(w.adoptions.filter((a) => a.docId === DOC)).toHaveLength(1);
    const place = w.cloudStorage.directory.placeOf(DOC)!;
    const adopted = w.cloudStorage.open(place.home).adoptions.get(DOC)!;
    expect(adopted.key).not.toBe(old.key);
  } finally {
    await close();
  }
});

test("an older transfer without a marker cannot bind changed bytes to an accepted cloud key", async () => {
  const { w, sync, current, keepOld, close, window } = await desk();
  try {
    const old = keepOld();
    const auth = await w.cloud.api.signIn("you");
    if (!auth.ok) throw new Error("no test session");
    const { docId, key, home, kind, workspaceId, snapshot } = old;
    expect(
      await w.cloud.api.adopt(auth.token, {
        docId,
        key,
        home,
        kind,
        workspaceId,
        state: snapshot.toBase64(),
        versions: [],
        production: null,
      }),
    ).toMatchObject({ ok: true, body: { created: true } });
    const browser = await w.browserHandle("you", DOC);
    await w.settle();
    typeInto(browser.doc(), " A different cue.");
    await w.settle();
    expect(w.cloudText(DOC)).toEqual([FIRST + " A different cue."]);
    w.windowSets("you", DOC, PAPER, "letter");
    await w.settle();
    await sync();
    expect(current()).toBe("letter");
    expect(w.nodeText(DOC)).toEqual([FIRST]);
    expect(w.records.handoff(DOC)?.refused).toBe("exists_elsewhere");
    expect(window.status.get().synced).toBe(false);
    expect(w.cloudText(DOC)).toEqual([FIRST + " A different cue."]);
    expect(w.cloudSettings(DOC)[PAPER]).toBeUndefined();
  } finally {
    await close();
  }
});

test("a missing studio identity with an unpaired transfer stays offline", async () => {
  const { w, token, keepOld, close } = await desk();
  try {
    const old = keepOld();
    w.records.setSeedId(null);
    w.cloud.seedId = "other-studio";
    await w.restartNode();
    const answer = await w.request("POST", "/api/local/sign-in-to-sync", {
      token,
    });
    expect([answer.status, await answer.json()]).toEqual([
      503,
      { error: "unreachable" },
    ]);
    await w.settle();
    expect(w.adoptions).toEqual([]);
    expect(w.cloudHas(DOC)).toBe(false);
    expect(w.records.handoff(DOC)).toEqual(old);
    expect(w.nodeText(DOC)).toEqual([FIRST]);
  } finally {
    await close();
  }
});

test("a transfer snapshot that is absent from the current script stays on this device", async () => {
  const { w, sync, close } = await desk();
  try {
    const other = createDoc({ clientId: 911 });
    typeInto(other, "An earlier scene.");
    const snapshot = other.encodeState();
    other.destroy();
    const kept: Handoff = {
      docId: DOC,
      key: KEY,
      home: HOME,
      kind: "script",
      workspaceId: null,
      snapshot,
      startedAt: w.clock.clock.now(),
      refused: null,
    };
    w.records.startHandoff(kept);
    await sync();
    expect(w.cloudHas(DOC)).toBe(false);
    expect(w.records.handoff(DOC)).toEqual(kept);
    expect(w.nodeText(DOC)).toEqual([FIRST]);
  } finally {
    await close();
  }
});

test("the same writer and clock with different words do not establish a prior transfer", async () => {
  const { w, sync, close, window } = await desk();
  try {
    const other = createDoc({ clientId: window.doc().clientId });
    typeInto(other, "The curtain falls.");
    expect(other.encodeStateVector()).toEqual(window.doc().encodeStateVector());
    const old: Handoff = {
      docId: DOC,
      key: KEY,
      home: HOME,
      kind: "script",
      workspaceId: null,
      snapshot: other.encodeState(),
      startedAt: w.clock.clock.now(),
      refused: null,
    };
    other.destroy();
    w.records.startHandoff(old);
    await sync();
    expect(w.cloudHas(DOC)).toBe(false);
    expect(w.records.handoff(DOC)).toEqual(old);
    expect(w.nodeText(DOC)).toEqual([FIRST]);
  } finally {
    await close();
  }
});
