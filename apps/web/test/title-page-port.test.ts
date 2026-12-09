import { expect, test } from "bun:test";
import { createDoc } from "@manent/crdt";
import { EMPTY_UI_CATALOG, loadUiLocale } from "@manent/ui";
import type { UiLocaleCatalog } from "@manent/ui";
import { titlePageSource } from "../src/editor-host/title-page-port.ts";

test("titlePageSource resolves titlePage and bookMatter words live from the active UI catalogue", async () => {
  const doc = createDoc();
  let catalog: UiLocaleCatalog = EMPTY_UI_CATALOG;
  const source = titlePageSource(doc, undefined, () => catalog);

  expect(source.words.title).toBe("Title");
  expect(source.bookMatter?.words.subtitle).toBe("Subtitle");
  expect(source.bookMatter?.words.addCover).toBe("Add cover image");

  catalog = await loadUiLocale("fa");
  expect(source.words.title).toBe("عنوان");
  expect(source.bookMatter?.words.subtitle).toBe("زیرعنوان کتاب");
  expect(source.bookMatter?.words.addCover).toBe("افزودن تصویر جلد");

  catalog = await loadUiLocale("fr");
  expect(source.words.title).toBe("Titre");
  expect(source.bookMatter?.words.subtitle).toBe("Sous-titre");
  expect(source.bookMatter?.words.addCover).toBe("Ajouter une couverture");
});
