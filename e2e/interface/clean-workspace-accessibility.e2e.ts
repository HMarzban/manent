// The first-run keyboard path in every interface language at the desktop window's minimum size.
import { LOCALE_META } from "@manent/i18n";
import { loadUiLocale, resolveWordDomain } from "@manent/ui";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const choices = ["en", "ar", "fa", "fr", "es"] as const;

async function checkWidths(page: Page) {
  const sideways = await page.evaluate(async () => {
    const root = document.documentElement;
    const found: string[] = [];
    for (const size of [100, 125, 150, 200]) {
      if (size === 100) root.removeAttribute("data-ui-size");
      else root.setAttribute("data-ui-size", String(size));
      await document.fonts.ready;
      for (const element of document.querySelectorAll("*")) {
        if (element.scrollWidth <= element.clientWidth + 1) continue;
        const style = getComputedStyle(element);
        if (element === root || ["auto", "scroll"].includes(style.overflowX))
          found.push(`${size}% ${element.outerHTML.slice(0, 90)}`);
      }
    }
    return found;
  });
  expect(sideways).toEqual([]);
}

for (const [index, id] of choices.entries()) {
  const locale = LOCALE_META[id];
  test.describe(locale.englishName, () => {
    test.use({ locale: locale.bcp47, viewport: { width: 960, height: 640 } });

    test("first use keeps keyboard focus and fits at every interface size", async ({
      page,
      browserName,
    }) => {
      const catalog = await loadUiLocale(id);
      const choose = resolveWordDomain(catalog, "choose");
      const preferences = resolveWordDomain(catalog, "preferences");
      const library = resolveWordDomain(catalog, "library");
      const tab =
        browserName === "webkit" && process.platform === "darwin"
          ? "Alt+Tab"
          : "Tab";
      await page.goto("/choose");
      const heading = page.getByRole("heading", { name: choose.chooseTitle });
      await expect(heading).toBeFocused();
      const notice = page.getByRole("complementary", {
        name: preferences.offlineNoticeLabel,
      });
      await expect(notice).toHaveAttribute("data-state", "ready", {
        timeout: 25_000,
      });
      await expect(notice.getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "100",
      );
      await expect(notice).toContainText(preferences.offlineNoticeReadyTitle);
      await expect(
        page
          .getByRole("status")
          .filter({ hasText: preferences.offlineAnnounceReady }),
      ).toHaveCount(1);
      await expect(heading).toBeFocused();
      await notice
        .getByRole("button", { name: preferences.offlineNoticeDismiss })
        .focus();
      await checkWidths(page);
      await page.keyboard.press("Escape");
      await expect(notice).toBeHidden();
      await expect(heading).toBeFocused();

      const strip = page.getByRole("radiogroup", {
        name: choose.stepLanguageLabel,
      });
      await expect(strip.locator("label")).toHaveText(
        choices.map((choice) => LOCALE_META[choice].autonym),
      );
      const selected = strip.getByRole("radio", { name: locale.autonym });
      await page.keyboard.press(tab);
      await expect(selected).toBeFocused();
      const next = LOCALE_META[choices[(index + 1) % choices.length]!];
      await page.keyboard.press(
        locale.dir === "rtl" ? "ArrowLeft" : "ArrowRight",
      );
      await expect(page.locator("html")).toHaveAttribute("lang", next.bcp47);
      await expect(
        page.getByRole("radio", { name: next.autonym }),
      ).toBeFocused();
      await page.keyboard.press(
        next.dir === "rtl" ? "ArrowRight" : "ArrowLeft",
      );
      await expect(selected).toBeChecked();
      await expect(selected).toBeFocused();
      const start = page.getByRole("button", {
        name: choose.cleanWorkspaceTitle,
      });
      await expect(start).toBeEnabled();
      await page.keyboard.press(tab);
      await expect(start).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(
        page.getByRole("heading", { name: library.title }),
      ).toBeFocused();
      await expect(page.getByText(library.empty)).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", locale.bcp47);
      await expect(page.locator("html")).toHaveAttribute("dir", locale.dir);
      await checkWidths(page);
    });
  });
}
