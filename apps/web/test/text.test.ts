import { expect, test } from "bun:test";
import { loadUiLocale } from "@manent/ui";
import type { FullUiLocaleCatalog } from "@manent/ui";
import {
  TEXT,
  chooseHintFor,
  pageTitle,
  serverStatusText,
  webTextFrom,
} from "../src/text.ts";

test("the fixed sentences", () => {
  expect(TEXT).toEqual({
    appName: "Manent demo",
    chooseTitle: "Choose who you are",
    chooseHint:
      "Write from this browser, try the tour or pick a demo person. Each tab can use a different person.",
    chooseUnreachable:
      "Can't reach Manent. Start the server, then choose again.",
    chosen: "Chosen",
    back: "‹ Library",
    person: "Person",
    libraryTitle: "Library",
    stopServer: "Stop the server",
    startServer: "Start the server",
    serverRunning: "Server running",
    serverStopped: "Server stopped. Start it before reloading this tab.",
    serverStarting: "Starting the server…",
    serverFailed: "Couldn't start the server. See the terminal.",
    demoUnreachable: "The demo is not running. Run make demo again.",
    screenProblem: "Couldn't load this screen. Your work is unaffected.",
    reload: "Reload",
    notFoundTitle: "This page isn't here",
    notFoundBody: "Check the address, or go back to the Library.",
    backToLibrary: "Back to Library",
  });
});

test("the server's state is said in words", () => {
  expect(serverStatusText("running")).toBe("Server running");
  expect(serverStatusText("stopped")).toBe(
    "Server stopped. Start it before reloading this tab.",
  );
  expect(serverStatusText("starting")).toBe("Starting the server…");
  expect(serverStatusText("failed")).toBe(
    "Couldn't start the server. See the terminal.",
  );
  expect(serverStatusText("unreachable")).toBe(
    "The demo is not running. Run make demo again.",
  );
  expect(serverStatusText("resetting")).toBe("Resetting the demo…");
});

test("each tab is titled with its screen and person", () => {
  expect(pageTitle("Choose who you are", null)).toBe(
    "Choose who you are — Manent demo",
  );
  expect(pageTitle("Library", "Dana Reyes")).toBe(
    "Library — Dana Reyes — Manent demo",
  );
});

test("webTextFrom, chooseHintFor and serverStatusText localise cleanly in ar, fr and es", async () => {
  const [ar, fr, es] = (await Promise.all([
    loadUiLocale("ar"),
    loadUiLocale("fr"),
    loadUiLocale("es"),
  ])) as [FullUiLocaleCatalog, FullUiLocaleCatalog, FullUiLocaleCatalog];

  const arText = webTextFrom({
    brand: ar.brand,
    choose: ar.choose,
    demo: ar.demo,
    library: ar.library,
  });
  expect(arText.chooseTitle).toBe("اختر هويتك");
  expect(arText.stopServer).toBe("إيقاف الخادم");
  expect(arText.startServer).toBe("تشغيل الخادم");
  expect(arText.back).toBe(`‹ ${ar.library.title}`);
  expect(chooseHintFor(false, ar.choose)).toBe(ar.choose.chooseHintWeb);
  expect(chooseHintFor(true, ar.choose)).toBe(ar.choose.chooseHintDesktop);
  expect(serverStatusText("running", { demo: ar.demo })).toBe("الخادم يعمل");
  expect(serverStatusText("stopped", { demo: ar.demo })).toBe(
    ar.demo.serverStopped,
  );

  expect(
    webTextFrom({
      brand: fr.brand,
      choose: fr.choose,
      demo: fr.demo,
      library: fr.library,
    }).stopServer,
  ).toBe("Arrêter le serveur");
  expect(
    webTextFrom({
      brand: es.brand,
      choose: es.choose,
      demo: es.demo,
      library: es.library,
    }).stopServer,
  ).toBe("Detener el servidor");
});
