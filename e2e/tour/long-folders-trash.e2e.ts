// The Tour's long-folders-trash scenario: Dana browses 40 projects in folders, Favourites, and restores The Glassblower from Trash.
import { expect, test } from "@playwright/test";
import { expectQueuedMessage } from "../support/messages.ts";
import {
  HEAVY_READY_MS,
  expectEvidence,
  tourScenario,
  waitForHeavyWorkspace,
} from "../support/tour.ts";

test.describe.configure({ timeout: HEAVY_READY_MS + 180_000 });

tourScenario("long-folders-trash", async ({ page, scenario, step }) => {
  test.setTimeout(HEAVY_READY_MS + 180_000);
  const [folderName, daysLeft, restoredMsg] = scenario.evidence;
  await waitForHeavyWorkspace(page.request);

  const switcher = await step(0);
  await switcher.click();
  await page
    .getByRole("menuitem")
    .filter({ hasText: "Lanternfield Studios" })
    .click();
  await expect(switcher).toContainText("Lanternfield Studios");

  const folders = await step(1);
  await folders.getByText(folderName!, { exact: true }).click();
  await expectEvidence([page], { ...scenario, evidence: [folderName!] });
  const folderSection = page.locator(`section[aria-label='${folderName!}']`);
  await expect(folderSection.locator(".mn-row")).toHaveCount(4, {
    timeout: 15_000,
  });

  const favourites = await step(2);
  await favourites.click();
  const favouritesSection = page.locator("section[aria-label='Favourites']");
  await expect(favouritesSection).toContainText(
    "Ned Ashby and the Lantern of Hours",
  );
  await expect(favouritesSection).toContainText("Ward Nine");

  await page.locator("[data-tour='library:trash']").click();
  const trashSection = page.locator("section[aria-label='Trash']");
  await expect(trashSection).toContainText("The Glassblower");
  await expectEvidence([page], { ...scenario, evidence: [daysLeft!] });

  const restore = await step(3);
  await restore.click();
  await expect(trashSection).not.toContainText("The Glassblower");
  await expectQueuedMessage(page, restoredMsg!, test.info().timeout);
  await expectEvidence([page], { ...scenario, evidence: [restoredMsg!] });
});
