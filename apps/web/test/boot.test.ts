import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import {
  BOOT_KEY,
  LOCALE_KEY,
  LOCALE_PENDING_KEY,
  clearPendingTabLocale,
  collectRootBootWrites,
  mergeLocaleBootWrites,
  readBootWrites,
  readDeviceLocale,
  readPendingTabLocale,
  writeBootCache,
  writeDeviceLocale,
  writePendingTabLocale,
} from "../src/boot/boot-cache.ts";
import { BOOT_SCRIPT, bootScriptHash } from "../src/boot/boot-script.ts";
import type { TabStorage } from "../src/session.ts";

withDom();

const fakeStorage = (): TabStorage => {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
};

const refusing: TabStorage = {
  getItem: () => {
    throw new DOMException("refused", "SecurityError");
  },
  setItem: () => {
    throw new DOMException("full", "QuotaExceededError");
  },
  removeItem: () => {
    throw new DOMException("refused", "SecurityError");
  },
};

/** Runs the inline script as the page runs it, with `storage` as sessionStorage and `fallback` as localStorage. */
const runBootScript = (
  storage: () => TabStorage,
  fallback: () => TabStorage = () => fakeStorage(),
): void => {
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    get: storage,
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get: fallback,
  });
  new Function(BOOT_SCRIPT)();
};

const setUrl = (url: string): void => {
  const hd: unknown = Reflect.get(window, "happyDOM");
  if (typeof hd === "object" && hd !== null) {
    Reflect.apply(Reflect.get(hd, "setURL"), hd, [url]);
  }
};

afterEach(() => {
  setUrl("about:blank");
  try {
    localStorage.removeItem(BOOT_KEY);
  } catch {
    // ignore if a test replaced localStorage with a throwing getter
  }
  Reflect.deleteProperty(window, "manentDesktop");
  for (const name of document.documentElement.getAttributeNames())
    if (name.startsWith("data-"))
      document.documentElement.removeAttribute(name);
});

test("the boot cache is one key in tab storage holding resolved writes and mirrors to fallback", () => {
  const s = fakeStorage();
  const local = fakeStorage();
  writeBootCache(s, [["a", "data-theme", "dark"]], local);
  expect([
    BOOT_KEY,
    s.getItem("manent.boot"),
    local.getItem("manent.boot"),
  ]).toEqual([
    "manent.boot",
    '[["a","data-theme","dark"]]',
    '[["a","data-theme","dark"]]',
  ]);
});

test("a boot cache that cannot be written is left alone", () => {
  expect([
    writeBootCache(refusing, [["a", "data-theme", "dark"]], refusing),
    writeBootCache(null, [["a", "data-theme", "dark"]], null),
  ]).toEqual([undefined, undefined]);
});

test("the boot script replays the cached writes on the root, falling back to localStorage on cold launch", () => {
  const s = fakeStorage();
  const local = fakeStorage();
  document.documentElement.setAttribute("data-cursors", "off");
  writeBootCache(
    s,
    [
      ["a", "data-theme", "dark"],
      ["a", "data-white-page", ""],
      ["a", "data-cursors", null],
    ],
    local,
  );
  runBootScript(
    () => s,
    () => fakeStorage(),
  );
  expect([
    document.documentElement.getAttribute("data-theme"),
    document.documentElement.getAttribute("data-white-page"),
    document.documentElement.hasAttribute("data-cursors"),
  ]).toEqual(["dark", "", false]);

  // Cold PWA launch: empty sessionStorage replays the localStorage mirror.
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-white-page");
  runBootScript(
    () => fakeStorage(),
    () => local,
  );
  expect([
    document.documentElement.getAttribute("data-theme"),
    document.documentElement.getAttribute("data-white-page"),
  ]).toEqual(["dark", ""]);

  // Per-tab sessionStorage overrides localStorage when both hold values.
  const tab = fakeStorage();
  writeBootCache(tab, [["a", "data-theme", "light"]], null);
  runBootScript(
    () => tab,
    () => local,
  );
  expect(document.documentElement.getAttribute("data-theme")).toBe("light");
});

test("a boot cache that cannot be read changes nothing", () => {
  runBootScript(
    () => {
      throw new DOMException("refused", "SecurityError");
    },
    () => {
      throw new DOMException("refused", "SecurityError");
    },
  );
  const s = fakeStorage();
  s.setItem(BOOT_KEY, "not json");
  runBootScript(
    () => s,
    () => fakeStorage(),
  );
  expect(document.documentElement.getAttributeNames()).toEqual([]);
});

