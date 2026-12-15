import { expect, test } from "bun:test";
import { DOC, world } from "./relay-world.ts";

for (const moves of [1, 3]) {
  test(`an edit made after ${moves} cloud moves survives a crash before the desktop follows`, async () => {
    const w = world();
    await w.open("sam", DOC);
    w.windowTypes("sam", DOC, "Rain");
    await w.settle();
    w.slowStore("sam");
    for (let i = 0; i < moves; i++) {
      w.cloudRebuilds(DOC);
      await w.settle();
    }
    expect(w.nodeGeneration(DOC)).toBe(1);
    w.windowTypes("sam", DOC, " in May");
    await w.settle();
    expect(w.windowStatus(DOC).saved).toBe(true);
    expect(w.nodeText(DOC)).toEqual(["Rain in May"]);
    expect(w.cloudText(DOC)).toEqual(["Rain"]);
    for (let n = 0; n < 2; n++) {
      w.crashNode();
      w.storeReads("sam");
      await w.restartNode();
      await w.open("sam", DOC);
      await w.settle();
      expect(w.nodeText(DOC)).toEqual(["Rain"]);
      expect(w.cloudText(DOC)).toEqual(["Rain"]);
      expect(
        w.records.recovered(DOC).map((item) => [item.cause, item.text]),
      ).toEqual([["merge", "Rain in May"]]);
    }
  });
}

for (const first of ["sam", "dana"]) {
  test(`both writers can reopen when a cloud move pauses both lines and ${first} returns first`, async () => {
    const w = world();
    await w.open("sam", DOC);
    await w.open("dana", DOC);
    w.windowTypes("sam", DOC, "rain");
    await w.settle();
    w.slowStore("sam");
    w.slowStore("dana");
    w.cloudRebuilds(DOC);
    await w.settle();
    w.windowTypes("sam", DOC, " slips");
    await w.settle();
    expect(w.windowStatus(DOC, "sam").saved).toBe(true);
    w.crashNode();
    w.storeReads("sam");
    w.storeReads("dana");
    await w.restartNode();
    await w.open(first, DOC);
    await w.settle();
    expect(w.nodeText(DOC)).toEqual(["rain"]);
    expect(w.cloudText(DOC)).toEqual(["rain"]);
    expect(w.records.recovered(DOC).map((item) => item.text)).toEqual([
      "rain slips",
    ]);
  });
}
