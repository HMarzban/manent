// Stories that need approval: nothing reaches the prompter on its own, approved words stay until the story is approved again.
import { readFile } from "node:fs/promises";
import { docPath, seedDoc } from "@manent/demo";
import {
  PROMPTER_APPROVAL_WORDS,
  PROMPTER_WINDOW_WORDS,
  PROMPTER_WORDS,
  RUNDOWN_SEND_WORDS,
} from "@manent/ui";
import { expect, test } from "@playwright/test";
import { settled } from "../editor/support.ts";
import { readStatus } from "../offline/support.ts";
import { togglePanel } from "../support/interface.ts";
import { reseedDemo, signedInAs } from "../support/tour.ts";

const RUNDOWN_KEY = "medium/the-late-desk/rundowns/day";
const STORY_KEY = "medium/the-late-desk/monologue";
const STORY_TITLE = "Monologue";
/** Longer than the 2 s of quiet after which a story is sent on its own. */
const PAST_AUTOMATIC_SEND_MS = 4_000;

test("a story that needs approval reaches the prompter only when it is approved", async ({
  browser,
  request,
}) => {
  test.setTimeout(120_000);
  // an approval given by an earlier run would still hold
  await reseedDemo(request);
  const addition = ` And the harbour bell rang ${crypto.randomUUID().slice(0, 8)}.`;
  const producerContext = await browser.newContext();
  const writerContext = await browser.newContext();
  try {
    const rundown = await producerContext.newPage();
    await rundown.setViewportSize({ width: 1440, height: 900 });
    await signedInAs(rundown, "ana", `${docPath(RUNDOWN_KEY)}?panels=closed`);
    const storyCell = rundown
      .locator('[role="gridcell"][data-col-id="segment"]')
      .filter({ hasText: STORY_TITLE })
      .first();
    const rowId = await storyCell.getAttribute("data-row-id");
    const prompterCell = rundown.locator(
      `[role="gridcell"][data-row-id="${rowId!}"][data-col-id="prompter"]`,
    );
    await expect(prompterCell).toContainText(PROMPTER_WORDS.onPrompter);

    const prompter = await producerContext.newPage();
    await signedInAs(
      prompter,
      "ana",
      `/s/${seedDoc(RUNDOWN_KEY).docId}/prompter`,
    );
    await expect(prompter.locator("[data-tour='prompter:feed']")).toContainText(
      PROMPTER_WINDOW_WORDS.live,
    );
    const onGlass = prompter.locator(`[data-prompter-story="${rowId!}"]`);
    await expect(onGlass).toBeVisible();

    await rundown.bringToFront();
    await togglePanel(rundown, "view.sidePanel");
    const rule = rundown.getByRole("switch", {
      name: PROMPTER_APPROVAL_WORDS.ruleLabel,
    });
    await rule.click();
    await expect(rule).toBeChecked();
    await expect(prompterCell).toContainText(
      PROMPTER_APPROVAL_WORDS.notApproved,
    );
    await expect(onGlass).toHaveCount(0);

    const approve = prompterCell.getByRole("button", {
      name: PROMPTER_APPROVAL_WORDS.approveRowLabel(STORY_TITLE),
    });
    await approve.click();
    await expect(prompterCell).toContainText(PROMPTER_APPROVAL_WORDS.approved);
    await expect(onGlass).toBeVisible();
    const approvedText = await onGlass.innerText();

    const writer = await writerContext.newPage();
    await signedInAs(writer, "ana", `${docPath(STORY_KEY)}?panels=closed`);
    const line = writer
      .locator("[data-editor-host] [data-type='dialogue']")
      .first();
    await line.click();
    await writer.keyboard.press("End");
    await writer.keyboard.type(addition);
    await settled(writer);
    await expect.poll(() => readStatus(writer)).toBe("Saved · Synced");

    await expect(prompterCell).toContainText(PROMPTER_APPROVAL_WORDS.changed);
    const file = await producerContext.newPage();
    await signedInAs(
      file,
      "ana",
      `/s/${seedDoc(RUNDOWN_KEY).docId}/send/export?as=prompter_text`,
    );
    await expect(
      file.getByText(PROMPTER_APPROVAL_WORDS.leftOutOfText(9)),
    ).toBeVisible();
    const [download] = await Promise.all([
      file.waitForEvent("download"),
      file
        .getByRole("button", { name: RUNDOWN_SEND_WORDS.exportTitle(1) })
        .click(),
    ]);
    const exported = await readFile(await download.path(), "utf8");
    expect(exported).toMatch(/^2 {2}Monologue\n/);
    expect(exported).not.toContain(addition.trim());
    expect(exported.match(/^\d+ {2}/gm)).toEqual(["2  "]);

    await rundown.waitForTimeout(PAST_AUTOMATIC_SEND_MS);
    expect(await onGlass.innerText()).toBe(approvedText);

    await approve.click();
    await expect(prompterCell).toContainText(PROMPTER_APPROVAL_WORDS.approved);
    await expect(onGlass).toContainText(addition.trim().slice(0, 24));

    await rule.click();
    await expect(rule).not.toBeChecked();
    await expect(prompterCell).toContainText(PROMPTER_WORDS.onPrompter);
  } finally {
    await writerContext.close();
    await producerContext.close();
  }
});
