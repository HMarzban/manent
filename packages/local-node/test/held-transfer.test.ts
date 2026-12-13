import { expect, test } from "bun:test";
import { DOC, nodeWorld } from "./relay-world.ts";

test("an edit held by a full disk during sign-in reaches the first upstream copy", async () => {
  const w = nodeWorld();
  const token = await w.chooses("you");
  await w.open("you", DOC, true);
  const taken = Promise.withResolvers<void>(),
    resume = Promise.withResolvers<void>();
  const adopt = w.cloud.api.adopt.bind(w.cloud.api);
  w.cloud.api.adopt = async (who, request) => {
    const answer = await adopt(who, request);
    if (request.docId === DOC) {
      taken.resolve();
      await resume.promise;
    }
    return answer;
  };
  const response = await w.request("POST", "/api/local/sign-in-to-sync", {
    token,
  });
  expect(response.status).toBe(200);
  await w.drive(taken.promise);
  w.nodeStorage.fillDisk(true);
  w.windowTypes("you", DOC, "First line");
  await w.settle();
  expect(w.windowStatus("you", DOC).saved).toBe(false);
  expect(w.nodeText(DOC)).toEqual([]);
  resume.resolve();
  await w.settle();
  expect(w.cloudText(DOC)).toEqual(["First line"]);
  expect(w.windowStatus("you", DOC).saved).toBe(false);
  const place = w.cloudStorage.directory.placeOf(DOC)!;
  const file = w.cloudStorage.open(place.home);
  expect(file.log.get(DOC)?.generation).toBe(1);
  w.cloud.service.requestRebuild(DOC);
  w.clock.advance(10_000);
  await w.settle();
  expect(file.log.get(DOC)?.generation).toBe(2);
  w.nodeStorage.fillDisk(false);
  w.clock.advance(10_000);
  await w.settle();
  expect(w.cloudText(DOC)).toEqual(["First line"]);
  expect(w.nodeText(DOC)).toEqual(["First line"]);
  expect(w.windowStatus("you", DOC)).toMatchObject({
    saved: true,
    synced: true,
  });
});
