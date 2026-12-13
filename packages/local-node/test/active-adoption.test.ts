import { expect, test } from "bun:test";
import { blockText, blockView } from "@manent/schema";
import { commentsDocId } from "@manent/sync-protocol";
import {
  DOC,
  DOC2,
  HOME,
  PROJECT,
  nodeWorld,
  typeInto,
  world,
} from "./relay-world.ts";

const project = { kind: "project", id: PROJECT } as const;

/** A local draft whose ID also names an empty script on the server. */
async function beforeSync() {
  const w = nodeWorld();
  const token = await w.chooses("you");
  const local = await w.open("you", DOC, true);
  w.windowTypes("you", DOC, "Dawn");
  await w.settle();
  const auth = await w.cloud.api.signIn("you");
  if (!auth.ok) throw new Error("the cloud did not sign in");
  const response = await w.cloud.api.forward(
    auth.token,
    new Request("http://127.0.0.1/api/docs", {
      method: "POST",
      body: JSON.stringify({ docId: DOC, kind: "script", home: HOME }),
    }),
  );
  expect(response.status).toBe(200);
  w.cloudStorage.directory.setRole(DOC, "sam", "view", []);
  const view = await w.browserView("sam", DOC);
  const shown = () =>
    view.blocks.get().map((block) => blockText(blockView(block)));
  expect([view.status.get().live, shown()]).toEqual([true, []]);
  const addComments = async () => {
    const comments = commentsDocId(DOC);
    const made = await w.request("POST", "/api/docs", {
      token,
      body: { docId: comments, kind: "comments", home: HOME, scriptDocId: DOC },
    });
    expect(made.status).toBe(200);
    return comments;
  };
  const transfer = async () => {
    const result = await w.request("POST", "/api/local/sign-in-to-sync", {
      token,
    });
    expect(result.status).toBe(200);
    await w.settle();
  };
  return {
    w,
    local,
    token,
    addComments,
    shown,
    transfer,
    file: w.cloudStorage.open(project),
  };
}

test("an existing reader sees the first hand-off before further edits, and keeps following after a reorganisation", async () => {
  const { w, shown, transfer, file } = await beforeSync();
  await transfer();
  expect([w.cloudText(DOC), shown()]).toEqual([["Dawn"], ["Dawn"]]);
  w.windowTypes("you", DOC, " approaches");
  await w.settle();
  expect(shown()).toEqual(["Dawn approaches"]);
  w.cloud.service.requestRebuild(DOC);
  await w.settle();
  expect(file.log.get(DOC)?.generation).toBe(2);
  expect(shown()).toEqual(["Dawn approaches"]);
  w.windowTypes("you", DOC, " slowly");
  await w.settle();
  expect(shown()).toEqual(["Dawn approaches slowly"]);
  expect(w.cloudText(DOC)).toEqual(shown());
  expect(w.nodeText(DOC)).toEqual(shown());
});

test("an empty editor follows a hand-off once and both sides can continue writing", async () => {
  const { w, shown, transfer, file } = await beforeSync();
  const editor = await w.browserHandle("you", DOC);
  await transfer();
  expect(file.log.tail(DOC, 1, 0).rows.map((r) => r.origin)).toEqual([
    "import",
  ]);
  expect(editor.status.get()).toMatchObject({ saved: true, synced: true });
  typeInto(editor.doc(), " approaches");
  await w.settle();
  w.windowTypes("you", DOC, " slowly");
  await w.settle();
  expect(shown()).toEqual(["Dawn approaches slowly"]);
  expect(w.nodeText(DOC)).toEqual(shown());
  expect(w.cloudText(DOC)).toEqual(shown());
});

