// Launching Playwright browsers for client benchmark scenarios, translating missing binaries or displays into NotMeasured.
import { chromium, firefox, webkit } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";
import { NotMeasured } from "../env.ts";

export type BenchBrowser = "chromium" | "firefox" | "webkit";

const BROWSER_TYPES = { chromium, firefox, webkit } as const;
const MISSING_BROWSER = new RegExp(
  "executable doesn't exist|please run the following command|playwright install",
  "i",
);
const MISSING_DISPLAY = new RegExp(
  "missing x server|cannot open display|unable to open x display|\\$display",
  "i",
);

/** Throws `NotMeasured` when a headed run on Linux has neither X11 `DISPLAY` nor `WAYLAND_DISPLAY`. */
export function checkHeadedDisplay(
  headed: boolean,
  platform: NodeJS.Platform = process.platform,
  env: Readonly<Record<string, string | undefined>> = process.env,
): void {
  if (!headed || platform !== "linux") return;
  if (!env.DISPLAY?.trim() && !env.WAYLAND_DISPLAY?.trim())
    throw new NotMeasured("no display for a headed browser");
}

/** Translates a Playwright browser-launch error into `NotMeasured` when the browser or display is missing; null otherwise. */
export function translateLaunchError(
  browser: BenchBrowser,
  headed: boolean,
  cause: unknown,
): NotMeasured | null {
  const message = cause instanceof Error ? cause.message : String(cause);
  if (MISSING_BROWSER.test(message))
    return new NotMeasured(
      `A browser is missing. Run bun run --filter @manent/e2e install-browser ${browser}.`,
    );
  if (headed && MISSING_DISPLAY.test(message))
    return new NotMeasured("no display for a headed browser");
  return null;
}

export async function launchBenchBrowser(
  browser: BenchBrowser,
  headed: boolean,
): Promise<Browser> {
  checkHeadedDisplay(headed);
  const type = BROWSER_TYPES[browser];
  try {
    return await type.launch(
      browser === "chromium"
        ? { headless: !headed, args: ["--disable-gpu"] }
        : { headless: !headed },
    );
  } catch (cause) {
    const notMeasured = translateLaunchError(browser, headed, cause);
    if (notMeasured !== null) throw notMeasured;
    throw cause;
  }
}

interface PageWatch {
  pageErrors: string[];
  badResponses: string[];
}

/** Captures recent page exceptions and HTTP >= 400 responses on `page` for timeout diagnostics. */
function watchBenchPage(page: Page): PageWatch {
  const watched: PageWatch = { pageErrors: [], badResponses: [] };
  page.on("pageerror", (err) => {
    if (watched.pageErrors.length < 10) watched.pageErrors.push(err.message);
  });
  page.on("response", (res) => {
    if (res.status() >= 400 && watched.badResponses.length < 15)
      watched.badResponses.push(`${res.status()} ${res.url()}`);
  });
  return watched;
}

/** Concise one-line summary of `page`'s current URL, host element, and captured errors for CI diagnostics. */
async function describeBenchPage(
  page: Page,
  watched: PageWatch,
  demoExitCode: number | null,
): Promise<string> {
  const dom = await page
    .evaluate(() => {
      const host = document.querySelector("[data-editor-host]");
      const status = document.querySelector("[data-tour='status:server']");
      const text = (document.body?.innerText ?? "").replace(/\s+/g, " ").trim();
      return {
        hasHost: host !== null,
        hostLen: host?.innerHTML.length ?? 0,
        status: status?.textContent?.trim() ?? null,
        body: text.slice(0, 180),
      };
    })
    .catch(() => null);
  return JSON.stringify({
    url: page.url(),
    demoExitCode,
    dom,
    pageErrors: watched.pageErrors,
    badResponses: watched.badResponses,
  });
}

const PAGE_VIEW = "[data-editor-host] .mn-page-view";
// not the Library: a first visit there opens the Tour in the side panel
const SIGN_IN_AT = "/preferences/writing";

/** Signs `page` in as `userId`, makes a blank script on its device as the Library does and opens it to load the editor hooks. */
export async function signInBenchPage(
  page: Page,
  url: string,
  userId: string,
  demoExitCode: () => number | null,
): Promise<void> {
  const watched = watchBenchPage(page);
  await page.goto(`${url}${SIGN_IN_AT}?person=${userId}`);
  await page.waitForURL((at) => !at.searchParams.has("person"));
  await page.waitForFunction(
    () =>
      typeof Reflect.get(
        Object(Reflect.get(Object(Reflect.get(window, "__manent")), "sync")),
        "createScript",
      ) === "function",
  );
  const docId = crypto.randomUUID();
  await page.evaluate(async (id) => {
    const sync = Object(
      Reflect.get(Object(Reflect.get(window, "__manent")), "sync"),
    );
    await Reflect.apply(Reflect.get(sync, "createScript"), sync, [id]);
  }, docId);
  const target = `${url}/s/${docId}`;
  for (const timeout of [45_000, 75_000]) {
    await page.goto(target);
    try {
      await page.locator(PAGE_VIEW).waitFor({ state: "attached", timeout });
      return;
    } catch (error) {
      if (timeout !== 75_000) continue;
      const info = await describeBenchPage(page, watched, demoExitCode());
      throw new Error(
        `${error instanceof Error ? error.message : String(error)}\ndiagnostics: ${info}`,
        { cause: error },
      );
    }
  }
}
