// A new writer's copy of the public sample, from choosing a language to the PDF a reader opens.
import { expect } from "@playwright/test";
import { createProfileDir, launchProfile, serverTo, test } from "./support.ts";
import {
  SAMPLE_TITLE,
  checkReaderCopies,
  importSample,
  reviseSample,
} from "./reader-copy.ts";

test("a fresh writer revises the sample offline, quits, reopens and exports reader and credited PDFs", async ({
  browserName,
  request,
}) => {
  const folder = await createProfileDir();
  const first = await launchProfile(browserName, folder);
  const page = await first.newPage();
  await page.goto("/choose");
  await page.getByRole("radiogroup").getByText("English").click();
  await expect(page.getByRole("radio", { name: "English" })).toBeChecked();
  await expect(
    page.locator('aside[aria-label="Offline status"][data-state="ready"]'),
  ).toBeVisible({ timeout: 25_000 });
  await page
    .getByRole("button", { name: "Start in a clean workspace" })
    .click();
  await expect(page.getByText("No scripts yet")).toBeVisible();
  await importSample(page);

  // Stop the demo too. On some engines a service worker can still fetch when its clients are offline.
  await serverTo(request, "stopped");
  try {
    await first.setOffline(true);
    await page.waitForFunction(() => !navigator.onLine);
    await reviseSample(page);
    // Quit on the first promise of durability. Never wait for a separate read of the store.
    await first.close();
    const again = await launchProfile(browserName, folder);
    await again.setOffline(true);
    const library = await again.newPage();
    await library.goto("/");
    expect(await library.evaluate(() => navigator.onLine)).toBe(false);
    await library
      .getByRole("region", { name: "Continue" })
      .getByText(SAMPLE_TITLE, { exact: true })
      .click();
    await checkReaderCopies(library);
  } finally {
    await serverTo(request, "running");
  }
});
