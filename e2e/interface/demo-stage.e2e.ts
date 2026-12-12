// Unified 38 px Live Demo Tour Rail in the real browser: Idle & Active modes, Chapters popover + All 93 checks…,
// 3-band Controls popover, Live timings instrument, 1-click Online/Offline pill, Copy link & session isolation,
// crisp DEMO dot & subtle persona chip, top-right floating Find & Replace, Tour Spotlight & auto-scroll,
// zero page occlusion, responsive fit, Hide/Show top-centre tab, and Axe WCAG 2.2 AA audits in Light & Dark.
import AxeBuilder from "@axe-core/playwright";
import { DEMO_SHOWCASE_CHAPTERS, docPath } from "@manent/demo";
import type { WritersResponse } from "@manent/sync-protocol";
import {
  DEMO_WORDS,
  DOCUMENT_WORDS,
  FIND_WORDS,
  SHOWCASE_WORDS,
  TOUR_WORDS,
} from "@manent/ui";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { settled } from "../editor/support.ts";
import { pressKeyOf } from "../support/interface.ts";
import { signedInAs } from "../support/tour.ts";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag22aa"];

async function expectDemoAxeClean(page: Page): Promise<void> {
  // Wait for popover entrance animations (fade-in-0) to settle before sampling contrast
  await page.waitForFunction(() =>
    [...document.querySelectorAll("[data-surface='demo']")].every(
      (el) =>
        getComputedStyle(el).opacity === "1" &&
        el.getAnimations().every((a) => a.playState !== "running"),
    ),
  );
  const results = await new AxeBuilder({ page })
    .include("[data-surface='demo']")
    .exclude("[data-base-ui-focus-guard]")
    .withTags(AXE_TAGS)
    .analyze();
  expect(results.violations).toEqual([]);
}

function trackErrors(page: Page): {
  readonly consoleErrors: string[];
  readonly pageErrors: string[];
} {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => {
    pageErrors.push(String(err));
  });
  return { consoleErrors, pageErrors };
}

async function expectRailSingleRow(demoBar: Locator): Promise<void> {
  const metrics = await demoBar.evaluate((el) => ({
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
    height: el.getBoundingClientRect().height,
  }));
  expect(metrics.height).toBeLessThanOrEqual(42);
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 2);
}

