import { afterAll, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { copyFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { withWalReadMarks } from "../src/testing/index.ts";
import { createTempTrees } from "./raw.ts";

const trees = createTempTrees("manent read marks-");
afterAll(() => trees.removeAll());

const latest = (db: Database) =>
  db.query("SELECT max(seq) AS seq FROM markers").get();

for (const name of [
  "control.sqlite",
  "user-dana.sqlite",
  "project-1.sqlite",
  "project-1.checkpoints.sqlite",
]) {
  test(`the writer can checkpoint and continue while a copy keeps its acknowledged row in ${name}`, async () => {
    const source = await trees.tree();
    const copy = await trees.tree();
    const live = join(source, name);
    const target = join(copy, name);
    const writer = new Database(live, { create: true });
    try {
      writer.exec(
        "PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA wal_autocheckpoint=0",
      );
      writer.exec(
        "CREATE TABLE markers(seq INTEGER PRIMARY KEY); CREATE TABLE other(n INTEGER PRIMARY KEY); INSERT INTO markers VALUES(1)",
      );
      writer.query("PRAGMA wal_checkpoint(TRUNCATE)").get();
      writer.exec("INSERT INTO markers VALUES(2)");
      expect(latest(writer)).toEqual({ seq: 2 });
      await withWalReadMarks(source, async () => {
        await copyFile(live, target);
        // The main file was copied before the checkpoint. A write to another
        // page can now reuse the beginning of the WAL unless a reader holds it.
        writer.query("PRAGMA wal_checkpoint(PASSIVE)").get();
        writer.exec("INSERT INTO other VALUES(3)");
        await copyFile(live + "-wal", target + "-wal");
      });
      expect(writer.query("SELECT n FROM other").get()).toEqual({ n: 3 });
      const reader = new Database(target, { readwrite: true, create: false });
      try {
        expect(reader.query("PRAGMA quick_check").get()).toEqual({
          quick_check: "ok",
        });
        expect(latest(reader)).toEqual({ seq: 2 });
      } finally {
        reader.close(true);
      }
      expect(writer.query("PRAGMA wal_checkpoint(TRUNCATE)").get()).toEqual({
        busy: 0,
        log: 0,
        checkpointed: 0,
      });
    } finally {
      writer.close(true);
    }
  });
}

test("a rejected copy lets every writer truncate its WAL and leaves a closed database alone", async () => {
  const source = await trees.tree();
  const cold = new Database(join(source, "cold.sqlite"), { create: true });
  cold.exec("PRAGMA journal_mode=WAL; CREATE TABLE cold (n INTEGER)");
  cold.close(true);
  const writers = ["first.sqlite", "second.sqlite"].map(
    (name) => new Database(join(source, name), { create: true }),
  );
  try {
    for (const db of writers)
      db.exec(
        "PRAGMA journal_mode=WAL; CREATE TABLE marks(n INTEGER); INSERT INTO marks VALUES(1)",
      );
    const before = (await readdir(source)).toSorted();
    const issue = new Error("copy interrupted");
    await expect(
      withWalReadMarks(source, async () => {
        throw issue;
      }),
    ).rejects.toBe(issue);
    expect((await readdir(source)).toSorted()).toEqual(before);
    for (const db of writers)
      expect(db.query("PRAGMA wal_checkpoint(TRUNCATE)").get()).toEqual({
        busy: 0,
        log: 0,
        checkpointed: 0,
      });
  } finally {
    for (const db of writers) db.close(true);
  }
});
