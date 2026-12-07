import { expect, test } from "bun:test";
import { desktopWordsFor } from "@manent/i18n";
import {
  ABOUT_FRAME,
  aboutFrame,
  aboutWindowUrl,
  createAboutWindow,
} from "../src/shell/about-window.ts";
import type { AboutWindowInit } from "../src/shell/about-window.ts";
import type { PresentBrowserWindow } from "../src/shell/present-window.ts";

test("aboutWindowUrl and aboutFrame build the compact 384x524 About window cleanly", () => {
  expect(ABOUT_FRAME).toEqual({ width: 384, height: 524 });
  expect(aboutWindowUrl("http://127.0.0.1:41234", "tok/1")).toBe(
    "http://127.0.0.1:41234/about?launch=tok%2F1",
  );
  expect(aboutFrame(null)).toEqual({ width: 384, height: 524 });
  expect(aboutFrame({ width: 340, height: 400 })).toEqual({
    width: 320,
    height: 360,
  });
});

test("createAboutWindow deduplicates open windows, updates localized title live, routes close/minimize and cleans up on close", () => {
  const opened: AboutWindowInit[] = [];
  const calls: string[] = [];
  const titles: string[] = [];
  const closeHandlers: (() => void)[] = [];
  const makeWindow = (): PresentBrowserWindow => ({
    show: () => calls.push("show"),
    activate: () => calls.push("activate"),
    setTitle: (title) => titles.push(title),
    close: () => {
      calls.push("close");
      closeHandlers.pop()?.();
    },
    minimize: () => calls.push("minimize"),
    getFrame: () => ({ x: 0, y: 0, width: 384, height: 524 }),
    setFrame: () => {},
    maximize: () => {},
    isMaximized: () => false,
    setFullScreen: () => {},
    isFullScreen: () => false,
    on(name, handler) {
      if (name === "close") closeHandlers.push(() => handler(undefined));
    },
  });

  const about = createAboutWindow({
    nodeUrl: "http://127.0.0.1:41234",
    launchToken: "abc",
    platform: "darwin",
    initialTitle: desktopWordsFor("fr").aboutWindowTitle,
    openWindow(init) {
      opened.push(init);
      return makeWindow();
    },
  });

  expect(about.handleAction("close")).toBe(false);
  about.open();
  about.open();
  expect(opened.length).toBe(1);
  expect(opened[0]).toMatchObject({
    title: "À propos de Manent",
    titleBarStyle: "hiddenInset",
    styleMask: { Closable: true, Miniaturizable: false, Resizable: false },
    frame: { width: 384, height: 524 },
  });
  expect(calls).toEqual(["show", "activate"]);

  about.setTitle(desktopWordsFor("ar").aboutWindowTitle);
  expect(titles).toEqual(["حول Manent"]);

  expect(about.handleAction("minimize")).toBe(true);
  expect(about.handleAction("close")).toBe(true);
  expect(calls).toEqual(["show", "activate", "minimize", "close"]);
  expect(about.handleAction("close")).toBe(false);

  // Subsequent open uses the latest localized title
  about.open();
  expect(opened.length).toBe(2);
  expect(opened[1]?.title).toBe("حول Manent");
  about.close();
  expect(about.handleAction("close")).toBe(false);
});