test("Unified Demo Tour Rail handles Idle and Active modes, DEMO badge, persona chip, 1-click Online/Offline, Copy link & session isolation, Controls, Hide/Show, responsive fit and Axe Light & Dark", async ({
  page,
  context,
  browserName,
}) => {
  test.setTimeout(150_000);
  if (browserName === "chromium") {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  } else {
    // WebKit and Firefox reject Chromium's clipboard permission names; intercept writeText so we still assert exact URLs.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async (text: string) => {
            Reflect.set(window, "__copiedText", text);
          },
          readText: async () =>
            String(Reflect.get(window, "__copiedText") ?? ""),
        },
      });
    });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  const shotDir = process.env.POLISH_SHOT_DIR ?? null;
  const errors = trackErrors(page);

  await signedInAs(page, "dana");
  await expect(page.getByRole("heading", { name: "Library" })).toBeVisible();

  const demoBar = page.getByRole("region", { name: DEMO_WORDS.demo });
  await expect(demoBar).toBeVisible();

  // 1. Idle mode on Library: single 38 px row, crisp DEMO dot, subtle persona chip, 1-click Online pill, zero occlusion
  const barBox = await demoBar.boundingBox();
  expect(barBox).not.toBeNull();
  expect(barBox!.height).toBeLessThanOrEqual(42);
  const headingBox = await page
    .getByRole("heading", { name: "Library" })
    .boundingBox();
  expect(headingBox).not.toBeNull();
  expect(barBox!.y + barBox!.height).toBeLessThanOrEqual(headingBox!.y + 1);

  // Fix 3: DEMO tag crisp currentColor dot (zero invisible front hole) & subtle persona chip inside the 38 px rail
  const demoTagMetrics = await demoBar.evaluate((bar) => {
    const tag = bar.querySelector<HTMLElement>(".mn-demo-tag[data-fill]");
    const dot = tag?.querySelector<HTMLElement>(".mn-demo-dot") ?? null;
    if (tag === null || dot === null) return null;
    const tagStyle = getComputedStyle(tag);
    const dotStyle = getComputedStyle(dot);
    const tagRect = tag.getBoundingClientRect();
    const dotRect = dot.getBoundingClientRect();
    return {
      tagColor: tagStyle.color,
      tagBg: tagStyle.backgroundColor,
      dotBg: dotStyle.backgroundColor,
      dotTone: dot.getAttribute("data-tone"),
      dotWidth: dotRect.width,
      dotHeight: dotRect.height,
      dotLeftGap: dotRect.left - tagRect.left,
      tagHeight: tagRect.height,
    };
  });
  expect(demoTagMetrics).not.toBeNull();
  expect(demoTagMetrics!.dotTone).toBeNull();
  expect(demoTagMetrics!.dotBg).toBe(demoTagMetrics!.tagColor);
  expect(demoTagMetrics!.dotBg).not.toBe(demoTagMetrics!.tagBg);
  expect(demoTagMetrics!.dotWidth).toBeGreaterThanOrEqual(4);
  expect(demoTagMetrics!.dotHeight).toBeGreaterThanOrEqual(4);
  expect(demoTagMetrics!.dotLeftGap).toBeGreaterThanOrEqual(4);
  expect(demoTagMetrics!.dotLeftGap).toBeLessThanOrEqual(12);
  expect(demoTagMetrics!.tagHeight).toBeLessThanOrEqual(barBox!.height);

  const personaChip = demoBar.locator(".mn-demo-person-chip");
  const personaAvatar = demoBar.locator(".mn-demo-person-avatar");
  await expect(personaChip).toBeVisible();
  await expect(personaAvatar).toBeVisible();
  const chipBox = await personaChip.boundingBox();
  const avatarBox = await personaAvatar.boundingBox();
  expect(chipBox).not.toBeNull();
  expect(avatarBox).not.toBeNull();
  expect(chipBox!.y).toBeGreaterThanOrEqual(barBox!.y - 1);
  expect(chipBox!.y + chipBox!.height).toBeLessThanOrEqual(
    barBox!.y + barBox!.height + 1,
  );
  expect(avatarBox!.width).toBeLessThanOrEqual(22);
  expect(avatarBox!.height).toBeLessThanOrEqual(22);

  // Fix 4: 1-click Connection state pill shows current state (Online -> Offline -> Online)
  const connToggle = demoBar.locator("[data-connection-toggle]");
  await expect(connToggle).toBeVisible();
  await expect(connToggle).toHaveAttribute("data-connection-toggle", "online");
  await expect(connToggle).toHaveText(DEMO_WORDS.online);
  expect(await connToggle.getAttribute("aria-pressed")).toBeNull();
  await connToggle.click();
  await expect(connToggle).toHaveAttribute("data-connection-toggle", "offline");
  await expect(connToggle).toHaveAttribute("data-tone", "attention");
  await expect(connToggle).toHaveText(DEMO_WORDS.offline);
  await expect(demoBar).toContainText(SHOWCASE_WORDS.offlineLocal);
  await expectRailSingleRow(demoBar);
  await connToggle.click();
  await expect(connToggle).toHaveAttribute("data-connection-toggle", "online");
  await expect(connToggle).toHaveText(DEMO_WORDS.online);
  await expectRailSingleRow(demoBar);

  const chaptersTrigger = demoBar.getByRole("button", {
    name: SHOWCASE_WORDS.chooseChapter,
  });
  await expect(chaptersTrigger).toBeVisible();
  await expect(chaptersTrigger).toContainText(
    SHOWCASE_WORDS.idlePill(DEMO_SHOWCASE_CHAPTERS.length),
  );
  await expect(
    demoBar.getByRole("button", { name: SHOWCASE_WORDS.startTourLabel }),
  ).toBeVisible();
  await expect(demoBar).toContainText(SHOWCASE_WORDS.roles.dana.name);
  await expect(demoBar).toContainText(SHOWCASE_WORDS.roles.dana.role);
  await expect(demoBar).toContainText(SHOWCASE_WORDS.idleHint);
  await expect(demoBar.locator(".mn-demo-writers-quick")).toHaveCount(0);

  // 2. Chapters popover lists all 3 acts, all 11 chapters and All 93 checks…
  await chaptersTrigger.click();
  const popover = page
    .locator("[data-slot='popover-content'][data-surface='demo']")
    .first();
  await expect(popover).toBeVisible();
  await expect(popover).toContainText(SHOWCASE_WORDS.liveTourHeading);
  await expect(popover).toContainText(SHOWCASE_WORDS.acts.craft);
  await expect(popover).toContainText(SHOWCASE_WORDS.acts.formats);
  await expect(popover).toContainText(SHOWCASE_WORDS.acts.scale);
  for (const chapter of DEMO_SHOWCASE_CHAPTERS) {
    const copy =
      SHOWCASE_WORDS.chapters[
        chapter.id as keyof typeof SHOWCASE_WORDS.chapters
      ];
    await expect(popover).toContainText(copy.title);
  }
  const allChecksBtn = popover.getByRole("button", {
    name: /^Open all \d+ Tour checks$/,
  });
  await expect(allChecksBtn).toBeVisible();
  await expectDemoAxeClean(page);

  // Clicking All 93 checks… opens the legacy Tour side panel cleanly
  await allChecksBtn.click();
  const tourPanel = page
    .locator("[data-region='side_panel']")
    .getByRole("tabpanel", { name: DOCUMENT_WORDS.tourTab });
  await expect(tourPanel).toBeVisible();
  await page
    .locator("[data-region='side_panel']")
    .getByRole("button", { name: DOCUMENT_WORDS.closeSidePanel })
    .click();
  await expect(tourPanel).toHaveCount(0);

  // 3. Live timings instrument popover works on Library and passes Axe
  const liveBtn = demoBar.getByRole("button", { name: DEMO_WORDS.timings });
  await liveBtn.click();
  await expect(popover).toBeVisible();
  await expect(popover).toContainText(DEMO_WORDS.connectionHeading);
  await expect(popover).toContainText(DEMO_WORDS.speedHeading);
  await expect(popover).toContainText(DEMO_WORDS.speedBudget);
  await expectDemoAxeClean(page);
  await page.keyboard.press("Escape");
  await expect(popover).toHaveCount(0);

  // 4. 3-band Controls popover on Library: zero dead end via Jump to Ch. 3 Writers' room
  const controlsBtn = demoBar.getByRole("button", {
    name: DEMO_WORDS.proofLab,
  });
  await controlsBtn.click();
  await expect(popover).toBeVisible();
  await expect(popover).toContainText(DEMO_WORDS.scopeWindow);
  await expect(popover).toContainText(DEMO_WORDS.scopeScript);
  await expect(popover).toContainText(DEMO_WORDS.scopeAll);
  await expect(popover).toContainText(DEMO_WORDS.allWindowsNote);
  await expect(popover).toContainText(SHOWCASE_WORDS.controls.themeHeading);
  await expect(popover).toContainText(SHOWCASE_WORDS.controls.playback);
  await expect(popover).toContainText(SHOWCASE_WORDS.controls.autoAdvance);
  await expect(
    popover.getByRole("button", {
      name: SHOWCASE_WORDS.startCleanWorkspaceLabel,
    }),
  ).toBeVisible();
  await expectDemoAxeClean(page);

  const jumpCh3 = popover.getByRole("button", {
    name: SHOWCASE_WORDS.controls.jumpToWritersRoom,
  });
  await expect(jumpCh3).toBeVisible();
  await jumpCh3.click();

  // 5. Active mode on live screenplay: Prev / Chapter pill / Next / Transport, wide-desktop Writers quick toggle, zero page occlusion
  await expect(page.locator("[data-tour='page']")).toBeVisible({
    timeout: 15_000,
  });
  const activeChaptersBtn = demoBar.getByRole("button", {
    name: SHOWCASE_WORDS.chooseChapterOf(3, DEMO_SHOWCASE_CHAPTERS.length),
  });
  await expect(activeChaptersBtn).toBeVisible();
  await expect(activeChaptersBtn).toContainText(
    SHOWCASE_WORDS.chapterPill(
      2,
      DEMO_SHOWCASE_CHAPTERS.length,
      SHOWCASE_WORDS.chapters["showcase-writers-room"].title,
    ),
  );
  const prevBtn = demoBar.getByRole("button", {
    name: SHOWCASE_WORDS.prevLabel,
  });
  const nextBtn = demoBar.getByRole("button", {
    name: SHOWCASE_WORDS.nextLabel,
  });
  await expect(prevBtn).toBeEnabled();
  await expect(nextBtn).toBeEnabled();

  // Pause active chapter before probing layout & offline control
  const pauseBtn = demoBar.getByRole("button", {
    name: SHOWCASE_WORDS.pauseLabel,
  });
  if (await pauseBtn.isVisible().catch(() => false)) {
    await pauseBtn.click();
  }
  await expect(
    demoBar.getByRole("button", { name: SHOWCASE_WORDS.resumeLabel }),
  ).toBeVisible();

  const activeBarBox = await demoBar.boundingBox();
  const pageBox = await page.locator("[data-region='page']").boundingBox();
  expect(activeBarBox).not.toBeNull();
  expect(pageBox).not.toBeNull();
  expect(activeBarBox!.height).toBeLessThanOrEqual(42);
  expect(activeBarBox!.y + activeBarBox!.height).toBeLessThanOrEqual(
    pageBox!.y + 1,
  );

  // Prev / Next step cleanly between chapters
  await prevBtn.click();
  await expect(
    demoBar.getByRole("button", {
      name: SHOWCASE_WORDS.chooseChapterOf(2, DEMO_SHOWCASE_CHAPTERS.length),
    }),
  ).toBeVisible();
  await nextBtn.click();
  await expect(activeChaptersBtn).toBeVisible();
  await expect(
    page.locator("[data-tour='page'] [data-type='action']").first(),
  ).toBeVisible({ timeout: 15_000 });

  // Pause before toggling Offline manually so chapter writers do not collide
  if (await pauseBtn.isVisible().catch(() => false)) {
    await pauseBtn.click();
  }

  // Stop any demo writers from Ch. 03 via Controls, then test 1-click Offline, Copy link, session isolation & Go online
  // The button can still be absent while the first poll after Pause is in flight.
  const writersPoll = page.waitForResponse("**/api/demo/writers/running", {
    timeout: 5_000,
  });
  await controlsBtn.click();
  await expect(popover).toBeVisible();
  const stopWritersBtn = popover.getByRole("button", {
    name: DEMO_WORDS.stopWriters,
  });
  const response = await writersPoll;
  expect(response.ok()).toBe(true);
  const writers: WritersResponse = await response.json();
  if (writers.asked > 0) await stopWritersBtn.click();
  await expect(stopWritersBtn).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(popover).toHaveCount(0);

  // Switch Offline via direct 1-click Connection state pill on an active script
  await expect(connToggle).toHaveAttribute("data-connection-toggle", "online");
  await connToggle.click();
  await expect(connToggle).toHaveAttribute("data-connection-toggle", "offline");
  await expect(connToggle).toHaveAttribute("data-tone", "attention");
  await expect(connToggle).toHaveText(DEMO_WORDS.offline);
  await expect(demoBar).toContainText(SHOWCASE_WORDS.offlineLocal);
  const reconnectBtn = demoBar.getByRole("button", {
    name: DEMO_WORDS.reconnect,
    exact: true,
  });
  await expect(reconnectBtn).toBeVisible();

  // Fix 2: Controls ▾ shows Copy link beside Open second window; clipboard gets ?person=...&panels=closed
  await controlsBtn.click();
  await expect(popover).toBeVisible();
  const openSecondBtn = popover.getByRole("button", {
    name: /^Open second window as /,
  });
  const copyLinkBtn = popover.getByRole("button", {
    name: /^Copy link to open as /,
  });
  await expect(openSecondBtn).toBeVisible();
  await expect(copyLinkBtn).toBeVisible();
  await expect(copyLinkBtn).toContainText(SHOWCASE_WORDS.controls.copyLink);
  await page.waitForFunction(() =>
    [...document.querySelectorAll("[data-surface='demo']")].every(
      (el) =>
        getComputedStyle(el).opacity === "1" &&
        el.getAnimations().every((a) => a.playState !== "running"),
    ),
  );
  const openSecondBox = await openSecondBtn.boundingBox();
  const copyLinkBox = await copyLinkBtn.boundingBox();
  expect(openSecondBox).not.toBeNull();
  expect(copyLinkBox).not.toBeNull();
  expect(copyLinkBox!.x).toBeGreaterThanOrEqual(
    openSecondBox!.x + openSecondBox!.width - 2,
  );
  expect(Math.abs(copyLinkBox!.y - openSecondBox!.y)).toBeLessThan(12);
  if (shotDir !== null) {
    await page.screenshot({ path: `${shotDir}/fix-02-offline-controls.png` });
  }
  await copyLinkBtn.click();
  await expect(
    popover.getByRole("button", {
      name: SHOWCASE_WORDS.controls.copiedLink,
      exact: true,
    }),
  ).toBeVisible();
  const copiedText = await page.evaluate(() => navigator.clipboard.readText());
  const copiedUrl = new URL(copiedText);
  expect(copiedUrl.searchParams.get("person")).toBeTruthy();
  expect(copiedUrl.searchParams.get("panels")).toBe("closed");

  // Pin Dark while Offline in Tab 1, then verify real Open second window & copied URL start cleanly isolated
  await popover
    .getByRole("button", { name: SHOWCASE_WORDS.controls.themeDark })
    .click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.getAttribute("data-theme")),
    )
    .toBe("dark");
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          document.getAnimations().every((animation) => {
            const effect = animation.effect;
            if (!(effect instanceof KeyframeEffect)) return true;
            const pseudo = effect.pseudoElement ?? "";
            return (
              !pseudo.startsWith("::view-transition") ||
              animation.playState !== "running"
            );
          }),
        ),
      { timeout: 10_000 },
    )
    .toBe(true);
  const [openedCompanion] = await Promise.all([
    context.waitForEvent("page"),
    openSecondBtn.click(),
  ]);
  try {
    await openedCompanion.waitForURL((at) => !at.searchParams.has("person"), {
      waitUntil: "domcontentloaded",
      timeout: 20_000,
    });
    const companionBar = openedCompanion.getByRole("region", {
      name: DEMO_WORDS.demo,
    });
    const companionConn = companionBar.locator("[data-connection-toggle]");
    await expect(companionConn).toHaveAttribute(
      "data-connection-toggle",
      "online",
      { timeout: 15_000 },
    );
    await expect(companionConn).toHaveText(DEMO_WORDS.online);
    const companionIsolation = await openedCompanion.evaluate(() => ({
      theme: document.documentElement.getAttribute("data-theme"),
      appearancePin: window.sessionStorage.getItem("manent.demo.appearance"),
      connectionPin: window.sessionStorage.getItem("manent.demo.connection"),
    }));
    expect(companionIsolation.theme).not.toBe("dark");
    expect(companionIsolation.appearancePin).toBeNull();
    expect(companionIsolation.connectionPin).toBeNull();
  } finally {
    await openedCompanion.close();
  }

  // Opening the copied companion URL directly also starts cleanly Online without inheriting Tab 1's state
  const pastedCompanion = await context.newPage();
  try {
    await pastedCompanion.goto(copiedUrl.href, {
      waitUntil: "domcontentloaded",
    });
    await pastedCompanion.waitForURL((at) => !at.searchParams.has("person"), {
      waitUntil: "domcontentloaded",
      timeout: 20_000,
    });
    const pastedConn = pastedCompanion
      .getByRole("region", { name: DEMO_WORDS.demo })
      .locator("[data-connection-toggle]");
    await expect(pastedConn).toHaveAttribute(
      "data-connection-toggle",
      "online",
      { timeout: 15_000 },
    );
    expect(
      await pastedCompanion.evaluate(() =>
        document.documentElement.getAttribute("data-theme"),
      ),
    ).not.toBe("dark");
  } finally {
    await pastedCompanion.close();
  }

  // Restore Tab 1 to Light while still Offline, verify offline typing + reconnect
  await controlsBtn.click();
  await expect(popover).toBeVisible();
  await popover
    .getByRole("button", { name: SHOWCASE_WORDS.controls.themeLight })
    .click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.getAttribute("data-theme")),
    )
    .toBe("light");
  await page.keyboard.press("Escape");
  await expect(popover).toHaveCount(0);

  const firstAction = page
    .locator("[data-tour='page'] [data-type='action']")
    .first();
  await expect(firstAction).toBeVisible();
  await firstAction.click();
  await settled(page);
  await page.keyboard.type(" Fog settles on the quay.");
  await reconnectBtn.click();
  await expect(demoBar).toContainText(SHOWCASE_WORDS.feedback.online);
  await expect(connToggle).toHaveAttribute("data-connection-toggle", "online");

  // 6. Hide demo bar collapses to a top-centre restore tab that clears both Title Bar edges
  await demoBar.getByRole("button", { name: DEMO_WORDS.hideDemoBar }).click();
  const restoreTab = demoBar.getByRole("button", {
    name: DEMO_WORDS.showDemoBar,
  });
  await expect(restoreTab).toBeVisible();
  const tabBox = await restoreTab.boundingBox();
  const viewport = page.viewportSize()!;
  expect(tabBox).not.toBeNull();
  const tabCenterX = tabBox!.x + tabBox!.width / 2;
  expect(Math.abs(tabCenterX - viewport.width / 2)).toBeLessThan(16);
  await restoreTab.click();
  await expect(controlsBtn).toBeVisible();

  // 7. Dark mode: switch via Controls ▾ Dark button + emulateMedia dark, audit Controls & Chapters popovers with Axe
  await page.emulateMedia({ colorScheme: "dark" });
  await controlsBtn.click();
  await expect(popover).toBeVisible();
  await popover
    .getByRole("button", { name: SHOWCASE_WORDS.controls.themeDark })
    .click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.getAttribute("data-theme")),
    )
    .toBe("dark");
  await expect(popover.locator("input[type='range']")).toBeVisible();
  await expect(popover.getByRole("button", { name: "Reorganise" })).toHaveCount(
    0,
  );
  await expectDemoAxeClean(page);
  await page.keyboard.press("Escape");
  await expect(popover).toHaveCount(0);

  await activeChaptersBtn.click();
  await expect(popover).toBeVisible();
  await expectDemoAxeClean(page);
  await page.keyboard.press("Escape");
  await expect(popover).toHaveCount(0);

  // Restore Light mode cleanly
  await controlsBtn.click();
  await expect(popover).toBeVisible();
  await popover
    .getByRole("button", { name: SHOWCASE_WORDS.controls.themeLight })
    .click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.getAttribute("data-theme")),
    )
    .toBe("light");
  await page.keyboard.press("Escape");
  await page.emulateMedia({ colorScheme: "light" });

  // 8. Responsive layout checks (1024×768 tablet-desktop & 390×844 mobile), both Online and Offline
  for (const size of [
    { width: 1024, height: 768 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(size);
    await expectRailSingleRow(demoBar);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await connToggle.click();
  await expect(connToggle).toHaveAttribute("data-connection-toggle", "offline");
  for (const size of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(size);
    await expectRailSingleRow(demoBar);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await connToggle.click();
  await expect(connToggle).toHaveAttribute("data-connection-toggle", "online");

  expect(errors.consoleErrors).toEqual([]);
  expect(errors.pageErrors).toEqual([]);
});

test("Floating Chrome-style Find & Replace shifts page 0 px, clears Side Panel, and Tour write-game-script pinpoints PIKE: FLAT · CAL: STUNG", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const shotDir = process.env.POLISH_SHOT_DIR ?? null;
  const errors = trackErrors(page);

  await signedInAs(page, "dana", docPath("medium/harbour-lights/205"));
  const editorPage = page.locator("[data-tour='page']");
  await expect(editorPage).toBeVisible({ timeout: 15_000 });
  await expect(page.locator("[data-tour='status:server']")).toHaveText(
    "Synced",
    { timeout: 15_000 },
  );

  // Close right Side Panel if open so we verify closed-panel baseline first
  const closeSidePanel = page
    .locator("[data-region='side_panel']")
    .getByRole("button", { name: DOCUMENT_WORDS.closeSidePanel });
  if (await closeSidePanel.isVisible().catch(() => false)) {
    await closeSidePanel.click();
    await expect(page.locator("[data-region='side_panel']")).toHaveCount(0);
  }

  // Fix 5: Floating Chrome-style Find & Replace in top-right corner with 0 px vertical page shift
  const pageRegion = page.locator("[data-region='page']");
  const pageBefore = await editorPage.boundingBox();
  const regionClosed = await pageRegion.boundingBox();
  expect(pageBefore).not.toBeNull();
  expect(regionClosed).not.toBeNull();

  await pressKeyOf(page, "edit.find");
  const findCard = page.getByRole("search", { name: FIND_WORDS.find });
  await expect(findCard).toBeVisible();
  const findBoxClosed = await findCard.boundingBox();
  const pageAfterFind = await editorPage.boundingBox();
  expect(findBoxClosed).not.toBeNull();
  expect(pageAfterFind).not.toBeNull();
  expect(findBoxClosed!.width).toBeLessThan(420);
  expect(findBoxClosed!.x).toBeGreaterThan(
    regionClosed!.x + regionClosed!.width * 0.5,
  );
  expect(findBoxClosed!.x + findBoxClosed!.width).toBeLessThanOrEqual(
    regionClosed!.x + regionClosed!.width + 1,
  );
  expect(findBoxClosed!.y).toBeGreaterThanOrEqual(regionClosed!.y);
  expect(findBoxClosed!.y - regionClosed!.y).toBeLessThan(40);
  expect(Math.abs(pageAfterFind!.y - pageBefore!.y)).toBeLessThanOrEqual(0.5);

  const searchInput = findCard.getByRole("searchbox", {
    name: FIND_WORDS.find,
  });
  await searchInput.fill("Cal");
  await expect(findCard.getByRole("status")).toContainText(/^1 of \d+$/);

  const replaceToggle = findCard.locator("button[aria-expanded]");
  await expect(replaceToggle).toHaveText(FIND_WORDS.replace);
  // The count can arrive while Find is still scrolling. Establish the baseline only
  // once the current match is in view and the page has held still across two frames.
  const match = editorPage.locator(".mn-find[data-current]");
  await expect(match).toBeInViewport({ ratio: 1 });
  const pageTop = () =>
    editorPage.evaluate((el) => el.getBoundingClientRect().top);
  await expect
    .poll(async () => {
      const before = await pageTop();
      await settled(page);
      return (await pageTop()) - before;
    })
    .toBe(0);
  const pageBeforeReplace = await editorPage.boundingBox();
  expect(pageBeforeReplace).not.toBeNull();
  await replaceToggle.click();
  await expect(replaceToggle).toHaveAttribute("aria-expanded", "true");
  const replacement = findCard.getByRole("textbox", {
    name: FIND_WORDS.replaceWith,
  });
  await expect(replacement).toBeVisible();
  await expect(replacement).toBeFocused();
  await expect(
    findCard.getByRole("button", { name: FIND_WORDS.replaceAll, exact: true }),
  ).toBeVisible();
  const findBoxReplace = await findCard.boundingBox();
  const pageAfterReplace = await editorPage.boundingBox();
  const regionAfterReplace = await pageRegion.boundingBox();
  expect(findBoxReplace).not.toBeNull();
  expect(pageAfterReplace).not.toBeNull();
  expect(regionAfterReplace).not.toBeNull();
  expect(findBoxReplace!.width).toBeLessThan(420);
  expect(
    Math.abs(pageAfterReplace!.y - pageBeforeReplace!.y),
  ).toBeLessThanOrEqual(0.5);
  expect(Math.abs(regionAfterReplace!.y - regionClosed!.y)).toBeLessThanOrEqual(
    0.5,
  );

  await page.waitForFunction(() => {
    const el = document.querySelector<HTMLElement>("[role='search']");
    return (
      el !== null &&
      getComputedStyle(el).opacity === "1" &&
      el.getAnimations().every((a) => a.playState !== "running")
    );
  });
  if (shotDir !== null) {
    await page.screenshot({ path: `${shotDir}/fix-03-floating-findbar.png` });
  }

  // Open right Side Panel (All 93 checks…) while Find & Replace is open and verify zero overlap
  const demoBar = page.getByRole("region", { name: DEMO_WORDS.demo });
  await demoBar.getByRole("button", { name: /^Choose a chapter/ }).click();
  await page
    .locator("[data-slot='popover-content'][data-surface='demo']")
    .getByRole("button", { name: /^Open all \d+ Tour checks$/ })
    .click();
  const sidePanel = page.locator("[data-region='side_panel']");
  const tourPanel = sidePanel.getByRole("tabpanel", {
    name: DOCUMENT_WORDS.tourTab,
  });
  await expect(tourPanel).toBeVisible();

  const findBoxWithPanel = await findCard.boundingBox();
  const sidePanelBox = await sidePanel.boundingBox();
  const regionWithPanel = await pageRegion.boundingBox();
  expect(findBoxWithPanel).not.toBeNull();
  expect(sidePanelBox).not.toBeNull();
  expect(regionWithPanel).not.toBeNull();
  expect(findBoxWithPanel!.x + findBoxWithPanel!.width).toBeLessThanOrEqual(
    sidePanelBox!.x + 1,
  );
  expect(findBoxWithPanel!.x + findBoxWithPanel!.width).toBeLessThanOrEqual(
    regionWithPanel!.x + regionWithPanel!.width + 1,
  );
  expect(findBoxWithPanel!.x).toBeGreaterThanOrEqual(regionWithPanel!.x);

  // Escape closes floating FindBar cleanly with 0 px layout shift (note dom.focusPage() intentionally scrolls to caret on close)
  await searchInput.focus();
  await page.keyboard.press("Escape");
  await expect(findCard).toHaveCount(0);
  const regionAfterClose = await pageRegion.boundingBox();
  expect(regionAfterClose).not.toBeNull();
  expect(Math.abs(regionAfterClose!.y - regionClosed!.y)).toBeLessThanOrEqual(
    0.5,
  );

  // Fix 6a (Exact Picture 5 repro): All 93 checks… -> Write a game script -> Set it up -> Step 1 PIKE: FLAT · CAL: STUNG
  const allFilter = tourPanel.getByRole("button", { name: "All", exact: true });
  if (await allFilter.isVisible().catch(() => false)) {
    if ((await allFilter.getAttribute("aria-pressed")) !== "true") {
      await allFilter.click();
    }
  }
  const gameCard = tourPanel
    .locator("[data-tour-card]")
    .filter({ hasText: "Write a game script" });
  if ((await gameCard.count()) === 0) {
    const collapsed = tourPanel.locator("h2 > button[aria-expanded='false']");
    const count = await collapsed.count();
    for (let i = 0; i < count; i += 1) {
      await collapsed.first().click();
      if ((await gameCard.count()) > 0) break;
    }
  }
  await expect(gameCard.first()).toBeVisible();
  await gameCard.first().click();
  await tourPanel
    .getByRole("button", {
      name: new RegExp(`^(${TOUR_WORDS.setItUp}|${TOUR_WORDS.setItUpAgain})$`),
    })
    .click();

  await expect(editorPage).toBeVisible({ timeout: 20_000 });
  await expect(page.locator("[data-tour='status:server']")).toHaveText(
    "Synced",
    { timeout: 20_000 },
  );

  const step1Row = tourPanel
    .locator("ol > li > div")
    .filter({ hasText: "PIKE: FLAT · CAL: STUNG" })
    .first();
  await expect(step1Row).toBeVisible({ timeout: 15_000 });
  await step1Row.click();

  const spotlightLayer = page.locator("[data-tour-spotlight-layer]");
  const spotlightBox = page.locator("[data-tour-spotlight]");
  const callout = page.locator("[data-tour-callout]");
  const pikeLine = editorPage
    .locator("[data-id]")
    .filter({ hasText: "PIKE: FLAT · CAL: STUNG" })
    .first();

  await expect(pikeLine).toBeVisible({ timeout: 15_000 });
  await expect(editorPage).toHaveAttribute("data-tour-pinpointed", "true", {
    timeout: 10_000,
  });
  await expect(spotlightLayer).toHaveAttribute("data-visible", "true", {
    timeout: 10_000,
  });
  await expect(callout).toContainText(SHOWCASE_WORDS.spotlight.putCaret);

  // Wait for smooth scroll + spotlight settle so coordinates are final
  await expect
    .poll(
      async () => {
        const [rRegion, rLine, rSpot, rCallout] = await Promise.all([
          pageRegion.boundingBox(),
          pikeLine.boundingBox(),
          spotlightBox.boundingBox(),
          callout.boundingBox(),
        ]);
        if (
          rRegion === null ||
          rLine === null ||
          rSpot === null ||
          rCallout === null
        ) {
          return { ready: false };
        }
        const inView =
          rLine.y >= rRegion.y &&
          rLine.y + rLine.height <= rRegion.y + rRegion.height;
        const hugsLine =
          rSpot.height < 80 &&
          Math.abs(rSpot.y - (rLine.y - 4)) <= 8 &&
          Math.abs(rSpot.height - (rLine.height + 8)) <= 10;
        const calloutClear =
          rCallout.y >= 40 &&
          rCallout.x >= 0 &&
          rCallout.x + rCallout.width <= 1440 &&
          rCallout.y + rCallout.height <= 900 &&
          (rCallout.y + rCallout.height <= rLine.y + 1 ||
            rCallout.y >= rLine.y + rLine.height - 1);
        return { ready: inView && hugsLine && calloutClear };
      },
      { timeout: 10_000 },
    )
    .toEqual({ ready: true });

  // Wait briefly for opacity transition of spotlight/callout to reach 1 before capturing screenshot
  await page.waitForFunction(() => {
    const spot = document.querySelector<HTMLElement>("[data-tour-spotlight]");
    const pill = document.querySelector<HTMLElement>("[data-tour-callout]");
    return (
      spot !== null &&
      pill !== null &&
      getComputedStyle(spot).opacity === "1" &&
      getComputedStyle(pill).opacity === "1"
    );
  });
  if (shotDir !== null) {
    await page.screenshot({
      path: `${shotDir}/fix-04-tour-spotlight-pike.png`,
    });
  }

  expect(errors.consoleErrors).toEqual([]);
  expect(errors.pageErrors).toEqual([]);
});
