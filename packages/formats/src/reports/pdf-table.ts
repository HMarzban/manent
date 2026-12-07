// PDF table writer for Character, Scene and Location reports, using the script's Courier Prime fonts and paper size.
import {
  FONT_FACE_KEYS,
  STYLE,
  clusterCells,
  graphemeEnd,
  profileFor,
} from "@manent/pagination";
import type { Paper } from "@manent/pagination";
import PDFDocument from "pdfkit";
import { CURRENT_GLYPH_METRICS, drawGlyphRun, fontScale } from "../pdf/draw.ts";
import type { ScriptFontFiles } from "../pdf/fonts.ts";

export interface ReportTableColumn {
  readonly header: string;
  /** Relative width weight among columns. */
  readonly weight: number;
  readonly align?: "left" | "right";
}

export interface ReportPdfOptions {
  readonly title: string;
  readonly heading: string;
  readonly columns: readonly ReportTableColumn[];
  readonly rows: readonly (readonly string[])[];
  readonly paper?: Paper;
  readonly fonts: ScriptFontFiles;
  readonly createdAt?: number;
}

const MARGIN_X = 54;
const MARGIN_TOP = 54;
const MARGIN_BOTTOM = 54;
const COL_GAP = 10;
const HEADING_SIZE = 13;
const TABLE_SIZE = 9.5;
const FOOTER_SIZE = 8.5;
const ROW_PAD_Y = 5;
const HEADER_PAD_Y = 6;
type Rgb = readonly [number, number, number];

const RULE_COLOR: Rgb = [204, 204, 204];
const HEADER_RULE_COLOR: Rgb = [51, 51, 51];
const TEXT_COLOR: Rgb = [17, 17, 17];
const MUTED_COLOR: Rgb = [102, 102, 102];

function pageDimensions(paper: Paper): readonly [number, number] {
  const geometry = profileFor("screenplay", { paper })?.geometry;
  if (geometry !== undefined) return [geometry.widthPt, geometry.heightPt];
  return paper === "a4" ? [595.28, 841.89] : [612, 792];
}

function columnWidths(
  columns: readonly ReportTableColumn[],
  usableWidth: number,
): number[] {
  const totalWeight = columns.reduce((sum, col) => sum + col.weight, 0);
  const gaps = Math.max(0, columns.length - 1) * COL_GAP;
  const available = Math.max(0, usableWidth - gaps);
  return columns.map((col) => (available * col.weight) / totalWeight);
}

function textCells(text: string): number {
  let cells = 0;
  for (let at = 0; at < text.length;) {
    const end = graphemeEnd(text, at);
    cells += clusterCells(text, at, end, false);
    at = end;
  }
  return cells;
}

function wrapCellLines(text: string, maxCells: number): string[] {
  const limit = Math.max(1, maxCells);
  const out: string[] = [];
  for (const para of text.replace(/\r\n?/g, "\n").split("\n")) {
    if (para === "") {
      out.push("");
      continue;
    }
    const words = para.split(" ");
    let line = "";
    let lineCells = 0;
    for (const word of words) {
      const wCells = textCells(word);
      if (line === "") {
        if (wCells <= limit) {
          line = word;
          lineCells = wCells;
        } else {
          let chunk = "";
          let chunkCells = 0;
          for (let at = 0; at < word.length;) {
            const end = graphemeEnd(word, at);
            const c = clusterCells(word, at, end, false);
            if (chunk !== "" && chunkCells + c > limit) {
              out.push(chunk);
              chunk = word.slice(at, end);
              chunkCells = c;
            } else {
              chunk += word.slice(at, end);
              chunkCells += c;
            }
            at = end;
          }
          line = chunk;
          lineCells = chunkCells;
        }
      } else if (lineCells + 1 + wCells <= limit) {
        line += ` ${word}`;
        lineCells += 1 + wCells;
      } else {
        out.push(line);
        line = word;
        lineCells = wCells;
      }
    }
    if (line !== "") out.push(line);
  }
  return out.length === 0 ? [""] : out;
}

function drawWrappedText(
  doc: PDFKit.PDFDocument,
  text: string,
  style: number,
  x: number,
  y: number,
  width: number,
  align: "left" | "right",
  sizePt: number,
): number {
  const scale = fontScale(sizePt);
  const lineHeight = sizePt * 1.25;
  const maxCells = Math.max(1, Math.floor(width / scale.cellPt));
  const lines = wrapCellLines(text, maxCells);
  let curY = y;
  for (const line of lines) {
    if (line !== "") {
      const lineWidth = textCells(line) * scale.cellPt;
      const lineX = align === "right" ? x + Math.max(0, width - lineWidth) : x;
      drawGlyphRun(
        doc,
        line,
        style,
        lineX,
        curY + scale.baselinePt,
        scale,
        CURRENT_GLYPH_METRICS,
      );
    }
    curY += lineHeight;
  }
  return lines.length * lineHeight;
}

