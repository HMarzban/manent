import { expect, test } from "bun:test";
import { fakeClock } from "@manent/server-core/testing";
import {
  LAUNCH_UPDATE_WAIT_MS,
  PERIODIC_UPDATE_CHECK_MS,
  applyPreparedUpdate,
  checkAndDownload,
  createPeriodicUpdateScheduler,
  mayApplyUpdate,
  nextUpdateState,
} from "../src/update-policy.ts";

// The native SDK reports a different hash as available even when the channel still offers the previous release.
function channel(installed: string, offered: string, ready = false) {
  const calls: string[] = [];
  const offer = {
    version: offered,
    hash: "different",
    updateReady: ready,
    updateAvailable: true,
    error: "",
  };
  const updater = {
    getLocalInfo: async () => ({ version: installed, hash: "local" }),
    checkForUpdate: async () => offer,
    updateInfo: () => offer,
    async downloadUpdate() {
      calls.push("download");
      offer.updateReady = true;
    },
    async applyUpdate() {
      calls.push("apply");
    },
    getStatusHistory: () => [{ status: "launching-new-version" }],
  };
  const flush = async () => {
    calls.push("flush");
  };
  return { updater, offer, calls, flush };
}

test("a live channel behind the candidate or rebuilt at the same version cannot download, stage or restart it", async () => {
  for (const [local, offered] of [
    ["0.1.2", "0.1.1"],
    ["0.1.2", "0.1.2"],
    ["0.1.10", "0.1.9"],
    ["0.10.0", "0.9.999"],
    ["2.0.0", "1.99.999"],
  ] as const) {
    const { updater, offer, calls, flush } = channel(local, offered);
    expect(await checkAndDownload(updater)).toBe("none");
    offer.updateReady = true;
    expect(await checkAndDownload(updater)).toBe("none");
    expect(await applyPreparedUpdate(updater)).toBe(false);
    expect(await applyPreparedUpdate(updater, flush)).toBe(false);
    expect(calls).toEqual([]);
  }
});

test("an invalid installed or offered version cannot be treated as an upgrade", async () => {
  for (const invalid of [
    "",
    "v1.0.0",
    "1",
    "1.2",
    "1.2.3.4",
    "1.0.0-canary",
    "1.0.0+rev",
    "2.00.2",
    "1.x.1",
    "1.-1.2",
    "1.2.3\n",
  ]) {
    for (const [installed, offered] of [
      [invalid, "2.0.0"],
      ["0.1.2", invalid],
    ] as const) {
      const { updater, offer, calls, flush } = channel(installed, offered);
      expect(await checkAndDownload(updater)).toBe("failed");
      offer.updateReady = true;
      expect(await applyPreparedUpdate(updater)).toBe(false);
      expect(await applyPreparedUpdate(updater, flush)).toBe(false);
      expect(calls).toEqual([]);
    }
  }
});

test("a verified newer release still downloads once and applies on launch or after the restart flush", async () => {
  for (const [local, offered] of [
    ["0.0.1", "0.0.2"],
    ["0.1.1", "0.1.2"],
    ["0.1.9", "0.1.10"],
    ["0.9.999", "0.10.0"],
    ["1.99.999", "2.0.0"],
  ] as const) {
    const { updater, calls } = channel(local, offered);
    expect(await applyPreparedUpdate(updater)).toBe(false);
    expect(await checkAndDownload(updater)).toBe("downloaded");
    expect(await checkAndDownload(updater)).toBe("downloaded");
    expect(await applyPreparedUpdate(updater)).toBe(true);
    expect(calls).toEqual(["download", "apply"]);
    const restart = channel(local, offered, true);
    expect(await applyPreparedUpdate(restart.updater, restart.flush)).toBe(
      true,
    );
    expect(restart.calls).toEqual(["flush", "apply"]);
  }
});

test("a changed download or prepared offer cannot be applied under the earlier approval", async () => {
  const { updater, offer, calls } = channel("0.1.2", "0.1.3");
  updater.downloadUpdate = async () => {
    offer.updateReady = true;
    offer.version = "0.1.1";
  };
  expect(await checkAndDownload(updater)).toBe("failed");
  expect(await applyPreparedUpdate(updater)).toBe(false);
  offer.version = "0.1.3";
  expect(
    await applyPreparedUpdate(updater, async () => {
      offer.hash = "changed";
    }),
  ).toBe(false);
  offer.error = "unavailable";
  expect(await applyPreparedUpdate(updater)).toBe(false);
  expect(await checkAndDownload(updater)).toBe("failed");
  expect(calls).toEqual([]);
});

test("an update is applied only at launch", () => {
  expect([
    LAUNCH_UPDATE_WAIT_MS,
    PERIODIC_UPDATE_CHECK_MS,
    ...(["launch", "running"] as const).map(mayApplyUpdate),
  ]).toEqual([1000, 6 * 60 * 60 * 1000, true, false]);
  expect([
    nextUpdateState(null, "check"),
    nextUpdateState("checking", "none"),
    nextUpdateState("checking", "downloaded"),
    nextUpdateState("checking", "failed"),
    nextUpdateState("ready", "check"),
  ]).toEqual(["checking", "up_to_date", "ready", "check_failed", "ready"]);
});

test("a check after an answer starts again, and a check while one runs starts nothing", () => {
  expect([
    nextUpdateState("up_to_date", "check"),
    nextUpdateState("check_failed", "check"),
    nextUpdateState("checking", "check"),
  ]).toEqual(["checking", "checking", "checking"]);
});

test("createPeriodicUpdateScheduler checks every 6 hours when allowed, skips when paused, and stops cleanly", () => {
  const time = fakeClock();
  let allowed = true;
  let checks = 0;
  const scheduler = createPeriodicUpdateScheduler({
    schedule: time.clock.schedule,
    canCheck: () => allowed,
    check: () => {
      checks += 1;
    },
  });

  scheduler.start();
  time.advance(PERIODIC_UPDATE_CHECK_MS - 1);
  expect(checks).toBe(0);

  time.advance(1);
  expect(checks).toBe(1);

  allowed = false;
  time.advance(PERIODIC_UPDATE_CHECK_MS);
  expect(checks).toBe(1);

  allowed = true;
  time.advance(PERIODIC_UPDATE_CHECK_MS);
  expect(checks).toBe(2);

  scheduler.stop();
  time.advance(PERIODIC_UPDATE_CHECK_MS * 2);
  expect(checks).toBe(2);
});
