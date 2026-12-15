import { withDom } from "@manent/testkit/dom";
import { expect, test } from "bun:test";
import { answerShell } from "../src/desktop/shell-channel.ts";
import { fakeHost } from "./desktop.fixtures.ts";
import { testEnvironment, testServices } from "./services.fixtures.ts";
import { turn } from "./sync.fixtures.ts";
import { bindGuard } from "../src/state/guard.ts";
import { IMPORT_WORDS, loadUiLocale, resolveWordDomain } from "@manent/ui";
import { IMPORTABLE_EXTENSIONS } from "../src/import/readers.ts";
withDom();
for (const change of [
  "stable",
  "person",
  "sign-out",
  "return",
  "initial-chooser",
] as const) {
  test("refusal recipients across " + change, async () => {
    const host = fakeHost({ platform: "linux" });
    const env = testEnvironment({ desktop: host });
    bindGuard(env.guard);
    const stop = answerShell({ host, environment: env, pathname: () => "/" });
    const opened: ReturnType<typeof testServices>[] = [];
    const choose = (id: string) => {
      env.personServices.set(null);
      const service = testServices({ userId: id, environment: env });
      opened.push(service);
      env.personServices.set(service);
      return service;
    };
    const owner = change === "initial-chooser" ? null : choose("dana");
    const name = "synthetic-demo-draft.unsupported";
    try {
      host.emit({
        v: 1,
        t: "files_opened",
        files: [],
        refused: [{ name, reason: "type" }],
      });
      if (change === "person" || change === "return") choose("sam");
      if (change === "return") choose("dana");
      if (change === "sign-out") env.personServices.set(null);
      await import("../src/desktop/opened-files.ts");
      await turn();
      if (change === "sign-out" || change === "initial-chooser") choose("sam");
      const current = env.personServices.get()!;
      const refusal = IMPORT_WORDS.notImportable(name, IMPORTABLE_EXTENSIONS);
      if (owner === current || owner === null)
        expect(current.messages.current()?.text).toBe(refusal);
      else expect(current.messages.current()).toBe(null);
    } finally {
      stop();
      env.personServices.set(null);
      for (const s of opened) s.dispose();
    }
  });
}

test("desktop files arriving before the chooser leave only a neutral retry notice", async () => {
  const host = fakeHost({ platform: "linux" });
  const env = testEnvironment({ desktop: host });
  bindGuard(env.guard);
  const stop = answerShell({
    host,
    environment: env,
    pathname: () => "/choose",
  });
  const services = testServices({ userId: "sam", environment: env });
  try {
    host.emit({
      v: 1,
      t: "files_opened",
      files: [
        {
          name: "not-a-public-title.fountain",
          bytes: new TextEncoder().encode("A private line").toBase64(),
        },
        {
          name: "another-title.ink",
          bytes: new TextEncoder().encode("A second line").toBase64(),
        },
      ],
      refused: [],
    });
    await import("../src/desktop/opened-files.ts");
    await turn();
    env.personServices.set(services);
    expect(services.messages.current()).toEqual({
      id: "file_retry",
      text: "Nothing was imported. Try again from the Library.",
      actions: [],
      lifetime: "brief",
      ownWork: false,
    });
    services.messages.dismiss("file_retry");
    expect(services.messages.current()).toBe(null);
  } finally {
    stop();
    env.personServices.set(null);
    services.dispose();
  }
});

test("the retry notice has local wording in each language", async () => {
  const words = await Promise.all(
    (["en", "ar", "fa", "fr", "es"] as const).map(
      async (locale) =>
        resolveWordDomain(await loadUiLocale(locale), "import")
          .retryFromLibrary,
    ),
  );
  expect(words).toEqual([
    "Nothing was imported. Try again from the Library.",
    "لم يُستورد أي ملف. حاول مجددًا من المكتبة.",
    "فایلی وارد نشد. از کتابخانه دوباره تلاش کنید.",
    "Aucun fichier importé. Réessayez depuis la Bibliothèque.",
    "No se importó ningún archivo. Vuelve a intentarlo desde la Biblioteca.",
  ]);
});
