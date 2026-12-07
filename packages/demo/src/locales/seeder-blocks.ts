// Block JSON conversion, quote anchoring and substring rewriting for declarative locale bundles.
import { scriptBody } from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import { blockText, textAnchorAt } from "@manent/schema";
import type {
  BlockJSON,
  FlatBlock,
  MarkJSON,
  TextAnchor,
  TextJSON,
} from "@manent/schema";
import type { LocaleBlockSpec, LocaleInlineMark } from "./types.ts";

interface MarkSpan {
  readonly from: number;
  readonly to: number;
  readonly json: MarkJSON;
}

const DEFAULT_LOWER_THIRD_LINES = 4;
const DEFAULT_GRAPHIC_LINES = 6;

function resolveMarkSpan(text: string, mark: LocaleInlineMark): MarkSpan {
  if (mark.type === "footnote") {
    if (mark.phrase.length === 0)
      throw new RangeError(`footnote ${mark.id} requires a non-empty phrase`);
    const from = text.indexOf(mark.phrase);
    if (from < 0)
      throw new RangeError(
        `footnote ${mark.id} phrase not found in block text: ${mark.phrase}`,
      );
    return {
      from,
      to: from + mark.phrase.length,
      json: { type: "footnote", attrs: { id: mark.id, text: mark.note } },
    };
  }
  if (mark.phrase === undefined) {
    return { from: 0, to: text.length, json: { type: mark.type } };
  }
  if (mark.phrase.length === 0)
    throw new RangeError(
      `inline ${mark.type} mark requires a non-empty phrase`,
    );
  const from = text.indexOf(mark.phrase);
  if (from < 0)
    throw new RangeError(
      `inline ${mark.type} phrase not found in block text: ${mark.phrase}`,
    );
  return { from, to: from + mark.phrase.length, json: { type: mark.type } };
}

function buildTextRuns(
  text: string,
  marks: readonly LocaleInlineMark[],
): TextJSON[] {
  if (text.length === 0) return [];
  if (marks.length === 0) return [{ type: "text", text }];
  const spans = marks.map((mark) => resolveMarkSpan(text, mark));
  const cuts = new Set<number>([0, text.length]);
  for (const span of spans) cuts.add(span.from).add(span.to);
  const sorted = [...cuts].toSorted((a, b) => a - b);
  return sorted.slice(1).flatMap((to, index) => {
    const from = sorted[index]!;
    const slice = text.slice(from, to);
    if (slice.length === 0) return [];
    const active = spans
      .filter((span) => span.from <= from && span.to >= to)
      .map((span) => span.json);
    return [
      active.length === 0
        ? { type: "text", text: slice }
        : { type: "text", text: slice, marks: active },
    ];
  });
}

/** Converts a declarative `LocaleBlockSpec` into canonical `@manent/schema` `BlockJSON` with id `id`. */
export function localeBlockToJSON(
  spec: LocaleBlockSpec,
  id: string,
): BlockJSON {
  const graphic =
    spec.graphic === undefined
      ? undefined
      : {
          kind: spec.graphic.kind,
          assetId: null,
          heightLines:
            spec.graphic.heightLines ??
            (spec.graphic.kind === "lower_third"
              ? DEFAULT_LOWER_THIRD_LINES
              : DEFAULT_GRAPHIC_LINES),
          label: spec.graphic.label,
          alt: spec.graphic.alt ?? "",
          aspectWidth: null,
          aspectHeight: null,
        };
  const attrs: Record<string, unknown> = {
    id,
    type: spec.element,
    ...(spec.kind === undefined ? {} : { kind: spec.kind }),
    ...(spec.synopsis === undefined ? {} : { synopsis: spec.synopsis }),
    ...(spec.targetWords === undefined
      ? {}
      : { targetWords: spec.targetWords }),
    ...(spec.firstLine === undefined ? {} : { firstLine: spec.firstLine }),
    ...(spec.noTiming === undefined ? {} : { noTiming: spec.noTiming }),
    ...(graphic === undefined ? {} : { graphic }),
  };
  const content = buildTextRuns(spec.text, spec.marks ?? []);
  return content.length === 0
    ? { type: "block", attrs }
    : { type: "block", attrs, content };
}

export interface QuoteMatch {
  readonly blockId: string;
  readonly anchor: TextAnchor;
  readonly sceneHeadingId: string | null;
}

/** Finds the first block containing `quote` and builds its `TextAnchor` and enclosing scene heading id. */
export function anchorForQuote(
  blocks: readonly FlatBlock[],
  quote: string,
  where: string,
): QuoteMatch {
  for (const [index, block] of blocks.entries()) {
    const id = block.attrs.id;
    if (id === null) continue;
    const text = blockText(block);
    const start = text.indexOf(quote);
    if (start < 0) continue;
    let sceneHeadingId: string | null = null;
    for (let i = index; i >= 0; i -= 1) {
      if (blocks[i]?.attrs.type === "scene_heading") {
        sceneHeadingId = blocks[i]?.attrs.id ?? null;
        break;
      }
    }
    return {
      blockId: id,
      anchor: textAnchorAt({ id, text }, start, start + quote.length),
      sceneHeadingId,
    };
  }
  throw new RangeError(`quote not found in ${where}: ${quote}`);
}

/** Replaces the exact substring `find` with `replace` inside the first matching block of `doc`. */
export function replaceSubstringInDoc(
  doc: CrdtDoc,
  blocks: readonly FlatBlock[],
  find: string,
  replace: string,
  where: string,
): { blockId: string; from: number; length: number } {
  for (const block of blocks) {
    const id = block.attrs.id;
    if (id === null) continue;
    const text = blockText(block);
    const from = text.indexOf(find);
    if (from < 0) continue;
    scriptBody(doc).write((writer) => {
      writer.deleteText(id, from, find.length);
      writer.insertText(id, from, replace);
    });
    return { blockId: id, from, length: find.length };
  }
  throw new RangeError(`revision target not found in ${where}: ${find}`);
}
