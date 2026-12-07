// Complete Persian (fa) demo studio seed bundle («استودیو نگارش», `demo-ws-fa`).
import { localeWorkspaceMeta } from "../meta.ts";
import type { LocaleFolderSpec, LocaleSeedBundle } from "../types.ts";
import { FA_BOOK_PROJECT } from "./book.ts";
import { FA_FILM_PROJECT } from "./film.ts";
import { FA_FOLIO } from "./folio.ts";
import { FA_INK_PROJECT } from "./ink.ts";
import { FA_NEWS_PROJECT } from "./news.ts";
import { FA_SERIES_PROJECT } from "./series.ts";
import { FA_WRITER_LINES } from "./writer-lines.ts";

// Leaves «فانوس بندر انزلی» unfiled at top level so writers see both folders and a root playable project.
const FA_FOLDERS: readonly LocaleFolderSpec[] = Object.freeze([
  {
    slug: "cinema-and-series",
    name: "سینما و سریال",
    parentSlug: null,
    projectSlugs: Object.freeze([]),
  },
  {
    slug: "cinema-and-series/film",
    name: "فیلم بلند",
    parentSlug: "cinema-and-series",
    projectSlugs: Object.freeze([FA_FILM_PROJECT.slug]),
  },
  {
    slug: "cinema-and-series/series",
    name: "سریال",
    parentSlug: "cinema-and-series",
    projectSlugs: Object.freeze([FA_SERIES_PROJECT.slug]),
  },
  {
    slug: "broadcast",
    name: "پخش زنده و خبر",
    parentSlug: null,
    projectSlugs: Object.freeze([FA_NEWS_PROJECT.slug]),
  },
  {
    slug: "books",
    name: "کتاب و نشر",
    parentSlug: null,
    projectSlugs: Object.freeze([FA_BOOK_PROJECT.slug]),
  },
]);

export const LOCALE_SEED_BUNDLE: LocaleSeedBundle = Object.freeze({
  locale: "fa",
  workspace: localeWorkspaceMeta("fa"),
  folders: FA_FOLDERS,
  projects: Object.freeze([
    FA_FILM_PROJECT,
    FA_SERIES_PROJECT,
    FA_NEWS_PROJECT,
    FA_BOOK_PROJECT,
    FA_INK_PROJECT,
  ]),
  writerLines: FA_WRITER_LINES,
  folio: FA_FOLIO,
});
