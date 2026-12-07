// What an import keeps with the script, and the one line that says what came in.
import type { ImportRecord, ImportedScript } from "@manent/formats";
import { IMPORT_WORDS } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";

export function importRecordOf(
  script: ImportedScript,
  file: { name: string; sha256: string },
  title: string,
  at: { importedAt: number; userId: string },
  counts: ImportRecord["counts"],
  overflowing: readonly string[],
  lockKey: string | null,
): ImportRecord {
  return {
    v: 1,
    from: script.from,
    title,
    fileName: file.name,
    fileSha256: file.sha256,
    importedAt: at.importedAt,
    importedByUserId: at.userId,
    counts,
    overflowing,
    coloursMapped: script.coloursMapped,
    kept: script.kept,
    unread: script.unread,
    production: script.production,
    lockKey,
  };
}

function clausesFor(
  from: ImportRecord["from"],
  words: UiWordTables["import"],
): readonly string[] {
  switch (from) {
    case "fdx":
      return [words.finalDraftClause, words.shortcutsClause];
    case "fdr":
      return [words.finalDraftClause];
    case "pdf":
      return [words.pdfClause];
    default:
      return [];
  }
}

/** The summary of what came in, with the clauses of the file's format; the same in the message and in Details. */
export function summaryOf(
  record: ImportRecord,
  words: UiWordTables["import"] = IMPORT_WORDS,
): string {
  const { pages, scenes, notes } = record.counts;
  return [
    words.summary(record.title, pages, scenes, notes),
    ...clausesFor(record.from, words),
  ].join(" ");
}
