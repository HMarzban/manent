import { expect, test } from "bun:test";
import { lastSynced } from "../server/join-storm.bench.ts";

test("the storm reports the first rejected join in fixture order with only its anonymous status", () => {
  const first = new Error("the condition did not hold within 30000 ms");
  const later = new Error("another join");
  const status = {
    link: "online",
    docSync: "syncing",
    waiting: 0,
    neverSynced: true,
    side: ["read_only"],
    wentOfflineAt: 123,
    token: "private",
    userId: "private",
  } as const;
  const observations = new Map([
    [later, { status, issue: "sign_in" as const }],
    [first, { status, issue: "none" as const }],
  ]);
  let seen: unknown;
  try {
    lastSynced(
      [
        { status: "fulfilled", value: 54 },
        { status: "rejected", reason: first },
        { status: "rejected", reason: later },
      ],
      observations,
    );
  } catch (error) {
    seen = error;
  }
  if (!(seen instanceof Error)) throw new Error("the storm did not reject");
  expect(seen.cause).toBe(first);
  expect(seen.message).toBe(
    'a bot of the join storm was never synced {"rejected":2,"link":"online","docSync":"syncing","neverSynced":true,"waiting":0,"side":["read_only"],"issue":"none"}',
  );
});

test("a rejection before status was available retains its cause, and a complete storm keeps its maximum", () => {
  const cause = new Error("opening");
  let seen: unknown;
  try {
    lastSynced([{ status: "rejected", reason: cause }], new Map());
  } catch (error) {
    seen = error;
  }
  if (!(seen instanceof Error)) throw new Error("the storm did not reject");
  expect(seen.cause).toBe(cause);
  expect(seen.message).toBe("a bot of the join storm was never synced");
  expect(
    lastSynced(
      [
        { status: "fulfilled", value: 94 },
        { status: "fulfilled", value: 15 },
      ],
      new Map(),
    ),
  ).toBe(94);
});
