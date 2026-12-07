// Complete French demo studio seed bundle (demo-ws-fr — Atelier Scénario).
import { localeWorkspaceMeta } from "../meta.ts";
import type { LocaleFolderSpec, LocaleSeedBundle } from "../types.ts";
import { FR_BOOK_PROJECT } from "./book.ts";
import { FR_FOLIO } from "./folio.ts";
import { FR_NEWS_PROJECT } from "./news.ts";
import { FR_SCREENPLAY_PROJECT } from "./screenplay.ts";
import { FR_SERIES_PROJECT } from "./series.ts";
import { FR_STAGE_PLAY_PROJECT } from "./stage-play.ts";
import { FR_WRITER_LINES } from "./writer-lines.ts";

const FR_FOLDERS: readonly LocaleFolderSpec[] = Object.freeze([
  Object.freeze({
    slug: "fiction",
    name: "Fiction",
    parentSlug: null,
    projectSlugs: Object.freeze([]),
  }),
  Object.freeze({
    slug: "cinema-et-serie",
    name: "Cinéma et série",
    parentSlug: "fiction",
    projectSlugs: Object.freeze(["dernier-train-lyon", "phares-saint-malo"]),
  }),
  Object.freeze({
    slug: "livre-et-theatre",
    name: "Livre et théâtre",
    parentSlug: "fiction",
    projectSlugs: Object.freeze(["carnets-de-la-loire", "loge-du-souffleur"]),
  }),
  Object.freeze({
    slug: "antenne",
    name: "Antenne",
    parentSlug: null,
    projectSlugs: Object.freeze(["journal-20h"]),
  }),
]);

export const LOCALE_SEED_BUNDLE: LocaleSeedBundle = Object.freeze({
  locale: "fr",
  workspace: localeWorkspaceMeta("fr"),
  folders: FR_FOLDERS,
  projects: Object.freeze([
    FR_SCREENPLAY_PROJECT,
    FR_SERIES_PROJECT,
    FR_NEWS_PROJECT,
    FR_BOOK_PROJECT,
    FR_STAGE_PLAY_PROJECT,
  ]),
  writerLines: FR_WRITER_LINES,
  folio: FR_FOLIO,
});
