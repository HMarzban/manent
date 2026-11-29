// Verifies the self-hosted landing-vendor.js bundle: freshness, size ceiling, CSP hygiene,
// runtime global exports, and MIT licence notices.
import { expect, test } from "bun:test";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { assertCspSafe, buildSiteVendor } from "../build-site-vendor.ts";

const repoRoot = join(import.meta.dir, "..", "..");
const bundlePath = join(repoRoot, "site/assets/landing-vendor.js");
const licencePath = join(repoRoot, "site/assets/vendor-LICENSE.txt");

test("landing-vendor.js and vendor-LICENSE.txt match the deterministic Bun build output", async () => {
  const result = await buildSiteVendor({ root: repoRoot, check: true });
  expect(result.changed).toEqual([]);
  expect(result.bundleBytes).toBeGreaterThan(10_000);
  expect(result.bundleBytes).toBeLessThan(128 * 1024);
  expect(result.gzipBytes).toBeLessThan(40 * 1024);
});

test("landing-vendor.js is CSP-safe and attaches ManentVendor and ManentAnime globals", async () => {
  const code = await Bun.file(bundlePath).text();
  expect(() => assertCspSafe(code)).not.toThrow();

  const sandbox: Record<string, unknown> = {
    console,
    setTimeout,
    clearTimeout,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    performance: { now: () => 0 },
    matchMedia: () => ({ matches: false, addEventListener: () => {} }),
    document: {
      documentElement: { style: {} },
      body: {},
      addEventListener: () => {},
      removeEventListener: () => {},
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  sandbox.self = sandbox;

  runInNewContext(code, sandbox);

  const vendor = sandbox.ManentVendor as {
    anime: Record<string, unknown>;
    Lenis: unknown;
  };
  const anime = sandbox.ManentAnime as Record<string, unknown>;

  expect(vendor).toBeDefined();
  expect(anime).toBe(vendor.anime);
  expect(typeof vendor.Lenis).toBe("function");

  for (const name of [
    "animate",
    "createTimeline",
    "onScroll",
    "stagger",
    "spring",
    "createSpring",
    "splitText",
  ]) {
    expect(typeof anime[name], `ManentAnime.${name}`).toBe("function");
  }

  const svg = anime.svg as Record<string, unknown>;
  expect(typeof svg.createDrawable).toBe("function");
  expect(typeof svg.createMotionPath).toBe("function");
  expect(typeof svg.morphTo).toBe("function");

  const waapi = anime.waapi as Record<string, unknown>;
  expect(typeof waapi.animate).toBe("function");
  expect(typeof waapi.convertEase).toBe("function");

  const utils = anime.utils as Record<string, unknown>;
  expect(typeof utils.clamp).toBe("function");
  expect(typeof utils.lerp).toBe("function");
  expect(typeof utils.mapRange).toBe("function");

  expect(typeof anime.engine).toBe("object");
});

test("vendor-LICENSE.txt carries MIT licence texts for every pinned landing vendor package", async () => {
  const rootPkg = JSON.parse(
    await Bun.file(join(repoRoot, "package.json")).text(),
  ) as { workspaces: { catalog: Record<string, string> } };
  const notice = await Bun.file(licencePath).text();

  expect(notice).toContain(
    `animejs ${rootPkg.workspaces.catalog.animejs} (MIT)`,
  );
  expect(notice).toContain(`lenis ${rootPkg.workspaces.catalog.lenis} (MIT)`);
  expect(notice).toContain("The MIT License");
  expect(notice).toContain("Julian Garnier");
  expect(notice).toContain("darkroom.engineering");
});