test("comments stay local when a queued cloud edit wins the hand-off", async () => {
  const { w, transfer, file, local, addComments } = await beforeSync();
  const comments = await addComments();
  const editor = await w.browserHandle("you", DOC);
  w.cloud.deferred.held = true;
  typeInto(editor.doc(), "Night");
  await w.settle();
  await transfer();
  expect(w.records.docState(DOC)?.state).toBe("handing_off");
  expect(w.records.handoff(DOC)?.refused).toBeNull();
  expect(file.log.get(DOC)?.headSeq).toBe(0);
  expect(file.adoptions.get(DOC)).toBeNull();
  w.windowTypes("you", DOC, " later");
  await w.settle();
  expect(w.nodeText(DOC)).toEqual(["Dawn later"]);
  expect(local.status.get()).toMatchObject({ saved: true, synced: false });
  w.cloud.deferred.held = false;
  await w.settle();
  w.clock.advance(60_000);
  await w.settle();
  expect(w.cloudText(DOC)).toEqual(["Night"]);
  expect(w.nodeText(DOC)).toEqual(["Dawn later"]);
  expect(w.cloudHas(comments)).toBe(false);
  await w.restartNode();
  expect(w.cloudHas(comments)).toBe(false);
  expect(w.adoptions.some((item) => item.docId === comments)).toBe(false);
  expect(local.upstream.get()?.handoffRefused).toBe("exists_elsewhere");
});

for (const owner of ["you", "sam"])
  test(
    "a reserved writer ID belonging to " +
      owner +
      " cannot absorb independent edits",
    async () => {
      const { w, transfer, file, local, addComments } = await beforeSync();
      const comments = await addComments();
      await w.open("you", DOC2, true);
      w.windowTypes("you", DOC2, "Elsewhere");
      await w.settle();
      const id = local.doc().clientId;
      file.log.registerClients(DOC, owner, [id]);
      await transfer();
      expect(file.log.ledger(DOC).get(id)).toEqual({
        userId: owner,
        ackedClock: 0,
      });
      expect(file.adoptions.get(DOC)).toBeNull();
      expect(local.upstream.get()?.handoffRefused).toBe("exists_elsewhere");
      expect(local.status.get()).toMatchObject({ saved: true, synced: false });
      expect(w.cloudText(DOC2)).toEqual(["Elsewhere"]);
      w.windowTypes("you", DOC, " later");
      await w.settle();
      await w.restartNode();
      expect(w.nodeText(DOC)).toEqual(["Dawn later"]);
      expect(w.cloudText(DOC)).toEqual([]);
      expect(w.cloudHas(comments)).toBe(false);
      expect(w.records.handoff(DOC)?.refused).toBe("exists_elsewhere");
      expect(local.upstream.get()?.handoffRefused).toBe("exists_elsewhere");
    },
  );

test("an interrupted hand-off preserves the original key, later writing and the order of its comments", async () => {
  const { w, addComments, shown, transfer, file } = await beforeSync();
  const comments = await addComments();
  w.cloud.deferred.held = true;
  const pending = w.cloud.service.authorityWrite(DOC, {
    userId: "you",
    origin: "system",
    edit: () => ({ ok: true }),
    inTransaction(target) {
      target.versions.add({
        id: "kept",
        docId: DOC,
        generation: 1,
        seq: 0,
        createdAt: 1_000,
        kind: "named",
        name: "Before",
        createdByUserId: "you",
        deviceId: null,
      });
    },
  });
  await transfer();
  const handoff = w.records.handoff(DOC);
  expect(handoff?.refused).toBeNull();
  expect(w.cloudHas(comments)).toBe(false);
  w.windowTypes("you", DOC, " later");
  await w.settle();
  await w.restartNode();
  expect(w.records.handoff(DOC)).toEqual(handoff);
  expect(w.nodeText(DOC)).toEqual(["Dawn later"]);
  expect(w.cloudHas(comments)).toBe(false);
  w.cloud.deferred.held = false;
  await w.settle();
  expect(await pending).toEqual({ ok: true, generation: 1, seq: null });
  w.clock.advance(60_000);
  await w.settle();
  expect(file.adoptions.get(DOC)?.key).toBe(handoff?.key);
  expect(w.records.handoff(DOC)).toBeNull();
  expect(w.records.docState(comments)?.state).toBe("synced");
  expect(file.history.get("kept")?.docId).toBe(DOC);
  expect(w.cloudText(DOC)).toEqual(["Dawn later"]);
  expect(shown()).toEqual(["Dawn later"]);
});

