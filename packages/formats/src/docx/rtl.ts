// Bidirectional (RTL / complex-script) helpers and OOXML run-property builder for Word (.docx) export and import.
import type { MarkJSON, TextJSON } from "@manent/schema";
import type { XmlNode } from "../xml/node.ts";
import { HIGHLIGHT_FILL_HEX, TEXT_COLOUR_HEX } from "./colours.ts";
import { firstChild, wordAttr } from "./styles.ts";

const CURSIVE_SCRIPT =
  /\p{Script=Arabic}|\p{Script=Syriac}|\p{Script=Thaana}|\p{Script=Nko}|\p{Script=Adlam}/u;
const RTL_CHAR = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/;

/** True when `text` contains RTL script characters and therefore warrants `<w:rtl/>` on its OOXML run. */
export function hasRtlChars(text: string): boolean {
  return RTL_CHAR.test(text);
}

/** True when the opening character of `nodes` belongs to a cursive joining script where drop/raised caps break letter joining. */
export function isCursiveOpening(
  nodes: readonly TextJSON[] | undefined,
): boolean {
  if (nodes === undefined) return false;
  for (const node of nodes) {
    if (node.type === "text" && node.text !== "") {
      return CURSIVE_SCRIPT.test(node.text[0]!);
    }
  }
  return false;
}

/** Complex-script (`w:cs`) fallback font for RTL OOXML documents; leaves LTR documents untouched. */
export function csFontFor(
  fontName: string,
  rtl: boolean,
  isScreenplay: boolean,
): string {
  if (!rtl) return fontName;
  return isScreenplay ? "Arial" : "Times New Roman";
}

/** Complex-script (`w:lang w:bidi`) tag for RTL OOXML documents; null for LTR documents. */
export function bidiLangFor(
  language: string | undefined,
  rtl: boolean,
): string | null {
  if (!rtl) return null;
  const trimmed = language?.trim();
  if (trimmed === undefined || trimmed === "") return "ar-SA";
  const lower = trimmed.toLowerCase();
  if (lower === "fa" || lower === "fa-ir") return "fa-IR";
  if (lower === "ar" || lower === "ar-sa") return "ar-SA";
  return trimmed;
}

/** Reads `<w:bidi/>` toggle state inside `container` (`true` enabled, `false` explicitly off, `null` absent). */
export function readBidiToggle(container: XmlNode | null): boolean | null {
  if (container === null) return null;
  const bidi = firstChild(container, "bidi");
  if (bidi === null) return null;
  const val = wordAttr(bidi, "val");
  return val !== "0" && val !== "false" && val !== "off";
}

function findMark(
  marks: readonly MarkJSON[] | undefined,
  type: string,
): MarkJSON | undefined {
  return marks?.find((mark) => mark.type === type);
}

/** Builds `<w:rPr>` for one OOXML text run, emitting `w:bCs`, `w:iCs` and `w:rtl` when required. */
export function runPropsXml(
  marks: readonly MarkJSON[] | undefined,
  text: string,
  rtl: boolean,
): string {
  const hasRtl = hasRtlChars(text);
  const needsCs = rtl || hasRtl;
  const parts: string[] = [];
  if (marks !== undefined && marks.length > 0) {
    if (findMark(marks, "bold") !== undefined) {
      parts.push("<w:b/>");
      if (needsCs) parts.push("<w:bCs/>");
    }
    if (findMark(marks, "italic") !== undefined) {
      parts.push("<w:i/>");
      if (needsCs) parts.push("<w:iCs/>");
    }
    const hasUnderline = findMark(marks, "underline") !== undefined;
    if (hasUnderline) parts.push('<w:u w:val="single"/>');
    if (findMark(marks, "strike") !== undefined) parts.push("<w:strike/>");
    if (findMark(marks, "caps") !== undefined) parts.push("<w:caps/>");
    if (findMark(marks, "sup") !== undefined)
      parts.push('<w:vertAlign w:val="superscript"/>');
    if (findMark(marks, "sub") !== undefined)
      parts.push('<w:vertAlign w:val="subscript"/>');
    const colorName = findMark(marks, "color")?.attrs?.value;
    if (
      typeof colorName === "string" &&
      Object.hasOwn(TEXT_COLOUR_HEX, colorName)
    )
      parts.push(`<w:color w:val="${TEXT_COLOUR_HEX[colorName]}"/>`);
    const hlName = findMark(marks, "highlight")?.attrs?.value;
    if (typeof hlName === "string" && Object.hasOwn(HIGHLIGHT_FILL_HEX, hlName))
      parts.push(
        `<w:shd w:val="clear" w:color="auto" w:fill="${HIGHLIGHT_FILL_HEX[hlName]}"/>`,
      );
    if (findMark(marks, "link") !== undefined && !hasUnderline) {
      parts.push('<w:u w:val="single"/>');
    }
  }
  if (hasRtl) parts.push("<w:rtl/>");
  return parts.length === 0 ? "" : `<w:rPr>${parts.join("")}</w:rPr>`;
}
