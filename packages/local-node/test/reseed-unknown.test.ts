import { expect, test } from "bun:test";
import { blankMeta } from "@manent/sync-client/testing";
import { DOC, PROJECT, nodeWorld } from "./relay-world.ts";

for (const response of ["missing", "null", "blank", "same"] as const)
  test(
    "known desk before first hand-off when demo identity is " + response,
    async () => {
      const w = nodeWorld();
      w.cloud.seedId = "known";
      w.records.setSeedId("known");
      const token = await w.chooses("you");
      const h = await w.open("you", DOC, true);
      w.windowTypes("you", DOC, "Protected text");
      await w.settle();
      if (response === "missing") w.cloud.api.down(true);
      if (response === "null") w.cloud.seedId = null;
      if (response === "blank") w.cloud.seedId = " ";
      const answer = await w.request("POST", "/api/local/sign-in-to-sync", {
        token,
      });
      await w.settle();
      expect({
        response,
        status: answer.status,
        remote: w.cloudHas(DOC),
        synced: h.status.get().synced,
      }).toEqual({
        response,
        status: response === "same" ? 200 : 503,
        remote: response === "same",
        synced: response === "same",
      });
      expect(w.nodeText(DOC)).toEqual(["Protected text"]);
      expect(w.records.sourceSeed()).toBe("known");
    },
  );

test("an upstream outbox still belongs to its desk when the directory has no homes", async () => {
  const w = nodeWorld();
  w.cloud.seedId = "known";
  w.records.setSeedId("known");
  const token = await w.chooses("you");
  const outbox = w.upstreamStores.store("you");
  await outbox.create(blankMeta(DOC));
  const setting = {
    kind: "set" as const,
    key: "script.paper",
    value: "a4",
    localSeq: 1,
    acked: false,
  };
  await outbox.append(DOC, setting);
  expect(w.nodeStorage.directory.homes()).toEqual([]);
  w.cloud.seedId = "new";
  const answer = await w.request("POST", "/api/local/sign-in-to-sync", {
    token,
  });
  await w.settle();
  expect(answer.status).toBe(503);
  expect((await outbox.load(DOC))?.entries).toEqual([setting]);
  expect(w.records.sourceSeed()).toBe("known");
  expect(w.records.person("you")?.cloudToken).toBeNull();
});

for (const payload of ["asset", "recovered"])
  test(
    "a mirrored script with only local " +
      payload +
      " still needs the previous desk",
    async () => {
      const w = nodeWorld();
      w.cloud.seedId = "known";
      w.records.setSeedId("known");
      await w.openSynced("sam", DOC);
      const file = w.nodeStorage.open({ kind: "project", id: PROJECT });
      const bytes = new Uint8Array([33, 39, 3]);
      const assetId = "a".repeat(64);
      if (payload === "asset") {
        expect(
          file.assets.put({
            assetId,
            mime: "image/png",
            bytes,
            width: 1,
            height: 1,
            createdByUserId: "sam",
            createdAt: 1000,
          }).status,
        ).toBe("stored");
      } else {
        w.records.addRecovered(DOC, "sam", [
          {
            id: "private",
            docId: DOC,
            blockId: null,
            nearBlockId: null,
            text: "Old line",
            cause: "merge",
            mine: null,
            theirs: null,
            otherClientIds: [],
            recoveredAt: 1000,
          },
        ]);
      }
      w.cloud.seedId = "new";
      await w.chooses("dana");
      expect(w.records.sourceSeed()).toBe("known");
      if (payload === "asset")
        expect(file.assets.get(assetId)?.bytes).toEqual(bytes);
      else
        expect(w.records.recovered(DOC).map((r) => r.text)).toEqual([
          "Old line",
        ]);
    },
  );
