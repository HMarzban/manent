import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";
import { join } from "node:path";
import { createMemoryStorage } from "@manent/storage/testing";
import { createTempTrees } from "@manent/testkit";
import { openSqliteRecords } from "../src/index.ts";
import { createReseed } from "../src/node/reseed.ts";
import { createMemoryRecords } from "../src/testing/index.ts";

test("the live demo can stop, restart or be forgotten independently of a desk's recorded source", async () => {
  const trees = createTempTrees("manent-seed-identity-");
  const file = join(await trees.tree({}), "records.sqlite");
  const open = () =>
    openSqliteRecords(
      file,
      () => 1000,
      (n) => new Uint8Array(n),
    );
  const stored = () => {
    const db = new Database(file, { readonly: true });
    try {
      return db
        .query("SELECT seed_id, demo_dismissed FROM cloud WHERE id = 1")
        .get();
    } finally {
      db.close();
    }
  };
  try {
    const first = open();
    first.setSeedId("seed-one");
    first.setDemoDismissed(true);
    first.followSeed(false);
    expect([first.seedId(), first.sourceSeed()]).toEqual([null, "seed-one"]);
    first.close();
    expect(stored()).toEqual({ seed_id: "seed-one", demo_dismissed: 1 });
    const second = open();
    second.followSeed(!second.demoDismissed());
    expect([second.seedId(), second.sourceSeed()]).toEqual([null, "seed-one"]);
    second.setDemoDismissed(false);
    second.followSeed(true);
    expect([second.seedId(), second.sourceSeed()]).toEqual([
      "seed-one",
      "seed-one",
    ]);
    second.setSeedId(null);
    second.close();
    expect(stored()).toEqual({ seed_id: null, demo_dismissed: 0 });
    const third = open();
    third.followSeed(true);
    expect([third.seedId(), third.sourceSeed()]).toEqual([null, null]);
    third.close();
  } finally {
    await trees.removeAll();
  }
});

test("an old seed poll finishing after dismissal cannot rebind the dormant desk", async () => {
  const records = createMemoryRecords();
  records.setSeedId("seed-one");
  const started = Promise.withResolvers<void>();
  const answer = Promise.withResolvers<{ seedId: string }>();
  const control = createReseed({
    records,
    storage: createMemoryStorage({ now: () => 1000 }),
    cloud: {
      demo() {
        started.resolve();
        return answer.promise;
      },
    },
    sessions: {
      invalidate() {},
      chosen() {},
      reauthenticate: async () => null,
    },
    relay: { close: async () => {} },
    service: { removed() {} },
    wipe: async () => {
      throw new Error("the desk cannot be reset");
    },
    onWiped() {},
  });
  const checking = control.check();
  await started.promise;
  records.setDemoDismissed(true);
  records.followSeed(false);
  answer.resolve({ seedId: "seed-two" });
  await checking;
  expect([records.seedId(), records.sourceSeed()]).toEqual([null, "seed-one"]);
});
