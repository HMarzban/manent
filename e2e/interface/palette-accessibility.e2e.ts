// The production keyboard path through interface sizing and the palette, without test hooks.
import {
  LOCALE_META,
  loadCoreLocale,
  resolveSettingChoiceLabel,
  resolveSettingLabel,
} from "@manent/i18n";
import { loadUiLocale, resolveWordDomain } from "@manent/ui";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Locator } from "@playwright/test";
import { pressKeyOf } from "../support/interface.ts";

/** The focused field controls the visible list and names the visible highlighted row. */
async function checkActive(field: Locator, list: Locator, option: Locator) {
  await expect(field).toBeFocused();
  await expect(list).toBeVisible();
  await expect(option).toBeInViewport({ ratio: 0.98 });
  await expect(option).toHaveAttribute("data-highlighted");
  await expect(list).toHaveAttribute("id", /\S+/);
  await expect(option).toHaveAttribute("id", /\S+/);
  await expect(field).toHaveAttribute(
    "aria-controls",
    (await list.getAttribute("id"))!,
  );
  await expect(field).toHaveAttribute(
    "aria-activedescendant",
    (await option.getAttribute("id"))!,
  );
}

for (const id of ["en", "ar", "fa", "fr", "es"] as const) {
  const locale = LOCALE_META[id];
  test.describe(locale.englishName, () => {
    test.use({
      locale: locale.bcp47,
      viewport: { width: 960, height: 640 },
      reducedMotion: "reduce",
    });

    test("keyboard sizing and palette filters expose the active choice at 200%", async ({
      page,
    }) => {
      const catalog = await loadUiLocale(id);
      const core = await loadCoreLocale(id);
      const choose = resolveWordDomain(catalog, "choose");
      const preferences = resolveWordDomain(catalog, "preferences");
      const library = resolveWordDomain(catalog, "library");
      const palette = resolveWordDomain(catalog, "palette");
      const readout = resolveWordDomain(catalog, "readout");
      const sizeKey = "device.interfaceSize";
      const label = resolveSettingLabel(core, sizeKey, "Interface size");
      const whitePage = resolveSettingLabel(
        core,
        "appearance.whitePage",
        "White page in dark theme",
      );
      const heading = page.getByRole("heading", { name: library.title });
      await page.goto("/choose");
      await page
        .getByRole("button", { name: choose.cleanWorkspaceTitle })
        .click();
      await expect(heading).toBeFocused();
      const notice = page.getByRole("complementary", {
        name: preferences.offlineNoticeLabel,
      });
      await expect(notice).toHaveAttribute("data-state", "ready", {
        timeout: 25_000,
      });
      await notice
        .getByRole("button", { name: preferences.offlineNoticeDismiss })
        .click();
      await expect(heading).toBeFocused();

      await pressKeyOf(page, "app.preferences");
      await expect(page.getByRole("searchbox")).toBeFocused();
      await page.keyboard.insertText(label);
      const sizes = page.getByRole("group", { name: label });
      await expect(sizes).toBeVisible();
      const root = page.locator("html");
      await expect(root).not.toHaveAttribute("data-ui-size");
      for (const size of ["100", "125", "150", "200"]) {
        await page.keyboard.press(
          size === "100"
            ? "ArrowDown"
            : locale.dir === "rtl"
              ? "ArrowLeft"
              : "ArrowRight",
        );
        const choice = resolveSettingChoiceLabel(
          core,
          sizeKey,
          size,
          `${size} %`,
        );
        const selected = sizes.getByRole("button", {
          name: choice,
          pressed: true,
        });
        await expect(selected).toBeFocused();
        await expect(selected).toBeInViewport({ ratio: 0.98 });
        if (size !== "100")
          await expect(root).toHaveAttribute("data-ui-size", size);
      }
      await pressKeyOf(page, "app.preferences");
      await expect(heading).toBeFocused();
      await page.reload();
      await expect(heading).toBeFocused();
      await expect(root).toHaveAttribute("dir", locale.dir);
      await expect(root).toHaveAttribute("lang", locale.bcp47);
      await expect(root).toHaveAttribute("data-ui-size", "200");

      await pressKeyOf(page, "app.palette");
      const field = page.getByRole("combobox", { name: readout.commandsHint });
      const list = page.getByRole("listbox", { name: readout.commandsHint });
      const option = (name: string) => list.getByRole("option", { name });
      const live = page.locator('[aria-live="polite"][aria-atomic="true"]');
      const scope = async (key: string, name: string) => {
        await page.keyboard.press(key);
        const strip = page.getByRole("group", { name: palette.scopeListLabel });
        await expect(
          strip.getByRole("button", { name, pressed: true }),
        ).toBeInViewport({ ratio: 0.98 });
        await expect(field).toBeFocused();
        await expect(live.filter({ hasText: name })).toHaveText(name);
      };
      await checkActive(field, list, option(library.newScript));
      await page.keyboard.press("ArrowDown");
      await checkActive(field, list, option(library.newProject));
      await page.keyboard.press("ArrowUp");
      await checkActive(field, list, option(library.newScript));
      await scope("Tab", palette.scopes.commands);
      await checkActive(field, list, option(library.newScript));
      await scope("Tab", palette.scopes.settings);
      await page.keyboard.press("ArrowDown");
      const toggle = option(whitePage);
      await checkActive(field, list, toggle);
      expect(await toggle.ariaSnapshot()).toContain(readout.valueOff);
      const scan = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(scan.violations).toEqual([]);
      const contrast = scan.passes.find((pass) => pass.id === "color-contrast");
      expect(
        contrast?.nodes.some((node) =>
          node.html.includes('data-palette-scope="settings"'),
        ),
      ).toBe(true);
      for (const state of [readout.valueOn, readout.valueOff]) {
        await page.keyboard.press("Enter");
        await checkActive(field, list, toggle);
        expect(await toggle.ariaSnapshot()).toContain(state);
        const spoken = palette.settingChanged(whitePage, state);
        await expect(live.filter({ hasText: spoken })).toHaveText(spoken);
      }
      await scope("Shift+Tab", palette.scopes.commands);
      await scope("Backspace", palette.scopes.all);
      await page.keyboard.press("Escape");
      await expect(field).toBeHidden();
      await expect(heading).toBeFocused();
    });
  });
}
