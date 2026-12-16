// 5-locale multilingual demo studio seeding, 2-step LanguageStrip onboarding, 0 KB RTL font isolation on EN cold boot,
// multi-tab CRDT language isolation, calm Preferences studio switching, grouped WorkspaceSwitcher, Clean Workspace, Live Tour and /reset recovery.
import { join } from "node:path";
import { localDatabaseName } from "@manent/client-web";
import { indexDocId } from "@manent/sync-protocol";
import { localeDocId } from "@manent/demo";
import type { DemoLocaleId } from "@manent/demo";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { E2E_PORT } from "../support/ports.ts";
import { committedOnDevice, reseedDemo, signedInAs } from "../support/tour.ts";

const SHOT_DIR = process.env.MANENT_MULTILINGUAL_SHOT_DIR ?? "";

const LOCALE_STUDIOS: Readonly<
  Record<
    DemoLocaleId,
    {
      readonly lang: string;
      readonly dir: "rtl" | "ltr";
      readonly autonym: string;
      readonly workspaceId: string;
      readonly studioName: string;
      readonly folioExcerpt: string;
      readonly projectTitles: readonly string[];
      readonly openDocId: string;
      readonly openDocSnippet: string;
      readonly extraDocId?: string;
      readonly extraDocKind?: "rundown" | "ink";
      readonly extraDocSnippet?: string;
      readonly inkPlay?: {
        readonly playLabel: string;
        readonly varsLabel: string;
        readonly firstDigit: string;
        readonly numVar: string;
        readonly boolVar: string;
        readonly choices: readonly [string, string, string];
        readonly endingSnippet: string;
        readonly theEnd: string;
        readonly restart: string;
      };
      readonly prompterSnippet?: string;
    }
  >
> = {
  ar: {
    lang: "ar",
    dir: "rtl",
    autonym: "العربية",
    workspaceId: "demo-ws-ar",
    studioName: "استوديو الخليج",
    folioExcerpt: "رمال الخور",
    projectTitles: [
      "رمال الخور",
      "ساحل الدوحة",
      "نشرة الخليج المسائية",
      "دفتر اللؤلؤ والملح",
      "قهوة على الكورنيش",
    ],
    openDocId: localeDocId("ar", "rimal-al-khor", "script"),
    openDocSnippet: "خور دبي",
    extraDocId: localeDocId("ar", "nashrat-al-khaleej", "rundowns/day"),
    extraDocKind: "rundown",
    extraDocSnippet: "قطار الخليج",
    prompterSnippet: "الدوحة والرياض",
  },
  fa: {
    lang: "fa-IR",
    dir: "rtl",
    autonym: "فارسی",
    workspaceId: "demo-ws-fa",
    studioName: "استودیو نگارش",
    folioExcerpt: "ایستگاه آخر باران",
    projectTitles: [
      "ایستگاه آخر باران",
      "کوچهٔ بادگیرها",
      "بخش خبری ساعت ۲۱",
      "جغرافیای سکوت",
      "فانوس بندر انزلی",
    ],
    openDocId: localeDocId("fa", "istgah-e-baran", "script"),
    openDocSnippet: "سینما خورشید",
    extraDocId: localeDocId("fa", "fanus-e-anzali", "script"),
    extraDocKind: "ink",
    extraDocSnippet: "بندر انزلی",
    inkPlay: {
      playLabel: "اجرا",
      varsLabel: "متغیرها (۲)",
      firstDigit: "۱",
      numVar: "trust",
      boolVar: "lit_by_player",
      choices: [
        "دربارهٔ مه امشب بپرس",
        "آخرین یادداشت را بخوان",
        "کلید چراغ را خودت بزن",
      ],
      endingSnippet: "ستونی از نور سفید از میان مه می‌گذرد",
      theEnd: "پایان",
      restart: "شروع دوباره",
    },
  },
  fr: {
    lang: "fr",
    dir: "ltr",
    autonym: "Français",
    workspaceId: "demo-ws-fr",
    studioName: "Atelier Scénario",
    folioExcerpt: "Le Dernier Train de Lyon",
    projectTitles: [
      "Le Dernier Train de Lyon",
      "Les Phares de Saint-Malo",
      "Journal de 20 Heures",
      "Carnets de la Loire",
      "La Loge du Souffleur",
    ],
    openDocId: localeDocId("fr", "dernier-train-lyon", "script"),
    openDocSnippet: "LYON PART-DIEU",
  },
  es: {
    lang: "es",
    dir: "ltr",
    autonym: "Español",
    workspaceId: "demo-ws-es",
    studioName: "Estudio Guion",
    folioExcerpt: "Niebla en el Mirador",
    projectTitles: [
      "Niebla en el Mirador",
      "Estación Sur",
      "Informativo Nocturno",
      "Cuaderno de la Cordillera",
      "El faro de Punta Bruma",
    ],
    openDocId: localeDocId("es", "niebla-en-el-mirador", "script"),
    openDocSnippet: "ESTACIÓN DEL FUNICULAR",
    extraDocId: localeDocId("es", "faro-punta-bruma", "script"),
    extraDocKind: "ink",
    extraDocSnippet: "Punta Bruma",
    inkPlay: {
      playLabel: "Reproducir",
      varsLabel: "Variables (2)",
      firstDigit: "1",
      numVar: "confianza",
      boolVar: "encendido_por_ti",
      choices: [
        "Preguntar por la tormenta",
        "Leer la última entrada",
        "Accionar el interruptor tú mismo",
      ],
      endingSnippet: "Un haz nítido barre la bahía entre la bruma.",
      theEnd: "Fin",
      restart: "Reiniciar",
    },
  },
};

