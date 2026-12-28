// 5-locale (en, ar GCC, fa Persian, fr, es) cold boot, live switching, multi-calendar Solar/Lunar Hijri, RTL layout isolation, Prompter physical guide, Arabic Reflow typing, WCAG 2.2 AA axe-core and 200% zoom overflow checks.
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { docPath, seedDoc, seedProject } from "@manent/demo";
import { expect, test } from "@playwright/test";
import type { ConsoleMessage, Page } from "@playwright/test";
import { togglePanel } from "../support/interface.ts";
import { openMadeScript } from "../support/made-script.ts";
import { ensureNewsAirWindow } from "../support/rundown.ts";
import { committedOnDevice, signedInAs } from "../support/tour.ts";

// The two panel shortcuts are deliberately unbound off macOS. Use the localised View menu.
async function toggleViewPanel(
  page: Page,
  panel: "leftPanel" | "sidePanel",
): Promise<void> {
  await page
    .locator("[data-region='status_bar']")
    .getByRole("button", {
      name: /^(View|عرض|نمایش|Affichage|Ver)$/,
    })
    .click();
  const item = page.locator(`[data-tour='view.${panel}']`);
  await item.click({ timeout: 5000 });
  // A checked menu item can leave the menu open above the panel it just revealed.
  if (await item.isVisible()) await page.keyboard.press("Escape");
  await expect(item).toBeHidden();
}

const RULES = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];
const EPISODE_PATH = docPath("medium/harbour-lights/204");
const NEWS_RUNDOWN_KEY = "medium/lannick-one-news/rundowns/day";
const SHOT_DIR = process.env.MANENT_I18N_SCREENSHOT_DIR ?? "";

const LOCALE_EXPECT = {
  en: { lang: "en-GB", dir: "ltr", autonym: "English", heading: "Language" },
  ar: { lang: "ar", dir: "rtl", autonym: "العربية", heading: "اللغة" },
  fa: { lang: "fa-IR", dir: "rtl", autonym: "فارسی", heading: "زبان" },
  fr: { lang: "fr", dir: "ltr", autonym: "Français", heading: "Langue" },
  es: { lang: "es", dir: "ltr", autonym: "Español", heading: "Idioma" },
} as const;

type TestLocale = keyof typeof LOCALE_EXPECT;

