// The public sample from the empty Library to three downloads read back from disk.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { readPdf } from "../production/read-pdf.ts";

const sample = join(import.meta.dir, "..", "..", "site", "sample");
export const SAMPLE_TITLE = "The Last Ferry";
const speech = (page: Page, line: string) =>
  page.locator("[data-editor-host]").getByText(line, { exact: true });

async function openExport(page: Page): Promise<void> {
  await page.getByRole("button", { name: SAMPLE_TITLE, exact: true }).click();
  await page.getByRole("menuitem", { name: "Export…" }).click();
  await expect(
    page.getByRole("heading", { name: "Export 1 file" }),
  ).toBeFocused();
}

async function downloadPdf(page: Page) {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export 1 file" }).click(),
  ]);
  return {
    name: file.suggestedFilename(),
    pages: await readPdf(await readFile(await file.path())),
  };
}

export async function importSample(page: Page): Promise<void> {
  const [picker] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.getByRole("button", { name: "Import…" }).click(),
  ]);
  await picker.setFiles(sample + ".fountain");
  await expect(speech(page, "Five minutes.")).toBeVisible();
}

export async function reviseSample(page: Page): Promise<void> {
  await speech(page, "Five minutes.").click({ position: { x: 2, y: 3 } });
  const word = "Five";
  for (let i = 0; i < word.length; i++)
    await page.keyboard.press("Shift+ArrowRight");
  expect(await page.evaluate(() => getSelection()?.toString())).toBe(word);
  await page.keyboard.type("Two");
  await expect(speech(page, "Two minutes.")).toBeVisible();
  await expect(page.locator("[data-tour='status:device']")).toHaveText("Saved");
}

export async function checkReaderCopies(page: Page): Promise<void> {
  await expect(speech(page, "Two minutes.")).toBeVisible();

  const expected = await readPdf(await readFile(sample + ".pdf"));
  expect(expected).toHaveLength(1);
  expect(expected[0]!.lines).toContain("Two minutes.");
  await openExport(page);
  await expect(
    page.getByRole("button", { name: "Leave out", pressed: true }),
  ).toBeVisible();
  expect(await downloadPdf(page)).toEqual({
    name: "Script.pdf",
    pages: expected,
  });

  await openExport(page);
  const edit = page.getByRole("button", { name: "Edit", exact: true });
  await edit.press("Enter");
  await expect(
    page.getByRole("textbox", { name: "Title", exact: true }),
  ).toBeFocused();
  await page.getByRole("textbox", { name: "Authors" }).fill("Sam Green");
  await page.getByRole("textbox", { name: "Contact" }).fill("West Pier");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(edit).toBeFocused();
  await expect(
    page.getByRole("button", { name: "Include", pressed: true }),
  ).toBeVisible();
  const tiles = page
    .getByRole("region", { name: "The pages as they will go" })
    .getByRole("listitem");
  await expect(tiles).toHaveCount(2);
  await expect(tiles.first()).toContainText("Sam Green");
  const named = await downloadPdf(page);
  expect(named.pages).toEqual([
    { label: null, lines: [SAMPLE_TITLE, "Sam Green", "West Pier"] },
    ...expected,
  ]);

  await openExport(page);
  await page.getByRole("button", { name: "Leave out" }).click();
  await expect(tiles).toHaveCount(1);
  await expect(tiles.first()).toContainText("Two minutes.");
  expect(await downloadPdf(page)).toEqual({
    name: "Script.pdf",
    pages: expected,
  });
}
