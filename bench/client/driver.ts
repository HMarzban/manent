// The one way a client scenario reaches a browser: the demo in the test build on ports and a data directory of its own,
// Chromium (or Firefox/WebKit) beside it, and pages signed in as one person each, slowed as the run asks.
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openSqliteStorage } from "@manent/storage";
import type { CDPSession, Page } from "@playwright/test";
import type { Subprocess } from "bun";
import {
  checkHeadedDisplay,
  launchBenchBrowser,
  translateLaunchError,
} from "./browser.ts";
import type { BenchBrowser } from "./browser.ts";
import { throttlePage } from "./throttle.ts";

export { checkHeadedDisplay, translateLaunchError };
export type { BenchBrowser };

const ROOT = join(import.meta.dir, "..", "..");
// as long as the end-to-end tests wait for the demo
const DEMO_START_MS = 240_000;
const DEMO_POLL_MS = 250;
const DEMO_SHUTDOWN_MS = 10_000;
const PAGE_VIEW = "[data-editor-host] .mn-page-view";
// not the Library: a first visit there opens the Tour in the side panel
const SIGN_IN_AT = "/preferences/writing";

export interface BenchPage {
  page: Page;
  /** Chromium CDP session; null for Firefox and WebKit. */
  cdp: CDPSession | null;
  userId: string;
  close(): Promise<void>;
}

export interface BenchDemo {
  url: string;
  dataDir: string;
  /** A fresh browser context signed in as `userId` through the demo's sign-in, on a blank script of its own; `offline` cuts its network after that. */
  openPage(options: { userId: string; offline?: boolean }): Promise<BenchPage>;
  /** POST /api/sign-in, as TestServer.token does: a bot's session. */
  token(userId: string): Promise<string>;
  /** Stops the demo, runs `work` on its data directory, and starts the demo again on the same port and directory; open pages and bots reconnect by themselves. */
  whileStopped(work: (dataDir: string) => Promise<void>): Promise<void>;
  /** whileStopped, writing each role with openSqliteStorage({ dir, now: Date.now }).directory.setRole and closing the storage. No route grants a role in this release. */
  share(
    docId: string,
    grants: readonly {
      userId: string;
      role: "owner" | "edit" | "view";
      capabilities: readonly string[];
    }[],
  ): Promise<void>;
  stop(): Promise<void>;
}

/** A port nothing listens on now, as the system gives one for port 0. */
function freePort(): number {
  const listener = Bun.listen({
    hostname: "127.0.0.1",
    port: 0,
    socket: { data() {} },
  });
  const { port } = listener;
  listener.stop(true);
  return port;
}

async function answers(url: string): Promise<boolean> {
  try {
    return (await fetch(url)).ok;
  } catch {
    // nothing listens yet
    return false;
  }
}

/** The demo command on `ports`, built into `webDir`, keeping its data in `dataDir`; resolves once /health answers. */
async function spawnDemo(opts: {
  port: number;
  controlPort: number;
  dataDir: string;
  webDir: string;
  skipBuild?: boolean;
  skipBackgroundSeed?: boolean;
}): Promise<Subprocess> {
  const cmd = [
    process.execPath,
    "tools/demo/cli.ts",
    "demo",
    "--no-open",
    "--port",
    `${opts.port}`,
    "--control-port",
    `${opts.controlPort}`,
  ];
  const demo = Bun.spawn(cmd, {
    cwd: ROOT,
    env: {
      ...process.env,
      MANENT_DATA_DIR: opts.dataDir,
      MANENT_WEB_DIR: opts.webDir,
      MANENT_FLAVOUR: "test",
      MANENT_DEMO_SKIP_INSTALL: "1",
      ...(opts.skipBuild ? { MANENT_DEMO_SKIP_BUILD: "1" } : {}),
      ...(opts.skipBackgroundSeed ? { MANENT_SKIP_BACKGROUND_SEED: "1" } : {}),
    },
    stdout: "ignore",
    stderr: "pipe",
  });
  const told = new Response(demo.stderr).text();
  const until = performance.now() + DEMO_START_MS;
  while (!(await answers(`http://127.0.0.1:${opts.port}/health`))) {
    if (demo.exitCode !== null || performance.now() > until) {
      await haltDemo(demo, opts.dataDir);
      throw new Error(
        `the demo did not start on port ${opts.port}:\n${await told}`,
      );
    }
    await Bun.sleep(DEMO_POLL_MS);
  }
  return demo;
}

