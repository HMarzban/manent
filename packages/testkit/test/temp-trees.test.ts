import { expect, spyOn, test } from "bun:test";
import { existsSync } from "node:fs";
import * as fs from "node:fs/promises";
import { join } from "node:path";
import { createTempTrees } from "../src/index.ts";

test("a tree holds the files it was given and is gone after removeAll", async () => {
  const trees = createTempTrees("manent-test-");
  const root = await trees.tree({ "a/b.txt": "one", "c.txt": "two" });
  expect(await Bun.file(join(root, "a/b.txt")).text()).toBe("one");
  expect(await Bun.file(join(root, "c.txt")).text()).toBe("two");
  const empty = await trees.tree({});
  expect(await fs.readdir(empty)).toEqual([]);
  expect(empty).not.toBe(root);
  await trees.removeAll();
  expect([existsSync(root), existsSync(empty)]).toEqual([false, false]);
});

test("removeAll retries only the busy temporary directory", async () => {
  const trees = createTempTrees("manent-test-");
  const busy = await trees.tree({ "store.sqlite": "test" });
  const ready = await trees.tree({});
  const remove = fs.rm;
  const attempts: string[] = [];
  const spy = spyOn(fs, "rm").mockImplementation(async (dir, options) => {
    attempts.push(String(dir));
    if (dir === busy && attempts.length === 1)
      throw Object.assign(new Error("locked"), { code: "EBUSY" });
    await remove(dir, options);
  });
  try {
    await trees.removeAll();
    expect(attempts).toEqual([busy, ready, busy]);
    expect([existsSync(busy), existsSync(ready)]).toEqual([false, false]);
  } finally {
    spy.mockRestore();
    await remove(busy, { recursive: true, force: true });
    await remove(ready, { recursive: true, force: true });
  }
});