function measureRowHeight(
  cells: readonly string[],
  widths: readonly number[],
): number {
  const scale = fontScale(TABLE_SIZE);
  const lineHeight = TABLE_SIZE * 1.25;
  let maxHeight = lineHeight;
  for (let i = 0; i < widths.length; i++) {
    const text = cells[i] ?? "";
    if (text === "") continue;
    const maxCells = Math.max(1, Math.floor(widths[i]! / scale.cellPt));
    const h = wrapCellLines(text, maxCells).length * lineHeight;
    if (h > maxHeight) maxHeight = h;
  }
  return maxHeight;
}

function drawRow(
  doc: PDFKit.PDFDocument,
  cells: readonly string[],
  columns: readonly ReportTableColumn[],
  widths: readonly number[],
  y: number,
  style: number,
): void {
  doc.fillColor([TEXT_COLOR[0], TEXT_COLOR[1], TEXT_COLOR[2]]);
  let x = MARGIN_X;
  for (let i = 0; i < columns.length; i++) {
    const width = widths[i]!;
    const text = cells[i] ?? "";
    if (text !== "") {
      drawWrappedText(
        doc,
        text,
        style,
        x,
        y,
        width,
        columns[i]!.align ?? "left",
        TABLE_SIZE,
      );
    }
    x += width + COL_GAP;
  }
}

function drawRule(
  doc: PDFKit.PDFDocument,
  x1: number,
  x2: number,
  y: number,
  color: Rgb,
  lineWidth: number,
): void {
  doc
    .save()
    .strokeColor([color[0], color[1], color[2]])
    .lineWidth(lineWidth)
    .moveTo(x1, y)
    .lineTo(x2, y)
    .stroke()
    .restore();
}

/**
 * Renders a report table (`heading`, `columns`, `rows`) onto the script's paper size as a PDF.
 * Repeats the table header on continuation pages and numbers every page at the foot.
 */
export async function writeReportPdf(
  options: ReportPdfOptions,
): Promise<Uint8Array<ArrayBuffer>> {
  const paper = options.paper ?? "letter";
  const [widthPt, heightPt] = pageDimensions(paper);
  const usableWidth = widthPt - MARGIN_X * 2;
  const widths = columnWidths(options.columns, usableWidth);
  const created = new Date(options.createdAt ?? 0);

  const settings: PDFKit.PDFDocumentOptions = {
    size: [widthPt, heightPt],
    margin: 0,
    autoFirstPage: false,
    info: {
      Title: options.title,
      CreationDate: created,
      ModDate: created,
    },
  };
  Reflect.set(settings, "font", null);
  const doc = new PDFDocument(settings);

  const chunks: Uint8Array<ArrayBuffer>[] = [];
  const written = new Promise<Uint8Array<ArrayBuffer>>((resolve, reject) => {
    doc.on("data", (chunk: Uint8Array<ArrayBuffer>) => chunks.push(chunk));
    doc.on("end", async () => {
      const bytes = await new Blob(chunks).bytes();
      resolve(new Uint8Array(bytes));
    });
    doc.on("error", reject);
  });

  for (const key of FONT_FACE_KEYS) doc.registerFont(key, options.fonts[key]);

  const headerCells = options.columns.map((col) => col.header);
  const bottomLimit = heightPt - MARGIN_BOTTOM - 16;
  let pageNumber = 0;

  const drawFooter = (num: number): void => {
    doc
      .font("latin-400-normal")
      .fontSize(FOOTER_SIZE)
      .fillColor([MUTED_COLOR[0], MUTED_COLOR[1], MUTED_COLOR[2]])
      .text(String(num), MARGIN_X, heightPt - MARGIN_BOTTOM + 6, {
        width: usableWidth,
        align: "right",
        lineBreak: false,
      });
  };

  const startPage = (withTitle: boolean): number => {
    doc.addPage({ size: [widthPt, heightPt], margin: 0 });
    pageNumber += 1;
    drawFooter(pageNumber);
    let y = MARGIN_TOP;
    if (withTitle) {
      doc.fillColor([TEXT_COLOR[0], TEXT_COLOR[1], TEXT_COLOR[2]]);
      const headingHeight = drawWrappedText(
        doc,
        options.heading,
        STYLE.BOLD,
        MARGIN_X,
        y,
        usableWidth,
        "left",
        HEADING_SIZE,
      );
      y += headingHeight + 12;
    }
    const headerHeight = measureRowHeight(headerCells, widths);
    drawRow(doc, headerCells, options.columns, widths, y, STYLE.BOLD);
    y += headerHeight + HEADER_PAD_Y;
    drawRule(doc, MARGIN_X, widthPt - MARGIN_X, y, HEADER_RULE_COLOR, 0.8);
    return y + ROW_PAD_Y;
  };

  let y = startPage(true);

  for (const row of options.rows) {
    const rowHeight = measureRowHeight(row, widths);
    if (y + rowHeight > bottomLimit) {
      y = startPage(false);
    }
    drawRow(doc, row, options.columns, widths, y, 0);
    y += rowHeight + ROW_PAD_Y;
    drawRule(doc, MARGIN_X, widthPt - MARGIN_X, y - 2, RULE_COLOR, 0.4);
  }

  doc.end();
  return await written;
}
