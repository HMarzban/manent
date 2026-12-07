// 4-locale (en, ar GCC, fr, es) cold boot, live switching, RTL layout isolation, Prompter physical guide, Arabic Reflow typing, WCAG 2.2 AA axe-core and 200% zoom overflow checks.
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { docPath, seedDoc } from "@manent/demo";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { pressKeyOf, togglePanel } from "../support/interface.ts";
import { openMadeScript } from "../support/made-script.ts";
import { ensureNewsAirWindow } from "../support/rundown.ts";
import { committedOnDevice, signedInAs } from "../support/tour.ts";

const RULES = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];
const EPISODE_PATH = docPath("medium/harbour-lights/204");
const NEWS_RUNDOWN_KEY = "medium/lannick-one-news/rundowns/day";
const SHOT_DIR = process.env.MANENT_I18N_SCREENSHOT_DIR ?? "";

const LOCALE_EXPECT = {
  en: { lang: "en-GB", dir: "ltr", autonym: "English", heading: "Language" },
  ar: { lang: "ar", dir: "rtl", autonym: "العربية", heading: "اللغة" },
  fr: { lang: "fr", dir: "ltr", autonym: "Français", heading: "Langue" },
  es: { lang: "es", dir: "ltr", autonym: "Español", heading: "Idioma" },
} as const;

type TestLocale = keyof typeof LOCALE_EXPECT;

async function violationsOf(page: Page): Promise<unknown[]> {
  await page
    .locator('aside[data-leaving="true"]')
    .waitFor({ state: "detached", timeout: 5_000 })
    .catch(() => {});
  const axe = new AxeBuilder({ page })
    .withTags(RULES)
    .exclude("[data-base-ui-focus-guard]");
  return (await axe.analyze()).violations;
}