test("a second script transfers while a first cloud edit awaits its commit", async () => {
  const { w, transfer, file } = await beforeSync();
  await w.open("you", DOC2, true);
  w.windowTypes("you", DOC2, "Elsewhere");
  await w.settle();
  const editor = await w.browserHandle("you", DOC);
  w.cloud.deferred.held = true;
  typeInto(editor.doc(), "Night");
  await w.settle();
  await transfer();
  // The second script's subscription flushes the queued edit in the first.
  expect(w.adoptions.slice(0, 2).map((item) => item.docId)).toEqual([
    DOC,
    DOC2,
  ]);
  expect(w.cloudText(DOC2)).toEqual(["Elsewhere"]);
  expect(file.adoptions.get(DOC)).toBeNull();
  expect(w.nodeText(DOC)).toEqual(["Dawn"]);
  expect(w.cloudText(DOC)).toEqual(["Night"]);
});

test("a colliding version cannot overwrite cloud history or block another draft", async () => {
  const { w, token, transfer, file, addComments } = await beforeSync();
  const comments = await addComments();
  const saved = await w.drive(
    w.request("POST", "/api/versions/name", {
      token,
      body: {
        docId: DOC,
        key: "0".repeat(32),
        name: "Local",
        fromVersionId: null,
      },
    }),
  );
  expect(saved.status).toBe(200);
  const localVersion = w.nodeStorage
    .open(project)
    .versions.list(DOC)
    .find((v) => v.name === "Local")!;
  file.versions.add({
    ...localVersion,
    docId: DOC,
    generation: 1,
    seq: 0,
    name: "Cloud",
  });
  await w.open("you", DOC2, true);
  w.windowTypes("you", DOC2, "Elsewhere");
  await w.settle();
  await transfer();
  expect(file.history.get(localVersion.id)?.name).toBe("Cloud");
  expect(file.adoptions.get(DOC)).toBeNull();
  expect(w.nodeStorage.open(project).history.get(localVersion.id)?.name).toBe(
    "Local",
  );
  expect(w.records.handoff(DOC)?.refused).toBeNull();
  expect(w.nodeText(DOC)).toEqual(["Dawn"]);
  expect(w.cloudHas(comments)).toBe(false);
  expect(w.cloudText(DOC2)).toEqual(["Elsewhere"]);
});

test("comments ordered before their local script cannot reach a different cloud draft", async () => {
  const w = world({ madeOnDevice: true });
  const script = "ffffffff-ffff-7fff-8fff-ffffffffffff";
  const child = commentsDocId(script);
  const access = w.life.service.access;
  expect(
    access.create("you", { docId: script, kind: "script", home: HOME }).ok,
  ).toBe(true);
  expect(
    access.create("you", {
      docId: child,
      kind: "comments",
      home: HOME,
      scriptDocId: script,
    }).ok,
  ).toBe(true);
  const { log } = w.nodeStorage.open(project);
  expect(child < script).toBe(true);
  expect(log.get(child)?.createdAt).toBe(log.get(script)?.createdAt);
  await w.windowWritesLine("you", script, "Dawn");
  await w.settle();
  w.cloudMakes(script, "you", []);
  await w.cloudTypes("you", script, "Night");
  await w.settle();
  await w.signInToSync("you");
  await w.settle();
  expect(w.records.handoff(script)?.refused).toBe("exists_elsewhere");
  expect(w.cloudHas(child)).toBe(false);
  expect(w.nodeText(script)).toEqual(["Dawn"]);
  expect(w.cloudText(script)).toEqual(["Night"]);
});

test("a device can still hand off comments for a script already mirrored from the cloud", async () => {
  const w = world({ madeOnDevice: true });
  w.cloudMakes(DOC, "you", []);
  await w.open("you", DOC);
  const child = commentsDocId(DOC);
  expect(
    w.life.service.access.create("you", {
      docId: child,
      kind: "comments",
      home: HOME,
      scriptDocId: DOC,
    }).ok,
  ).toBe(true);
  w.handOver("you");
  await w.settle();
  expect(w.records.docState(child)?.state).toBe("synced");
  expect(w.cloudAdoptions(child)).toBe(1);
});
