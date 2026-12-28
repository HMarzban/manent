import { TOUR, isShown } from "@manent/demo";
import { DOCUMENT_WORDS } from "@manent/ui";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { labelOf, pressKeyOf, runs } from "../support/interface.ts";
import {
  openTourPanel,
  reseedDemo,
  selectTourStep,
  signedInAs,
  waitForDemoRail,
} from "../support/tour.ts";

const tourTab = (page: Page) =>
  page
    .locator("[data-region='side_panel']")
    .getByRole("tabpanel", { name: "Tour" });

const closeSidePanel = (page: Page) =>
  page
    .locator("[data-region='side_panel']")
    .getByRole("button", { name: DOCUMENT_WORDS.closeSidePanel });

const theme = (page: Page) =>
  page.evaluate(() => document.documentElement.getAttribute("data-theme"));

test("New script survives a demo reply queued just before the press", async ({
  page,
}) => {
  await page.clock.install({ time: 0 });
  // The seed check has its own 2.5-second deadline. Hold only the bar's
  // request and let the real seed check finish before pausing the clock.
  await page.addInitScript(() => {
    const send = window.fetch.bind(window);
    const bar = Promise.withResolvers<void>();
    const delivered = Promise.withResolvers<void>();
    Reflect.set(window, "releaseDemoBar", () => {
      bar.resolve();
      return delivered.promise;
    });
    Reflect.set(window, "fetch", async (...args: Parameters<typeof fetch>) => {
      const response = await send(...args);
      if (args[0] === "/api/demo" && !args[1]?.signal) {
        const read = response.json.bind(response);
        response.json = async () => {
          const data = await read();
          await bar.promise;
          delivered.resolve();
          return data;
        };
      }
      return response;
    });
  });
  await signedInAs(page, "dana");
  await expect(
    page.locator('section[aria-label="Projects"] .mn-row').first(),
  ).toBeVisible();
  await page
    .locator('[data-region="title_bar"] [data-tour="library.newScript"]')
    .hover();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem("manent.seed") !== null),
    )
    .toBe(true);
  // Let the reply settle, but hold the scheduled render until the button is down.
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 200);
  await page.evaluate(() => Reflect.get(window, "releaseDemoBar")());
  await expect(page.locator("[data-region='demo_bar']")).toHaveCount(0);
  await page.mouse.down();
  try {
    await page.clock.runFor(100);
  } finally {
    await page.mouse.up();
    await page.clock.resume();
  }
  await expect
    .poll(
      async () =>
        (await runs(page)).filter((id) => id === "library.newScript").length,
    )
    .toBe(1);
  await expect(page).toHaveURL(/\/s\//);
  await waitForDemoRail(page);
});

test("a late demo bar keeps New script under the pressed pointer", async ({
  page,
}) => {
  const release = Promise.withResolvers<void>();
  await page.route("**/api/demo", async (route) => {
    await release.promise;
    await route.continue();
  });
  await signedInAs(page, "sam");
  const button = page.locator("[data-region='title_bar']").getByRole("button", {
    name: labelOf("library.newScript"),
    exact: true,
  });
  await button.hover();
  await page.mouse.down();
  try {
    const reply = page.waitForResponse("**/api/demo");
    release.resolve();
    await (await reply).finished();
    // Hold the button through the reply and the ensuing layout.
    await page.waitForTimeout(200);
  } finally {
    await page.mouse.up();
  }
  await expect(page).toHaveURL(/\/s\//);
  await waitForDemoRail(page);
});

test("the Tour can select a step after Details takes the open side panel", async ({
  page,
}) => {
  const scenario = TOUR.scenarios.find((s) => s.id === "write-true-pages")!;
  await signedInAs(page, scenario.setup.userId, scenario.setup.open);
  await openTourPanel(page);
  await page.locator("[data-tour='tab:details']").click();
  await expect(page.locator("[data-tour='details:numbers']")).toBeVisible();
  await selectTourStep(page, scenario.promise, 0);
  await expect(
    tourTab(page).getByText(scenario.promise, { exact: true }),
  ).toBeVisible();
  await expect(tourTab(page).locator("ol > li > div").first()).toHaveAttribute(
    "aria-current",
    "true",
  );
});

test("the Tour opens the first time a person reaches the Library, and Chapters opens all Tour checks again", async ({
  page,
  request,
}) => {
  // a reset re-seeds every workspace through the real write path, which can take over a minute under CI load
  test.setTimeout(180_000);
  // a first visit is once per person on this server, and earlier tests have had Sam's
  await reseedDemo(request);
  await page.goto("/");
  await page.getByRole("button", { name: /^Sam Okafor/ }).click();
  const library = page.getByRole("heading", { name: "Library" });
  const groups = TOUR.groups.filter((group) =>
    TOUR.scenarios.some((s) => s.group === group && isShown(s)),
  );
  // a Tour that lists no scenario is not opened on its own
  if (groups.length > 0) {
    // its tab names it, so its groups are its only headings
    await expect(tourTab(page).getByRole("heading")).toHaveText(groups);
    // the Tour never takes focus
    await expect(library).toBeFocused();
    await closeSidePanel(page).click();
  } else await expect(library).toBeFocused();
  await expect(tourTab(page)).toHaveCount(0);
  await openTourPanel(page);
  await expect(tourTab(page)).toBeVisible();
  await closeSidePanel(page).click();
  await expect(tourTab(page)).toHaveCount(0);
  // only the first time
  await page.reload();
  await expect(library).toBeFocused();
  await expect(tourTab(page)).toHaveCount(0);
});

test("two tabs as Sam share the theme, and a tab as Dana keeps hers", async ({
  context,
}) => {
  const sam = await context.newPage();
  await signedInAs(sam, "sam");
  await expect(sam.getByRole("heading", { name: "Library" })).toBeFocused();
  await pressKeyOf(sam, "app.palette");
  await sam.keyboard.type("Theme: Dark");
  await sam.keyboard.press("Enter");
  await expect.poll(() => theme(sam)).toBe("dark");
  const samAgain = await context.newPage();
  await signedInAs(samAgain, "sam");
  await expect(
    samAgain.getByRole("heading", { name: "Library" }),
  ).toBeVisible();
  expect(await theme(samAgain)).toBe("dark");
  const dana = await context.newPage();
  await signedInAs(dana, "dana");
  await expect(dana.getByRole("heading", { name: "Library" })).toBeVisible();
  expect(await theme(dana)).toBe(null);
});
