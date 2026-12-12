// Each phase opens a new Chromium profile against the installed desktop app's own local node.
// Nothing from the first browser survives to help the second one recover the script.
import { readNodeFile } from "@manent/local-node";
import { chromium, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import {
  SAMPLE_TITLE,
  checkReaderCopies,
  importSample,
  reviseSample,
} from "./reader-copy.ts";

async function writeSample(page: Page): Promise<void> {
  const languages = page.getByRole("radiogroup");
  await expect(languages.getByRole("radio")).toHaveCount(5);
  for (const name of ["English", "العربية", "فارسی", "Français", "Español"])
    await expect(
      languages.getByRole("radio", { name, exact: true }),
    ).toBeAttached();
  await languages.getByText("English").click();
  await expect(page.getByRole("radio", { name: "English" })).toBeChecked();
  await page
    .getByRole("button", { name: "Start in a clean workspace" })
    .click();
  await expect(page.getByText("No scripts yet")).toBeVisible();
  await importSample(page);
  await reviseSample(page);
}

async function run(phase: string, dataDir: string): Promise<void> {
  const node = readNodeFile(dataDir);
  if (node === null) throw new Error("no running desktop node");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      baseURL: node.nodeUrl,
      locale: "en-US",
    });
    await page.goto(`/?launch=${encodeURIComponent(node.launchToken)}`);
    const status = await page.request.get("/api/local/status?probe=1");
    expect(status.status()).toBe(200);
    expect(await status.json()).toMatchObject({ online: false });
    if (phase === "write") return await writeSample(page);
    if (phase !== "read") throw new RangeError("expected write or read");
    await page
      .getByRole("region", { name: "Continue" })
      .getByText(SAMPLE_TITLE, { exact: true })
      .click();
    await checkReaderCopies(page);
  } finally {
    await browser.close();
  }
}

if (import.meta.main) {
  const [phase, dataDir] = process.argv.slice(2);
  if (!phase || !dataDir)
    throw new RangeError("expected a phase and a fresh desktop data folder");
  await run(phase, dataDir);
}