const SOLAR_HIJRI_RE =
  /(فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند|[۰-۹]{4})/;

/** Inspect the studio index only after a missing project. Keep document text and request bodies out of logs. */
async function studioProgress(page: Page, workspaceId: string) {
  const id = indexDocId("workspace", workspaceId);
  const recentPosts = (await page.requests())
    .filter((r) => r.url().endsWith("/api/docs") && r.postData()?.includes(id))
    .map(
      (r) =>
        r.existingResponse()?.status() ??
        (r.failure() ? "interrupted" : "pending"),
    );
  const index = await page.evaluate(
    ({ name, docId }) =>
      new Promise((resolve) => {
        const open = indexedDB.open(name);
        const unavailable = () => resolve("unavailable");
        open.addEventListener("upgradeneeded", () => open.transaction?.abort());
        open.addEventListener("error", unavailable);
        open.addEventListener("blocked", unavailable);
        open.addEventListener("success", () => {
          const db = open.result;
          if (!db.objectStoreNames.contains("meta")) {
            db.close();
            return resolve("absent");
          }
          const read = db.transaction("meta").objectStore("meta").get(docId);
          db.close();
          read.addEventListener("error", unavailable);
          read.addEventListener("success", () => {
            if (!read.result) return resolve("absent");
            const { neverSynced, lastServerSeq } = read.result;
            resolve({ neverSynced, lastServerSeq });
          });
        });
      }),
    { name: localDatabaseName("dana"), docId: id },
  );
  return {
    recentPosts,
    index,
    plainRows: await page.locator("[data-demo-project]").count(),
  };
}

