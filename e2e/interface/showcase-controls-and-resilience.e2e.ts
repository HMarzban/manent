// Real-browser resilience checks for the Unified Live Demo Tour:
// 10x rapid Prev/Next mash, mid-chapter live Controls, companion isolation, reduced motion, Axe WCAG 2.2 AA,
// and OS Dark theme locking across sam, dana, priya, ana with Ch. 11 Replay/Prev restore.
import AxeBuilder from "@axe-core/playwright";
import { seedDoc } from "@manent/demo";
import {
  APPEARANCE_STUDIO_WORDS,
  DEMO_WORDS,
  SHOWCASE_WORDS,
} from "@manent/ui";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import {
  countOccurrences,
  demoPopovers,
  demoRail,
  expectNoRuntimeErrors,
  pauseIfPlaying,
  readDocumentTheme,
  readThemeAndPalette,
  trackErrors,
  waitForChapterPill,
  waitForSettled,
} from "../support/showcase.ts";
import type { ShowcaseChapterId } from "../support/showcase.ts";
import { signedInAs } from "../support/tour.ts";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag22aa"];

async function expectDemoAxeClean(page: Page): Promise<void> {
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

async function readRunningWriters(page: Page, docId: string): Promise<number> {
  const token = await page.evaluate(() => {
    const raw = window.sessionStorage.getItem("manent.demo.session");
    if (raw === null) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      const tok: unknown = Reflect.get(Object(parsed), "token");
      return typeof tok === "string" ? tok : null;
    } catch {
      return null;
    }
  });
  expect(token).not.toBeNull();
  const res = await page.request.post("/api/demo/writers/running", {
    headers: { Authorization: `Bearer ${token}` },
    data: { docId },
  });
  expect(res.ok()).toBe(true);
  const body: unknown = await res.json();
  const count: unknown = Reflect.get(Object(body), "count");
  expect(typeof count).toBe("number");
  return count as number;
}

