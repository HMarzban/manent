import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, spyOn, test } from "bun:test";
import { smokeStartup } from "../src/smoke-startup.ts";

const id = "b".repeat(32);

test("only a timed smoke launch writes numeric marks in its own temporary profile", () => {
  const dir = mkdtempSync(join(tmpdir(), "manent-smoke-"));
  const env = { MANENT_DATA_DIR: dir, MANENT_SMOKE_STARTUP: id };
  let tick = 100;
  const clock = spyOn(Date, "now").mockImplementation(() => tick++);
  try {
    expect(smokeStartup({ MANENT_DATA_DIR: dir })).toBeNull();
    expect(smokeStartup({ MANENT_SMOKE_STARTUP: id })).toBeNull();
    expect(
      smokeStartup({ ...env, MANENT_SMOKE_STARTUP: "../other" }),
    ).toBeNull();
    expect(
      smokeStartup({ ...env, MANENT_DATA_DIR: join(dir, "other") }),
    ).toBeNull();
    const startup = smokeStartup(env)!;
    startup.recordPhase("checking");
    startup.recordPhase("checked");
    startup.recordPhase("opening");
    startup.recordPhase("opened");
    startup.recordPhase("received");
    startup.recordPhase("shown");
    expect(readdirSync(dir)).toEqual([]);
    startup.finish();
    const file = join(dir, `.startup-${id}-${process.pid}.json`);
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual({
      entry: 100,
      checking: 101,
      checked: 102,
      opening: 103,
      opened: 104,
      received: 105,
      shown: 106,
    });
    writeFileSync(file, "already there");
    smokeStartup(env)!.finish();
    expect(readFileSync(file, "utf8")).toBe("already there");
  } finally {
    clock.mockRestore();
    rmSync(dir, { recursive: true, force: true });
  }
});
