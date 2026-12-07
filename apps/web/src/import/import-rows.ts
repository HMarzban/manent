// The Import group's lines: what a file brought in, then what is kept with the script but not shown.
import type { ImportRecord, KeptItem } from "@manent/formats";
import { enFormatters } from "@manent/i18n";
import type { I18nFormatters } from "@manent/i18n";
import { COLOUR_NAMES } from "@manent/revisions";
import { IMPORT_WORDS } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import { summaryOf } from "./import-record.ts";

const STYLE_PREFIX = "style:";

function unreadLabel(
  code: string,
  unread: UiWordTables["import"]["unread"],
): string | null {
  switch (code) {
    case "page_furniture":
      return unread.page_furniture;
    case "image":
      return unread.image;
    case "table":
      return unread.table;
    case "footnote":
      return unread.footnote;
    case "comment":
      return unread.comment;
  }
  if (code.startsWith(STYLE_PREFIX)) {
    const name = code.slice(STYLE_PREFIX.length);
    return name === "" ? null : unread.style(name);
  }
  return null;
}

/** One row per distinct unread code, in the order each first appears. */
function unreadRows(
  unread: readonly string[],
  words: UiWordTables["import"]["unread"],
): string[] {
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const code of unread) {
    const label = unreadLabel(code, words);
    if (label !== null && !seen.has(label)) {
      seen.add(label);
      labels.push(label);
    }
  }
  return labels;
}

const isUnreadSource = (from: ImportRecord["from"]): boolean =>
  from === "pdf" || from === "docx" || from === "text";

/** The row a kept item is listed under, given the file's element names Manent lacks; null for a lock that could not be placed, which `unplaced` says. */
function keptLabel(
  item: KeptItem,
  elements: string,
  kept: UiWordTables["import"]["kept"],
): string | null {
  switch (item.kind) {
    case "title_page":
      return kept.title_page;
    case "document_part":
      return kept.document_part(item.name);
    case "paragraph_part":
      return kept.paragraph_part;
    case "run_part":
      return kept.run_part;
    case "element_type":
      return kept.element_type(elements);
    case "scene_number":
      return kept.scene_number;
    case "note_part":
      return kept.note_part;
    case "boneyard":
      return kept.boneyard;
    case "fountain_markup":
      return kept.fountain_markup;
    case "unplaced_lock":
      return null;
  }
}

/** One row per label, in the order each first appears, with a count when it holds more than one item. */
function keptRows(
  kept: readonly KeptItem[],
  fmt: I18nFormatters,
  words: UiWordTables["import"]["kept"],
): string[] {
  const elements = fmt.joinNames([
    ...new Set(
      kept.filter((item) => item.kind === "element_type").map((i) => i.name),
    ),
  ]);
  const counts = new Map<string, number>();
  for (const item of kept) {
    const label = keptLabel(item, elements, words);
    if (label !== null) counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return Array.from(counts, ([label, n]) =>
    n > 1 ? `${label} (${fmt.formatCount(n)})` : label,
  );
}

/** The page labels of the kept locks that could not be placed, as the file wrote them. */
const unplacedLabels = (kept: readonly KeptItem[]): string[] =>
  kept.flatMap((item) => {
    if (item.kind !== "unplaced_lock" || typeof item.value === "string")
      return [];
    const label = item.value.attributes["PageNumber"];
    return label === undefined || label === "" ? [] : [label];
  });

/**
 * The Import group's lines in order: where the script came from, the summary as the message said it, what came in
 * locked, marked or changed, and, when anything is kept but not shown, the "Imported, not shown" title, its line and
 * one row per kind of kept item.
 */
export function importRows(
  record: ImportRecord,
  fmt: I18nFormatters = enFormatters(),
  words: UiWordTables["import"] = IMPORT_WORDS,
): readonly string[] {
  const { production, kept } = record;
  const unplaced = unplacedLabels(kept);
  const rows = [
    words.importedFrom(record.fileName, fmt.formatDate(record.importedAt)),
    summaryOf(record, words),
  ];
  if (production !== null && production.anchors.length > 0)
    rows.push(words.lockedPages);
  if (record.overflowing.length > 0)
    rows.push(words.overflowing(record.overflowing));
  if (unplaced.length > 0) rows.push(words.unplaced(unplaced));
  if (production !== null && production.sets.length > 0)
    rows.push(
      words.marks(production.sets.map((set) => COLOUR_NAMES[set.colour])),
    );
  if (record.coloursMapped > 0) rows.push(words.colours(record.coloursMapped));
  if (record.lockKey !== null) rows.push(words.lockWaiting);
  if (isUnreadSource(record.from)) {
    const unreadList = unreadRows(record.unread, words.unread);
    if (unreadList.length > 0)
      rows.push(words.notBroughtInTitle, ...unreadList);
    return rows;
  }
  const keptList = keptRows(kept, fmt, words.kept);
  if (keptList.length === 0) return rows;
  const format =
    record.from === "fdx" ? words.asFdx : words.formatNames[record.from];
  rows.push(words.notShownTitle, words.notShownLine(format), ...keptList);
  return rows;
}