/** Stops a demo cleanly through its supervisor `/shutdown` (so Windows releases SQLite handles), falling back to SIGINT. */
async function haltDemo(demo: Subprocess, dataDir: string): Promise<void> {
  if (demo.exitCode !== null) return;
  try {
    const raw: unknown = await Bun.file(join(dataDir, "run.json")).json();
    const controlUrl: unknown = Reflect.get(Object(raw), "controlUrl");
    const token: unknown = Reflect.get(Object(raw), "token");
    if (typeof controlUrl === "string" && typeof token === "string") {
      await fetch(`${controlUrl}/shutdown`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(DEMO_SHUTDOWN_MS),
      }).catch(() => {});
      const exited = await Promise.race([
        demo.exited.then(() => true),
        Bun.sleep(DEMO_SHUTDOWN_MS).then(() => false),
      ]);
      if (exited) return;
    }
  } catch {
    // run.json was not written yet or supervisor already exited
  }
  if (demo.exitCode === null) demo.kill("SIGINT");
  await demo.exited;
}

/** Keeps every set of editor hooks the test build installs, in `window.__editorHooks`. */
async function keepEveryHooks(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const installed: unknown[] = [];
    Reflect.set(window, "__editorHooks", installed);
    let manent: unknown = undefined;
    Object.defineProperty(window, "__manent", {
      configurable: true,
      get: () => manent,
      set(value: unknown) {
        manent = value;
        if (typeof value !== "object" || value === null) return;
        let editor: unknown = undefined;
        Object.defineProperty(value, "editor", {
          configurable: true,
          enumerable: true,
          get: () => editor,
          set(hooks: unknown) {
            editor = hooks;
            installed.push(hooks);
          },
        });
      },
    });
  });
}

/** Signs `page` in as `userId`, then makes a blank script on its device as the Library does and opens it, which loads the editor and its hooks. */
async function signIn(page: Page, url: string, userId: string): Promise<void> {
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
  await page.goto(target);
  try {
    await page
      .locator(PAGE_VIEW)
      .waitFor({ state: "attached", timeout: 45_000 });
  } catch {
    // Under heavy multi-browser load an initial cold navigation can stall before mounting the editor; retry once.
    await page.goto(target);
    try {
      await page
        .locator(PAGE_VIEW)
        .waitFor({ state: "attached", timeout: 75_000 });
    } catch (retryError) {
      const text = await page
        .evaluate(() => document.body?.innerText?.slice(0, 300) ?? "")
        .catch(() => "");
      throw new Error(
        `signIn(${userId}) did not attach ${PAGE_VIEW} at ${page.url()}: ${String(retryError)}\n${text}`,
        { cause: retryError },
      );
    }
  }
}

/** A session token for `userId` from the demo at `url`, retrying transient loopback resets. */
async function signInToken(url: string, userId: string): Promise<string> {
  const init: RequestInit = {
    method: "POST",
    headers: { "Content-Type": "application/json", Connection: "close" },
    body: JSON.stringify({ userId }),
  };
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`${url}/api/sign-in`, init);
      if (res.status !== 200)
        throw new Error(
          `sign-in ${userId} returned ${res.status}: ${await res.text()}`,
        );
      const token: unknown = Reflect.get(Object(await res.json()), "token");
      if (typeof token !== "string")
        throw new Error(`the sign-in of ${userId} gave no token`);
      return token;
    } catch (error) {
      if (attempt >= 2) throw error;
      await Bun.sleep(200 * (attempt + 1));
    }
  }
}

