// Complete GCC Arabic ("ar") demo studio seed bundle: "استوديو الخليج" (demo-ws-ar).
import { localeWorkspaceMeta } from "../meta.ts";
import type { LocaleSeedBundle } from "../types.ts";
import { AR_BOOK_PROJECT } from "./book.ts";
import { AR_FILM_PROJECT } from "./film.ts";
import { AR_FOLDERS, AR_FOLIO } from "./folio.ts";
import { AR_NEWS_PROJECT } from "./news.ts";
import { AR_SERIES_PROJECT } from "./series.ts";
import { AR_STAGE_PLAY_PROJECT } from "./stage-play.ts";
import { AR_WRITER_LINES } from "./writer-lines.ts";

export const LOCALE_SEED_BUNDLE: LocaleSeedBundle = Object.freeze({
  locale: "ar",
  workspace: localeWorkspaceMeta("ar"),
  folders: AR_FOLDERS,
  projects: Object.freeze([
    AR_FILM_PROJECT,
    AR_SERIES_PROJECT,
    AR_NEWS_PROJECT,
    AR_BOOK_PROJECT,
    AR_STAGE_PLAY_PROJECT,
  ]),
  writerLines: AR_WRITER_LINES,
  folio: AR_FOLIO,
});