async function ensureServerRunning(page: Page): Promise<void> {
  const demoRes = await page.request.get("/api/demo").catch(() => null);
  if (demoRes === null || !demoRes.ok()) return;
  const body: unknown = await demoRes.json().catch(() => null);
  const control: unknown = Reflect.get(Object(body), "control");
  const url: unknown = Reflect.get(Object(control), "url");
  const token: unknown = Reflect.get(Object(control), "token");
  if (typeof url === "string" && typeof token === "string") {
    await page.request
      .post(`${url}/start-server`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .catch(() => {});
  }
}

async function waitForViewTransitionEnd(page: Page): Promise<void> {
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
}

async function jumpToChapter(
  page: Page,
  rail: Locator,
  chapterId: ShowcaseChapterId,
): Promise<void> {
  await pauseIfPlaying(rail);
  const chaptersBtn = rail.getByRole("button", { name: /^Choose a chapter/ });
  const popover = demoPopovers(page).first();
  const target = popover.getByRole("button", {
    name: new RegExp(SHOWCASE_WORDS.chapters[chapterId].title),
  });
  await expect(async () => {
    if (!(await target.isVisible().catch(() => false))) {
      await chaptersBtn.click({ timeout: 5_000 });
      await expect(target).toBeVisible({ timeout: 5_000 });
    }
    await target.click({ timeout: 2_500 });
  }).toPass({ timeout: 20_000 });
}

test("handles 10x rapid Prev/Next mash, mid-chapter Controls, companion isolation, reduced motion and Axe Light & Dark", async ({
  page,
  context,
}) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors = trackErrors(page);

  await signedInAs(page, "dana");
  await expect(page.getByRole("heading", { name: "Library" })).toBeVisible();
  const rail = demoRail(page);
  const popovers = demoPopovers(page);
  const popover = popovers.first();

  // 1. Start tour & 10x rapid Prev/Next mash: coalesces cleanly onto Ch. 07 with zero leaked popovers or writers
  await rail
    .getByRole("button", { name: SHOWCASE_WORDS.startTourLabel })
    .click();
  await waitForChapterPill(rail, 1, "showcase-true-pages");
  const nextBtn = rail.getByRole("button", { name: SHOWCASE_WORDS.nextLabel });
  const prevBtn = rail.getByRole("button", { name: SHOWCASE_WORDS.prevLabel });

  // 6x Next -> Ch. 07, 2x Prev -> Ch. 05, 2x Next -> Ch. 07 (10 rapid clicks back-to-back)
  for (let i = 0; i < 6; i += 1) await nextBtn.click();
  await prevBtn.click();
  await prevBtn.click();
  await nextBtn.click();
  await nextBtn.click();

  await waitForChapterPill(rail, 7, "showcase-book-studio");
  await expect(popovers).toHaveCount(0);
  // Ch. 07 live editor renders The Salt Almanac cleanly and zero writers leaked on 205 Slack Water
  const editorPage = page.locator("[data-tour='page']");
  await expect(editorPage).toBeVisible({ timeout: 15_000 });
  await expect(editorPage).toContainText("We began measuring the steps", {
    timeout: 15_000,
  });
  await expect
    .poll(
      () =>
        readRunningWriters(page, seedDoc("medium/harbour-lights/205").docId),
      { timeout: 15_000 },
    )
    .toBe(0);

  // 2. Mid-chapter live Controls on Ch. 03 (Writers' room): Speed, Dark, Offline, companion isolation, Online, Writers 5/0, Server Stop/Start
  await jumpToChapter(page, rail, "showcase-writers-room");
  await waitForChapterPill(rail, 3, "showcase-writers-room");
  await expect(editorPage).toBeVisible({ timeout: 15_000 });

  const controlsBtn = rail.getByRole("button", { name: DEMO_WORDS.proofLab });
  const ensureControlsOpen = async (): Promise<void> => {
    if (
      !(await popover
        .getByText(DEMO_WORDS.scopeWindow)
        .isVisible()
        .catch(() => false))
    ) {
      await controlsBtn.click({ timeout: 5_000 });
      await expect(popover.getByText(DEMO_WORDS.scopeWindow)).toBeVisible({
        timeout: 5_000,
      });
    }
  };
  const clickInControls = async (target: Locator): Promise<void> => {
    await expect(async () => {
      await waitForViewTransitionEnd(page);
      await ensureControlsOpen();
      await target.click({ timeout: 2_500 });
    }).toPass({ timeout: 20_000 });
  };

  // Flip Speed 1.5x
  await clickInControls(
    popover
      .getByRole("group", { name: SHOWCASE_WORDS.controls.playback })
      .getByRole("button", {
        name: SHOWCASE_WORDS.controls.speedFast,
        exact: true,
      }),
  );
  await expect(rail).toContainText(
    SHOWCASE_WORDS.feedback.speed(SHOWCASE_WORDS.controls.speedFast),
    { timeout: 10_000 },
  );

  // Flip Dark polarity mid-chapter
  await clickInControls(
    popover.getByRole("button", { name: SHOWCASE_WORDS.controls.themeDark }),
  );
  await expect
    .poll(() => readDocumentTheme(page), { timeout: 10_000 })
    .toBe("dark");
  await waitForViewTransitionEnd(page);

  // Flip Offline mid-chapter
  const connGroup = popover.getByRole("group", { name: DEMO_WORDS.connection });
  await clickInControls(
    connGroup.getByRole("button", { name: DEMO_WORDS.offline, exact: true }),
  );
  await expect(
    rail.getByRole("button", { name: DEMO_WORDS.timings }),
  ).toContainText(DEMO_WORDS.offline, { timeout: 10_000 });

  // Companion isolation mid-chapter: opening a second window while Tab 1 is Dark + Offline starts Online & unpinned
  const openSecondCompanion = async () => {
    const openBtn = popover.getByRole("button", {
      name: /^Open second window as /,
    });
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await ensureControlsOpen();
      try {
        const [popup] = await Promise.all([
          context.waitForEvent("page", { timeout: 10_000 }),
          openBtn.click({ timeout: 5_000 }),
        ]);
        return popup;
      } catch (err) {
        if (attempt === 2) throw err;
      }
    }
    throw new Error("unreachable");
  };
  const companion = await openSecondCompanion();
  try {
    await companion.waitForURL((at) => !at.searchParams.has("person"), {
      waitUntil: "domcontentloaded",
      timeout: 20_000,
    });
    const companionConn = demoRail(companion).locator(
      "[data-connection-toggle]",
    );
    await expect(companionConn).toHaveAttribute(
      "data-connection-toggle",
      "online",
      { timeout: 15_000 },
    );
    await expect(companionConn).toHaveText(DEMO_WORDS.online);
    const isolated = await companion.evaluate(() => ({
      theme: document.documentElement.getAttribute("data-theme"),
      appearancePin: window.sessionStorage.getItem("manent.demo.appearance"),
      connectionPin: window.sessionStorage.getItem("manent.demo.connection"),
    }));
    expect(isolated.theme).not.toBe("dark");
    expect(isolated.appearancePin).toBeNull();
    expect(isolated.connectionPin).toBeNull();
  } finally {
    await companion.close();
    await page.bringToFront();
  }

  // Flip Online mid-chapter
  await clickInControls(
    connGroup.getByRole("button", { name: DEMO_WORDS.online, exact: true }),
  );
  await expect(
    rail.getByRole("button", { name: DEMO_WORDS.timings }),
  ).toContainText(DEMO_WORDS.live, { timeout: 10_000 });

  // Flip Writers 5 / 0 mid-chapter (ensure writers stop cleanly afterwards, tolerating concurrent Ch. 03 clicks/placement)
  const stopWritersBtn = popover.getByRole("button", {
    name: DEMO_WORDS.stopWriters,
  });
  const writersGroup = popover.getByRole("group", {
    name: new RegExp(
      `${DEMO_WORDS.writersChoice}|${DEMO_WORDS.writersHereChoice}`,
    ),
  });
  await expect(async () => {
    await ensureControlsOpen();
    if (await stopWritersBtn.isVisible().catch(() => false)) {
      await stopWritersBtn.click({ timeout: 2_500 });
    }
    await expect(writersGroup).toBeVisible({ timeout: 2_500 });
  }).toPass({ timeout: 20_000 });
  await clickInControls(
    writersGroup.getByRole("button", { name: "5", exact: true }),
  );
  await expect(async () => {
    await ensureControlsOpen();
    await expect(stopWritersBtn).toBeVisible({ timeout: 2_500 });
  }).toPass({ timeout: 15_000 });
  await clickInControls(stopWritersBtn);
  await expect(async () => {
    await ensureControlsOpen();
    await expect(writersGroup).toBeVisible({ timeout: 2_500 });
  }).toPass({ timeout: 15_000 });

  // Flip Server Stop -> Start mid-chapter, guaranteed recovery in finally
  try {
    errors.setServerStopped(true);
    await clickInControls(
      popover.getByRole("button", { name: "Stop the server" }),
    );
    await expect(rail).toContainText(SHOWCASE_WORDS.serverStopped, {
      timeout: 15_000,
    });
    const startServerBtn = rail.getByRole("button", {
      name: "Start the server",
    });
    await expect(startServerBtn).toBeVisible({ timeout: 15_000 });
    await startServerBtn.click({ timeout: 10_000 });
    await expect(
      rail.getByRole("button", { name: DEMO_WORDS.timings }),
    ).toBeVisible({ timeout: 25_000 });
  } finally {
    await ensureServerRunning(page);
    errors.setServerStopped(false);
  }

  // Restore Light theme and 1x speed
  await clickInControls(
    popover.getByRole("button", { name: SHOWCASE_WORDS.controls.themeLight }),
  );
  await expect.poll(() => readDocumentTheme(page)).not.toBe("dark");
  await waitForViewTransitionEnd(page);
  await clickInControls(
    popover
      .getByRole("group", { name: SHOWCASE_WORDS.controls.playback })
      .getByRole("button", {
        name: SHOWCASE_WORDS.controls.speedNormal,
        exact: true,
      }),
  );
  await page.keyboard.press("Escape");
  await expect(popovers).toHaveCount(0);
  // Confirm showcase stayed active on Ch. 03 throughout all mid-chapter Controls mutations
  await waitForChapterPill(rail, 3, "showcase-writers-room");
  await expect(
    rail.getByRole("button", {
      name: new RegExp(
        `${SHOWCASE_WORDS.pauseLabel}|${SHOWCASE_WORDS.replayLabel}`,
      ),
    }),
  ).toBeVisible();

  // 3. Return to Ch. 01: confirm zero residual demo text leaked from the aborted Ch. 01 in the 10x mash
  await jumpToChapter(page, rail, "showcase-true-pages");
  await waitForChapterPill(rail, 1, "showcase-true-pages");
  await expect(editorPage).toBeVisible({ timeout: 15_000 });
  const initialCh01Text = (await editorPage.textContent()) ?? "";
  expect(
    countOccurrences(initialCh01Text, "Play the top C once more."),
  ).toBeLessThanOrEqual(1);
  await waitForSettled(rail, 30_000);
  const settledCh01Text = (await editorPage.textContent()) ?? "";
  expect(
    countOccurrences(
      settledCh01Text,
      "Play the top C once more. Let me hear when they stop.",
    ),
  ).toBe(1);
  expect(
    countOccurrences(
      settledCh01Text,
      "Mira rests two fingers on the spruce soundboard and listens with her hand.",
    ),
  ).toBe(1);

  // 4. prefers-reduced-motion: reduce + Axe WCAG 2.2 AA in Light & Dark
  await page.emulateMedia({ reducedMotion: "reduce" });
  await rail.getByRole("button", { name: SHOWCASE_WORDS.replayLabel }).click();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const el = document.querySelector<HTMLElement>(
          "[data-demo-pointer-cursor]",
        );
        return el === null ? 0 : el.getAnimations().length;
      }),
    )
    .toBe(0);
  await waitForSettled(rail, 30_000);

  // Axe WCAG 2.2 AA in Light mode (Chapters + Controls popovers)
  const chaptersBtn = rail.getByRole("button", { name: /^Choose a chapter/ });
  await chaptersBtn.click();
  await expect(popover).toBeVisible();
  await expectDemoAxeClean(page);
  await page.keyboard.press("Escape");
  await expect(popovers).toHaveCount(0);

  await controlsBtn.click();
  await expect(popover).toBeVisible();
  await expectDemoAxeClean(page);

  // Axe WCAG 2.2 AA in Dark mode
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await popover
    .getByRole("button", { name: SHOWCASE_WORDS.controls.themeDark })
    .click();
  await expect.poll(() => readDocumentTheme(page)).toBe("dark");
  await expectDemoAxeClean(page);

  await popover
    .getByRole("button", { name: SHOWCASE_WORDS.controls.themeLight })
    .click();
  await page.keyboard.press("Escape");
  await page.emulateMedia({
    colorScheme: "light",
    reducedMotion: "no-preference",
  });

  // Advance off Ch. 01 so fenced edits revert and flush cleanly on the shared server
  await nextBtn.click();
  await waitForChapterPill(rail, 2, "showcase-organise-studio");
  await expect(page.getByRole("heading", { name: "Library" })).toBeVisible({
    timeout: 15_000,
  });
  await pauseIfPlaying(rail);

  expectNoRuntimeErrors(errors);
});