/** The demo in the test flavour on a free port and a fresh data directory (mkdtemp) unless given; Chromium by default, or Firefox/WebKit. */
export async function startBenchDemo(options?: {
  dataDir?: string;
  browser?: BenchBrowser | false;
  headed?: boolean;
  backgroundSeed?: boolean;
}): Promise<BenchDemo> {
  const browserOption = options?.browser ?? "chromium";
  const headed = options?.headed ?? false;
  const skipBackgroundSeed = !(
    options?.backgroundSeed ?? browserOption === false
  );
  const browser =
    browserOption === false
      ? null
      : await launchBenchBrowser(browserOption, headed);
  const ownData = options?.dataDir === undefined;
  const dataDir =
    options?.dataDir ?? (await mkdtemp(join(tmpdir(), "manent bench ")));
  const sharedWeb = process.env.MANENT_BENCH_WEB_DIR?.trim() || null;
  const sharedSeed = process.env.MANENT_BENCH_SEED_DIR?.trim() || null;
  const webDir =
    sharedWeb ?? (await mkdtemp(join(tmpdir(), "manent bench web ")));
  const ports = { port: freePort(), controlPort: freePort() };
  const url = `http://127.0.0.1:${ports.port}`;
  const removeDirs = async (): Promise<void> => {
    const opts = {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 100,
    };
    if (sharedWeb === null) await rm(webDir, opts);
    if (ownData) await rm(dataDir, opts);
  };
  let demo: Subprocess;
  const skipBuild = sharedWeb !== null;
  try {
    if (ownData && sharedSeed !== null)
      await cp(join(sharedSeed, "data"), join(dataDir, "data"), {
        recursive: true,
      });
    demo = await spawnDemo({
      ...ports,
      dataDir,
      webDir,
      skipBuild,
      skipBackgroundSeed,
    });
  } catch (error) {
    await browser?.close();
    await removeDirs();
    throw error;
  }
  const halt = (): Promise<void> => haltDemo(demo, dataDir);
  const whileStopped: BenchDemo["whileStopped"] = async (work) => {
    await halt();
    await work(dataDir);
    demo = await spawnDemo({
      ...ports,
      dataDir,
      webDir,
      skipBuild: true,
      skipBackgroundSeed,
    });
  };
  return {
    url,
    dataDir,
    async openPage({ userId, offline = false }) {
      if (browser === null)
        throw new RangeError("startBenchDemo was started with browser: false");
      const context = await browser.newContext();
      try {
        const page = await context.newPage();
        let cdp: CDPSession | null = null;
        if (browserOption === "chromium") {
          cdp = await context.newCDPSession(page);
          await throttlePage(page, cdp);
        }
        await keepEveryHooks(page);
        await signIn(page, url, userId);
        if (offline) await context.setOffline(true);
        return { page, cdp, userId, close: () => context.close() };
      } catch (error) {
        await context.close();
        throw error;
      }
    },
    token: (userId) => signInToken(url, userId),
    whileStopped,
    share: (docId, grants) =>
      whileStopped(async (dir) => {
        const storage = openSqliteStorage({
          dir: join(dir, "data"),
          now: Date.now,
        });
        try {
          for (const g of grants)
            storage.directory.setRole(docId, g.userId, g.role, g.capabilities);
        } finally {
          storage.close();
        }
      }),
    async stop() {
      await browser?.close();
      await halt();
      await removeDirs();
    },
  };
}

/** The page's JavaScript heap after a collection, bytes: HeapProfiler.collectGarbage, then JSHeapUsedSize. */
export async function heapBytes(p: BenchPage): Promise<number> {
  if (p.cdp === null)
    throw new Error("heapBytes requires a Chromium CDP session");
  await p.cdp.send("HeapProfiler.collectGarbage");
  await p.cdp.send("Performance.enable");
  const { metrics } = await p.cdp.send("Performance.getMetrics");
  const used = metrics.find((m) => m.name === "JSHeapUsedSize");
  if (used === undefined) throw new Error("Chromium gave no JSHeapUsedSize");
  return used.value;
}

/** The page's DOM nodes now: Memory.getDOMCounters().nodes. */
export async function domNodes(p: BenchPage): Promise<number> {
  if (p.cdp === null)
    throw new Error("domNodes requires a Chromium CDP session");
  const { nodes } = await p.cdp.send("Memory.getDOMCounters");
  return nodes;
}

/** The durations, ms, of the page's long animation frames that start between `start()` and `stop()`. */
export async function longFrames(
  p: BenchPage,
): Promise<{ start(): Promise<void>; stop(): Promise<number[]> }> {
  return {
    start: () =>
      p.page.evaluate(() => {
        const frames: number[] = [];
        const startMs = performance.now();
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries())
            if (entry.startTime >= startMs) frames.push(entry.duration);
        });
        observer.observe({ type: "long-animation-frame", buffered: true });
        Reflect.set(window, "__longFrames", { frames, observer, startMs });
      }),
    stop: () =>
      p.page.evaluate(() => {
        const watched = Object(Reflect.get(window, "__longFrames"));
        const observer: unknown = Reflect.get(watched, "observer");
        const frames: unknown = Reflect.get(watched, "frames");
        const startMs = Number(Reflect.get(watched, "startMs"));
        if (
          !(observer instanceof PerformanceObserver) ||
          !Array.isArray(frames)
        )
          throw new RangeError("long frames were not started");
        for (const e of observer.takeRecords())
          if (e.startTime >= startMs) frames.push(e.duration);
        observer.disconnect();
        return frames.map(Number);
      }),
  };
}
