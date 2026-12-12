// Keystroke to "Saved" in the browser: how long after a key the device status says the change is saved on this device.
import { STATUS_WORDS } from "@manent/ui";
import type { Page } from "@playwright/test";
import { NotMeasured, benchMode } from "../../env.ts";
import type { Scenario } from "../../harness.ts";
import { inputBlocks, measurement } from "../../measure.ts";
import { startBenchDemo } from "../driver.ts";
import {
  caretAt,
  openCorpusScript,
  scriptBlocks,
} from "../typing/run-typing.ts";

const PAGES = 120;
/** Keystrokes a process makes, by mode; 230 keeps 207 after the warm-up. */
const KEYSTROKES = { quick: 3, standard: 230, full: 230 } as const;
const INTERVAL_MS = 300;
/** As long as one keystroke may take to be saved before it counts as never. */
const SAVED_MS = 10_000;
const DEVICE = "[data-tour='status:device']";

/** Time only a new Saving… → Saved transition in the device slot. A server receipt or the
 * preceding edit's Saved text is not evidence that the current keystroke reached storage. */
async function keyToSavedMs(
  page: Page,
  key: string,
): Promise<{ ms: number } | { missing: string }> {
  await page.evaluate(
    ({ device, saving, saved, limitMs }) => {
      const element = document.querySelector(device);
      if (element === null) throw new Error("the page has no device status");
      const result = new Promise((resolve) => {
        const onKey = (): void => {
          window.removeEventListener("keydown", onKey, { capture: true });
          const pressedAt = performance.now();
          if (element.textContent !== saved) {
            resolve({ missing: "the device was not ready before a keystroke" });
            return;
          }
          const observer = new MutationObserver((records) => {
            if (
              element.textContent !== saved ||
              !records.some((record) => record.oldValue === saving)
            )
              return;
            observer.disconnect();
            clearTimeout(timer);
            resolve({ ms: performance.now() - pressedAt });
          });
          const timer = setTimeout(() => {
            observer.disconnect();
            resolve({
              missing: `the device did not return from Saving to Saved within ${limitMs} ms of a keystroke`,
            });
          }, limitMs);
          observer.observe(element, {
            subtree: true,
            characterDataOldValue: true,
            characterData: true,
          });
        };
        window.addEventListener("keydown", onKey, { capture: true });
      });
      Reflect.set(window, "__keyToSaved", result);
    },
    {
      device: DEVICE,
      saving: STATUS_WORDS.saving,
      saved: STATUS_WORDS.saved,
      limitMs: SAVED_MS,
    },
  );
  await page.keyboard.press(key);
  const told: unknown = await page.evaluate(() =>
    Reflect.get(window, "__keyToSaved"),
  );
  const ms: unknown = Reflect.get(Object(told), "ms");
  if (typeof ms === "number") return { ms };
  return { missing: String(Reflect.get(Object(told), "missing")) };
}

/**
 * In the corpus's screenplay of 120 pages (seed 1), as Dana: KEYSTROKES keys 300 ms apart at the end of a block in
 * the middle, `keystroke_saved` each from its keydown to the device reporting Saved; and `input_blocks`.
 * NotMeasured, saying why, when a keystroke has no moment at which the device returns to Saved.
 */
const scenario: Scenario = {
  id: "saved-web-120",
  workload: "W1",
  processes: 5,
  async run() {
    const demo = await startBenchDemo();
    try {
      const { page } = await demo.openPage({ userId: "dana" });
      const { d } = await openCorpusScript(page, PAGES);
      const blocks = await scriptBlocks(page);
      await caretAt(page, blocks[Math.floor(blocks.length / 2)]!.id, "end");
      await page
        .locator(DEVICE)
        .getByText(STATUS_WORDS.saved, { exact: true })
        .waitFor({ state: "visible", timeout: SAVED_MS });
      const samples: number[] = [];
      for (let n = 0; n < KEYSTROKES[benchMode()]; n++) {
        const startedAt = performance.now();
        const saved = await keyToSavedMs(page, "x");
        if ("missing" in saved) throw new NotMeasured(saved.missing);
        samples.push(saved.ms);
        await Bun.sleep(
          Math.max(0, startedAt + INTERVAL_MS - performance.now()),
        );
      }
      return [
        measurement("keystroke_saved", "ms", samples),
        inputBlocks(d.blocks),
      ];
    } finally {
      await demo.stop();
    }
  },
};

export default scenario;
