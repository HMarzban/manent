// Complete Spanish (es) demo studio seed bundle for demo-ws-es (Estudio Guion).
import { localeWorkspaceMeta } from "../meta.ts";
import type { LocaleFolderSpec, LocaleSeedBundle } from "../types.ts";
import { ES_BOOK_PROJECT } from "./book.ts";
import { ES_FOLIO } from "./folio.ts";
import { ES_INK_PROJECT } from "./ink.ts";
import { ES_NEWS_PROJECT } from "./news.ts";
import { ES_FILM_PROJECT } from "./screenplay.ts";
import { ES_SERIES_PROJECT } from "./series.ts";
import { ES_WRITER_LINES } from "./writer-lines.ts";

// Leaves El faro de Punta Bruma unfiled at top level, ready to open or drag into a folder.
const ES_FOLDERS: readonly LocaleFolderSpec[] = Object.freeze([
  Object.freeze({
    slug: "ficcion",
    name: "Ficción",
    parentSlug: null,
    projectSlugs: Object.freeze([]),
  }),
  Object.freeze({
    slug: "ficcion/cine-y-series",
    name: "Cine y series",
    parentSlug: "ficcion",
    projectSlugs: Object.freeze(["niebla-en-el-mirador", "estacion-sur"]),
  }),
  Object.freeze({
    slug: "ficcion/editorial",
    name: "Editorial",
    parentSlug: "ficcion",
    projectSlugs: Object.freeze(["cuaderno-cordillera"]),
  }),
  Object.freeze({
    slug: "informativos",
    name: "Informativos",
    parentSlug: null,
    projectSlugs: Object.freeze(["informativo-nocturno"]),
  }),
]);

export const LOCALE_SEED_BUNDLE: LocaleSeedBundle = Object.freeze({
  locale: "es",
  workspace: localeWorkspaceMeta("es"),
  folders: ES_FOLDERS,
  projects: Object.freeze([
    ES_FILM_PROJECT,
    ES_SERIES_PROJECT,
    ES_NEWS_PROJECT,
    ES_BOOK_PROJECT,
    ES_INK_PROJECT,
  ]),
  writerLines: ES_WRITER_LINES,
  folio: ES_FOLIO,
});
