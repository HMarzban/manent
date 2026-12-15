import { expect, test } from "bun:test";
import { loadDoc, scriptBody } from "@manent/crdt";
import { DOC2, createTypist } from "./seed.ts";
import { SAM_CLIENT, DANA_CLIENT, push, subscribe } from "./service-world.ts";
import {
  B1,
  B2,
  createRelayWorld,
  materialize,
  rebuiltFrom,
  roomDoc,
  withBlock,
  tail,
} from "./relay-world.ts";

const SECOND_DEVICE = 9876;
async function follow(
  writer: number,
  extra = false,
  again = " Snow settles.",
  repeated = false,
) {
  const w = createRelayWorld();
  const { service, clock, sam } = w;
  const desk = createTypist(SAM_CLIENT);
  service.receive(sam, subscribe(DOC2, "edit", [SAM_CLIENT, SECOND_DEVICE]));
  service.receive(
    sam,
    push(DOC2, 1, desk.insertBlock(B1, null, "Light fades.")),
  );
  service.receive(sam, push(DOC2, 2, desk.insertBlock(B2, B1, "The show")));
  if (repeated) {
    const copy = "b000000000000003";
    service.receive(sam, push(DOC2, 3, desk.insertBlock(copy, B2, "repeated")));
    service.receive(
      sam,
      push(DOC2, 4, desk.insertBlock(copy, copy, "repeated")),
    );
  }
  clock.runDeferred();
  sam.take();
  const original = desk.doc.encodeState();
  const first = desk.type(B1, " Rain falls.");
  const accepted = desk.type(B2, " starts");
  const before = materialize(desk.doc);
  const placed = extra ? withBlock(before, B2, "A new show starts") : before;
  const followed =
    writer === SECOND_DEVICE
      ? loadDoc(original, { clientId: writer })
      : rebuiltFrom(placed, writer);
  if (writer === SECOND_DEVICE)
    scriptBody(followed).write((edit) => {
      edit.insertText(B1, Number.MAX_SAFE_INTEGER, " Rain falls.");
      edit.insertText(B2, Number.MAX_SAFE_INTEGER, " starts");
    });
  service.pauseRelay(DOC2);
  service.follow(DOC2, followed.encodeState());
  const later = desk.type(B1, again);
  const prefix: Uint8Array[] = [];
  const stop = desk.doc.subscribe((u) => prefix.push(u));
  scriptBody(desk.doc).write((editor) =>
    editor.insertText(B1, 0, "Suddenly. "),
  );
  stop();
  const body = {
    docId: DOC2,
    generation: 1,
    lastServerSeq: repeated ? 4 : 2,
    key: "ab".repeat(16),
    updates: [first, accepted, later, ...prefix].map((u) => u.toBase64()),
  };
  const outcome = service.replay("sam", body);
  clock.runDeferred();
  const answer = await outcome;
  expect(answer.ok).toBe(true);
  expect(await service.replay("sam", body)).toEqual(answer);
  expect(tail(w, DOC2).map((r) => r.origin)).toEqual(["system", "replay"]);
  return { doc: materialize(roomDoc(w, DOC2)), before };
}

test("seed 90: a relay follows edits received before its full disk could commit them, then receives those edits with later typing", async () => {
  const { doc, before } = await follow(SAM_CLIENT);
  expect(doc).toEqual(
    withBlock(before, B1, "Suddenly. Light fades. Rain falls. Snow settles."),
  );
});
test("matching words written by a different client remain an independent edit", async () => {
  const { doc, before } = await follow(DANA_CLIENT);
  expect(doc).toEqual(
    withBlock(
      before,
      B1,
      "Suddenly. Light fades. Rain falls. Snow settles. Rain falls.",
    ),
  );
});
test("a partial match after a follow cannot establish that the whole request was seen", async () => {
  const { doc, before } = await follow(SAM_CLIENT, true);
  expect(doc).toEqual(
    withBlock(
      withBlock(before, B2, "A new show starts"),
      B1,
      "Suddenly. Light fades. Rain falls. Snow settles. Rain falls.",
    ),
  );
});

test("a second device of the same person can write identical words beside the first device's older text", async () => {
  const { doc, before } = await follow(SECOND_DEVICE);
  expect(doc).toEqual(
    withBlock(
      before,
      B1,
      "Suddenly. Light fades. Rain falls. Snow settles. Rain falls.",
    ),
  );
});
test("a deliberate repetition after the accepted edit remains in the script", async () => {
  const { doc, before } = await follow(SAM_CLIENT, false, " Rain falls.");
  expect(doc).toEqual(
    withBlock(before, B1, "Suddenly. Light fades. Rain falls. Rain falls."),
  );
});

test("repeated block IDs cannot prove which copy the writer edited", async () => {
  const { doc, before } = await follow(
    SAM_CLIENT,
    false,
    " Snow settles.",
    true,
  );
  expect(doc).toEqual(
    withBlock(
      before,
      B1,
      "Suddenly. Light fades. Rain falls. Snow settles. Rain falls.",
    ),
  );
});
