import { DEMO_WORKSPACES } from "@manent/demo";
import { WORKSPACE_WORDS } from "@manent/ui";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { pressKeyOf } from "../support/interface.ts";
import { signedInAs } from "../support/tour.ts";

const DOCUMENT_PATH = new RegExp(
  "/s/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
);

/** The key that moves focus forward; WebKit on macOS, as Safari does, tabs to a button only with Option held. */
const tabKey = (browserName: string): string =>
  browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";

const focused = (page: Page) => page.locator(":focus");

/** What the focused element reads as: a field's name, else its text, else its aria-label for icon-only buttons. */
const focusedText = (page: Page): Promise<string> =>
  focused(page).evaluate((element) =>
    element instanceof HTMLInputElement
      ? (element.getAttribute("aria-label") ?? "")
      : element.textContent || element.getAttribute("aria-label") || "",
  );

// a new script left with no text and its first name is taken out of the Library when it is left
const editable = (page: Page) =>
  page.locator("[data-region='page'] [contenteditable='true']");

test("as Dana the switcher shows both workspaces, and New script opens an untitled script", async ({
  page,
}) => {
  const second = DEMO_WORKSPACES.find((w) => w.id === "heavy")?.name ?? "";
  await signedInAs(page, "dana");
  await page
    .getByRole("button", { name: "Writers' room", exact: true })
    .click();
  const items = page.getByRole("menuitem");
  await expect(items).toHaveCount(3);
  await expect(items.nth(0)).toContainText("Writers' room");
  await expect(items.nth(0)).toHaveAttribute("aria-current", "true");
  await expect(items.nth(1)).toContainText(second);
  await expect(items.nth(2)).toContainText(WORKSPACE_WORDS.title);
  await page.keyboard.press("Escape");
  await page
    .locator('[data-region="title_bar"]')
    .getByRole("button", { name: "New script", exact: true })
    .click();
  await expect(page).toHaveURL(DOCUMENT_PATH);
  await expect(page).toHaveTitle("Untitled script — Dana Reyes — Manent demo");
  // New script puts focus on the page at the caret
  await expect(editable(page)).toBeFocused();
  await page.keyboard.type("The tide turns.");
  await expect(editable(page)).toContainText(/the tide turns/i);
  await page.getByRole("button", { name: "‹ Library" }).click();
  await expect(page.getByRole("region", { name: "Continue" })).toContainText(
    "Untitled script",
  );
});

test("a new script holds focus on the page while its fonts load, then takes the first keys", async ({
  browser,
}) => {
  const context = await browser.newContext({ serviceWorkers: "block" });
  try {
    const page = await context.newPage();
    await page.route("**/courier-prime-*.woff2", () => {});
    await signedInAs(page, "dana");
    await page
      .locator('[data-region="title_bar"]')
      .getByRole("button", { name: "New script", exact: true })
      .click();
    await expect(page).toHaveURL(DOCUMENT_PATH);
    const region = page.locator("[data-region='page']");
    await expect(region.locator(".mn-pages")).toHaveAttribute(
      "data-fonts",
      "loading",
    );
    // Escape returns to the page even if the editor has already mounted but is still hidden.
    await page.getByRole("button", { name: "‹ Library" }).press("Escape");
    await expect(region).toBeFocused();
    await expect(editable(page)).toBeFocused();
    await page.keyboard.type("The tide turns.");
    await expect(editable(page)).toHaveText(/the tide turns\./i);
  } finally {
    await context.close();
  }
});

test("focus moved elsewhere as the switcher closes stays there, and the field takes what is typed", async ({
  page,
}) => {
  await signedInAs(page, "dana");
  const switcher = page.getByRole("button", {
    name: "Writers' room",
    exact: true,
  });
  await switcher.click();
  await expect(page.getByRole("menuitem")).toHaveCount(3);
  // a press outside closes the menu, and the palette opens while the menu is still fading out
  await page.mouse.click(8, 400);
  await pressKeyOf(page, "app.palette");
  const field = page.getByRole("combobox");
  await expect(field).toBeFocused();
  // the palette takes focus straight back, so the switcher counts each time focus reaches it
  await switcher.evaluate((button) => {
    button.dataset["reached"] = "0";
    button.addEventListener("focus", () => {
      button.dataset["reached"] = String(Number(button.dataset["reached"]) + 1);
    });
  });
  await expect(page.getByRole("menu")).toHaveCount(0);
  await page.keyboard.type("tide");
  await expect(field).toHaveValue("tide");
  await expect(field).toBeFocused();
  await expect(switcher).toHaveAttribute("data-reached", "0");
});

