import { expect, test } from "bun:test";
import { join } from "node:path";
import { createWritableDmg } from "../desktop/create-dmg.ts";

const stage = join("work", "stage");
const options = { stage, volumeName: "Manent Canary", sizeKb: 198328 };
const busy = new Error(
  "hdiutil create exited with 1: hdiutil: create failed - Resource busy",
);

function probe(refusal: Error, times: number) {
  const attempts: string[][] = [];
  const pauses: number[] = [];
  const create = () =>
    createWritableDmg(
      options,
      async (cmd) => {
        attempts.push(cmd);
        if (attempts.length <= times) throw refusal;
        return "created";
      },
      async (ms) => {
        pauses.push(ms);
      },
    );
  return { attempts, pauses, create };
}
test("a busy image creation retries in its own scratch directory and returns only the completed image", async () => {
  const { attempts, pauses, create } = probe(busy, 2);
  expect(await create()).toBe(join("work", "rw-3.dmg"));
  expect(pauses).toEqual([1000, 2000]);
  expect(attempts).toEqual(
    [1, 2, 3].map((n) => [
      "hdiutil",
      "create",
      "-fs",
      "HFS+",
      "-fsargs",
      "-c c=64,a=16,e=16",
      "-size",
      "198328k",
      "-volname",
      "Manent Canary",
      "-srcfolder",
      stage,
      "-format",
      "UDRW",
      join("work", `rw-${n}.dmg`),
    ]),
  );
});
test("a persistent busy image stops after four attempts and reports the last refusal", async () => {
  const { attempts, pauses, create } = probe(busy, 4);
  await expect(create()).rejects.toBe(busy);
  expect(attempts).toHaveLength(4);
  expect(pauses).toEqual([1000, 2000, 4000]);
});
test("a different disk image refusal is surfaced immediately", async () => {
  const other = new Error("hdiutil: create failed - No space left on device");
  const { attempts, pauses, create } = probe(other, 2);
  await expect(create()).rejects.toBe(other);
  expect(attempts).toHaveLength(1);
  expect(pauses).toEqual([]);
});
