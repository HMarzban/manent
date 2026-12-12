import { expect, test } from "bun:test";
import { removeCutTree } from "../server/power-loss/power-loss.bench.ts";

const busy = () => Object.assign(new Error("locked"), { code: "EBUSY" });

test("a busy snapshot directory retries only its removal", async () => {
  const paths: string[] = [];
  await removeCutTree("snapshot", async (dir, options) => {
    expect(options).toEqual({ recursive: true, force: true });
    paths.push(String(dir));
    if (paths.length === 1) throw busy();
  });
  expect(paths).toEqual(["snapshot", "snapshot"]);
});

test("a permanent lock still stops the run, and other failures stop it on the first attempt", async () => {
  for (const [code, attempts] of [
    ["EBUSY", 11],
    ["EACCES", 1],
    ["EIO", 1],
  ] as const) {
    let count = 0;
    const problem = Object.assign(new Error("cannot remove"), { code });
    await expect(
      removeCutTree("snapshot", async () => {
        count++;
        throw problem;
      }),
    ).rejects.toBe(problem);
    expect(count).toBe(attempts);
  }
});
