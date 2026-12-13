import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "bun:test";
import { startupTimings } from "../desktop/installed-app.ts";

const id = "a".repeat(32);
const node = { pid: 735, startedAt: 300, firstFrameAt: 2200 };
const marks = {
  entry: 120,
  checking: 150,
  checked: 220,
  opening: 310,
  opened: 400,
  shown: 1600,
  received: 2100,
};

test("the smoke splits the existing two clocks without publishing identifiers or dates", () => {
  const dir = mkdtempSync(join(tmpdir(), "manent-smoke-"));
  const file = join(dir, `.startup-${id}-${node.pid}.json`);
  try {
    writeFileSync(
      file,
      JSON.stringify({ ...marks, userId: "private", path: dir }),
    );
    const expected = {
      launcherMs: 20,
      shellSetupMs: 30,
      updateAtLaunchMs: 70,
      nodeSetupMs: 80,
      windowSetupMs: 10,
      openWindowMs: 90,
      pageWaitMs: 1700,
      frameHandlingMs: 100,
      shownBeforeFrameMs: 500,
    };
    expect(startupTimings(dir, id, 100, node)).toEqual(expected);
    writeFileSync(file, JSON.stringify({ ...marks, shown: 2150 }));
    expect(startupTimings(dir, id, 100, node)).toEqual({
      ...expected,
      shownBeforeFrameMs: 0,
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("missing, malformed, stale, late or foreign launch marks leave timings unavailable", () => {
  const dir = mkdtempSync(join(tmpdir(), "manent-smoke-"));
  const file = join(dir, `.startup-${id}-${node.pid}.json`);
  const read = () => startupTimings(dir, id, 100, node);
  try {
    expect(read()).toBeNull();
    writeFileSync(file, "bad data");
    expect(read()).toBeNull();
    for (const invalid of [
      null,
      [],
      {},
      { ...marks, checking: "150" },
      { ...marks, entry: 99 },
      { ...marks, checked: 350 },
      { ...marks, opening: 295 },
      { ...marks, opened: 405.1 },
      { ...marks, shown: 2201 },
      { ...marks, shown: 375 },
      { ...marks, received: 2201 },
    ]) {
      writeFileSync(file, JSON.stringify(invalid));
      expect(read()).toBeNull();
    }
    writeFileSync(file, JSON.stringify(marks));
    expect(startupTimings(dir, id, 100, { ...node, pid: 736 })).toBeNull();
    expect(startupTimings(dir, "b".repeat(32), 100, node)).toBeNull();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
