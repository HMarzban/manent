// The Tour's production-nightly scenario: Dana opens Send draft on 305 and sees Full draft marked against Network run-through draft.
import { seedDoc } from "@manent/demo";
import { DOCUMENT_WORDS, DRAFTS_WORDS } from "@manent/ui";
import { expect, test } from "@playwright/test";
import { E2E_PORT } from "../support/ports.ts";
import {
  HEAVY_READY_MS,
  expectEvidence,
  selectTourStep,
  tourScenario,
  waitForHeavyWorkspace,
} from "../support/tour.ts";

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

tourScenario("production-nightly", async ({ page, scenario, step }) => {
  await selectTourStep(page, scenario.promise, 0);
  await page
    .getByRole("button", {
      name: DOCUMENT_WORDS.titleMenu(seedDoc("heavy/h25/305").title),
    })
    .click();
  await (await step(0)).click();
  const whatRow = await step(1);
  await expect(whatRow).toContainText(DRAFTS_WORDS.fullDraft);
  await expect(whatRow).toContainText(
    DRAFTS_WORDS.markedAgainstLastSent("Network run-through draft"),
  );
  await expectEvidence([page], scenario);
});
