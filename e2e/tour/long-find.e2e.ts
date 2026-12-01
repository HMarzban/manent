// The Tour's long-find scenario: Dana finds "the Founding" across a 2,000-page book and steps through matches.
import { FIND_WORDS } from "@manent/ui";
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

tourScenario("long-find", async ({ page, scenario, step }) => {
  await expect(page.locator("[data-tour='status:page']")).toBeVisible({
    timeout: 60_000,
  });

  await selectTourStep(page, scenario.promise, 0);
  await page.locator("[data-tour='app.palette']").click();
  const paletteInput = page.locator("input[role='combobox']").first();
  await expect(paletteInput).toBeVisible();
  await paletteInput.fill(FIND_WORDS.find);
  await page
    .locator("[role='option']")
    .filter({ hasText: new RegExp(`^${FIND_WORDS.find}`) })
    .first()
    .click();

  const findInput = page.getByRole("searchbox", { name: FIND_WORDS.find });
  await expect(findInput).toBeVisible();
  await findInput.fill("the Founding");

  await expectEvidence([page], scenario);

  await step(1);
  const nextButton = page.getByRole("button", {
    name: FIND_WORDS.next,
    exact: true,
  });
  await expect(nextButton).toBeVisible();
  await nextButton.click();
  await expect(page.getByText(/^2 of /)).toBeVisible();
});
