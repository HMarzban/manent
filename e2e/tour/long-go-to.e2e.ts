// The Tour's long-go-to scenario: Dana jumps directly to page 1,873 of a 2,000-page book.
import { expect, test } from "@playwright/test";
import { E2E_PORT } from "../support/ports.ts";
import {
  HEAVY_READY_MS,
  expectEvidence,
  selectTourStep,
  tourScenario,
  waitForHeavyWorkspace,
} from "../support/tour.ts";

test.describe.configure({ timeout: 180_000 });

test.beforeAll(async ({ playwright }) => {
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

tourScenario("long-go-to", async ({ page, scenario, step }) => {
  await expect(page.locator("[data-tour='status:page']")).toBeVisible({
    timeout: 60_000,
  });

  await selectTourStep(page, scenario.promise, 0);
  await page.locator("[data-tour='app.palette']").click();
  const paletteInput = page.locator("input[role='combobox']").first();
  await expect(paletteInput).toBeVisible();
  await paletteInput.fill("Go to");
  await page
    .locator("[role='option']")
    .filter({ hasText: /^Go to/ })
    .first()
    .click();

  const placesInput = page.locator("input[role='combobox']").first();
  await expect(placesInput).toBeVisible();
  await placesInput.fill("1873");
  await expect(
    page.locator("[role='option']").filter({ hasText: "1873" }).first(),
  ).toBeVisible();
  await placesInput.press("Enter");

  const readout = await step(1);
  await expect(readout).toContainText("Page 1873 of 2,000");
  await expectEvidence([page], scenario);
});
