// Launching Playwright browsers for client benchmark scenarios, translating missing binaries or displays into NotMeasured.
import { chromium, firefox, webkit } from "@playwright/test";
import type { Browser } from "@playwright/test";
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
      `${browser} is not installed: run bun x playwright install ${browser}`,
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