async function waitForFonts(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

async function settleAnimations(page: Page, selector: string): Promise<void> {
  const node = page.locator(selector).first();
  await expect(node).toBeVisible();
  await node.evaluate((element) =>
    Promise.allSettled(
      element
        .getAnimations({ subtree: true })
        .filter((animation) => {
          const iterations = animation.effect?.getComputedTiming().iterations;
          return (
            animation.playState === "running" &&
            typeof iterations === "number" &&
            Number.isFinite(iterations)
          );
        })
        .map((animation) => animation.finished),
    ),
  );
}

async function maybeShot(page: Page, name: string): Promise<void> {
  if (SHOT_DIR === "") return;
  await waitForFonts(page);
  await settleAnimations(page, "body");
  await page.screenshot({ path: join(SHOT_DIR, name), fullPage: false });
}

async function selectPreferenceLanguage(
  page: Page,
  locale: TestLocale,
): Promise<void> {
  const target = LOCALE_EXPECT[locale];
  const trigger = page.locator("main [role='combobox']").first();
  await expect(trigger).toBeVisible();
  await trigger.click();
  const option = page.getByRole("option", {
    name: target.autonym,
    exact: true,
  });
  await expect(option).toBeVisible();
  await option.click();
  await expect(page.locator("html")).toHaveAttribute("lang", target.lang);
  await expect(page.locator("html")).toHaveAttribute("dir", target.dir);
  await expect(page.locator("section[aria-labelledby] h2")).toHaveText(
    target.heading,
  );
}

async function resetLanguageFor(page: Page, userId: string): Promise<void> {
  await signedInAs(page, userId, "/preferences/language?from=%2F");
  await selectPreferenceLanguage(page, "en");
  await committedOnDevice(page, userId);
}

test("cold boot and live switching across en, ar (GCC), fr and es on ChooseScreen and Preferences Language pane with reload persistence", async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const context = await browser.newContext({
    locale: "en-GB",
    colorScheme: "light",
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  try {
    // 1. Pre-sign-in ChooseScreen native <select> switching & reload persistence
    await page.goto("/choose", { waitUntil: "domcontentloaded" });
    const select = page.locator(".mn-choose-lang select");
    await expect(select).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en-GB");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

    for (const locale of ["ar", "fr", "es", "en"] as const) {
      const expected = LOCALE_EXPECT[locale];
      await select.selectOption(locale);
      await expect(page.locator("html")).toHaveAttribute("lang", expected.lang);
      await expect(page.locator("html")).toHaveAttribute("dir", expected.dir);
      if (locale === "ar") {
        await expect(page.locator("h1")).toHaveText("اختر هويتك");
        const demoBar = page.locator("section[data-surface='demo']");
        await expect(demoBar).toContainText("عرض تجريبي");
        await expect(demoBar).toContainText("اختر شخصاً للبدء");
        await expect(demoBar).not.toContainText("Pick a person");
        await expect(demoBar).not.toContainText("Stop the server");
        await maybeShot(page, "choose-ar-light.png");
      }
      await page.reload({ waitUntil: "domcontentloaded" });
      await expect(select).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", expected.lang);
      await expect(page.locator("html")).toHaveAttribute("dir", expected.dir);
    }

    // 2. Signed-in 6th Language pane switching, GCC Gregorian preview & reload persistence
    await signedInAs(page, "leo", "/preferences/language?from=%2F");
    await expect(page.locator('[role="tab"]')).toHaveCount(6);
    await expect(page.locator("section[aria-labelledby] h2")).toHaveText(
      "Language",
    );

    for (const locale of ["ar", "fr", "es"] as const) {
      const expected = LOCALE_EXPECT[locale];
      await selectPreferenceLanguage(page, locale);
      const demoBar = page.locator("section[data-surface='demo']");
      if (locale === "ar") {
        const preview = page.locator("[data-language-preview]");
        await expect(preview).toContainText("نوفمبر");
        await expect(preview).toContainText("2026");
        await expect(preview).toContainText("12,345");
        await expect(preview).toContainText(/85\u200e?%/);
        await expect(demoBar).toContainText("مباشر");
        await expect(demoBar).not.toContainText("Exploring freely");
        await maybeShot(page, "preferences-language-ar-light.png");
      } else if (locale === "fr") {
        await expect(demoBar).toContainText("En direct");
        await expect(demoBar).not.toContainText("Exploring freely");
        await maybeShot(page, "preferences-language-fr-light.png");
      } else if (locale === "es") {
        await expect(demoBar).toContainText("En directo");
        await expect(demoBar).not.toContainText("Exploring freely");
        await maybeShot(page, "preferences-language-es-light.png");
      }
      await committedOnDevice(page, "leo");
      await page.reload({ waitUntil: "domcontentloaded" });
      await expect(page.locator("html")).toHaveAttribute("lang", expected.lang);
      await expect(page.locator("html")).toHaveAttribute("dir", expected.dir);
      await expect(page.locator("section[aria-labelledby] h2")).toHaveText(
        expected.heading,
      );
    }
  } finally {
    await resetLanguageFor(page, "leo").catch(() => {});
    await context.close();
  }
});

test(".mn-pages keeps LTR isolation and pixel-identical line geometry under html[dir=rtl]", async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const context = await browser.newContext({
    locale: "en-GB",
    colorScheme: "light",
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  const measurePage = () =>
    page.evaluate(() => {
      const host = document.querySelector<HTMLElement>("[data-editor-host]");
      const pages = document.querySelector<HTMLElement>(".mn-pages");
      const pageView = document.querySelector<HTMLElement>(".mn-page-view");
      const pageRect = pageView?.getBoundingClientRect();
      const blocks = [
        ...document.querySelectorAll<HTMLElement>(".mn-page-view p.el"),
      ]
        .slice(0, 12)
        .map((el) => {
          const r = el.getBoundingClientRect();
          return {
            topOffset: Math.round((r.top - (pageRect?.top ?? 0)) * 2) / 2,
            height: Math.round(r.height * 2) / 2,
            width: Math.round(r.width * 2) / 2,
          };
        });
      return {
        hostDirAttr: host?.getAttribute("dir") ?? null,
        hostComputedDir: host ? getComputedStyle(host).direction : null,
        pagesComputedDir: pages ? getComputedStyle(pages).direction : null,
        pageWidth: pageRect ? Math.round(pageRect.width * 2) / 2 : 0,
        blocks,
      };
    });

  try {
    await signedInAs(page, "sam", `${EPISODE_PATH}?panels=closed`);
    await expect(page.locator("[data-tour='page'] .ProseMirror")).toBeVisible();
    await waitForFonts(page);
    const ltrMetrics = await measurePage();
    expect(ltrMetrics.hostDirAttr).toBe("ltr");
    expect(ltrMetrics.hostComputedDir).toBe("ltr");
    expect(ltrMetrics.pagesComputedDir).toBe("ltr");
    expect(ltrMetrics.blocks.length).toBeGreaterThanOrEqual(8);

    // Switch Sam's UI to Arabic (RTL) and re-open the same English script
    await page.goto("/preferences/language?from=%2F", {
      waitUntil: "domcontentloaded",
    });
    await selectPreferenceLanguage(page, "ar");
    await committedOnDevice(page, "sam");

    await page.goto(`${EPISODE_PATH}?panels=closed`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator("[data-tour='page'] .ProseMirror")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await waitForFonts(page);
    const rtlMetrics = await measurePage();

    expect(rtlMetrics.hostDirAttr).toBe("ltr");
    expect(rtlMetrics.hostComputedDir).toBe("ltr");
    expect(rtlMetrics.pagesComputedDir).toBe("ltr");
    expect(
      Math.abs(rtlMetrics.pageWidth - ltrMetrics.pageWidth),
    ).toBeLessThanOrEqual(1);
    expect(rtlMetrics.blocks.length).toBe(ltrMetrics.blocks.length);
    for (let i = 0; i < ltrMetrics.blocks.length; i += 1) {
      expect(
        Math.abs(
          rtlMetrics.blocks[i]!.topOffset - ltrMetrics.blocks[i]!.topOffset,
        ),
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(rtlMetrics.blocks[i]!.height - ltrMetrics.blocks[i]!.height),
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(rtlMetrics.blocks[i]!.width - ltrMetrics.blocks[i]!.width),
      ).toBeLessThanOrEqual(1);
    }

    // Open Scenes sidebar in Arabic RTL via locale-independent shortcut and capture Script Studio screenshot
    await expect(page.locator("[data-tour='title:board']")).toContainText(
      "اللوحة",
    );
    await expect(page.locator("[data-tour='status:device']")).toHaveText(
      "محفوظ",
    );
    await expect(page.locator("[data-tour='status:server']")).not.toContainText(
      /Sync/i,
    );
    await pressKeyOf(page, "view.leftPanel");
    const leftPanel = page.locator("[data-region='left_panel']");
    await expect(leftPanel).toBeVisible();
    await expect(leftPanel).not.toContainText(/\b\d+\s+open\b/i);
    await maybeShot(page, "script-studio-ar-light.png");
  } finally {
    await resetLanguageFor(page, "sam").catch(() => {});
    await context.close();
  }
});

test("Live Prompter eye-line guide stays on physical right edge under html[dir=rtl]", async ({
  browser,
  request,
}) => {
  test.setTimeout(90_000);
  await ensureNewsAirWindow(request);
  const rundownDocId = seedDoc(NEWS_RUNDOWN_KEY).docId;
  const context = await browser.newContext({
    locale: "en-GB",
    colorScheme: "light",
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();
  try {
    await signedInAs(page, "ana", "/preferences/language?from=%2F");
    await selectPreferenceLanguage(page, "ar");
    await committedOnDevice(page, "ana");

    await page.goto(`/s/${rundownDocId}/prompter`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const guide = page.locator(".mn-prompter-guide");
    await expect(guide).toBeVisible({ timeout: 15_000 });

    // Unmirrored English news story -> physical left edge
    await expect(guide).toHaveAttribute("data-guide-side", "left");
    const leftPos = await guide.evaluate((el) => {
      const g = el.getBoundingClientRect();
      const icon = el.querySelector("svg")!.getBoundingClientRect();
      return {
        distLeft: Math.round(icon.left - g.left),
        distRight: Math.round(g.right - icon.right),
      };
    });
    expect(leftPos.distLeft).toBeLessThan(48);
    expect(leftPos.distRight).toBeGreaterThan(200);

    // Enable Mirror switch -> guideOnRight = true must sit on physical RIGHT edge even under html[dir="rtl"]
    const switches = page.locator("header [role='switch']");
    await expect(switches).toHaveCount(2);
    await switches.nth(1).click();
    await expect(guide).toHaveAttribute("data-guide-side", "right");
    const rightPos = await guide.evaluate((el) => {
      const g = el.getBoundingClientRect();
      const icon = el.querySelector("svg")!.getBoundingClientRect();
      return {
        distLeft: Math.round(icon.left - g.left),
        distRight: Math.round(g.right - icon.right),
      };
    });
    expect(rightPos.distRight).toBeLessThan(48);
    expect(rightPos.distLeft).toBeGreaterThan(200);
  } finally {
    await resetLanguageFor(page, "ana").catch(() => {});
    await context.close();
  }
});

test("script.direction rtl shows DirectionStateRow, switches to Reflow view and supports Arabic typing", async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const context = await browser.newContext({
    locale: "en-GB",
    colorScheme: "light",
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();
  const docId = crypto.randomUUID();
  try {
    await openMadeScript(page, "dana", docId);
    const editable = page.locator("[data-tour='page'] .ProseMirror");
    await expect(editable).toBeVisible();

    await togglePanel(page, "view.sidePanel");
    const detailsTab = page.locator("[data-tour='tab:details']");
    await expect(detailsTab).toBeVisible();
    await detailsTab.click();

    const scriptSettingsTrigger = page
      .locator("[data-script-settings] button")
      .first();
    await expect(scriptSettingsTrigger).toBeVisible();
    await scriptSettingsTrigger.click();

    const rtlChoice = page.getByRole("radio", { name: "Right-to-left" });
    await expect(rtlChoice).toBeVisible();
    await rtlChoice.click();

    const switchBtn = page.getByRole("button", {
      name: "Switch to Reflow view",
    });
    await expect(switchBtn).toBeVisible();
    await expect(
      page.getByText(
        "Right-to-left text is shown in Reflow view so Arabic letters join cleanly.",
      ),
    ).toBeVisible();
    await switchBtn.click();

    await expect(switchBtn).toHaveCount(0);
    await expect(page.locator(".mn-pages")).toHaveAttribute(
      "data-script-dir",
      "rtl",
    );
    await expect(page.locator(".mn-page-view")).toHaveAttribute("dir", "rtl");

    const sample = "داخلي. مكتب الإنتاج - ليل";
    await editable.locator("p.el").first().click();
    await editable.pressSequentially(sample);
    await expect(editable).toContainText(sample);
  } finally {
    await context.close();
  }
});

test("WCAG 2.2 AA axe-core passes in ar (Light & Dark), fr and es, plus 200% zoom has zero horizontal overflow", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const cases = [
    { locale: "ar" as const, scheme: "light" as const, checkZoom: true },
    { locale: "ar" as const, scheme: "dark" as const, checkZoom: false },
    { locale: "fr" as const, scheme: "light" as const, checkZoom: true },
    { locale: "es" as const, scheme: "light" as const, checkZoom: true },
  ];

  for (const item of cases) {
    const expected = LOCALE_EXPECT[item.locale];
    const context = await browser.newContext({
      locale: "en-GB",
      colorScheme: item.scheme,
      viewport: { width: 1280, height: 800 },
    });
    const page = await context.newPage();
    try {
      // 1. ChooseScreen axe audit
      await page.goto("/choose", { waitUntil: "domcontentloaded" });
      const select = page.locator(".mn-choose-lang select");
      await expect(select).toBeVisible();
      await select.selectOption(item.locale);
      await expect(page.locator("html")).toHaveAttribute("lang", expected.lang);
      await expect(page.locator("html")).toHaveAttribute("dir", expected.dir);
      await settleAnimations(page, "body");
      expect(await violationsOf(page)).toEqual([]);

      // 2. Preferences 6th Language pane axe audit
      await signedInAs(page, "priya", "/preferences/language?from=%2F");
      await selectPreferenceLanguage(page, item.locale);
      await settleAnimations(page, "main");
      expect(await violationsOf(page)).toEqual([]);

      // 3. Script Studio + Scenes sidebar axe audit
      await page.goto(`${EPISODE_PATH}?panels=closed`, {
        waitUntil: "domcontentloaded",
      });
      await expect(
        page.locator("[data-tour='page'] .ProseMirror"),
      ).toBeVisible();
      const leftPanel = page.locator("[data-region='left_panel']");
      if (!(await leftPanel.isVisible())) {
        await pressKeyOf(page, "view.leftPanel");
      }
      await expect(leftPanel).toBeVisible();
      await settleAnimations(page, "[data-region='left_panel']");
      expect(await violationsOf(page)).toEqual([]);

      // 4. 200% interface zoom zero horizontal overflow check
      if (item.checkZoom) {
        await page.goto("/preferences/device?from=%2F", {
          waitUntil: "domcontentloaded",
        });
        const zoom200 = page.getByRole("button", { name: /200\s*%/ });
        await expect(zoom200).toBeVisible();
        await zoom200.click();
        await expect(page.locator("html")).toHaveAttribute(
          "data-ui-size",
          "200",
        );

        for (const path of [
          "/preferences/language?from=%2F",
          "/preferences/appearance?from=%2F",
        ]) {
          await page.goto(path, { waitUntil: "domcontentloaded" });
          await expect(
            page.locator("section[aria-labelledby] h2"),
          ).toBeVisible();
          const overflow = await page.evaluate(
            () =>
              document.documentElement.scrollWidth >
              document.documentElement.clientWidth,
          );
          expect(overflow).toBe(false);
        }

        await page.goto("/preferences/device?from=%2F", {
          waitUntil: "domcontentloaded",
        });
        await page.getByRole("button", { name: /100\s*%/ }).click();
        await expect(page.locator("html")).not.toHaveAttribute("data-ui-size");
      }
    } finally {
      await resetLanguageFor(page, "priya").catch(() => {});
      await context.close();
    }
  }
});