async function waitForFonts(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

async function settleAnimations(page: Page): Promise<void> {
  await page.evaluate(() =>
    Promise.allSettled(
      document.body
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
  const offlineDismiss = page.locator(".mn-offline-prompt button").first();
  if (await offlineDismiss.isVisible().catch(() => false)) {
    await offlineDismiss.click().catch(() => {});
    await expect(page.locator(".mn-offline-prompt"))
      .toHaveCount(0, {
        timeout: 3_000,
      })
      .catch(() => {});
    await page.mouse.move(8, 8);
    const danaCard = page
      .locator(".mn-choose-stage button")
      .filter({ hasText: "Dana Reyes" })
      .first();
    if (await danaCard.isVisible().catch(() => false)) {
      await danaCard.hover().catch(() => {});
      await page.mouse.move(8, 8);
    }
  }
  await waitForFonts(page);
  await settleAnimations(page);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await page.screenshot({ path: join(SHOT_DIR, name), fullPage: false });
}

async function closeSidePanelIfOpen(page: Page): Promise<void> {
  const closeBtn = page
    .locator("[data-region='side_panel'] button:not([role='tab'])")
    .first();
  if (await closeBtn.isVisible().catch(() => false)) {
    await closeBtn.click().catch(() => {});
    await expect(page.locator("[data-region='side_panel']"))
      .toHaveCount(0, { timeout: 3_000 })
      .catch(() => {});
  }
}

async function pickChooseLocale(
  page: Page,
  locale: "en" | DemoLocaleId,
): Promise<void> {
  const strip = page.locator(".mn-choose-lang-strip");
  await expect(strip).toBeVisible({ timeout: 15_000 });
  await strip
    .locator(`label.mn-choose-lang-opt:has(input[value="${locale}"])`)
    .click();
  await expect(
    strip.locator(`input[type="radio"][value="${locale}"]`),
  ).toBeChecked();
}

async function selectPreferenceLanguage(
  page: Page,
  autonym: string,
  expectedLang: string,
  expectedDir: "ltr" | "rtl",
): Promise<void> {
  const trigger = page.locator("main [role='combobox']").first();
  await expect(trigger).toBeVisible({ timeout: 15_000 });
  await trigger.click();
  const option = page.getByRole("option", { name: autonym, exact: true });
  await expect(option).toBeVisible();
  await option.click();
  await page
    .locator('[role="listbox"]')
    .first()
    .waitFor({ state: "hidden", timeout: 5_000 })
    .catch(() => {});
  await expect(page.locator("html")).toHaveAttribute("lang", expectedLang);
  await expect(page.locator("html")).toHaveAttribute("dir", expectedDir);
}

async function resetLanguageFor(page: Page, userId: string): Promise<void> {
  await signedInAs(page, userId, "/preferences/language?from=%2F");
  await selectPreferenceLanguage(page, "English", "en-GB", "ltr");
  await committedOnDevice(page, userId);
}

test("English cold boot fetches 0 KB Arabic/Persian fonts, places the language, local desk and tour above Dana Reyes, and opens untouched Writers' room", async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const context = await browser.newContext({
    locale: "en-GB",
    colorScheme: "light",
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  const rtlFontUrls: string[] = [];
  page.on("request", (req) => {
    const url = req.url();
    if (
      /ibm-plex-sans-arabic|vazirmatn|font-(?:ar|fa)-[0-9a-f]+\.woff2/i.test(
        url,
      )
    )
      rtlFontUrls.push(url);
  });

  try {
    await page.goto("/choose", { waitUntil: "domcontentloaded" });
    const strip = page.locator(".mn-choose-lang-strip");
    await expect(strip).toBeVisible({ timeout: 15_000 });
    await waitForFonts(page);

    // 1. 0 KB Arabic / Persian .woff2 font requests on English cold boot
    expect(rtlFontUrls).toEqual([]);

    // 2. Step 1 LanguageStrip sits visually above Step 2 PeopleGrid, with 5 radio pills
    const radios = strip.locator('input[type="radio"]');
    await expect(radios).toHaveCount(5);
    await expect(
      strip.locator('input[type="radio"][value="en"]'),
    ).toBeChecked();

    const danaBtn = page
      .locator(".mn-choose-stage button")
      .filter({ hasText: "Dana Reyes" })
      .first();
    await expect(danaBtn).toBeVisible();
    const stripBox = await strip.boundingBox();
    const danaBox = await danaBtn.boundingBox();
    expect(stripBox).not.toBeNull();
    expect(danaBox).not.toBeNull();
    expect(stripBox!.y + stripBox!.height).toBeLessThanOrEqual(danaBox!.y + 2);

    const stageButtons = page.locator(".mn-choose-stage button");
    await expect(stageButtons.nth(0)).toHaveClass(/mn-choose-clean-cta/);
    await expect(stageButtons.nth(1)).toHaveClass(/mn-choose-tour-cta/);
    await expect(stageButtons.nth(2)).toContainText("Dana Reyes");
    await expect(
      page.getByRole("button", { name: "Stop the server" }),
    ).toHaveCount(0);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(stageButtons.nth(0)).toBeInViewport({ ratio: 1 });
    await expect(stageButtons.nth(1)).toBeInViewport({ ratio: 1 });
    await page.setViewportSize({ width: 1440, height: 900 });
    await maybeShot(page, "choose-en.png");

    // 4. Signing in as Dana Reyes in English opens untouched English Writers' room (medium)
    await danaBtn.click();
    await page.waitForURL((url) => url.pathname === "/", {
      waitUntil: "domcontentloaded",
    });
    const switcher = page.locator("[data-tour='workspace_switcher']");
    await expect(switcher).toBeVisible({ timeout: 15_000 });
    await expect(switcher).toContainText("Writers' room");
    await expect(page.locator("html")).toHaveAttribute("lang", "en-GB");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.locator("body")).toContainText("Harbour Lights");
    expect(rtlFontUrls).toEqual([]);
  } finally {
    await context.close();
  }
});

test("selecting ar, fa, fr and es on ChooseScreen updates folio live, lazily seeds under 2s, opens each 5-project studio and opens native documents", async ({
  browser,
}) => {
  test.setTimeout(240_000);

  for (const locale of ["ar", "fa", "fr", "es"] as const) {
    const spec = LOCALE_STUDIOS[locale];
    await test.step(`locale ${locale} (${spec.studioName})`, async () => {
      const context = await browser.newContext({
        locale: "en-GB",
        colorScheme: "light",
        viewport: { width: 1440, height: 900 },
      });
      const page = await context.newPage();
      try {
        await page.goto("/choose", { waitUntil: "domcontentloaded" });
        await pickChooseLocale(page, locale);
        await expect(page.locator("html")).toHaveAttribute("lang", spec.lang);
        await expect(page.locator("html")).toHaveAttribute("dir", spec.dir);

        // Live folio updates in native script and direction
        const folio = page.locator(".mn-choose-folio");
        await expect(folio).toContainText(spec.folioExcerpt, {
          timeout: 10_000,
        });
        await expect(folio.locator(".mn-choose-sheet")).toHaveAttribute(
          "dir",
          spec.dir,
        );
        await expect(page.locator("[data-studio-badge]")).toContainText(
          spec.studioName,
        );

        if (locale === "ar") await maybeShot(page, "choose-ar.png");
        if (locale === "fa") await maybeShot(page, "choose-fa.png");

        // Click Dana Reyes and time lazy sign-in seeding (< 2s)
        const signInResponsePromise = page.waitForResponse(
          (res) =>
            res.url().includes("/api/sign-in") &&
            res.request().method() === "POST",
        );
        const signInStart = performance.now();
        await page
          .locator(".mn-choose-stage button")
          .filter({ hasText: "Dana Reyes" })
          .first()
          .click();
        const signInRes = await signInResponsePromise;
        const signInMs = performance.now() - signInStart;
        expect(signInRes.ok()).toBe(true);
        if (signInMs >= 2_000) {
          // The total starts before the click. Network timing is relative to the request.
          const { requestStart, responseStart } = signInRes.request().timing();
          console.error(
            "Studio sign-in",
            JSON.stringify({ locale, signInMs, requestStart, responseStart }),
          );
        }
        expect(signInMs).toBeLessThan(2_000);

        await page.waitForURL((url) => url.pathname === "/", {
          waitUntil: "domcontentloaded",
          timeout: 15_000,
        });

        const switcher = page.locator("[data-tour='workspace_switcher']");
        await expect(switcher).toBeVisible({ timeout: 15_000 });
        await expect(switcher).toContainText(spec.studioName, {
          timeout: 15_000,
        });

        // All 5 native projects appear in the seeded studio Library
        try {
          for (const title of spec.projectTitles) {
            await expect(page.locator("body")).toContainText(title, {
              timeout: 15_000,
            });
          }
        } catch (cause) {
          const progress = await studioProgress(page, spec.workspaceId).catch(
            () => null,
          );
          console.error("Studio index", locale, JSON.stringify(progress));
          throw cause;
        }

        // Persian Library uses Solar Hijri dates (never Gregorian 2026)
        if (locale === "fa") {
          const tableText = (
            await page.locator(".mn-table").allTextContents()
          ).join(" ");
          expect(tableText).toMatch(SOLAR_HIJRI_RE);
          expect(tableText).not.toMatch(/\b202\d\b/);
        }

        if (SHOT_DIR !== "") await closeSidePanelIfOpen(page);
        await maybeShot(page, `library-${locale}.png`);

        // Open native screenplay cleanly (switch RTL scripts to Reflow view so Arabic/Persian join cleanly)
        await page.goto(`/s/${spec.openDocId}?panels=closed`, {
          waitUntil: "domcontentloaded",
        });
        const editable = page.locator("[data-tour='page'] .ProseMirror");
        await expect(editable).toBeVisible({ timeout: 15_000 });
        await expect(editable).toContainText(spec.openDocSnippet, {
          timeout: 15_000,
        });

        if (spec.dir === "rtl") {
          const viewLabel = locale === "ar" ? "عرض" : "نمایش";
          await page
            .locator("[data-region='status_bar']")
            .getByRole("button", { name: viewLabel, exact: true })
            .click();
          await page.locator("[data-tour='view.reflow']").click();
          await page.keyboard.press("Escape");
          await expect(page.locator("[role='menu']")).toHaveCount(0, {
            timeout: 5_000,
          });
          await expect(page.locator(".mn-pages")).toHaveAttribute(
            "data-script-dir",
            "rtl",
            { timeout: 10_000 },
          );
          await expect(page.locator(".mn-page-view")).toHaveAttribute(
            "dir",
            "rtl",
          );
          if (SHOT_DIR !== "") {
            await closeSidePanelIfOpen(page);
            await committedOnDevice(page, "dana");
            const syncedLabel = locale === "ar" ? "متزامن" : "همگام";
            await expect(page.locator("[data-tour='status:server']"))
              .toContainText(syncedLabel, { timeout: 5_000 })
              .catch(() => {});
          }
          if (locale === "ar") await maybeShot(page, "editor-ar.png");
          if (locale === "fa") await maybeShot(page, "editor-fa.png");
        }

        // Open locale-specific showcase format (AR broadcast rundown + Prompter, FA/ES playable Ink)
        if (spec.extraDocId !== undefined && spec.extraDocKind === "rundown") {
          await page.goto(`/s/${spec.extraDocId}?panels=closed`, {
            waitUntil: "domcontentloaded",
          });
          await expect(page.locator("[data-tour='rundown:grid']")).toBeVisible({
            timeout: 15_000,
          });
          await expect(
            page.locator("[data-tour='rundown:grid']"),
          ).toContainText(spec.extraDocSnippet!);
          await page.goto(`/s/${spec.extraDocId}/prompter`, {
            waitUntil: "domcontentloaded",
          });
          await expect(page.locator(".mn-prompter-guide")).toBeVisible({
            timeout: 15_000,
          });
          await expect(page.locator("body")).toContainText(
            spec.prompterSnippet ?? spec.extraDocSnippet!,
          );
        } else if (
          spec.extraDocId !== undefined &&
          spec.extraDocKind === "ink"
        ) {
          await page.goto(`/s/${spec.extraDocId}?panels=closed`, {
            waitUntil: "domcontentloaded",
          });
          await expect(
            page.locator("[data-tour='page'] .ProseMirror"),
          ).toContainText(spec.extraDocSnippet!, { timeout: 15_000 });

          if (spec.inkPlay !== undefined) {
            const playSpec = spec.inkPlay;
            const playBtn = page.locator("[data-tour='title:ink-play']");
            await expect(playBtn).toContainText(playSpec.playLabel, {
              timeout: 15_000,
            });
            await playBtn.click();

            const player = page.locator("[data-tour='ink:player']");
            await expect(player).toBeVisible({ timeout: 15_000 });
            const choicesGroup = player.locator("[data-tour='ink:choices']");
            await expect(choicesGroup).toBeVisible({ timeout: 15_000 });
            await expect(
              player.locator("span.font-mono").first(),
            ).toHaveAttribute("dir", "ltr");
            await expect(
              choicesGroup.locator("button > span").first(),
            ).toHaveText(playSpec.firstDigit);

            const varsBtn = player.locator("button[aria-expanded]");
            await expect(varsBtn).toContainText(playSpec.varsLabel);
            await expect(varsBtn.locator("svg")).toHaveClass(/mn-dir-icon/);
            await varsBtn.click();

            const varsDrawer = player.locator("[data-ink-variables='true']");
            await expect(varsDrawer).toBeVisible();
            const numInput = varsDrawer.getByLabel(playSpec.numVar);
            const boolSwitch = varsDrawer.getByRole("switch", {
              name: playSpec.boolVar,
            });
            await expect(numInput).toHaveAttribute("dir", "ltr");
            await expect(numInput).toHaveValue("0");
            await expect(boolSwitch).not.toBeChecked();

            // Step through all 3 branching choices to reach END and verify live variable updates
            await choicesGroup
              .getByRole("button", { name: playSpec.choices[0] })
              .click();
            await choicesGroup
              .getByRole("button", { name: playSpec.choices[1] })
              .click();
            await expect(numInput).toHaveValue("1", { timeout: 10_000 });
            await choicesGroup
              .getByRole("button", { name: playSpec.choices[2] })
              .click();

            await expect(boolSwitch).toBeChecked({ timeout: 10_000 });
            await expect(player).toContainText(playSpec.endingSnippet, {
              timeout: 10_000,
            });
            await expect(player).toContainText(playSpec.theEnd);

            // Restart resets variables and restores opening choices cleanly
            await player
              .getByRole("button", { name: playSpec.restart })
              .first()
              .click();
            await expect(numInput).toHaveValue("0", { timeout: 10_000 });
            await expect(boolSwitch).not.toBeChecked();
            await expect(
              choicesGroup.getByRole("button", { name: playSpec.choices[0] }),
            ).toBeVisible({ timeout: 10_000 });
          }
        }
      } finally {
        await context.close();
      }
    });
  }
});

test("multi-tab isolation keeps Tab A in Arabic studio and Tab B in English studio with zero CRDT ping-pong", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const context = await browser.newContext({
    locale: "en-GB",
    colorScheme: "light",
    viewport: { width: 1280, height: 800 },
  });
  const tabA = await context.newPage();
  const tabB = await context.newPage();

  try {
    // Tab A signs in as Dana Reyes in Arabic -> استوديو الخليج
    await tabA.goto("/choose", { waitUntil: "domcontentloaded" });
    await pickChooseLocale(tabA, "ar");
    await tabA
      .locator(".mn-choose-stage button")
      .filter({ hasText: "Dana Reyes" })
      .first()
      .click();
    await tabA.waitForURL((url) => url.pathname === "/", {
      waitUntil: "domcontentloaded",
      timeout: 15_000,
    });
    await expect(
      tabA.locator("[data-tour='workspace_switcher']"),
    ).toContainText("استوديو الخليج", { timeout: 15_000 });

    // Tab B in the SAME browser context signs in as Dana Reyes in English -> Writers' room
    await tabB.goto("/choose", { waitUntil: "domcontentloaded" });
    await pickChooseLocale(tabB, "en");
    await tabB
      .locator(".mn-choose-stage button")
      .filter({ hasText: "Dana Reyes" })
      .first()
      .click();
    await tabB.waitForURL((url) => url.pathname === "/", {
      waitUntil: "domcontentloaded",
      timeout: 15_000,
    });
    await expect(
      tabB.locator("[data-tour='workspace_switcher']"),
    ).toContainText("Writers' room", { timeout: 15_000 });

    // Wait for both Libraries to load and commit local IDB state before reloading both tabs: each must keep its own locale and studio
    await Promise.all([
      expect(tabA.locator("body")).toContainText(
        LOCALE_STUDIOS.ar.folioExcerpt,
        { timeout: 15_000 },
      ),
      expect(tabB.locator("body")).toContainText("Harbour Lights", {
        timeout: 15_000,
      }),
    ]);
    await Promise.all([
      committedOnDevice(tabA, "dana"),
      committedOnDevice(tabB, "dana"),
    ]);
    await expect(tabA.locator("html")).toHaveAttribute("lang", "ar");
    await expect(tabA.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(tabB.locator("html")).toHaveAttribute("lang", "en-GB");
    await expect(tabB.locator("html")).toHaveAttribute("dir", "ltr");

    await Promise.all([
      tabA.reload({ waitUntil: "domcontentloaded" }),
      tabB.reload({ waitUntil: "domcontentloaded" }),
    ]);

    await expect(tabA.locator("html")).toHaveAttribute("lang", "ar");
    await expect(tabA.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(
      tabA.locator("[data-tour='workspace_switcher']"),
    ).toContainText("استوديو الخليج", { timeout: 15_000 });

    await expect(tabB.locator("html")).toHaveAttribute("lang", "en-GB");
    await expect(tabB.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(
      tabB.locator("[data-tour='workspace_switcher']"),
    ).toContainText("Writers' room", { timeout: 15_000 });
  } finally {
    await context.close();
  }
});

test("switching language in Preferences shows inline LocaleStudioBanner without discarding work and groups WorkspaceSwitcher", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const context = await browser.newContext({
    locale: "en-GB",
    colorScheme: "light",
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();

  try {
    await signedInAs(page, "dana", "/?w=medium");
    await expect(
      page.locator("[data-tour='workspace_switcher']"),
    ).toContainText("Writers' room", { timeout: 15_000 });

    // Switch language to French in Preferences -> Language and return to /?w=medium
    await page.goto("/preferences/language?from=%2F%3Fw%3Dmedium", {
      waitUntil: "domcontentloaded",
    });
    await selectPreferenceLanguage(page, "Français", "fr", "ltr");
    await committedOnDevice(page, "dana");

    await page.goto("/?w=medium", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    // Open English workspace is preserved, NOT discarded
    await expect(
      page.locator("[data-tour='workspace_switcher']"),
    ).toContainText("Writers' room", { timeout: 15_000 });

    // Calm inline LocaleStudioBanner offers 1-click jump to Atelier Scénario
    const banner = page.locator("[data-locale-studio-banner]");
    await expect(banner).toBeVisible({ timeout: 15_000 });
    await expect(banner).toContainText("Atelier Scénario");
    await banner.locator("button").first().click();

    await page.waitForURL(
      (url) =>
        url.pathname === "/" && url.searchParams.get("w") === "demo-ws-fr",
      { waitUntil: "domcontentloaded", timeout: 15_000 },
    );
    await expect(
      page.locator("[data-tour='workspace_switcher']"),
    ).toContainText("Atelier Scénario", { timeout: 15_000 });
    await expect(banner).toHaveCount(0);

    // Grouped WorkspaceSwitcher lists the active language studio first, above Other workspaces
    await page.locator("[data-tour='workspace_switcher']").click();
    const items = page.getByRole("menuitem");
    await expect(items.first()).toBeVisible();
    await expect(items.first()).toContainText("Atelier Scénario");
    await expect(page.locator("[data-other-workspaces]")).toBeVisible();
    await page.keyboard.press("Escape");
  } finally {
    await resetLanguageFor(page, "dana").catch(() => {});
    await context.close();
  }
});

test("switching from Farsi to Spanish via Switch person, Back link or Browser Back opens Spanish studio and Spanish Ink doc (never Farsi or Untitled)", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const faSpec = LOCALE_STUDIOS.fa;
  const esSpec = LOCALE_STUDIOS.es;

  // Path 1: Enter in Farsi as Priya -> open Farsi Ink doc -> Demo bar All people -> switch to Español -> click Priya -> open Spanish Ink doc
  await test.step("Switch person from open Farsi Ink doc to Spanish lands in Estudio Guion", async () => {
    const context = await browser.newContext({
      locale: "en-GB",
      colorScheme: "light",
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    try {
      await page.goto("/choose", { waitUntil: "domcontentloaded" });
      await pickChooseLocale(page, "fa");
      await expect(page.locator("html")).toHaveAttribute("lang", faSpec.lang);
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

      await page
        .locator(".mn-choose-stage button")
        .filter({ hasText: "Priya Nair" })
        .first()
        .click();
      await page.waitForURL((url) => url.pathname === "/", {
        waitUntil: "domcontentloaded",
        timeout: 15_000,
      });
      await expect(
        page.locator("[data-tour='workspace_switcher']"),
      ).toContainText(faSpec.studioName, { timeout: 15_000 });

      // Open Farsi Ink story directly from the Library
      await page
        .locator(
          `[data-demo-project="${faSpec.projectTitles[4]}"] [role="button"]`,
        )
        .first()
        .click();
      await page.waitForURL(
        (url) => url.pathname === `/s/${faSpec.extraDocId}`,
        { waitUntil: "domcontentloaded", timeout: 15_000 },
      );
      await expect(
        page.locator("[data-tour='page'] .ProseMirror"),
      ).toContainText(faSpec.extraDocSnippet!, { timeout: 15_000 });
      if (SHOT_DIR !== "") {
        await closeSidePanelIfOpen(page);
        await maybeShot(page, "fa-ink-fixed.png");
      }

      // Return to ChooseScreen via Demo bar person popover -> All demo people…
      await page.locator("[data-tour='demo:person']").click();
      await page
        .getByRole("button", { name: "همهٔ افراد نمایش آزمایشی…" })
        .click();
      await page.waitForURL((url) => url.pathname === "/choose", {
        waitUntil: "domcontentloaded",
        timeout: 15_000,
      });

      // Switch to Spanish and click Priya Nair again
      await pickChooseLocale(page, "es");
      await expect(page.locator("html")).toHaveAttribute("lang", esSpec.lang);
      await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

      await page
        .locator(".mn-choose-stage button")
        .filter({ hasText: "Priya Nair" })
        .first()
        .click();

      // Must land in Spanish Library (Estudio Guion), NEVER back on the Farsi Ink doc
      await page.waitForURL((url) => url.pathname === "/", {
        waitUntil: "domcontentloaded",
        timeout: 15_000,
      });
      await expect(
        page.locator("[data-tour='workspace_switcher']"),
      ).toContainText(esSpec.studioName, { timeout: 15_000 });
      for (const title of esSpec.projectTitles) {
        await expect(page.locator("body")).toContainText(title, {
          timeout: 15_000,
        });
      }
      await expect(
        page.getByRole("region", { name: "Proyectos" }),
      ).not.toContainText(faSpec.projectTitles[4]!);
      await expect(
        page.locator("[data-region='left_panel']"),
      ).not.toContainText(faSpec.projectTitles[4]!);

      // Open Spanish Ink story ("El faro de Punta Bruma") -> must show genuine Spanish title & content
      await page
        .locator(
          `[data-demo-project="${esSpec.projectTitles[4]}"] [role="button"]`,
        )
        .first()
        .click();
      await page.waitForURL(
        (url) => url.pathname === `/s/${esSpec.extraDocId}`,
        { waitUntil: "domcontentloaded", timeout: 15_000 },
      );
      await expect(page.locator("[data-region='title_bar'] h1")).toContainText(
        "El faro de Punta Bruma",
        { timeout: 15_000 },
      );
      await expect(
        page.locator("[data-region='title_bar'] h1"),
      ).not.toContainText("Guion sin título");
      const editor = page.locator("[data-tour='page'] .ProseMirror");
      await expect(editor).toContainText("VAR confianza = 0", {
        timeout: 15_000,
      });
      await expect(editor).toContainText("Faro de Punta Bruma");
      await expect(editor).not.toContainText("بندر انزلی");

      if (SHOT_DIR !== "") {
        await closeSidePanelIfOpen(page);
        await committedOnDevice(page, "priya");
        await maybeShot(page, "es-ink-after-fa-switch.png");
      }
    } finally {
      await context.close();
    }
  });

  // Path 2: Enter in Farsi as Priya -> Library -> Browser Back to ChooseScreen -> switch to Español -> click Priya
  await test.step("Browser Back from Farsi Library to ChooseScreen and switching to Spanish opens Estudio Guion", async () => {
    const context = await browser.newContext({
      locale: "en-GB",
      colorScheme: "light",
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    try {
      await page.goto("/choose", { waitUntil: "domcontentloaded" });
      await pickChooseLocale(page, "fa");
      await page
        .locator(".mn-choose-stage button")
        .filter({ hasText: "Priya Nair" })
        .first()
        .click();
      await page.waitForURL((url) => url.pathname === "/", {
        waitUntil: "domcontentloaded",
        timeout: 15_000,
      });
      await expect(
        page.locator("[data-tour='workspace_switcher']"),
      ).toContainText(faSpec.studioName, { timeout: 15_000 });

      await page.goBack({ waitUntil: "domcontentloaded" });
      await page.waitForURL((url) => url.pathname === "/choose", {
        waitUntil: "domcontentloaded",
        timeout: 15_000,
      });

      await pickChooseLocale(page, "es");
      await page
        .locator(".mn-choose-stage button")
        .filter({ hasText: "Priya Nair" })
        .first()
        .click();
      await page.waitForURL((url) => url.pathname === "/", {
        waitUntil: "domcontentloaded",
        timeout: 15_000,
      });
      await expect(
        page.locator("[data-tour='workspace_switcher']"),
      ).toContainText(esSpec.studioName, { timeout: 15_000 });
      await expect(page.locator("body")).toContainText(
        "El faro de Punta Bruma",
        { timeout: 15_000 },
      );
      await expect(page.locator("body")).not.toContainText("فانوس بندر انزلی");
    } finally {
      await context.close();
    }
  });

  // Path 3: From open Farsi Ink doc -> All people -> switch to Español -> click Back ("Volver") -> lands in Estudio Guion
  await test.step("Back link on ChooseScreen after switching Farsi to Spanish from open Farsi Ink doc lands in Estudio Guion", async () => {
    const context = await browser.newContext({
      locale: "en-GB",
      colorScheme: "light",
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    try {
      await page.goto("/choose", { waitUntil: "domcontentloaded" });
      await pickChooseLocale(page, "fa");
      await page
        .locator(".mn-choose-stage button")
        .filter({ hasText: "Priya Nair" })
        .first()
        .click();
      await page.waitForURL((url) => url.pathname === "/", {
        waitUntil: "domcontentloaded",
        timeout: 15_000,
      });
      // The address changes before the Library finishes opening the selected studio.
      await expect(
        page.locator("[data-tour='workspace_switcher']"),
      ).toContainText(faSpec.studioName, { timeout: 15_000 });
      await page.goto(`/s/${faSpec.extraDocId}?panels=closed`, {
        waitUntil: "domcontentloaded",
      });
      await expect(
        page.locator("[data-tour='page'] .ProseMirror"),
      ).toContainText(faSpec.extraDocSnippet!, { timeout: 15_000 });

      await page.locator("[data-tour='demo:person']").click();
      await page
        .getByRole("button", { name: "همهٔ افراد نمایش آزمایشی…" })
        .click();
      await page.waitForURL((url) => url.pathname === "/choose", {
        waitUntil: "domcontentloaded",
        timeout: 15_000,
      });

      await pickChooseLocale(page, "es");
      await page.locator(".mn-choose-stage a[href]").first().click();
      await page.waitForURL((url) => url.pathname === "/", {
        waitUntil: "domcontentloaded",
        timeout: 15_000,
      });
      await expect(
        page.locator("[data-tour='workspace_switcher']"),
      ).toContainText(esSpec.studioName, { timeout: 15_000 });
      await expect(page.locator("body")).toContainText(
        "El faro de Punta Bruma",
        { timeout: 15_000 },
      );
    } finally {
      await context.close();
    }
  });
});

test("Clean workspace preserves non-EN locale with zero English flash, Live Tour starts Ch02 on /?w=medium, and POST /reset re-seeds cleanly on demand", async ({
  browser,
  request,
}) => {
  test.setTimeout(180_000);

  // 1. Clean workspace preserves non-EN locale (French) with zero English flash
  {
    const context = await browser.newContext({
      locale: "en-GB",
      colorScheme: "light",
      viewport: { width: 1280, height: 800 },
    });
    const page = await context.newPage();
    try {
      await page.goto("/choose", { waitUntil: "domcontentloaded" });
      await pickChooseLocale(page, "fr");
      await expect(page.locator("html")).toHaveAttribute("lang", "fr");

      await page.evaluate(() => {
        const seen: string[] = [];
        Reflect.set(window, "__langHistory", seen);
        const obs = new MutationObserver(() => {
          seen.push(document.documentElement.lang);
        });
        obs.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ["lang"],
        });
      });

      await page.locator(".mn-choose-clean-cta").click();
      await page.waitForURL((url) => url.pathname !== "/choose", {
        waitUntil: "domcontentloaded",
        timeout: 15_000,
      });
      await expect(page.locator("html")).toHaveAttribute("lang", "fr");
      const history = await page.evaluate(
        () => (Reflect.get(window, "__langHistory") as string[]) ?? [],
      );
      expect(history.every((lang) => lang === "fr")).toBe(true);
    } finally {
      await context.close();
    }
  }

  // 2. Start live tour from non-EN locale starts Ch01 and navigates Ch02 cleanly to /?w=medium
  {
    const context = await browser.newContext({
      locale: "en-GB",
      colorScheme: "light",
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    try {
      await page.goto("/choose", { waitUntil: "domcontentloaded" });
      await pickChooseLocale(page, "es");
      await expect(page.locator("html")).toHaveAttribute("lang", "es");

      await page.locator(".mn-choose-tour-cta").click();
      const rail = page.locator("section[data-surface='demo']");
      const nextBtn = rail.getByRole("button", { name: "Siguiente capítulo" });
      await expect(nextBtn).toBeVisible({ timeout: 20_000 });
      await expect(page.locator("[data-tour='page']")).toBeVisible({
        timeout: 15_000,
      });

      // Advance to Ch02 -> must land cleanly on /?w=medium (English showcase Library)
      await nextBtn.click();
      await page.waitForURL(
        (url) => url.pathname === "/" && url.searchParams.get("w") === "medium",
        { waitUntil: "domcontentloaded", timeout: 20_000 },
      );
      await expect(
        page.locator("[data-tour='workspace_switcher']"),
      ).toContainText("Writers' room", { timeout: 15_000 });
    } finally {
      await context.close();
    }
  }

  // 3. POST /reset wipes locale studios and re-seeds cleanly on demand
  await reseedDemo(request);

  const signInEn = await request.post("/api/sign-in", {
    data: { userId: "dana" },
  });
  expect(signInEn.ok()).toBe(true);
  const token = String((await signInEn.json()).token);
  const meAfterReset = await (
    await request.get("/api/me?locale=ar", {
      headers: { Authorization: `Bearer ${token}` },
    })
  ).json();
  expect(
    (meAfterReset.workspaces as { id: string }[]).map((w) => w.id),
  ).not.toContain("demo-ws-ar");

  const reseedStart = performance.now();
  const reseeded = await request.post("/api/demo/locale-seed", {
    headers: { Authorization: `Bearer ${token}` },
    data: { locale: "ar" },
  });
  expect(reseeded.ok()).toBe(true);
  expect(performance.now() - reseedStart).toBeLessThan(2_000);
  expect(await reseeded.json()).toMatchObject({
    ok: true,
    ready: true,
    workspaceId: "demo-ws-ar",
  });
});

test.afterAll(async ({ playwright }, testInfo) => {
  testInfo.setTimeout(120_000);
  const api = await playwright.request.newContext({
    baseURL: testInfo.project.use.baseURL ?? `http://localhost:${E2E_PORT}`,
  });
  try {
    await reseedDemo(api);
  } finally {
    await api.dispose();
  }
});
