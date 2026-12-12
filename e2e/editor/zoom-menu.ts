import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { settled } from "./support.ts";

/** Open View by pointer, then enter Zoom by keyboard so the moving submenu cannot steal the pointer. */
async function openZoomMenu(page: Page): Promise<void> {
  await page.getByRole("button", { name: "View", exact: true }).click();
  await page
    .getByRole("menuitem", { name: "Zoom", exact: true })
    .press("ArrowRight");
}

/** Choosing a checkbox leaves both menus open. Dismiss each before returning to the editor. */
async function closeZoomMenu(page: Page): Promise<void> {
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
}

export async function zoomTo(page: Page, label: string): Promise<void> {
  await openZoomMenu(page);
  const choice = page.getByRole("menuitemcheckbox", {
    name: label,
    exact: true,
  });
  await choice.press("Enter");
  await expect(choice).toHaveAttribute("aria-checked", "true");
  await closeZoomMenu(page);
  await settled(page);
}

export async function zoomChecked(
  page: Page,
  label: string,
): Promise<string | null> {
  await openZoomMenu(page);
  const checked = await page
    .getByRole("menuitemcheckbox", { name: label, exact: true })
    .getAttribute("aria-checked");
  await closeZoomMenu(page);
  return checked;
}
