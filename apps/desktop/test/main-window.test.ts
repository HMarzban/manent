import { expect, spyOn, test } from "bun:test";
import { showOnFrame } from "../src/window-chrome.ts";

test("native window construction counts towards the visibility fallback and first frame still shows only once", () => {
  let elapsed = 100;
  const now = spyOn(performance, "now").mockImplementation(() => elapsed);
  const timer = spyOn(globalThis, "setTimeout");
  const shown: number[] = [];
  try {
    for (const cost of [0, 1300, 2600]) {
      const start = performance.now();
      elapsed += cost;
      const show = showOnFrame(start, () => shown.push(elapsed));
      const [fallback, delay] = timer.mock.calls.at(-1)!;
      expect(delay).toBe(Math.max(0, 2000 - cost));
      if (cost > 2000) fallback();
      show();
      fallback();
    }
    expect(shown).toEqual([100, 1400, 4000]);
  } finally {
    now.mockRestore();
    timer.mockRestore();
  }
});
