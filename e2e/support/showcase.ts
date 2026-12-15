// Shared Playwright helpers for the 11-chapter Unified Live Demo Tour E2E specs.
import { DEMO_SHOWCASE_CHAPTERS } from "@manent/demo";
import { DEMO_WORDS, SHOWCASE_WORDS } from "@manent/ui";
import { expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

const TOTAL_CHAPTERS = DEMO_SHOWCASE_CHAPTERS.length;

export type ShowcaseChapterId = keyof typeof SHOWCASE_WORDS.chapters;

interface RuntimeErrorTracker {
  readonly consoleErrors: string[];
  readonly stopWindow: { inside: number; outside: number };
  readonly pageErrors: string[];
  readonly failedResponses: string[];
  setServerStopped(stopped: boolean): void;
}

function isWebKitAbortedWsTicket(text: string): boolean {
  return (
    text.includes("/api/ws-ticket") &&
    text.includes("due to access control checks")
  );
}

function isExpectedStoppedServerError(text: string): boolean {
  return (
    text.includes("ERR_CONNECTION_REFUSED") ||
    text.includes("ERR_CONNECTION_RESET") ||
    text.includes("ERR_CONNECTION_CLOSED") ||
    text.includes("ERR_EMPTY_RESPONSE") ||
    text.includes("Connection refused") ||
    text.includes("Could not connect to the server") ||
    text.includes("The network connection was lost") ||
    text.includes("was interrupted while the page was loading") ||
    text.includes("NetworkError")
  );
}

/** Captures console errors, uncaught page errors, and HTTP 4xx/5xx responses on `page`. */
export function trackErrors(page: Page): RuntimeErrorTracker {
  const consoleErrors: string[] = [];
  const stopWindow = { inside: 0, outside: 0 };
  const pageErrors: string[] = [];
  const failedResponses: string[] = [];
  let serverStopped = false;
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (serverStopped && isExpectedStoppedServerError(text)) return;
    // WebKit emits an aborted-fetch line when chapter switches or Offline transitions cancel an in-flight ws-ticket request.
    if (isWebKitAbortedWsTicket(text)) return;
    consoleErrors.push(text);
    stopWindow[serverStopped ? "inside" : "outside"]++;
  });
  page.on("pageerror", (err) => {
    const text = String(err);
    if (isWebKitAbortedWsTicket(text)) return;
    pageErrors.push(text);
  });
  page.on("response", (res) => {
    if (res.status() >= 400) {
      const body = res.request().postData();
      failedResponses.push(
        `${res.status()} ${res.request().method()} ${res.url()}${body ? ` ${body.slice(0, 160)}` : ""}`,
      );
    }
  });
  return {
    consoleErrors,
    stopWindow,
    pageErrors,
    failedResponses,
    setServerStopped(stopped: boolean) {
      serverStopped = stopped;
    },
  };
}

/** Asserts that no console errors, HTTP 4xx/5xx responses, or uncaught page errors occurred. */
export function expectNoRuntimeErrors(errors: RuntimeErrorTracker): void {
  const { inside, outside } = errors.stopWindow;
  expect(
    {
      consoleErrors: errors.consoleErrors,
      failedResponses: errors.failedResponses,
    },
    errors.consoleErrors.length === 0
      ? undefined
      : `Console errors relative to the marked server stop — ${inside} inside, ${outside} outside`,
  ).toEqual({ consoleErrors: [], failedResponses: [] });
  expect(errors.pageErrors).toEqual([]);
}

/** Locator for the unified Demo Showcase Rail region. */
export function demoRail(page: Page): Locator {
  return page.getByRole("region", { name: DEMO_WORDS.demo });
}

/** Locator for all open Demo surface popovers. */
export function demoPopovers(page: Page): Locator {
  return page.locator("[data-slot='popover-content'][data-surface='demo']");
}

/** Waits until the chapter pill displays `oneBasedIndex` and the title of `chapterId`. */
export async function waitForChapterPill(
  rail: Locator,
  oneBasedIndex: number,
  chapterId: ShowcaseChapterId,
): Promise<void> {
  const pill = rail.getByRole("button", {
    name: SHOWCASE_WORDS.chooseChapterOf(oneBasedIndex, TOTAL_CHAPTERS),
  });
  await expect(pill).toBeVisible({ timeout: 20_000 });
  await expect(pill).toContainText(
    SHOWCASE_WORDS.chapterPill(
      oneBasedIndex - 1,
      TOTAL_CHAPTERS,
      SHOWCASE_WORDS.chapters[chapterId].title,
    ),
  );
}

/** Waits until the active chapter settles and the rail shows the Replay control. */
export async function waitForSettled(
  rail: Locator,
  timeout = 35_000,
): Promise<void> {
  await expect(
    rail.getByRole("button", { name: SHOWCASE_WORDS.replayLabel }),
  ).toBeVisible({ timeout });
}

/** Clicks Pause on the rail when a chapter is currently playing. */
export async function pauseIfPlaying(rail: Locator): Promise<void> {
  const pause = rail.getByRole("button", { name: SHOWCASE_WORDS.pauseLabel });
  if (await pause.isVisible().catch(() => false)) {
    await pause.click();
  }
}

/** Counts non-overlapping occurrences of `needle` in `text`. */
export function countOccurrences(text: string, needle: string): number {
  if (needle.length === 0) return 0;
  let count = 0;
  let from = 0;
  while (true) {
    const at = text.indexOf(needle, from);
    if (at === -1) return count;
    count += 1;
    from = at + needle.length;
  }
}

/** Reads the active `data-theme` attribute from the root HTML element. */
export function readDocumentTheme(page: Page): Promise<string | null> {
  return page.evaluate(() =>
    document.documentElement.getAttribute("data-theme"),
  );
}

/** Reads both `data-theme` and `data-palette` from the root HTML element. */
export function readThemeAndPalette(
  page: Page,
): Promise<{ theme: string | null; palette: string | null }> {
  return page.evaluate(() => ({
    theme: document.documentElement.getAttribute("data-theme"),
    palette: document.documentElement.getAttribute("data-palette"),
  }));
}
