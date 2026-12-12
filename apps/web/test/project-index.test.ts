import { expect, test } from "bun:test";
import { createDoc } from "@manent/crdt";
import { StoreError } from "@manent/sync-client";
import { openProjectIndex } from "../src/project/project-index.ts";
import { fakeClient, fakeHandle } from "./sync.fixtures.ts";

test("a refused project open reports once, closes nothing and allows a fresh open", async () => {
  const refusal = new StoreError("unavailable");
  const next = fakeHandle("project", createDoc());
  let tries = 0;
  const client = fakeClient(() => {
    if (++tries === 1) throw refusal;
    return next;
  });
  const index = openProjectIndex({
    client: Promise.resolve(client),
    projectId: "one",
  });
  const first = index.handle();
  const closing = index.close();
  await expect(first).rejects.toBe(refusal);
  await closing;
  expect(next.closes()).toBe(0);
  expect(await index.handle()).toBe(next);
  await index.close();
  expect(next.closes()).toBe(1);
});

test("closing an opened project still reports a refused close", async () => {
  const refusal = new StoreError("write_failed");
  const client = fakeClient(() => ({
    ...fakeHandle("project", createDoc()),
    close: () => Promise.reject(refusal),
  }));
  const index = openProjectIndex({
    client: Promise.resolve(client),
    projectId: "one",
  });
  await index.handle();
  await expect(index.close()).rejects.toBe(refusal);
});
