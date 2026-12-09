import * as demoModule from "@manent/demo";
import type { DemoLocaleId } from "@manent/demo";
import { afterEach, expect, mock, test } from "bun:test";
import { loadDemoLocaleFolio } from "../src/demo/demo-bridge.ts";

const REAL_DEMO = { ...demoModule };

afterEach(() => {
  mock.module("@manent/demo", () => REAL_DEMO);
});

test("loadDemoLocaleFolio evicts a rejected load from folioCache so a later retry succeeds and caches the fulfilled folio", async () => {
  let attempts = 0;
  let shouldFail = true;

  mock.module("@manent/demo", () => ({
    ...REAL_DEMO,
    loadLocaleSeedBundle: async (locale: DemoLocaleId) => {
      attempts += 1;
      if (shouldFail) throw new Error("offline chunk unavailable");
      return REAL_DEMO.loadLocaleSeedBundle(locale);
    },
  }));

  // First attempt fails offline and resolves to null without poisoning the cache.
  expect(await loadDemoLocaleFolio("fa")).toBeNull();
  expect(attempts).toBe(1);

  // Reconnect: subsequent call retries the loader and returns the Persian folio spec.
  shouldFail = false;
  const recovered = await loadDemoLocaleFolio("fa");
  expect(recovered).not.toBeNull();
  expect(recovered?.studioSummaryBadge).toBe("استودیو نگارش · ۵ پروژه");
  expect(attempts).toBe(2);

  // Third call hits the fulfilled cache without invoking the loader again.
  const cached = await loadDemoLocaleFolio("fa");
  expect(cached).toBe(recovered);
  expect(attempts).toBe(2);

  // English and unknown locales resolve to null immediately without loading any bundle.
  expect(await loadDemoLocaleFolio("en")).toBeNull();
  expect(await loadDemoLocaleFolio("zz")).toBeNull();
  expect(attempts).toBe(2);
});
