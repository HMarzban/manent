import { expect, test } from "bun:test";
import {
  readyFileOpener,
  registerFileOpener,
  registerPendingFileOpener,
} from "../src/import/open-files.ts";
import type { FileOpener } from "../src/import/open-files.ts";

const stubOpener = (tag: string): FileOpener & { readonly tag: string } => ({
  tag,
  async open() {},
  async importAgain() {},
});

test("registerPendingFileOpener prevents stale person openers from overwriting newer ones and readyFileOpener awaits active loads", async () => {
  const older = Promise.withResolvers<FileOpener>();
  const newer = Promise.withResolvers<FileOpener>();

  registerPendingFileOpener(older.promise);
  registerPendingFileOpener(newer.promise);

  const waiting = readyFileOpener();
  const newerOpener = stubOpener("dana");
  const olderOpener = stubOpener("stale");

  // Newer resolves first, then stale resolves afterwards — stale must never clobber dana.
  newer.resolve(newerOpener);
  expect(await waiting).toBe(newerOpener);

  older.resolve(olderOpener);
  await Promise.resolve();
  await Promise.resolve();
  expect(await readyFileOpener()).toBe(newerOpener);

  // Direct registerFileOpener also supersedes any older pending registration.
  const direct = stubOpener("direct");
  registerFileOpener(direct);
  expect(await readyFileOpener()).toBe(direct);
});

test("a failed load never reassigns a file to the previous person", async () => {
  registerFileOpener(stubOpener("prior"));
  const loading = Promise.withResolvers<FileOpener>();
  registerPendingFileOpener(loading.promise);
  const selected = readyFileOpener();
  loading.reject(new Error("interrupted import"));
  expect(await selected).toBeNull();
  expect(await readyFileOpener()).toBeNull();
});
