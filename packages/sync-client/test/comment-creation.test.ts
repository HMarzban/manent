import { expect, test } from "bun:test";
import { commentsDocId } from "@manent/sync-protocol";
import { readTabMessage, tabMessage } from "../src/tabs/messages.ts";
import { blankMeta, memoryTabs } from "../src/testing/index.ts";
import { DOC, setup } from "./scripted-server.ts";

const docId = commentsDocId(DOC);
const home = `project:${DOC}`;
const legacy = { kind: "comments", home, workspaceId: null };
const create = { ...legacy, scriptDocId: DOC };

test("an open passed to a leader keeps the comment thread's parent and rejects a malformed parent", () => {
  const open = tabMessage("b", { t: "open", docId, clientId: 9, create });
  expect(readTabMessage(open)).toEqual(open);
  expect(
    readTabMessage({ ...open, create: { ...create, scriptDocId: 1 } }),
  ).toBeNull();
  const old = tabMessage("b", {
    t: "open",
    docId,
    clientId: 9,
    create: legacy,
  });
  expect(readTabMessage(old)).toEqual(old);
});

for (const repair of [false, true])
  test(`a follower creating comments sends the script id through the leader, legacy entry ${repair}`, async () => {
    const w = await setup();
    const tabs = memoryTabs();
    if (repair) await w.store.create({ ...blankMeta(docId), create: legacy });
    const a = w.makeClient({ leader: tabs.port("a") });
    const b = w.makeClient({ leader: tabs.port("b") });
    const h = await b.open(docId, { create });
    await w.online();
    expect(w.server.created).toEqual([
      { userId: "dana", docId, kind: "comments", home, scriptDocId: DOC },
    ]);
    expect(h.status.get().synced).toBe(true);
    expect((await w.store.load(docId))?.meta.create).toEqual(create);
    await b.close();
    await a.close();
  });