test("locks Light theme chosen on /choose under OS dark emulation across sam, dana, priya, ana and restores Light leaving Ch. 11", async ({
  page,
}) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: "dark" });
  const errors = trackErrors(page);

  await page.goto("/choose", { waitUntil: "domcontentloaded" });
  const lightChoice = page
    .locator(".mn-choose-theme-opt")
    .filter({ hasText: APPEARANCE_STUDIO_WORDS.lightMode });
  await expect(lightChoice).toBeVisible({ timeout: 20_000 });
  await lightChoice.click();
  await expect.poll(() => readDocumentTheme(page)).toBe("light");

  const startLiveTourBtn = page.getByRole("button", {
    name: new RegExp(SHOWCASE_WORDS.startLiveTour),
  });
  await expect(startLiveTourBtn).toBeVisible({ timeout: 20_000 });
  await startLiveTourBtn.click();

  const rail = demoRail(page);
  const nextBtn = rail.getByRole("button", { name: SHOWCASE_WORDS.nextLabel });
  const prevBtn = rail.getByRole("button", { name: SHOWCASE_WORDS.prevLabel });
  const expectLockedLight = async (): Promise<void> => {
    await expect
      .poll(() => readDocumentTheme(page), { timeout: 10_000 })
      .toBe("light");
    // Hold briefly to catch any delayed post-hydration CRDT theme drift
    await page.waitForTimeout(350);
    expect(await readDocumentTheme(page)).toBe("light");
  };

  // Ch. 01 (sam): locked Light after screen & editor sync
  await waitForChapterPill(rail, 1, "showcase-true-pages");
  await expect(
    rail.getByRole("button", { name: DEMO_WORDS.person("Sam Okafor") }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(page.locator("[data-tour='page']")).toBeVisible({
    timeout: 15_000,
  });
  await pauseIfPlaying(rail);
  await expect(page.locator("[data-tour='status:server']")).toHaveText(
    "Synced",
    { timeout: 15_000 },
  );
  await expectLockedLight();

  // Ch. 02 (dana): locked Light after switching person to Dana on Library
  await nextBtn.click();
  await waitForChapterPill(rail, 2, "showcase-organise-studio");
  await expect(
    rail.getByRole("button", { name: DEMO_WORDS.person("Dana Reyes") }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Library" })).toBeVisible({
    timeout: 15_000,
  });
  await pauseIfPlaying(rail);
  await expectLockedLight();

  // Ch. 05 (priya): locked Light after switching person to Priya
  await jumpToChapter(page, rail, "showcase-locked-pages");
  await waitForChapterPill(rail, 5, "showcase-locked-pages");
  await expect(
    rail.getByRole("button", { name: DEMO_WORDS.person("Priya Nair") }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(page.locator("[data-tour='page']")).toBeVisible({
    timeout: 15_000,
  });
  await pauseIfPlaying(rail);
  await expect(page.locator("[data-tour='status:server']")).toHaveText(
    "Synced",
    { timeout: 15_000 },
  );
  await expectLockedLight();

  // Ch. 08 (ana): locked Light after switching person to Ana on Broadcast rundown
  await jumpToChapter(page, rail, "showcase-broadcast-prompter");
  await waitForChapterPill(rail, 8, "showcase-broadcast-prompter");
  await expect(
    rail.getByRole("button", { name: DEMO_WORDS.person("Ana Costa") }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(
    page
      .locator('[role="row"]')
      .filter({ hasText: "Open: titles" })
      .or(page.locator("[data-tour='prompter:window']")),
  ).toBeVisible({ timeout: 20_000 });
  await pauseIfPlaying(rail);
  await expectLockedLight();

  // Ch. 11 (dana): automated audition switches to dark + nightfreq; Replay + Prev back to Ch. 10 cleanly restores Light
  await jumpToChapter(page, rail, "showcase-commands-themes");
  await waitForChapterPill(rail, 11, "showcase-commands-themes");
  await expect
    .poll(() => readThemeAndPalette(page), { timeout: 25_000 })
    .toEqual({ theme: "dark", palette: "nightfreq" });
  await waitForSettled(rail, 25_000);

  // Replay Ch. 11 once (catches any async ViewTransition cleanup race) then step Prev to Ch. 10
  await rail.getByRole("button", { name: SHOWCASE_WORDS.replayLabel }).click();
  await expect
    .poll(() => readThemeAndPalette(page), { timeout: 25_000 })
    .toEqual({ theme: "dark", palette: "nightfreq" });
  await waitForSettled(rail, 25_000);

  await prevBtn.click();
  await waitForChapterPill(rail, 10, "showcase-offline-scale");
  await expect(page.locator("[data-tour='page']")).toBeVisible({
    timeout: 20_000,
  });
  await expectLockedLight();

  // Pause Ch. 10 so cleanup finishes cleanly without stray network traffic
  await pauseIfPlaying(rail);

  expectNoRuntimeErrors(errors);
});
