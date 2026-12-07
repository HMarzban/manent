// Reads Book front/back matter, cover asset id and TOC/recto settings for a live document at export time.
import { bookMatter, titlePage } from "@manent/crdt";
import type { BookBackMatter, BookFrontMatter } from "@manent/formats";
import { bookMatterFromFields } from "@manent/formats";
import type { BlockJSON } from "@manent/schema";
import { archiveSource } from "../archive/archive-source.ts";
import { liveEditor } from "../editor-host/live-editor.ts";

const STRONG_RTL = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/;
const STRONG_LTR = /[A-Za-z\u00C0-\u024F]/;
const PERSIAN_DISTINCTIVE =
  /[\u067E\u0686\u0698\u06AF\u06A9\u06CC\u06C0\u06F0-\u06F9]/;

export interface BookExportMeta {
  readonly frontMatter: BookFrontMatter;
  readonly backMatter: BookBackMatter;
  readonly coverAssetId: string | null;
  readonly includeToc: boolean;
  readonly tocSubheadings: boolean;
  readonly rectoChapters: boolean;
  readonly direction: "ltr" | "rtl" | "auto";
}

/** Resolves a script's `script.direction` setting (`"ltr" | "rtl" | "auto"`) into concrete export direction. */
export function resolveExportDirection(
  setting: unknown,
  blocks: readonly BlockJSON[],
): "ltr" | "rtl" {
  if (setting === "rtl") return "rtl";
  if (setting !== "auto") return "ltr";
  for (const block of blocks) {
    for (const node of block.content ?? []) {
      if (node.type !== "text" || node.text === "") continue;
      for (const ch of node.text) {
        if (STRONG_RTL.test(ch)) return "rtl";
        if (STRONG_LTR.test(ch)) return "ltr";
      }
    }
  }
  return "ltr";
}

/** Detects whether RTL export text contains Persian-distinctive letters or digits (`پ چ ژ گ ک ی ۀ ۰–۹`). */
export function resolveRtlExportLanguage(
  blocks: readonly BlockJSON[],
  title?: string,
): "fa" | "ar" {
  if (title !== undefined && PERSIAN_DISTINCTIVE.test(title)) return "fa";
  for (const block of blocks) {
    for (const node of block.content ?? []) {
      if (node.type === "text" && PERSIAN_DISTINCTIVE.test(node.text))
        return "fa";
    }
  }
  return "ar";
}

/** Collects front/back matter, cover id and book layout toggles for `docId` (empty defaults when unavailable). */
export function readBookExportMeta(
  docId: string,
  fallbackTitle: string,
): BookExportMeta {
  const editor = liveEditor(docId);
  const combined: Record<string, string | undefined> = {};
  if (editor !== null) {
    const tp = titlePage(editor.doc).fields();
    const bm = bookMatter(editor.doc).fields();
    combined.title = tp.title;
    combined.author = tp.authors;
    combined.subtitle = bm.subtitle;
    combined.isbn = bm.isbn;
    combined.copyright = bm.copyright;
    combined.dedication = bm.dedication;
    combined.acknowledgments = bm.acknowledgments;
    combined.aboutAuthor = bm.aboutAuthor;
    combined.coverAssetId = bm.coverAssetId;
  }
  const { front, back, coverAssetId } = bookMatterFromFields(
    combined,
    fallbackTitle,
  );
  const services = archiveSource.get();
  const store = services?.openScriptStore(docId);
  const rawDir = store?.get("script.direction");
  const direction = rawDir === "rtl" || rawDir === "auto" ? rawDir : "ltr";
  return {
    frontMatter: front,
    backMatter: back,
    coverAssetId,
    includeToc: store?.get("script.includeToc") === true,
    tocSubheadings: store?.get("script.tocSubheadings") !== false,
    rectoChapters: store?.get("script.rectoChapters") === true,
    direction,
  };
}
