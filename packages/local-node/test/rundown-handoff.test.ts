import { expect, test } from "bun:test";
import { initRundown, insertRows, readRundown, scriptBody } from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import { SHOW_COLUMNS } from "@manent/schema";
import type { Storage } from "@manent/storage";
import { nodeDocOf } from "../src/relay/follow.ts";
import {
  DOC as RUNDOWN,
  DOC2 as STORY,
  HOME,
  nodeWorld,
} from "./relay-world.ts";

const BLOCK = "blk-dial-0000001";
function row(storage: Storage) {
  const doc = nodeDocOf(storage, RUNDOWN);
  if (!doc) throw new Error("no rundown");
  try {
    return readRundown(doc).rows[0]!;
  } finally {
    doc.destroy();
  }
}

async function localShow(rundownFirst = false) {
  const w = nodeWorld();
  const token = await w.chooses("you");
  const service = w.core.server.sync!;
  async function write(docId: string, apply: (doc: CrdtDoc) => void) {
    const result = await w.drive(
      service.authorityWrite(docId, {
        userId: "you",
        origin: "system",
        edit(doc) {
          apply(doc);
          return { ok: true };
        },
        inTransaction() {},
      }),
    );
    expect(result.ok).toBe(true);
  }
  for (const [docId, kind] of [
    [RUNDOWN, "rundown"],
    [STORY, "script"],
  ] as const) {
    expect(service.access.create("you", { docId, kind, home: HOME }).ok).toBe(
      true,
    );
    if (rundownFirst) w.clock.advance(1);
  }
  await write(STORY, (doc) =>
    scriptBody(doc).write((writer) =>
      writer.insertBlocks(null, [
        {
          type: "block",
          attrs: { id: BLOCK, type: "dialogue" },
          content: [{ type: "text", text: "A wave breaks." }],
        },
      ]),
    ),
  );
  await write(RUNDOWN, (doc) => {
    initRundown(
      doc,
      {
        airDate: "2026-11-24",
        airAt: w.clock.clock.now() + 95_000,
        windowLeadMs: 65_000,
        targetMs: 60_000,
      },
      SHOW_COLUMNS,
    );
    insertRows(
      doc,
      [{ id: "row-main-0000001", kind: "script", docId: STORY, blockId: null }],
      null,
    );
  });
  await w.settle();
  expect(row(w.nodeStorage)).toMatchObject({
    durationMs: 1000,
    prompter: { state: "on" },
  });
  expect(w.cloudHas(RUNDOWN)).toBe(false);
  return { w, token, write };
}

for (const first of [false, true])
  for (const delay of [499, 500])
    test(
      (first ? "rundown first, " : "story first, ") +
        "first sync keeps a timing due at 500 ms when signing in at " +
        delay +
        " ms",
      async () => {
        const { w, token, write } = await localShow(first);
        try {
          w.clock.advance(30_000);
          await write(STORY, (doc) =>
            scriptBody(doc).write((writer) =>
              writer.insertText(BLOCK, 0, "Entering now. "),
            ),
          );
          w.clock.advance(delay);
          expect(row(w.nodeStorage).durationMs).toBe(1000);
          const answer = await w.request("POST", "/api/local/sign-in-to-sync", {
            token,
          });
          expect(answer.status).toBe(200);
          await w.settle();
          expect(row(w.cloudStorage).prompter?.state).toBe("changed");
          expect(row(w.nodeStorage).durationMs).toBe(2000);
          expect(row(w.cloudStorage).durationMs).toBe(2000);
          expect(w.adoptions.filter((a) => a.docId === RUNDOWN)).toHaveLength(
            1,
          );
          expect(w.records.docState(RUNDOWN)?.state).toBe("synced");
          expect(w.cloud.refusals).toEqual([]);
        } finally {
          await w.drive(w.core.close());
        }
      },
    );

test("a first sync captures the result of a pending automatic prompter send", async () => {
  const { w, token, write } = await localShow();
  try {
    const original = row(w.nodeStorage).prompter!.sentAt;
    await write(STORY, (doc) =>
      scriptBody(doc).write((writer) =>
        writer.insertText(BLOCK, 0, "Entering now. "),
      ),
    );
    w.clock.advance(500);
    w.deferred.run();
    expect(row(w.nodeStorage)).toMatchObject({
      durationMs: 2000,
      prompter: { state: "changed" },
    });
    w.clock.advance(1499);
    expect(
      (await w.request("POST", "/api/local/sign-in-to-sync", { token })).status,
    ).toBe(200);
    await w.settle();
    const saved = row(w.nodeStorage).prompter!;
    expect(saved.state).toBe("on");
    expect(saved.sentAt).toBeGreaterThan(original);
    expect(row(w.cloudStorage).prompter).toEqual(saved);
    expect(w.adoptions.filter((a) => a.docId === RUNDOWN)).toHaveLength(1);
    expect(w.cloud.refusals).toEqual([]);
  } finally {
    await w.drive(w.core.close());
  }
});

test("a delayed automatic write cannot change a rundown that now belongs to the cloud", async () => {
  const { w, token } = await localShow();
  try {
    const before = row(w.nodeStorage);
    expect(
      (await w.request("POST", "/api/local/sign-in-to-sync", { token })).status,
    ).toBe(200);
    await w.settle();
    expect(w.records.docState(RUNDOWN)?.state).toBe("synced");
    let called = false;
    const answer = await w.drive(
      w.core.server.sync!.authorityWrite(RUNDOWN, {
        userId: "_system",
        origin: "system",
        edit() {
          called = true;
          return { ok: true };
        },
        inTransaction() {},
      }),
    );
    expect({ called, answer }).toEqual({
      called: false,
      answer: { ok: false, code: "refused", reason: "not_authority" },
    });
    expect(row(w.nodeStorage)).toEqual(before);
    expect(row(w.cloudStorage)).toEqual(before);
  } finally {
    await w.drive(w.core.close());
  }
});
