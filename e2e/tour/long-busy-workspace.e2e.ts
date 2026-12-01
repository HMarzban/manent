import { expect, test } from "@playwright/test";
import { E2E_PORT } from "../support/ports.ts";
import {
  HEAVY_READY_MS,
  expectEvidence,
  tourScenario,
  waitForHeavyWorkspace,
} from "../support/tour.ts";

// before the scenario's windows open, so they open on the workspace as it is when ready
test.beforeAll(async ({ playwright }) => {
  // a hook keeps its own time limit: the wait, and a minute to open and close its requests
  test.setTimeout(HEAVY_READY_MS + 60_000);
  const api = await playwright.request.newContext({
    baseURL: `http://localhost:${E2E_PORT}`,
  });
  try {
    await waitForHeavyWorkspace(api);
  } finally {
    await api.dispose();
  }
});

tourScenario("long-busy-workspace", async ({ page, scenario, step }) => {
  const [, studio = ""] = scenario.evidence;
  await (await step(0)).click();
  await expectEvidence([page], scenario);
  // close the modal dropdown before clicking the Tour panel for step 1, then reopen it to choose the studio
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  const switcher = await step(1);
  await switcher.click();
  await page.getByRole("menuitem").filter({ hasText: studio }).click();
  await expect(switcher).toContainText(studio);
});
