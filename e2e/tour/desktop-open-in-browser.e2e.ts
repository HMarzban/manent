// The Tour's desktop-open-in-browser scenario: a second person opens the desktop app's server in a browser, and both
// write in one script.
import { expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { settled } from "../editor/support.ts";
import { E2E_PORT } from "../support/ports.ts";
import {
  expectEvidence,
  selectTourStep,
  signedInAs,
  tourScenario,
} from "../support/tour.ts";

/** Brings `page` to front, places the caret at offset 0 of `block`, and types `text`. */
async function typeAtStart(
  page: Page,
  block: Locator,
  text: string,
): Promise<void> {
  await page.bringToFront();
  await block.click();
  await block.evaluate((node) => {
    const editor = node.closest<HTMLElement>(".ProseMirror");
    editor?.focus();
    const range = document.createRange();
    range.selectNodeContents(node);
    range.collapse(true);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  });
  await expect(page.locator("[data-editor-host] .ProseMirror")).toBeFocused();
  await settled(page);
  await page.keyboard.type(text);
  await settled(page);
}

tourScenario("desktop-open-in-browser", async ({ page, scenario, step }) => {
  await selectTourStep(page, scenario.promise, 0);
  await page.locator("[data-tour='app.palette']").click();
  await page.getByRole("option", { name: "File", exact: true }).click();
  await step(0);
  await page.keyboard.press("Escape");
  // the shell would open the embedded server's address in the browser; under the headless node a context of its own
  // opens it, and Priya is chosen there
  const browser = page.context().browser()!;
  const context = await browser.newContext({
    baseURL: `http://localhost:${E2E_PORT}`,
  });
  try {
    const priya = await context.newPage();
    await signedInAs(priya, "priya", scenario.setup.open);
    const priyaAction = priya
      .locator("[data-tour='page'] [data-type='action']")
      .first();
    // Wait for Priya's editor and initial sync to settle before returning focus to Dana's window.
    await expect(priyaAction).toBeVisible({ timeout: 15_000 });
    await expect(
      priya.locator("button:has([data-tour='status:server'])"),
    ).toContainText("Synced", { timeout: 15_000 });
    await page.bringToFront();
    const action = (await step(1)).locator("[data-type='action']").first();
    await typeAtStart(page, action, "The ramp comes down. ");
    await expect(action).toContainText("The ramp comes down.");
    await typeAtStart(priya, priyaAction, "Engines idle. ");
    await expect(priyaAction).toContainText("Engines idle.");
    await expectEvidence([page], scenario);
    await expectEvidence([priya], scenario);
    await expect(action).toContainText("Engines idle.", { timeout: 15_000 });
    await expect(priyaAction).toContainText("The ramp comes down.", {
      timeout: 15_000,
    });
  } finally {
    await context.close();
  }
});