test("the first workspace list leaves keyboard focus on New project while the index arrives", async ({
  page,
  browserName,
}) => {
  const ticket = Promise.withResolvers<void>();
  const requested = page.waitForRequest("**/api/ws-ticket");
  await page.route("**/api/ws-ticket", async (route) => {
    await ticket.promise;
    await route.continue();
  });
  try {
    await signedInAs(page, "priya");
    await requested;
    await expect(page.getByRole("heading", { name: "Library" })).toBeFocused();
    await expect(
      page.getByRole("button", { name: "Writers' room", exact: true }),
    ).toBeVisible();
    const order = [];
    for (let press = 0; press < 5; press++) {
      await page.keyboard.press(tabKey(browserName));
      order.push(await focusedText(page));
    }
    expect(order).toEqual([
      "Writers' room",
      "Search this workspace",
      "Import…",
      "New script",
      "New project",
    ]);
    await expect(page.getByText("No scripts yet")).toHaveCount(0);
  } finally {
    ticket.resolve();
  }
  await expect(
    page
      .getByRole("region", { name: "Projects", exact: true })
      .locator(".mn-row")
      .first(),
  ).toBeVisible();
  await expect(focused(page)).toHaveText("New project");
  await page.keyboard.press("Enter");
  await expect(focused(page)).toContainText("Film");
});

test("a scrolling folder list takes Tab straight to the first folder", async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1280, height: 380 });
  await signedInAs(page, "priya");
  const tree = page.locator("[data-tour='library:folders']");
  await expect(tree).toContainText("Broadcast");
  await expect
    .poll(() => tree.evaluate((el) => el.scrollHeight > el.clientHeight))
    .toBe(true);
  const rail = page.locator("[data-region='left_panel']");
  await rail
    .getByRole("button", { name: /^Private/ })
    .press(tabKey(browserName));
  await expect(focused(page)).toHaveText("Broadcast2");
});

test("the Library is reached by keys alone", async ({ page, browserName }) => {
  const tab = tabKey(browserName);
  // a writer: a reader of the workspace cannot add a project to it
  await signedInAs(page, "priya");
  const heading = page.getByRole("heading", { name: "Library" });
  await expect(heading).toBeFocused();
  // the switcher is drawn once the server has listed the person's workspaces
  await expect(
    page.getByRole("button", { name: "Writers' room", exact: true }),
  ).toBeVisible();
  // a first project, made with keys: New project, after the search field, Import… and New script, then its first card
  for (let press = 0; press < 5; press++) await page.keyboard.press(tab);
  await expect(focused(page)).toHaveText("New project");
  await page.keyboard.press("Enter");
  await expect(focused(page)).toContainText("Film");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(DOCUMENT_PATH);
  // the document's screen has replaced the Library, with focus at the caret
  await expect(heading).toHaveCount(0);
  await expect(editable(page)).toBeFocused();
  await page.keyboard.type("The tide turns.");
  await expect(editable(page)).toContainText(/the tide turns/i);
  await page.goBack();
  await expect(heading).toBeFocused();
  // the title bar, then the side rail: Continue, Favourites, Private, the folder tree and loose projects (with each row's menu),
  // New folder, Trash, and then the first Continue row
  const order: string[] = [];
  const continueRow = /^Untitled scriptUntitled film( \d+)? · Film/;
  for (let press = 0; press < 60; press++) {
    await page.keyboard.press(tab);
    const label = await focusedText(page);
    order.push(label);
    if (continueRow.test(label)) break;
  }
  expect(order.slice(0, 17)).toEqual([
    "Writers' room",
    "Search this workspace",
    "Import…",
    "New script",
    "New project",
    "PN",
    "Continue",
    "Favourites4",
    "Private2",
    "Broadcast2",
    "Broadcast",
    "Broadcast — row menu",
    "Scripted3",
    "Scripted",
    "Scripted — row menu",
    // the project is numbered after the film projects the workspace holds already
    expect.stringMatching(/^Untitled film( \d+)?$/),
    expect.stringMatching(/^Untitled film( \d+)? — row menu$/),
  ]);
  expect(order.slice(-3)).toEqual([
    "New folder",
    "Trash",
    // the row ends with where the script is, which changes as it syncs
    expect.stringMatching(continueRow),
  ]);
});
