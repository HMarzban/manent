// Real-browser end-to-end verification of the 11-chapter Unified Live Demo Tour:
// zero-keyboard Next/Prev journey across all 11 chapters plus Ch. 01 pointer, spotlight, and "Your turn" takeover.
import { docPath } from "@manent/demo";
import { COMMENTS_WORDS, DEMO_WORDS, SHOWCASE_WORDS } from "@manent/ui";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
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
import { signedInAs } from "../support/tour.ts";

function caption(key: string): string {
  const value = SHOWCASE_WORDS.captions[key];
  if (value === undefined) throw new RangeError(`Missing caption key: ${key}`);
  return value;
}

async function expectPointerHidden(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const el = document.querySelector<HTMLElement>(
          "[data-demo-pointer-cursor]",
        );
        return el === null ? "0" : getComputedStyle(el).opacity;
      }),
    )
    .toBe("0");
}

test("plays all 11 live chapters from /choose using only Next and Prev with zero keyboard input", async ({
  page,
}) => {
  test.setTimeout(360_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const shotDir = process.env.SHOWCASE_SHOT_DIR ?? null;
  const polishShotDir = process.env.POLISH_SHOT_DIR ?? null;
  const errors = trackErrors(page);

  // Start on /choose and verify Start live tour CTA
  await page.goto("/choose", { waitUntil: "domcontentloaded" });
  const startLiveTourBtn = page.getByRole("button", {
    name: new RegExp(SHOWCASE_WORDS.startLiveTour),
  });
  await expect(startLiveTourBtn).toBeVisible({ timeout: 20_000 });
  await expect(
    page.getByText(SHOWCASE_WORDS.startLiveTourSubtitle),
  ).toBeVisible();
  if (shotDir !== null) {
    await page.screenshot({
      path: `${shotDir}/01-chooser-start-live-tour.png`,
    });
  }

  // Click Start live tour (mouse only — ZERO keyboard input for the entire 11-chapter sweep!)
  await startLiveTourBtn.click();

  const rail = demoRail(page);
  const nextBtn = rail.getByRole("button", { name: SHOWCASE_WORDS.nextLabel });
  const prevBtn = rail.getByRole("button", { name: SHOWCASE_WORDS.prevLabel });

  // ── Ch. 01: Pages as they print (Sam · Every Key But One Sc. 14) ──
  await waitForChapterPill(rail, 1, "showcase-true-pages");
  await expect(prevBtn).toBeDisabled();
  await expect(
    rail.getByRole("button", { name: DEMO_WORDS.person("Sam Okafor") }),
  ).toBeVisible({ timeout: 15_000 });
  const editorPage = page.locator("[data-tour='page']");
  await expect(editorPage).toBeVisible({ timeout: 15_000 });
  await expect(page.locator("[data-demo-pointer]")).toHaveCount(1);
  await expect(rail.locator("[data-connection-toggle='online']")).toBeVisible({
    timeout: 15_000,
  });
  // Pointer glides visibly AND Tour Spotlight + action callout render during Ch. 01 live actions
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const cursor = document.querySelector<HTMLElement>(
            "[data-demo-pointer-cursor]",
          );
          const layer = document.querySelector<HTMLElement>(
            "[data-tour-spotlight-layer]",
          );
          const spot = document.querySelector<HTMLElement>(
            "[data-tour-spotlight]",
          );
          const callout = document.querySelector<HTMLElement>(
            "[data-tour-callout]",
          );
          const label =
            callout
              ?.querySelector("[data-tour-callout-text]")
              ?.textContent?.trim() ?? "";
          return (
            cursor !== null &&
            getComputedStyle(cursor).opacity === "1" &&
            layer?.getAttribute("data-visible") === "true" &&
            spot !== null &&
            getComputedStyle(spot).opacity === "1" &&
            callout !== null &&
            getComputedStyle(callout).opacity === "1" &&
            label.length > 0
          );
        }),
      { timeout: 20_000 },
    )
    .toBe(true);
  if (polishShotDir !== null) {
    await page.screenshot({
      path: `${polishShotDir}/fix-01-rail-demo-online.png`,
    });
  }
  // Real editor receives L -> LILY autocomplete, corrected dialogue (typo "stpo" fixed) and action
  await expect(editorPage).toContainText(
    "Play the top C once more. Let me hear when they stop.",
    { timeout: 25_000 },
  );
  await expect(editorPage).toContainText(
    "Mira rests two fingers on the spruce soundboard and listens with her hand.",
    { timeout: 25_000 },
  );
  await expect(editorPage).not.toContainText("stpo");
  // Scenes panel opens and Cards switch toggles cleanly back off at settle
  await waitForSettled(rail, 30_000);
  await expect(rail).toContainText(SHOWCASE_WORDS.settled);
  await expect(page.locator("[data-tour='cards_switch']")).toBeVisible();
  await expectPointerHidden(page);

  // ── Ch. 02: Organise your studio (Dana · Library Dashboard /) ──
  await nextBtn.click();
  await waitForChapterPill(rail, 2, "showcase-organise-studio");
  await expect(
    rail.getByRole("button", { name: DEMO_WORDS.person("Dana Reyes") }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Library" })).toBeVisible({
    timeout: 15_000,
  });
  await expect(
    page.locator("[data-demo-folder-toggle='Scripted']"),
  ).toHaveAttribute("aria-expanded", "true", { timeout: 15_000 });
  const featuresFolder = page.locator("[data-demo-folder='Features']");
  await expect(featuresFolder).toBeVisible({ timeout: 15_000 });
  // Real folder move: The Lamp Room moves into Features (1 -> 2), then returns cleanly on undo (2 -> 1)
  const featuresCount = featuresFolder.locator(".tabular-nums");
  await expect(featuresCount).toHaveText("2", { timeout: 15_000 });
  if (shotDir !== null) {
    await page.screenshot({ path: `${shotDir}/02-ch02-library-organise.png` });
  }
  await expect(featuresCount).toHaveText("1", { timeout: 15_000 });
  await expect(
    page.locator("[data-tour='library:favourites'] [role='button']"),
  ).toHaveAttribute("aria-current", "true", { timeout: 15_000 });
  await expect(
    page.locator("[data-tour='library:private'] [role='button']"),
  ).toHaveAttribute("aria-current", "true", { timeout: 15_000 });
  await expect(page.locator("[data-demo-target='library-search']")).toHaveValue(
    "Harbour",
    { timeout: 20_000 },
  );
  // Real Trash view activation (nav row current + Trash region visible)
  await expect(
    page.locator("[data-tour='library:trash'] [role='button']"),
  ).toHaveAttribute("aria-current", "true", { timeout: 15_000 });
  await expect(page.getByRole("region", { name: "Trash" })).toBeVisible({
    timeout: 15_000,
  });
  await waitForSettled(rail, 25_000);

  // ── Ch. 03: Writers' room, live (Dana · 205 Slack Water Sc. 6) ──
  await nextBtn.click();
  await waitForChapterPill(rail, 3, "showcase-writers-room");
  await expect(editorPage).toBeVisible({ timeout: 15_000 });
  // 5 live writers appear on the wide-desktop quick toggle
  await expect(rail.locator(".mn-demo-writers-quick")).toContainText(
    SHOWCASE_WORDS.controls.writersQuickActive(5),
    { timeout: 15_000 },
  );
  if (shotDir !== null) {
    await page.screenshot({
      path: `${shotDir}/03-ch03-writers-room-live.png`,
    });
  }
  // Alternates "Use this" (alt-use-1) actually swaps Ida's Scene 6 dialogue on the live page
  await expect(editorPage).toContainText(
    "He's nine years old, Cal. He can sit in the wheelhouse until the mainland rings back.",
    { timeout: 20_000 },
  );
  // Comments tabpanel actually activates, Dana's reply appears, and the wheelhouse thread resolves
  await expect(page.locator("[data-tour='tab:comments']")).toHaveAttribute(
    "aria-selected",
    "true",
    { timeout: 20_000 },
  );
  await expect(
    page
      .getByRole("dialog", { name: COMMENTS_WORDS.commentLabel, exact: true })
      .getByText("Keep him in the wheelhouse — sharper tension with Cal.", {
        exact: true,
      }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(
    page.locator("[data-demo-target='comment-resolve']"),
  ).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator("[data-region='side_panel']")).not.toContainText(
    "Keep Finn in the wheelhouse",
    { timeout: 15_000 },
  );
  // Caret-scene collaborator runs and the real People list opens visibly
  await expect(
    page.locator("[data-demo-target='people-trigger']"),
  ).toHaveAttribute("aria-expanded", "true", { timeout: 20_000 });
  await expect(page.locator("[data-tour='people_list']")).toBeVisible({
    timeout: 10_000,
  });
  await waitForSettled(rail, 30_000);

  // ── Ch. 04: Series Board & outlines (Dana · Harbour Lights Board) ──
  await nextBtn.click();
  await waitForChapterPill(rail, 4, "showcase-series-board");
  await expect(page).toHaveURL(/\/p\/[^/]+\/board/, { timeout: 15_000 });
  await expect(rail).toContainText(caption("seriesBoard.filter"), {
    timeout: 15_000,
  });
  await expect(rail).toContainText(caption("seriesBoard.peek"), {
    timeout: 15_000,
  });
  await expect(
    page.getByText(
      "Finn spots Elspeth's harbour-board badge on the lounge table.",
    ),
  ).toBeVisible({ timeout: 20_000 });
  // Jumps from Board to Episode 206 outline document
  await expect(page).toHaveURL(/\/s\/[^/]+/, { timeout: 20_000 });
  await waitForSettled(rail, 25_000);

  // ── Ch. 05: Page locks & revisions (Priya · The Long Night p. 18) ──
  await nextBtn.click();
  await waitForChapterPill(rail, 5, "showcase-locked-pages");
  await expect(
    rail.getByRole("button", { name: DEMO_WORDS.person("Priya Nair") }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(editorPage).toBeVisible({ timeout: 15_000 });
  await expect(editorPage).toContainText(
    "Jane checks her watch by the torch beam.",
    { timeout: 25_000 },
  );
  await expect(editorPage).toContainText("MRS. ADEYEMI (CONT'D)", {
    timeout: 45_000,
  });
  await expect(editorPage).toContainText(
    "He takes them at eight, Jane. Not ten. Not when the fire brigade finds a ladder.",
    { timeout: 45_000 },
  );
  await expect(
    page.locator("[data-editor-host] .pb[data-label='18A']"),
  ).toHaveCount(1, { timeout: 15_000 });
  // Issue Pink pre-flight route opens
  await expect(page).toHaveURL(/\/s\/[^/]+\/send\/issue/, { timeout: 35_000 });
  await waitForSettled(rail, 25_000);

  // ── Ch. 06: Version history & diffs (Dana · The Long Night /history) ──
  await nextBtn.click();
  await waitForChapterPill(rail, 6, "showcase-history-diffs");
  await expect(
    rail.getByRole("button", { name: DEMO_WORDS.person("Dana Reyes") }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveURL(/\/s\/[^/]+\/history/, { timeout: 15_000 });
  await expect(
    page.locator("[data-tour='history_list'] [data-draft='Shooting draft']"),
  ).toBeVisible({ timeout: 15_000 });
  await expect(
    page.locator("[data-demo-target='history-mode-side']"),
  ).toHaveAttribute("aria-checked", "true", { timeout: 20_000 });
  await waitForSettled(rail, 25_000);

  // ── Ch. 07: Book publishing studio (Dana · The Salt Almanac) ──
  await nextBtn.click();
  await waitForChapterPill(rail, 7, "showcase-book-studio");
  await expect(editorPage).toBeVisible({ timeout: 15_000 });
  await expect(rail).toContainText(caption("bookStudio.engine"), {
    timeout: 15_000,
  });
  await expect(
    page.locator(".mn-pages[data-typography='book_serif']"),
  ).toBeVisible({ timeout: 15_000 });
  await expect(rail).toContainText(caption("bookStudio.trim"), {
    timeout: 15_000,
  });
  await expect(rail).toContainText(caption("bookStudio.footnotes"), {
    timeout: 15_000,
  });
  await expect(page).toHaveURL(/\/s\/[^/]+\/send\/export/, { timeout: 20_000 });
  await expect(
    page.locator("[data-demo-target='send-view-spread']"),
  ).toHaveAttribute("aria-pressed", "true", { timeout: 15_000 });
  await waitForSettled(rail, 25_000);

  // ── Ch. 08: Broadcast & live prompter (Ana · Lannick One News) ──
  await nextBtn.click();
  await waitForChapterPill(rail, 8, "showcase-broadcast-prompter");
  await expect(
    rail.getByRole("button", { name: DEMO_WORDS.person("Ana Costa") }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(
    page
      .locator('[role="row"]')
      .filter({ hasText: "Open: titles" })
      .locator('[role="gridcell"][data-col-id="dur"]'),
  ).toContainText("1:25", { timeout: 20_000 });
  await expect(
    page
      .locator('[role="row"]')
      .filter({ hasText: "Gale warning: Wrenna ferries" })
      .locator('[role="gridcell"][data-col-id="prompter"]'),
  ).toContainText("On prompter", { timeout: 20_000 });
  // In-tab navigation to /prompter keeps the Showcase Demo rail mounted above the prompter!
  await expect(page).toHaveURL(/\/s\/[^/]+\/prompter/, { timeout: 20_000 });
  await expect(rail).toBeVisible();
  const prompterWindow = page.locator("[data-tour='prompter:window']");
  await expect(prompterWindow).toBeVisible({ timeout: 15_000 });
  const railBoxOnPrompter = await rail.boundingBox();
  const prompterBox = await prompterWindow.boundingBox();
  expect(railBoxOnPrompter).not.toBeNull();
  expect(prompterBox).not.toBeNull();
  expect(prompterBox!.y).toBeGreaterThanOrEqual(
    railBoxOnPrompter!.y + railBoxOnPrompter!.height - 1,
  );
  await waitForSettled(rail, 25_000);

  // ── Ch. 09: Game script & live Ink (Sam · Twelve on Foot -> Keeper's Logbook) ──
  await nextBtn.click();
  await waitForChapterPill(rail, 9, "showcase-game-ink");
  await expect(
    rail.getByRole("button", { name: DEMO_WORDS.person("Sam Okafor") }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(page.locator("[data-tour='game:player']")).toBeVisible({
    timeout: 20_000,
  });
  // Navigates to The Keeper's Logbook, plays Ink choices, live-recompiles Four hours -> Five hours, and opens Knots
  const inkPlayer = page.locator("[data-tour='ink:player']");
  await expect(inkPlayer).toBeVisible({ timeout: 25_000 });
  await expect(inkPlayer).toContainText("quiz · question_2", {
    timeout: 25_000,
  });
  await expect(inkPlayer).toContainText("Five hours", { timeout: 25_000 });
  await expect(page.locator("[data-tour='tab:scenes']")).toHaveAttribute(
    "aria-selected",
    "true",
    { timeout: 15_000 },
  );
  await expect(page.locator("[data-region='left_panel']")).toContainText(
    "stairs",
    { timeout: 15_000 },
  );
  await expect(page.locator("[data-region='left_panel']")).toContainText(
    "quiz",
    { timeout: 15_000 },
  );
  await waitForSettled(rail, 25_000);
  // Confirm Ink VM state incremented trust from 0 to 1 after both choices + live recompile
  await inkPlayer.getByRole("button", { name: "Variables (2)" }).click();
  await expect(inkPlayer.getByLabel("trust")).toHaveValue("1");

  // ── Ch. 10: Offline & long manuscripts (Jumpox fallback or 2,000-page Keeper) ──
  await nextBtn.click();
  await waitForChapterPill(rail, 10, "showcase-offline-scale");
  await expect(editorPage).toBeVisible({ timeout: 20_000 });
  // Offline activates and the Demo popover dismisses cleanly before & during live offline typing
  await expect(
    rail.getByRole("button", { name: DEMO_WORDS.timings }),
  ).toContainText(DEMO_WORDS.offline, { timeout: 25_000 });
  const popovers = demoPopovers(page);
  await expect(popovers).toHaveCount(0, { timeout: 10_000 });
  await expect(editorPage).toContainText(
    /Spark tipped the biscuit tin|Tamsin laid her bare palm/,
    { timeout: 25_000 },
  );
  await expect(popovers).toHaveCount(0);
  // Timings popover reopens showing frame budget & live measurement, then reconnects Online
  await expect(popovers.getByText(DEMO_WORDS.speedBudget)).toBeVisible({
    timeout: 20_000,
  });
  await expect(
    rail.getByRole("button", { name: DEMO_WORDS.timings }),
  ).toContainText(DEMO_WORDS.live, { timeout: 15_000 });
  await waitForSettled(rail, 25_000);

  // ── Ch. 11: Commands & 24 themes (Dana · 205 Slack Water) ──
  await nextBtn.click();
  await waitForChapterPill(rail, 11, "showcase-commands-themes");
  // Observe the opening Command Palette immediately before Ch. 11 dismisses it (no person switch from Ch. 10).
  await expect(page.locator("[data-demo-target='palette-input']")).toHaveValue(
    "App theme",
    { timeout: 15_000 },
  );
  await expect(
    rail.getByRole("button", { name: DEMO_WORDS.person("Dana Reyes") }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(editorPage).toBeVisible({ timeout: 15_000 });
  // Capture baseline pagination labels before Dark theme settles, and verify Ch. 03 restored Ida's Scene 6 line
  await expect(
    page.locator("[data-editor-host] .pb[data-label]").first(),
  ).toBeVisible({ timeout: 15_000 });
  const baselinePageLabels = await page
    .locator("[data-editor-host] .pb[data-label]")
    .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-label")));
  expect(baselinePageLabels.length).toBeGreaterThan(0);
  await expect(editorPage).toContainText(
    "I'll take her over on one shaft if I have to.",
    { timeout: 15_000 },
  );
  await expect
    .poll(() => readThemeAndPalette(page), { timeout: 20_000 })
    .toEqual({ theme: "dark", palette: "nightfreq" });
  // Zero pagination/line-break drift across Clothbound -> Night frequency and Light -> Dark switches
  const darkPageLabels = await page
    .locator("[data-editor-host] .pb[data-label]")
    .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-label")));
  expect(darkPageLabels).toEqual(baselinePageLabels);

  await waitForSettled(rail, 25_000);
  await expect(rail).toContainText(SHOWCASE_WORDS.curtainCall);
  await expect(
    rail.getByRole("button", { name: SHOWCASE_WORDS.restart, exact: true }),
  ).toBeVisible();
  await expect(
    rail.getByRole("button", {
      name: SHOWCASE_WORDS.cleanWorkspace,
      exact: true,
    }),
  ).toBeVisible();
  if (shotDir !== null) {
    await page.screenshot({
      path: `${shotDir}/04-ch11-dark-theme-finale.png`,
    });
  }

  // Step backward with Prev to verify backward chapter switching and Ch. 11 theme teardown
  await prevBtn.click();
  await waitForChapterPill(rail, 10, "showcase-offline-scale");
  await expect.poll(() => readDocumentTheme(page)).not.toBe("dark");

  // Verify Ch. 05 fenced Pink edits were cleanly reverted on chapter switch
  await pauseIfPlaying(rail);
  await page.goto(docPath("medium/the-long-night/script"), {
    waitUntil: "domcontentloaded",
  });
  await expect(editorPage).toContainText(
    "Dr. Feld phoned his spare ones through to the pharmacy",
    { timeout: 15_000 },
  );
  await expect(editorPage).not.toContainText(
    "Jane checks her watch by the torch beam.",
  );

  expectNoRuntimeErrors(errors);
});

test("pauses Ch. 01 on trusted workspace click (Your turn takeover), hides pointer and spotlight, and resumes cleanly", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors = trackErrors(page);

  await signedInAs(page, "dana");
  await expect(page.getByRole("heading", { name: "Library" })).toBeVisible();
  const rail = demoRail(page);

  await rail
    .getByRole("button", { name: SHOWCASE_WORDS.startTourLabel })
    .click();
  try {
    await waitForChapterPill(rail, 1, "showcase-true-pages");
    const editorPage = page.locator("[data-tour='page']");
    await expect(editorPage).toBeVisible({ timeout: 15_000 });
    await expect(
      rail.getByRole("button", { name: SHOWCASE_WORDS.pauseLabel }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("[data-tour-spotlight-layer]")).toHaveAttribute(
      "data-visible",
      "true",
      { timeout: 15_000 },
    );

    // Real trusted click on the screenplay page triggers "Paused — your turn" and clears BOTH pointer & spotlight
    await editorPage.click({ position: { x: 120, y: 120 } });
    await expect(rail).toContainText(SHOWCASE_WORDS.pausedYourTurn);
    const resumeInlineBtn = rail.getByRole("button", {
      name: SHOWCASE_WORDS.resume,
      exact: true,
    });
    await expect(resumeInlineBtn).toBeVisible();
    await expect(
      rail.getByRole("button", { name: SHOWCASE_WORDS.next, exact: true }),
    ).toBeVisible();
    await expectPointerHidden(page);
    await expect(page.locator("[data-tour-spotlight-layer]")).toHaveAttribute(
      "data-visible",
      "false",
    );

    const pausedCh01Text = (await editorPage.textContent()) ?? "";
    expect(
      countOccurrences(pausedCh01Text, "Play the top C once more."),
    ).toBeLessThanOrEqual(1);

    // Resume finishes the chapter cleanly with exact single copies of demo text (zero duplicates)
    await resumeInlineBtn.click();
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
  } finally {
    // Advance off Ch. 01 so fenced edits always revert and flush cleanly on the shared server
    const next = rail.getByRole("button", { name: SHOWCASE_WORDS.nextLabel });
    if (await next.isVisible().catch(() => false)) {
      await next.click().catch(() => {});
      await waitForChapterPill(rail, 2, "showcase-organise-studio").catch(
        () => {},
      );
      await expect(page.getByRole("heading", { name: "Library" }))
        .toBeVisible({ timeout: 15_000 })
        .catch(() => {});
      await pauseIfPlaying(rail).catch(() => {});
    }
  }

  expectNoRuntimeErrors(errors);
});