async function audit(page: Page, tags = RULES) {
  await page
    .locator('aside[data-leaving="true"]')
    .waitFor({ state: "detached", timeout: 5_000 })
    .catch(() => {});
  await settleAnimations(page, "body");
  await waitForFonts(page);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  const trace =
    process.env.MANENT_FIREFOX_DIAGNOSTICS === "1" &&
    new URL(page.url()).pathname === "/preferences/language";
  let lastRule = "none";
  const rule = (msg: ConsoleMessage) => {
    const id = /^gather for ([a-z0-9-]+) /.exec(msg.text())?.[1];
    if (id) lastRule = id;
  };
  if (trace) page.on("console", rule);
  try {
    const axe = new AxeBuilder({ page })
      .options({ performanceTimer: trace })
      .withTags(tags)
      .exclude("[data-base-ui-focus-guard]");
    return await axe.analyze();
  } finally {
    if (trace) {
      page.off("console", rule);
      console.log(
        "Preferences axe last gathered rule",
        lastRule,
        tags.join(","),
      );
    }
  }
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

async function selectChooseLanguage(
  page: Page,
  locale: TestLocale,
): Promise<void> {
  const strip = page.locator(".mn-choose-lang-strip");
  await expect(strip).toBeVisible();
  const radio = strip.locator(`input[type="radio"][value="${locale}"]`);
  await expect(radio).toBeAttached();
  await strip
    .locator(`label.mn-choose-lang-opt:has(input[value="${locale}"])`)
    .click();
  await expect(radio).toBeChecked();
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
  await page
    .locator('[role="listbox"]')
    .first()
    .waitFor({ state: "hidden", timeout: 5_000 })
    .catch(() => {});
  await expect(page.locator("html")).toHaveAttribute("lang", target.lang);
  await expect(page.locator("html")).toHaveAttribute("dir", target.dir);
  await expect(page.locator("section[aria-labelledby] h2")).toHaveText(
    target.heading,
  );
}

async function selectPreferenceCalendar(
  page: Page,
  optionMatcher: string | RegExp,
): Promise<void> {
  const trigger = page.locator("main [role='combobox']").nth(1);
  await expect(trigger).toBeVisible();
  await trigger.click();
  const option =
    typeof optionMatcher === "string"
      ? page.getByRole("option", { name: optionMatcher, exact: true })
      : page.getByRole("option", { name: optionMatcher });
  await expect(option).toBeVisible();
  await option.click();
  await page
    .locator('[role="listbox"]')
    .first()
    .waitFor({ state: "hidden", timeout: 5_000 })
    .catch(() => {});
}

async function resetLanguageFor(page: Page, userId: string): Promise<void> {
  const run = async (target: Page): Promise<void> => {
    await signedInAs(target, userId, "/preferences/language?from=%2F");
    await selectPreferenceLanguage(target, "en");
    const calTrigger = target.locator("main [role='combobox']").nth(1);
    await expect(calTrigger).toBeVisible();
    if (!/^Automatic\b/.test((await calTrigger.textContent())?.trim() ?? "")) {
      await selectPreferenceCalendar(target, /^Automatic\b/);
    }
    await committedOnDevice(target, userId);
  };
  try {
    await run(page);
  } catch {
    // If the audited page closed or crashed (e.g. Gecko Nightly), reset on a fresh context so later specs never inherit RTL.
    const browser = page.context().browser();
    if (browser === null) return;
    const recovery = await browser.newContext({ locale: "en-US" });
    try {
      await run(await recovery.newPage());
    } finally {
      await recovery.close();
    }
  }
}

test("cold boot and live switching across en, ar (GCC), fa (Persian), fr and es on ChooseScreen and Preferences Language pane with reload persistence", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const context = await browser.newContext({
    locale: "en-GB",
    colorScheme: "light",
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  try {
    // 1. Pre-sign-in ChooseScreen LanguageStrip radio pills switching & reload persistence
    await page.goto("/choose", { waitUntil: "domcontentloaded" });
    const strip = page.locator(".mn-choose-lang-strip");
    await expect(strip).toBeVisible();
    await expect(
      strip.locator('input[type="radio"][value="en"]'),
    ).toBeChecked();
    await expect(page.locator("html")).toHaveAttribute("lang", "en-GB");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

    for (const locale of ["ar", "fa", "fr", "es", "en"] as const) {
      const expected = LOCALE_EXPECT[locale];
      await selectChooseLanguage(page, locale);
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
      } else if (locale === "fa") {
        await expect(page.locator("h1")).toHaveText("هویت خود را انتخاب کنید");
        const demoBar = page.locator("section[data-surface='demo']");
        await expect(demoBar).toContainText("نمایش آزمایشی");
        await expect(demoBar).toContainText("شخصی را برای شروع انتخاب کنید");
        await expect(demoBar).not.toContainText("Pick a person");
        await expect(demoBar).not.toContainText("Stop the server");
        await expect(page.locator("body")).not.toContainText(
          "Choose who you are",
        );
        await expect(page.locator("body")).not.toContainText(
          "Start in a clean workspace",
        );
        await expect(page.locator("body")).not.toContainText(
          "Showrunner, workspace owner",
        );
        await expect(page.locator("body")).not.toContainText(
          "A new person with an empty workspace",
        );
        await maybeShot(page, "choose-fa-light.png");
      }
      await page.reload({ waitUntil: "domcontentloaded" });
      await expect(strip).toBeVisible();
      await expect(
        strip.locator(`input[type="radio"][value="${locale}"]`),
      ).toBeChecked();
      await expect(page.locator("html")).toHaveAttribute("lang", expected.lang);
      await expect(page.locator("html")).toHaveAttribute("dir", expected.dir);
    }

    // 2. Signed-in 6th Language pane switching, regional previews & reload persistence
    await signedInAs(page, "leo", "/preferences/language?from=%2F");
    await expect(page.locator('[role="tab"]')).toHaveCount(6);
    await expect(page.locator("section[aria-labelledby] h2")).toHaveText(
      "Language",
    );

    for (const locale of ["ar", "fa", "fr", "es"] as const) {
      const expected = LOCALE_EXPECT[locale];
      await selectPreferenceLanguage(page, locale);
      const demoBar = page.locator("section[data-surface='demo']");
      if (locale === "ar") {
        const preview = page.locator("[data-language-preview]");
        await expect(preview).toContainText("نوفمبر");
        await expect(preview).toContainText("2026");
        await expect(preview).toContainText("12,345");
        await expect(preview).toContainText(/85\u200e?%/);
        await expect(page.locator("[data-calendar-lunar-note]")).toHaveCount(0);
        await expect(demoBar).toContainText("مباشر");
        await expect(demoBar).not.toContainText("Exploring freely");
        await maybeShot(page, "preferences-language-ar-light.png");
      } else if (locale === "fa") {
        const preview = page.locator("[data-language-preview]");
        await expect(preview).toContainText("آبان");
        await expect(preview).toContainText("۱۴۰۵");
        await expect(preview).toContainText("۱۲٬۳۴۵");
        await expect(preview).toContainText(/۸۵\u200e?٪/);
        await expect(preview).not.toContainText("2026");
        await expect(preview).not.toContainText("نوامبر");
        await expect(page.locator("[data-calendar-lunar-note]")).toHaveCount(0);
        await expect(
          page.locator("main [role='combobox']").nth(1),
        ).toContainText("خورشیدی");
        await expect(demoBar).toContainText("زنده");
        await expect(demoBar).not.toContainText("Exploring freely");
        await maybeShot(page, "preferences-language-fa-solar-light.png");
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

test(".mn-pages keeps LTR isolation and pixel-identical line geometry under html[dir=rtl] in Arabic and Persian", async ({
  browser,
}) => {
  test.setTimeout(120_000);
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

  const assertGeometryMatches = (
    ltrMetrics: Awaited<ReturnType<typeof measurePage>>,
    rtlMetrics: Awaited<ReturnType<typeof measurePage>>,
  ): void => {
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
  };

  try {
    await signedInAs(page, "sam", `${EPISODE_PATH}?panels=closed`);
    await expect(page.locator("[data-tour='page'] .ProseMirror")).toBeVisible();
    await waitForFonts(page);
    const ltrMetrics = await measurePage();
    expect(ltrMetrics.hostDirAttr).toBe("ltr");
    expect(ltrMetrics.hostComputedDir).toBe("ltr");
    expect(ltrMetrics.pagesComputedDir).toBe("ltr");
    expect(ltrMetrics.blocks.length).toBeGreaterThanOrEqual(8);

    // 1. Arabic RTL isolation + chrome checks
    await page.goto("/preferences/language?from=%2F", {
      waitUntil: "domcontentloaded",
    });
    await selectPreferenceLanguage(page, "ar");
    await committedOnDevice(page, "sam");

    await page.goto(`${EPISODE_PATH}?panels=closed`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator("[data-tour='page'] .ProseMirror")).toBeVisible();
    await expect(page.locator("[data-region='left_panel']")).toHaveCount(0);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await waitForFonts(page);
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    assertGeometryMatches(ltrMetrics, await measurePage());

    await expect(page.locator("[data-tour='title:board']")).toContainText(
      "اللوحة",
    );
    await expect(page.locator("[data-tour='status:device']")).toHaveText(
      "محفوظ",
    );
    await expect(page.locator("[data-tour='status:server']")).not.toContainText(
      /Sync/i,
    );
    await expect(page.locator("[data-region='state_bar']")).not.toContainText(
      "Writing privately",
    );
    await toggleViewPanel(page, "leftPanel");
    const leftPanel = page.locator("[data-region='left_panel']");
    await expect(leftPanel).toBeVisible();
    await expect(leftPanel).not.toContainText(/\b\d+\s+open\b/i);
    await maybeShot(page, "script-studio-ar-light.png");
    await toggleViewPanel(page, "leftPanel");
    await expect(leftPanel).toHaveCount(0);

    // 2. Persian RTL isolation + zero English chrome leaks
    await page.goto("/preferences/language?from=%2F", {
      waitUntil: "domcontentloaded",
    });
    await selectPreferenceLanguage(page, "fa");
    await committedOnDevice(page, "sam");

    await page.goto(`${EPISODE_PATH}?panels=closed`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator("[data-tour='page'] .ProseMirror")).toBeVisible();
    await expect(leftPanel).toHaveCount(0);
    await expect(page.locator("html")).toHaveAttribute("lang", "fa-IR");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await waitForFonts(page);
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    assertGeometryMatches(ltrMetrics, await measurePage());

    const demoBar = page.locator("section[data-surface='demo']");
    await expect(demoBar).toContainText("زنده");
    await expect(demoBar).not.toContainText("Exploring freely");
    await expect(page.locator("[data-tour='title:board']")).toContainText(
      "تخته",
    );
    await expect(page.locator("[data-tour='status:device']")).toHaveText(
      "ذخیره شد",
    );
    await expect(page.locator("[data-tour='status:server']")).not.toContainText(
      /Sync/i,
    );
    await expect(page.locator("[data-region='state_bar']")).not.toContainText(
      "Writing privately",
    );
    await expect(page.locator("[data-region='state_bar']")).not.toContainText(
      "Hand in",
    );
    await toggleViewPanel(page, "leftPanel");
    await expect(leftPanel).toBeVisible();
    await expect(leftPanel).toContainText("صحنه‌ها");
    await expect(leftPanel).not.toContainText(/\b\d+\s+open\b/i);
    await expect(leftPanel).not.toContainText(/\bScenes\b/);
    await maybeShot(page, "script-studio-fa-light.png");
  } finally {
    await resetLanguageFor(page, "sam").catch(() => {});
    await context.close();
  }
});

test("multi-calendar Solar Hijri and Lunar Hijri date picker, Umm al-Qura note and zero Franken-dates in fa and ar", async ({
  browser,
  request,
}) => {
  test.setTimeout(120_000);
  await ensureNewsAirWindow(request);
  const rundownDocId = seedDoc(NEWS_RUNDOWN_KEY).docId;
  const context = await browser.newContext({
    locale: "en-GB",
    colorScheme: "light",
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  const SOLAR_MONTH_RE =
    /(فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند)/;
  const LUNAR_MONTH_FA_RE = /(محرم|صفر|ربیع|جمادی|رجب|شعبان|رمضان|شوال|ذی|ذو)/;
  const LUNAR_MONTH_AR_RE = /(محرم|صفر|ربيع|جمادى|رجب|شعبان|رمضان|شوال|ذو|ذي)/;

  try {
    // 1. Persian defaults to Solar Hijri (خورشیدی) and hides the Lunar Hijri note
    await signedInAs(page, "ana", "/preferences/language?from=%2F");
    await selectPreferenceLanguage(page, "fa");
    await expect(page.locator("main [role='combobox']").nth(1)).toContainText(
      "خورشیدی",
    );
    await expect(page.locator("[data-calendar-lunar-note]")).toHaveCount(0);
    await committedOnDevice(page, "ana");

    // 2. Open Rundown Details multi-calendar DatePickerPopover in Persian Solar Hijri
    await page.goto(`/s/${rundownDocId}?panels=closed`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator("html")).toHaveAttribute("lang", "fa-IR");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("[data-tour='rundown:grid']")).toBeVisible({
      timeout: 15_000,
    });

    await toggleViewPanel(page, "sidePanel");
    const detailsScope = page.locator('section[data-scope="rundown"]');
    await expect(detailsScope).toBeVisible();
    await expect(detailsScope).toContainText("جدول پخش");
    await expect(detailsScope).toContainText("تاریخ");
    await expect(detailsScope).not.toContainText(/\bDate\b/);
    await expect(detailsScope).not.toContainText(/\bTarget\b/);

    const dateTrigger = detailsScope.locator("button[aria-haspopup]").first();
    await expect(dateTrigger).toBeVisible();
    await dateTrigger.click();

    const grid = page.locator('[data-calendar="persian"]');
    await expect(grid).toBeVisible();
    const headers = grid.locator('[role="columnheader"]');
    await expect(headers).toHaveCount(7);
    await expect(headers.first()).toHaveText("شنبه");
    await expect(headers.nth(6)).toHaveText("جمعه");

    const monthHeader = grid.locator("[data-calendar-month]");
    const initialMonthText = (await monthHeader.textContent())?.trim() ?? "";
    expect(initialMonthText).toMatch(SOLAR_MONTH_RE);
    expect(initialMonthText).toMatch(/[۰-۹]{4}/);
    expect(initialMonthText).not.toMatch(/\b20\d{2}\b/);
    await expect(grid.locator("[data-calendar-hint]")).toContainText("خورشیدی");

    await maybeShot(page, "datepicker-fa-solar-light.png");

    // Step forward one Solar Hijri month and pick a free day, verifying zero Franken-dates
    await grid.locator('[data-calendar-nav="next-month"]').click();
    await expect(monthHeader).not.toHaveText(initialMonthText);
    const nextMonthText = (await monthHeader.textContent())?.trim() ?? "";
    expect(nextMonthText).toMatch(SOLAR_MONTH_RE);
    expect(nextMonthText).toMatch(/[۰-۹]{4}/);
    expect(nextMonthText).not.toMatch(/\b20\d{2}\b/);

    const freeDay = grid
      .locator('button[data-date]:not([data-taken="true"])')
      .nth(14);
    await freeDay.click();
    await expect(grid).toHaveCount(0);
    await expect(dateTrigger).toContainText(SOLAR_MONTH_RE);
    await expect(dateTrigger).not.toContainText(/\b20\d{2}\b/);

    // Restore today's date so the shared News air-window rundown stays unchanged
    await dateTrigger.click();
    await expect(grid).toBeVisible();
    await grid.locator("[data-calendar-today]").click();
    await expect(grid).toHaveCount(0);

    // 3. Switch appearance.calendar to Lunar Hijri (قمری) in Persian & verify Umm al-Qura note
    await page.goto("/preferences/language?from=%2F", {
      waitUntil: "domcontentloaded",
    });
    await selectPreferenceCalendar(page, "قمری");
    const lunarNote = page.locator("[data-calendar-lunar-note]");
    await expect(lunarNote).toBeVisible();
    await expect(lunarNote).toContainText("ام‌القری");

    const preview = page.locator("[data-language-preview]");
    await expect(preview).toContainText(LUNAR_MONTH_FA_RE);
    await expect(preview).toContainText("۱۴۴۸");
    await expect(preview).not.toContainText("2026");
    await expect(preview).not.toContainText("۱۴۰۵");
    await maybeShot(page, "preferences-language-fa-lunar-light.png");

    // Switching to Gregorian hides the Lunar Hijri note
    await selectPreferenceCalendar(page, "میلادی");
    await expect(lunarNote).toHaveCount(0);
    await expect(preview).toContainText("نوامبر");
    await expect(preview).toContainText("۲۰۲۶");

    // Switch back to Lunar Hijri, verify reload persistence, then switch to Arabic (ar)
    await selectPreferenceCalendar(page, "قمری");
    await expect(lunarNote).toBeVisible();
    await committedOnDevice(page, "ana");
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(lunarNote).toBeVisible();
    await expect(preview).toContainText("۱۴۴۸");

    await selectPreferenceLanguage(page, "ar");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(lunarNote).toBeVisible();
    await expect(lunarNote).toContainText("أم القرى");
    await expect(preview).toContainText(LUNAR_MONTH_AR_RE);
    await expect(preview).toContainText("1448");
    await expect(preview).not.toContainText("2026");

    // Resetting calendar to Auto hides the note and restores GCC Gregorian in Arabic
    await selectPreferenceCalendar(page, /^تلقائي/);
    await expect(lunarNote).toHaveCount(0);
    await expect(preview).toContainText("نوفمبر");
    await expect(preview).toContainText("2026");
    await committedOnDevice(page, "ana");
  } finally {
    await resetLanguageFor(page, "ana").catch(() => {});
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

test("WCAG 2.2 AA axe-core passes in ar (Light & Dark), fa (Light & Dark), fr and es, plus 200% zoom has zero horizontal overflow", async ({
  browser,
  browserName,
  baseURL,
}) => {
  test.setTimeout(240_000);
  // Only the manual comparison uses a second Firefox configuration.
  const noIon =
    process.env.MANENT_FIREFOX_DIAGNOSTICS === "1" &&
    process.env.MANENT_AXE_NO_ION === "1";
  if (noIon) console.log("Firefox audit comparison: Ion disabled");
  const cases = [
    { locale: "ar" as const, scheme: "light" as const, checkZoom: true },
    { locale: "ar" as const, scheme: "dark" as const, checkZoom: false },
    { locale: "fa" as const, scheme: "light" as const, checkZoom: true },
    { locale: "fa" as const, scheme: "dark" as const, checkZoom: false },
    { locale: "fr" as const, scheme: "light" as const, checkZoom: true },
    { locale: "es" as const, scheme: "light" as const, checkZoom: true },
  ];

  for (const item of cases) {
    await test.step(`${item.locale} (${item.scheme})`, async () => {
      const expected = LOCALE_EXPECT[item.locale];
      // A fresh tab alone did not isolate Firefox crashes across axe runs.
      // Keep each locale's full sequence together in its own Firefox process.
      await using isolated =
        browserName === "firefox"
          ? await browser
              .browserType()
              .launch(
                noIon
                  ? { firefoxUserPrefs: { "javascript.options.ion": false } }
                  : undefined,
              )
          : null;
      const context = await (isolated ?? browser).newContext({
        baseURL,
        locale: "en-GB",
        colorScheme: item.scheme,
        viewport: { width: 1280, height: 800 },
      });
      let page = await context.newPage();
      try {
        // 1. ChooseScreen axe audit
        await page.goto("/choose", { waitUntil: "domcontentloaded" });
        await selectChooseLanguage(page, item.locale);
        await expect(page.locator("html")).toHaveAttribute(
          "lang",
          expected.lang,
        );
        await expect(page.locator("html")).toHaveAttribute("dir", expected.dir);
        await settleAnimations(page, "body");
        expect((await audit(page)).violations).toEqual([]);

        // 2. Preferences 6th Language pane axe audit (clear /choose storage so boot does not race sign-in)
        await page.evaluate(() => {
          localStorage.clear();
          sessionStorage.clear();
        });
        await signedInAs(page, "priya", "/preferences/language?from=%2F");
        await selectPreferenceLanguage(page, item.locale);
        await committedOnDevice(page, "priya");
        // Open a fresh tab after committing so Preferences boots straight into the target direction in a clean frame tree:
        // Firefox Nightly intermittently hits a Gecko SIGSEGV in axe-core's `target-size` rule on a tab that flipped `ltr -> rtl`.
        await page.close();
        page = await context.newPage();
        await signedInAs(page, "priya", "/preferences/language?from=%2F");
        const checkPane = async () => {
          await expect(page.locator("html")).toHaveAttribute(
            "lang",
            expected.lang,
          );
          await expect(page.locator("html")).toHaveAttribute(
            "dir",
            expected.dir,
          );
          await expect(page.locator("section[aria-labelledby] h2")).toHaveText(
            expected.heading,
          );
          await settleAnimations(page, "main");
        };
        await checkPane();
        if (browserName === "firefox") {
          // Start the scan from a full load with the signed-in session and
          // committed language already present, after the sign-in redirect.
          await page.reload({ waitUntil: "load" });
          await checkPane();
        }
        // Keep the geometry pass on the same Preferences page. A Firefox page
        // crash must still stop the test, with the active pass in the report.
        if (browserName === "firefox") {
          await test.step("Preferences WCAG 2.2 AA", async () => {
            const result = await audit(page, ["wcag22aa"]);
            expect(result.violations).toEqual([]);
            expect(result.passes.map((rule) => rule.id)).toContain(
              "target-size",
            );
          });
          await test.step("Preferences WCAG 2.0 and 2.1", async () => {
            const result = await audit(
              page,
              RULES.filter((tag) => tag !== "wcag22aa"),
            );
            expect(result.violations).toEqual([]);
          });
        } else {
          expect((await audit(page)).violations).toEqual([]);
        }

        // 3. Script Studio + Scenes sidebar axe audit
        await page.goto(`${EPISODE_PATH}?panels=closed`, {
          waitUntil: "domcontentloaded",
        });
        await expect(
          page.locator("[data-tour='page'] .ProseMirror"),
        ).toBeVisible();
        const leftPanel = page.locator("[data-region='left_panel']");
        if (!(await leftPanel.isVisible())) {
          await toggleViewPanel(page, "leftPanel");
        }
        await expect(leftPanel).toBeVisible();
        await settleAnimations(page, "[data-region='left_panel']");
        expect((await audit(page)).violations).toEqual([]);

        // 4. 200% interface zoom zero horizontal overflow check
        if (item.checkZoom) {
          await page.goto("/preferences/device?from=%2F", {
            waitUntil: "domcontentloaded",
          });
          const zoom200 = page.getByRole("button", {
            name: /(?:200\s*%|۲۰۰\s*٪)/,
          });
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
          await page
            .getByRole("button", { name: /(?:100\s*%|۱۰۰\s*٪)/ })
            .click();
          await expect(page.locator("html")).not.toHaveAttribute(
            "data-ui-size",
          );
        }
      } finally {
        await resetLanguageFor(page, "priya").catch(() => {});
        await context.close();
      }
    });
  }
});

test("secondary screens render 100% natively in Arabic (ar) and Persian (fa) with zero English UI leaks", async ({
  browser,
  request,
}) => {
  test.setTimeout(180_000);
  await ensureNewsAirWindow(request);
  const seriesId = seedProject("medium/harbour-lights").projectId;
  const rundownDocId = seedDoc(NEWS_RUNDOWN_KEY).docId;
  const context = await browser.newContext({
    locale: "en-GB",
    colorScheme: "light",
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  try {
    // 1. GCC Arabic (ar): Library / Folders, 2D Series Board, Version History, Share dialog
    await signedInAs(page, "dana", "/preferences/language?from=%2F");
    await selectPreferenceLanguage(page, "ar");
    await committedOnDevice(page, "dana");

    // Library / Folders (ar)
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("h1")).toHaveText("المكتبة", { timeout: 15_000 });
    await expect(page.getByRole("searchbox")).toBeVisible();
    await expect(page.locator("body")).not.toContainText("New project");
    await expect(page.locator("body")).not.toContainText("All projects");
    await expect(page.locator("body")).not.toContainText("Last edited");
    await maybeShot(page, "library-ar-light.png");

    // 2D Series Board (ar)
    await page.goto(`/p/${seriesId}/board`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-tour='board']").first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(
      page.locator(".mn-board-scene-pill").filter({ hasText: "…" }),
    ).toHaveCount(0, { timeout: 10_000 });
    await expect(page.locator("body")).not.toContainText("Storylines");
    await expect(page.locator("body")).not.toContainText("Unlinked");
    await maybeShot(page, "board-ar-light.png");

    // Version History /s/<doc>/history (ar)
    await page.goto(`${EPISODE_PATH}/history`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator("[data-history-canvas]").first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator("[data-region='side_panel']")).toBeVisible();
    await expect(page.locator("body")).not.toContainText("Version history");
    await expect(page.locator("body")).not.toContainText("Back to script");
    await expect(page.locator("body")).not.toContainText("Read-only");
    await expect(page.locator("body")).not.toContainText("Drafts only");
    await maybeShot(page, "history-ar-light.png");

    // Share dialog (ar)
    await page.goto(`${EPISODE_PATH}?panels=closed`, {
      waitUntil: "domcontentloaded",
    });
    const shareTrigger = page.locator("[data-tour='share']").first();
    await expect(shareTrigger).toBeVisible({ timeout: 15_000 });
    await shareTrigger.click();
    const shareDialog = page.locator("[role='dialog']").first();
    await expect(shareDialog).toBeVisible({ timeout: 10_000 });
    await expect(shareDialog).not.toContainText("Copy link");
    await expect(shareDialog).not.toContainText("People with access");
    await expect(shareDialog).not.toContainText("Send a draft");
    await maybeShot(page, "share-ar-light.png");
    await page.keyboard.press("Escape");

    // 2. Persian (fa): Library / Folders & 2D Series Board
    await page.goto("/preferences/language?from=%2F", {
      waitUntil: "domcontentloaded",
    });
    await selectPreferenceLanguage(page, "fa");
    await committedOnDevice(page, "dana");

    // Library / Folders (fa)
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("lang", "fa-IR");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("h1")).toHaveText("کتابخانه", {
      timeout: 15_000,
    });
    await expect(page.getByRole("searchbox")).toBeVisible();
    await expect(page.locator("body")).not.toContainText("New project");
    await expect(page.locator("body")).not.toContainText("All projects");
    await expect(page.locator("body")).not.toContainText("Last edited");
    await maybeShot(page, "library-fa-light.png");

    // 2D Series Board (fa)
    await page.goto(`/p/${seriesId}/board`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-tour='board']").first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(
      page.locator(".mn-board-scene-pill").filter({ hasText: "…" }),
    ).toHaveCount(0, { timeout: 10_000 });
    await expect(page.locator("body")).not.toContainText("Storylines");
    await expect(page.locator("body")).not.toContainText("Unlinked");
    await maybeShot(page, "board-fa-light.png");

    // 3. Persian (fa): Live Prompter (signed in as ana who owns News rundown)
    await signedInAs(page, "ana", "/preferences/language?from=%2F");
    await selectPreferenceLanguage(page, "fa");
    await committedOnDevice(page, "ana");

    await page.goto(`/s/${rundownDocId}/prompter`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator("html")).toHaveAttribute("lang", "fa-IR");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator(".mn-prompter-guide")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator("body")).not.toContainText("Mirror");
    await expect(page.locator("body")).not.toContainText("Take control");
    await maybeShot(page, "prompter-fa-light.png");
  } finally {
    await resetLanguageFor(page, "dana").catch(() => {});
    await resetLanguageFor(page, "ana").catch(() => {});
    await context.close();
  }
});
