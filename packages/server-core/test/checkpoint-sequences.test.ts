import { expect, test } from "bun:test";
import { ORIGIN_LOAD, loadDoc, measureDoc, scriptBody } from "@manent/crdt";
import { createMemoryStorage } from "@manent/storage/testing";
import { runCheckpointJob, serveCheckpointJobs } from "../src/index.ts";
import { BLOCK, DOC, HOME, appendAll, createTypist, seedLog } from "./seed.ts";

function fixture(worker: boolean) {
  const storage = createMemoryStorage({ now: () => 100 });
  const file = storage.open(HOME);
  const owner = seedLog(storage, 1);
  const job = { home: HOME, docId: DOC };
  const replies: unknown[] = [];
  let dispatch!: (message: unknown) => void;
  if (worker)
    serveCheckpointJobs(storage, {
      onMessage: (handler) => {
        dispatch = handler;
      },
      post: (message) => replies.push(message),
    });
  let id = 0;
  function checkpoint() {
    if (worker) {
      dispatch({ t: "job", id: ++id, job });
      expect(replies.pop()).toEqual({ t: "done", id });
    } else runCheckpointJob(storage, job);
  }
  function close() {
    owner.doc.destroy();
    if (worker) {
      dispatch({ t: "stop" });
      expect(replies).toEqual([{ t: "stopped" }]);
    } else storage.close();
  }
  return { storage, file, owner, checkpoint, close };
}

for (const mode of ["inline", "worker"] as const) {
  test(`${mode} never publishes a checkpoint over a quarantined independent edit`, () => {
    const { storage, file, owner, checkpoint, close } = fixture(
      mode === "worker",
    );
    const other = createTypist(202);
    other.doc.applyUpdate(owner.doc.encodeState(), ORIGIN_LOAD);
    const lost = owner.type(BLOCK, "First.");
    const kept = other.type(BLOCK, "Second.");
    appendAll(storage, [lost, kept]);
    other.doc.destroy();
    storage.corruptRow(DOC, 2);
    expect(file.log.tail(DOC, 1, 0).corrupt).toEqual([2]);
    const healing = file.log.healing(DOC);
    checkpoint();
    expect(file.checkpoints.newest(DOC, 1)).toBeNull();
    expect(file.measures.get(DOC, 1)).toBeNull();
    expect(file.log.healing(DOC)).toEqual(healing);
    expect(file.log.tail(DOC, 1, 0).rows.map((row) => row.seq)).toEqual([1, 3]);
    close();
  });

  test(`${mode} preserves its last checkpoint across a gap and starts afresh in a new generation`, () => {
    const { storage, file, owner, checkpoint, close } = fixture(
      mode === "worker",
    );
    checkpoint();
    const prior = file.checkpoints.newest(DOC, 1);
    const measured = file.measures.get(DOC, 1);
    const lost = owner.type(BLOCK, "Rain");
    appendAll(storage, [lost, owner.type(BLOCK, " falls.")]);
    storage.corruptRow(DOC, 2);
    expect(file.log.tail(DOC, 1, 1).corrupt).toEqual([2]);
    checkpoint();
    expect(file.checkpoints.newest(DOC, 1)).toEqual(prior);
    expect(file.measures.get(DOC, 1)).toEqual(measured);
    const repaired = file.log.append({
      docId: DOC,
      generation: 1,
      update: lost,
      userId: "sam",
      origin: "heal",
      clocks: [],
    });
    const recovered = loadDoc(prior!.state);
    for (const row of file.log.tail(DOC, 1, 1).rows)
      recovered.applyUpdate(row.update, ORIGIN_LOAD);
    expect(scriptBody(recovered).materialize()).toEqual(
      scriptBody(owner.doc).materialize(),
    );
    const state = recovered.encodeState();
    recovered.destroy();
    file.generations.freeze({
      docId: DOC,
      finalSeq: repaired,
      finalState: state,
      frozenAt: 100,
      purgeAfter: 200,
      reason: "restore",
      initialUpdate: state,
      rebuiltByClientId: 101,
      userId: "sam",
    });
    checkpoint();
    expect(file.checkpoints.newest(DOC, 2)).toEqual({ seq: 1, state });
    expect(file.measures.get(DOC, 2)).toEqual({
      seq: 1,
      ...measureDoc(owner.doc),
    });
    close();
  });

  test(`${mode} still extends a verified checkpoint that already covers a lost row`, () => {
    const { storage, file, owner, checkpoint, close } = fixture(
      mode === "worker",
    );
    appendAll(storage, [owner.type(BLOCK, "Rain")]);
    checkpoint();
    storage.corruptRow(DOC, 2);
    expect(file.log.tail(DOC, 1, 0).corrupt).toEqual([2]);
    appendAll(storage, [owner.type(BLOCK, " falls.")]);
    checkpoint();
    expect(file.checkpoints.newest(DOC, 1)).toEqual({
      seq: 3,
      state: owner.doc.encodeState(),
    });
    expect(file.measures.get(DOC, 1)).toEqual({
      seq: 3,
      ...measureDoc(owner.doc),
    });
    close();
  });

  test(`${mode} waits for all update dependencies before advancing a checkpoint`, () => {
    const { storage, file, checkpoint, close } = fixture(mode === "worker");
    checkpoint();
    const other = createTypist(202);
    const id = "b000000000000002";
    const dependency = other.insertBlock(id, null, "More");
    appendAll(storage, [other.type(id, ".")]);
    other.doc.destroy();
    checkpoint();
    expect(file.checkpoints.newest(DOC, 1)?.seq).toBe(1);
    expect(file.measures.get(DOC, 1)?.seq).toBe(1);
    appendAll(storage, [dependency]);
    checkpoint();
    const newest = file.checkpoints.newest(DOC, 1)!;
    expect(newest.seq).toBe(3);
    const doc = loadDoc(newest.state);
    expect(doc.hasPendingStructs()).toBe(false);
    expect(file.measures.get(DOC, 1)).toEqual({ seq: 3, ...measureDoc(doc) });
    doc.destroy();
    close();
  });
}
