import { DOCUMENT_WORDS } from "@manent/ui";
import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

const SYNCED = /^[1-9][\d,]* changes? synced$/;

/** Move past an earlier success receipt. Keep every review and recovery notice for its own action. */
export async function expectQueuedMessage(
  page: Page,
  text: string,
  timeout: number,
): Promise<void> {
  const slot = page.locator("[data-tour='message_slot']");
  const expected = page.getByText(text, { exact: true });
  const dismiss = slot
    .filter({ has: page.getByText(SYNCED) })
    .filter({ hasNot: expected })
    .getByRole("button", { name: DOCUMENT_WORDS.dismiss, exact: true });
  await expect(async () => {
    if (await dismiss.isVisible()) await dismiss.click();
    await expect(slot.locator(expected)).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout });
}
