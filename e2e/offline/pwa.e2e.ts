// Mature PWA delivery: manifest and icons, 404 anti-poisoning, zero CSP violations,
// true cold airplane-mode launch without sessionStorage injection, and safe one-click update reload.
import { join } from "node:path";
import { localDatabaseName } from "@manent/client-web";
import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { keepEveryHooks } from "../support/editor-hooks.ts";
import { expectQueuedMessage } from "../support/messages.ts";
import {
  SPEECH,
  goOffline,
  goOnline,
  launchProfile,
  pageText,
  personIn,
  readStatus,
  setConnection,
  test,
  typeIn,
  writeScript,
} from "./support.ts";

test.describe.configure({ timeout: 180_000 });

const ROOT = join(import.meta.dir, "..", "..");

async function buildWeb(flavour: "test" | "production"): Promise<void> {
  const { MANENT_FLAVOUR: _flavour, ...env } = process.env;
  const build = Bun.spawn(["bun", "apps/web/build.ts"], {
    cwd: ROOT,
    env: flavour === "test" ? { ...env, MANENT_FLAVOUR: "test" } : env,
    stdout: "ignore",
    stderr: "pipe",
  });
  if ((await build.exited) !== 0)
    throw new Error(
      `the ${flavour} build stopped: ${await new Response(build.stderr).text()}`,
    );
}

const controlled = (page: Page): Promise<unknown> =>
  page.waitForFunction(() => navigator.serviceWorker.controller !== null);

test("manifest, icons, 404 asset guard, and zero CSP violations hold on live load", async ({
  browserName,
}) => {
  const context = await launchProfile(browserName);
  const page = await context.newPage();
  const cspViolations: string[] = [];
  await page.addInitScript(() => {
    const violations: string[] = [];
    Reflect.set(window, "__cspViolations", violations);
    document.addEventListener("securitypolicyviolation", (event) => {
      violations.push(
        `${event.violatedDirective}:${event.blockedURI || "inline"}`,
      );
    });
  });

  await page.goto("/");
  const manifestRes = await page.request.get("/manifest.webmanifest");
  expect(manifestRes.status()).toBe(200);
  expect(manifestRes.headers()["content-type"]).toContain(
    "application/manifest+json",
  );
  const manifest = (await manifestRes.json()) as {
    name: string;
    display: string;
    icons: readonly { src: string }[];
  };
  expect(manifest.name).toBe("Manent");
  expect(manifest.display).toBe("standalone");
  expect(manifest.icons.length).toBeGreaterThanOrEqual(4);
  for (const icon of manifest.icons) {
    const iconRes = await page.request.get(icon.src);
    expect(iconRes.status(), icon.src).toBe(200);
  }

  // Missing hashed assets must return 404 no-store, never 200 index.html.
  const missingChunk = await page.request.get("/chunk-nonexistent.js");
  expect(missingChunk.status()).toBe(404);
  expect(missingChunk.headers()["cache-control"]).toContain("no-store");

  // First visit surfaces calm Ready offline confirmation once SW + warm pass finish; reload stays silent.
  const offlineNotice = page.locator('aside[aria-label="Offline status"]');
  await expect(
    page.locator('aside[aria-label="Offline status"][data-state="ready"]'),
  ).toBeVisible({
    timeout: 25_000,
  });
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Choose who you are" }),
  ).toBeVisible();
  await page.waitForTimeout(1_000);
  await expect(offlineNotice).toHaveCount(0);

  const recorded = await page.evaluate(
    () => Reflect.get(window, "__cspViolations") as string[],
  );
  cspViolations.push(...recorded);
  expect(cspViolations).toEqual([]);
});

test("cold airplane-mode relaunch opens directly into Library without sessionStorage injection", async ({
  browserName,
}) => {
  const context = await launchProfile(browserName);
  const page = await personIn(context, "dana");
  const docId = await writeScript(page);
  const lines = await pageText(page);
  await controlled(page);
  await goOffline(context, page);

  let cold = page;
  try {
    // Open the fresh tab before closing existing ones so Firefox does not tear down its persistent context when the last tab closes.
    const existing = [...context.pages()];
    cold = await context.newPage();
    for (const each of existing) await each.close();
    await keepEveryHooks(cold);
    await cold.goto("/");
    await expect(
      cold.getByRole("heading", { level: 1, name: "Library" }),
    ).toBeVisible({
      timeout: 20_000,
    });
    await cold.goto(`/s/${docId}`);
    await expect.poll(() => pageText(cold)).toBe(lines);
  } finally {
    await goOnline(context, cold);
  }
});

test.afterAll(() => buildWeb("test"));

async function offerUpdate(page: Page) {
  await buildWeb("production");
  await page.evaluate(async () =>
    (await navigator.serviceWorker.getRegistration())?.update(),
  );
  // A positive sync receipt may be ahead of the action in the message slot.
  const deadline = Date.now() + 30_000;
  await expectQueuedMessage(page, "An update is ready.", 30_000);
  const button = page.getByRole("button", { name: "Reload to update" });
  await expect(button).toBeVisible({
    timeout: Math.max(1, deadline - Date.now()),
  });
  return button;
}

