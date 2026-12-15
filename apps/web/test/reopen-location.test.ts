import { expect, test } from "bun:test";
import { createReopenMemory } from "../src/import/reopen.ts";
import { MemoryStorage } from "./services.fixtures.ts";

test("the same file has a distinct last script per studio and Private", () => {
  const storage = new MemoryStorage();
  const first = createReopenMemory({ storage, userId: "one" });
  const sha = "a".repeat(64);
  first.remember(sha, "in A", 1, "room");
  first.remember(sha, "mine", 2, null);
  first.remember(sha, "in B", 3, "private");
  const fresh = createReopenMemory({ storage, userId: "one" });
  expect(fresh.find(sha, "room")).toEqual({
    docId: "in A",
    importedAt: 1,
    legacy: false,
  });
  expect(fresh.find(sha, null)).toEqual({
    docId: "mine",
    importedAt: 2,
    legacy: false,
  });
  expect(fresh.find(sha, "private")).toEqual({
    docId: "in B",
    importedAt: 3,
    legacy: false,
  });
  expect(fresh.find(sha, "unlisted")).toBeNull();
  expect(
    createReopenMemory({ storage, userId: "two" }).find(sha, null),
  ).toBeNull();
});
test("an older unscoped record is never evidence for a Private document", () => {
  const storage = new MemoryStorage();
  const sha = "b".repeat(64);
  const old = { docId: "previous", importedAt: 17 };
  storage.setItem("manent.imports.one", JSON.stringify({ [sha]: old }));
  const memory = createReopenMemory({ storage, userId: "one" });
  expect(memory.find(sha, null)).toBeNull();
  expect(memory.find(sha, "room")).toEqual({ ...old, legacy: true });
  memory.remember(sha, "mine", 18, null);
  expect(memory.find(sha, "room")).toEqual({ ...old, legacy: true });
  expect(JSON.parse(storage.getItem("manent.imports.one")!)[sha]).toEqual(old);
});
