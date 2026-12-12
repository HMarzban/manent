// Read the preserved title separately from the editable fields. A writer only replaces
// the original when given an explicit title page for this copy.
import { TITLE_PAGE_FIELDS } from "@manent/schema";
import type { TitlePageField, TitlePageFields } from "@manent/schema";
import { attr, childNamed, elementsOf, paragraphText } from "../fdx/kept.ts";
import { TITLE_KEY_LINE } from "../fountain/lines.ts";
import { emphasisRuns } from "../fountain/inline.ts";
import type { XmlNode } from "../xml/node.ts";
import type { KeptItem, ScriptForExport } from "./model.ts";

const LABELS: Record<TitlePageField, string> = {
  title: "Title",
  credit: "Credit",
  authors: "Author",
  source: "Source",
  contact: "Contact",
  draft: "Draft date",
  cast: "Cast",
  setting: "Setting",
  summary: "Summary",
};
type Fields = Record<TitlePageField, string>;

function readKeys(original: string, fields: Fields): void {
  let field: TitlePageField | undefined;
  for (const line of original.split("\n")) {
    const key = TITLE_KEY_LINE.exec(line);
    if (key) {
      const name = key[1]!.trim().toLowerCase();
      field = TITLE_PAGE_FIELDS.find(
        (id) => id === name || LABELS[id].toLowerCase() === name,
      );
    }
    if (field === undefined) continue;
    const text = (key?.[2] ?? line).trim();
    if (!text) continue;
    const part =
      field === "title" ? emphasisRuns({ text, notes: [] }).text : text;
    fields[field] += (fields[field] ? "\n" : "") + part;
  }
}

/** FDX title pages are free-form paragraphs. Keep the original visible alongside these suggested fields. */
function readParagraphs(node: XmlNode, fields: Fields): string {
  const content = childNamed(node, "Content");
  if (content === null) return "";
  const lines: string[] = [];
  for (const paragraph of elementsOf(content)) {
    const text = paragraphText(paragraph).trim();
    if (!text) continue;
    const alignment = attr(paragraph, "Alignment");
    const field: TitlePageField =
      lines.length === 0
        ? "title"
        : /^(?:written by|screenplay by|story by|by)$/i.test(text)
          ? "credit"
          : alignment === "Right"
            ? "draft"
            : alignment === "Left"
              ? "contact"
              : /^based on\b/i.test(text)
                ? "source"
                : "authors";
    fields[field] += (fields[field] ? "\n" : "") + text;
    lines.push(text);
  }
  return lines.join("\n");
}

export function importedTitlePage(
  kept: readonly KeptItem[],
): { fields: TitlePageFields; original: string } | null {
  const item = kept.find((part) => part.kind === "title_page");
  if (!item) return null;
  const fields: Fields = {
    title: "",
    credit: "",
    authors: "",
    source: "",
    contact: "",
    draft: "",
    cast: "",
    setting: "",
    summary: "",
  };
  if (typeof item.value === "string") {
    readKeys(item.value, fields);
    return { fields, original: item.value };
  }
  return { fields, original: readParagraphs(item.value, fields) };
}

/** No title page means no bylines hidden in notes, revisions or opaque file parts either. */
export function sourceCopy(script: ScriptForExport): ScriptForExport {
  if (script.titlePage === undefined) return script;
  if (script.titlePage === null)
    return { ...script, notes: [], record: null, production: null };
  return {
    ...script,
    record:
      script.record === null
        ? null
        : {
            ...script.record,
            kept: script.record.kept.filter(
              (item) => item.kind !== "title_page",
            ),
          },
  };
}

const linesOf = (value: string): string[] =>
  value
    .split(/\r\n?|\n/)
    .map((line) => line.trim())
    .filter(Boolean);

export function fountainTitle(script: ScriptForExport): string | null {
  const page = script.titlePage;
  if (page === undefined) {
    const original = script.record?.kept.find(
      (item) => item.kind === "title_page",
    );
    return script.record?.from === "fountain"
      ? typeof original?.value === "string"
        ? original.value
        : null
      : `Title: ${script.title}`;
  }
  if (page === null) return null;
  return (
    TITLE_PAGE_FIELDS.flatMap((field) => {
      const lines = linesOf(page[field]);
      if (!lines.length) return [];
      const value =
        lines.length === 1 ? " " + lines[0] : "\n    " + lines.join("\n    ");
      return [LABELS[field] + ":" + value];
    }).join("\n") || null
  );
}

export function fdxTitle(page: TitlePageFields | null | undefined): XmlNode[] {
  if (!page) return [];
  const children = TITLE_PAGE_FIELDS.flatMap((field) =>
    linesOf(page[field]).map((text) => ({
      name: "Paragraph",
      attributes: {
        Type: "Action",
        Alignment:
          field === "contact" ? "Left" : field === "draft" ? "Right" : "Center",
      },
      children: [{ name: "Text", attributes: {}, children: [text] }],
    })),
  );
  return children.length
    ? [
        {
          name: "TitlePage",
          attributes: {},
          children: [{ name: "Content", attributes: {}, children }],
        },
      ]
    : [];
}