test("an update waiting in the background surfaces a calm reload action and activates cleanly", async ({
  browserName,
}) => {
  const context = await launchProfile(browserName);
  const page = await personIn(context, "dana");
  await writeScript(page);
  await controlled(page);
  const testBuild = (): Promise<string> =>
    page.evaluate(() => typeof Reflect.get(window, "__manent"));
  expect(await testBuild()).toBe("object");

  await typeIn(page, SPEECH, " kept safe");
  // Update notice appears calmly without interrupting typing.
  const reloadButton = await offerUpdate(page);
  expect(await pageText(page)).toContain("The boats are in kept safe");
  expect(await testBuild()).toBe("object");

  // Clicking Reload to update sends SKIP_WAITING and lands on the new production build.
  await reloadButton.click();
  await page.waitForFunction(
    () => typeof Reflect.get(window, "__manent") === "undefined",
    undefined,
    { timeout: 30_000 },
  );
  await expect(page.locator("[data-editor-host]")).toContainText(
    "The boats are in kept safe",
    {
      timeout: 20_000,
    },
  );
  await buildWeb("test");
});

/** Keep a real transaction ahead of the editor's journal writes until released. */
async function holdJournal(page: Page) {
  return page.evaluateHandle(
    (name) =>
      new Promise<() => void>((resolve, reject) => {
        const opening = indexedDB.open(name);
        opening.addEventListener("error", () => reject(opening.error));
        opening.addEventListener("success", () => {
          const db = opening.result;
          const tx = db.transaction("entries", "readwrite");
          const entries = tx.objectStore("entries");
          let held = true;
          const next = () => {
            if (held) entries.getKey(0).addEventListener("success", next);
          };
          tx.addEventListener("complete", () => db.close());
          tx.addEventListener("abort", () => {
            db.close();
            reject(tx.error);
          });
          entries.getKey(0).addEventListener("success", () => {
            next();
            resolve(() => {
              held = false;
            });
          });
        });
      }),
    localDatabaseName("dana"),
  );
}

/** Exercise both sides of the race. The original case releases as soon as the
 * action returns. The other keeps the journal blocked through the handover. */
async function delayedWrite(
  browserName: string,
  releaseAt: "early" | "activated",
): Promise<void> {
  const context = await launchProfile(browserName);
  const page = await personIn(context, "dana");
  await writeScript(page);
  await controlled(page);
  await setConnection(page, "offline");
  const reload = await offerUpdate(page);
  const buildHook = () =>
    page.evaluate(() => typeof Reflect.get(window, "__manent"));
  expect(await buildHook()).toBe("object");
  const offered =
    releaseAt === "early"
      ? null
      : await page.evaluateHandle(async () => {
          const registration = await navigator.serviceWorker.getRegistration();
          const waiting = registration?.waiting;
          if (
            !registration ||
            !waiting ||
            waiting === navigator.serviceWorker.controller
          )
            throw new Error("an update worker must be waiting");
          return { registration, waiting };
        });
  const journal = await holdJournal(page);
  await typeIn(page, SPEECH, " before dawn");
  await expect
    .poll(() => readStatus(page))
    .toBe("Saving… · Offline, 1 waiting");
  const deadline = Date.now() + 30_000;
  const remaining = (): number => {
    const left = deadline - Date.now();
    if (left <= 0) throw new Error("the update did not reload in 30 seconds");
    return left;
  };
  await reload.click();
  if (offered !== null) {
    // Keep this predicate synchronous. A promise can stop polling even if it resolves to false.
    const activated = await page.waitForFunction(
      ({ registration, waiting }) =>
        registration.waiting === null &&
        registration.active === waiting &&
        waiting.state === "activated" &&
        navigator.serviceWorker.controller === waiting,
      offered,
      { timeout: remaining() },
    );
    expect(await activated.jsonValue()).toBe(true);
  }
  expect(await readStatus(page)).toBe("Saving… · Offline, 1 waiting");
  await journal.evaluate((release) => release());
  await page.waitForFunction(
    () => typeof Reflect.get(window, "__manent") === "undefined",
    undefined,
    { timeout: remaining() },
  );
  await expect(page.locator("[data-editor-host]")).toContainText(
    "The boats are in before dawn",
    { timeout: 20_000 },
  );
  await expect.poll(() => readStatus(page)).toBe("Saved · Offline, 1 waiting");
  expect(await buildHook()).toBe("undefined");
}

test("an offline edit survives Reload to update with a delayed IndexedDB write", async ({
  browserName,
}) => {
  await delayedWrite(browserName, "early");
  await buildWeb("test");
});

test("an offline edit survives Reload to update while the new worker takes control before IndexedDB commits", async ({
  browserName,
}) => {
  await delayedWrite(browserName, "activated");
});