test("the boot script is small and constant", () => {
  expect(BOOT_SCRIPT.length).toBeLessThan(500);
  expect(BOOT_SCRIPT).not.toContain("appearance");
});

test("the boot script marks desktop chrome on macOS and Windows, never on Linux or web", () => {
  Reflect.set(window, "manentDesktop", { v: 1, platform: "mac" });
  runBootScript(() => fakeStorage());
  expect(document.documentElement.getAttribute("data-desktop-chrome")).toBe(
    "mac",
  );

  document.documentElement.removeAttribute("data-desktop-chrome");
  Reflect.set(window, "manentDesktop", { v: 1, platform: "windows" });
  runBootScript(() => fakeStorage());
  expect(document.documentElement.getAttribute("data-desktop-chrome")).toBe(
    "windows",
  );

  document.documentElement.removeAttribute("data-desktop-chrome");
  Reflect.set(window, "manentDesktop", { v: 1, platform: "linux" });
  runBootScript(() => fakeStorage());
  expect(document.documentElement.hasAttribute("data-desktop-chrome")).toBe(
    false,
  );
});

test("a companion launch URL skips replaying the opener's boot cache from session or local storage", () => {
  const s = fakeStorage();
  const local = fakeStorage();
  writeBootCache(
    s,
    [
      ["a", "data-theme", "dark"],
      ["a", "data-palette", "nightfreq"],
    ],
    local,
  );
  setUrl("https://manent.test/s/doc-205?person=dana&panels=closed");
  runBootScript(
    () => s,
    () => local,
  );
  expect(document.documentElement.getAttribute("data-theme")).toBeNull();
  expect(document.documentElement.getAttribute("data-palette")).toBeNull();

  // An in-place person switch without panels=closed still replays the tab's boot cache.
  setUrl("https://manent.test/s/doc-205?person=dana");
  runBootScript(
    () => s,
    () => local,
  );
  expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  expect(document.documentElement.getAttribute("data-palette")).toBe(
    "nightfreq",
  );
});

test("the boot script's hash is the sha256 a content security policy names", () => {
  expect(bootScriptHash()).toBe(
    "sha256-DoGpLO26B+rYtG09kBFjTuV5IECKuM37qXjTfm/yRUk=",
  );
});

test("boot-cache locale helpers keep device fallback and pending tab locale separate and replay lang/dir without changing BOOT_SCRIPT", () => {
  const tab = fakeStorage();
  const device = fakeStorage();

  expect([
    LOCALE_KEY,
    LOCALE_PENDING_KEY,
    readDeviceLocale(device),
    readPendingTabLocale(tab),
  ]).toEqual(["manent.locale.v1", "manent.locale.pending", null, null]);

  writeDeviceLocale("ar", device);
  writePendingTabLocale(tab, "fr");
  expect([readDeviceLocale(device), readPendingTabLocale(tab)]).toEqual([
    "ar",
    "fr",
  ]);
  clearPendingTabLocale(tab);
  expect([readDeviceLocale(device), readPendingTabLocale(tab)]).toEqual([
    "ar",
    null,
  ]);

  document.documentElement.setAttribute("data-theme", "dark");
  document.documentElement.setAttribute("lang", "ar");
  document.documentElement.setAttribute("dir", "rtl");
  const collected = collectRootBootWrites(document.documentElement);
  writeBootCache(tab, collected, device);
  expect(readBootWrites(tab, device)).toEqual(collected);

  // Preserve saved lang/dir while offline fallback runs in English
  document.documentElement.setAttribute("lang", "en-GB");
  document.documentElement.setAttribute("dir", "ltr");
  const preserved = mergeLocaleBootWrites(
    [["a", "data-theme", "light"]],
    document.documentElement,
    { preserveExisting: true, storage: tab },
  );
  expect(preserved).toEqual([
    ["a", "data-theme", "light"],
    ["a", "lang", "ar"],
    ["a", "dir", "rtl"],
  ]);

  // BOOT_SCRIPT replays lang and dir onto fresh root before first paint
  document.documentElement.removeAttribute("lang");
  document.documentElement.removeAttribute("dir");
  document.documentElement.removeAttribute("data-theme");
  runBootScript(
    () => tab,
    () => device,
  );
  expect([
    document.documentElement.getAttribute("data-theme"),
    document.documentElement.getAttribute("lang"),
    document.documentElement.getAttribute("dir"),
  ]).toEqual(["dark", "ar", "rtl"]);
});
