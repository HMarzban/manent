// What differs inside one block both sides hold: its attributes key by key, its text by character and mark.
import { ChangeSet, simplifyChanges } from "prosemirror-changeset";
import type { Change } from "prosemirror-changeset";
import type { Node } from "prosemirror-model";
import { StepMap } from "prosemirror-transform";
import {
  DEFAULT_BLOCK_ATTRS,
  MARK_NAMES,
  canonicalBlock,
  fillBlockAttrs,
  parseDoc,
} from "@manent/schema";
import type { BlockJSON } from "@manent/schema";
import type { CompareMode } from "./compare-mode.ts";
import { createTokenEncoder } from "./token-encoder.ts";

/** Offsets and lengths are UTF-16 units of the block's text. */
export interface InlineChange {
  /** formatted: the same text with other marks. */
  readonly kind: "inserted" | "deleted" | "formatted";
  /** In the newer block's text; for deleted, where the deleted text sat. */
  readonly offset: number;
  /** inserted, formatted: units of newer text; deleted: 0. */
  readonly length: number;
  /** inserted or formatted: the newer text; deleted: the older text. */
  readonly text: string;
  /** formatted: the names of the older text's marks, in the order of MARK_NAMES; otherwise []. */
  readonly marks: readonly string[];
}

/** Where a block's text starts in a document holding only it: after the section's and the block's opening. */
const TEXT_START = 2;

const KNOWN_ATTRS: readonly string[] = Object.keys(DEFAULT_BLOCK_ATTRS);

/** The attributes that differ: known ones in declared order, defaults filled; unknown ones by name, absent differing from any value. */
function changedAttrs(
  older: BlockJSON,
  newer: BlockJSON,
  mode: CompareMode,
): string[] {
  if (mode === "text_and_elements")
    return fillBlockAttrs(older.attrs).type === fillBlockAttrs(newer.attrs).type
      ? []
      : ["type"];
  const was: Record<string, unknown> = fillBlockAttrs(older.attrs);
  const now: Record<string, unknown> = fillBlockAttrs(newer.attrs);
  const unknown = [
    ...new Set([
      ...Object.keys(older.attrs ?? {}),
      ...Object.keys(newer.attrs ?? {}),
    ]),
  ]
    .filter((key) => !Object.hasOwn(DEFAULT_BLOCK_ATTRS, key))
    .toSorted();
  return [
    ...KNOWN_ATTRS.filter(
      (key) => JSON.stringify(was[key]) !== JSON.stringify(now[key]),
    ),
    ...unknown.filter(
      (key) =>
        JSON.stringify(older.attrs?.[key]) !==
        JSON.stringify(newer.attrs?.[key]),
    ),
  ];
}

/** The text of every run, joined. */
export function textOf(block: BlockJSON): string {
  return (block.content ?? []).map((run) => run.text).join("");
}

function docOf(block: BlockJSON): Node {
  return parseDoc({
    type: "doc",
    content: [{ type: "section", content: [block] }],
  });
}

const COMBINING_MARK = /^\p{M}/u;

function isHighSurrogate(text: string, at: number): boolean {
  const unit = text.charCodeAt(at);
  return unit >= 0xd800 && unit <= 0xdbff;
}

function isLowSurrogate(text: string, at: number): boolean {
  const unit = text.charCodeAt(at);
  return unit >= 0xdc00 && unit <= 0xdfff;
}

function isCombiningAt(text: string, at: number): boolean {
  if (at < 0 || at >= text.length) return false;
  return COMBINING_MARK.test(text.slice(at, at + 2));
}

function stepBack(text: string, at: number): number {
  if (at <= 0) return 0;
  return at >= 2 &&
    isLowSurrogate(text, at - 1) &&
    isHighSurrogate(text, at - 2)
    ? at - 2
    : at - 1;
}

function stepForward(text: string, at: number): number {
  if (at >= text.length) return text.length;
  return at + 1 < text.length &&
    isHighSurrogate(text, at) &&
    isLowSurrogate(text, at + 1)
    ? at + 2
    : at + 1;
}

interface PairedSpan {
  a0: number;
  a1: number;
  b0: number;
  b1: number;
}

/** Clamps and widens both sides symmetrically so no surrogate pair or combining mark is cut. */
function pairedSpan(
  olderText: string,
  newerText: string,
  change: Change,
): PairedSpan {
  let a0 = Math.min(Math.max(change.fromA - TEXT_START, 0), olderText.length);
  let a1 = Math.min(Math.max(change.toA - TEXT_START, a0), olderText.length);
  let b0 = Math.min(Math.max(change.fromB - TEXT_START, 0), newerText.length);
  let b1 = Math.min(Math.max(change.toB - TEXT_START, b0), newerText.length);
  if (a0 > 0 && isHighSurrogate(olderText, a0 - 1)) a0--;
  if (b0 > 0 && isHighSurrogate(newerText, b0 - 1)) b0--;
  if (a1 < olderText.length && isHighSurrogate(olderText, a1 - 1)) a1++;
  if (b1 < newerText.length && isHighSurrogate(newerText, b1 - 1)) b1++;
  while (
    (a0 > 0 && isCombiningAt(olderText, a0)) ||
    (b0 > 0 && isCombiningAt(newerText, b0))
  ) {
    const prevA = stepBack(olderText, a0);
    const prevB = stepBack(newerText, b0);
    if (
      a0 > 0 &&
      b0 > 0 &&
      olderText.slice(prevA, a0) === newerText.slice(prevB, b0)
    ) {
      a0 = prevA;
      b0 = prevB;
    } else if (a0 > 0 && isCombiningAt(olderText, a0)) {
      a0 = prevA;
    } else if (b0 > 0 && isCombiningAt(newerText, b0)) {
      b0 = prevB;
    } else {
      break;
    }
  }
  while (
    (a1 < olderText.length && isCombiningAt(olderText, a1)) ||
    (b1 < newerText.length && isCombiningAt(newerText, b1))
  ) {
    const nextA = stepForward(olderText, a1);
    const nextB = stepForward(newerText, b1);
    if (
      a1 < olderText.length &&
      b1 < newerText.length &&
      olderText.slice(a1, nextA) === newerText.slice(b1, nextB)
    ) {
      a1 = nextA;
      b1 = nextB;
    } else if (a1 < olderText.length && isCombiningAt(olderText, a1)) {
      a1 = nextA;
    } else if (b1 < newerText.length && isCombiningAt(newerText, b1)) {
      b1 = nextB;
    } else {
      break;
    }
  }
  return { a0, a1, b0, b1 };
}

function mergeSpans(spans: readonly PairedSpan[]): PairedSpan[] {
  const merged: PairedSpan[] = [];
  for (const span of spans) {
    const prev = merged.at(-1);
    if (prev !== undefined && (span.a0 < prev.a1 || span.b0 < prev.b1)) {
      prev.a1 = Math.max(prev.a1, span.a1);
      prev.b1 = Math.max(prev.b1, span.b1);
    } else {
      merged.push({ ...span });
    }
  }
  return merged;
}

/** The names of the marks on text [from, to) of a one-block document. */
function marksIn(blockDoc: Node, from: number, to: number): string[] {
  const names = new Set<string>();
  blockDoc.nodesBetween(from + TEXT_START, to + TEXT_START, (node) => {
    for (const mark of node.marks) names.add(mark.type.name);
  });
  return MARK_NAMES.filter((name) => names.has(name));
}

interface Sides {
  olderDoc: Node;
  olderText: string;
  newerText: string;
}

function inlineOf(sides: Sides, span: PairedSpan): InlineChange[] {
  const { a0, a1, b0, b1 } = span;
  const deleted = sides.olderText.slice(a0, a1);
  const inserted = sides.newerText.slice(b0, b1);
  if (deleted === inserted) {
    if (deleted === "") return [];
    const marks = marksIn(sides.olderDoc, a0, a1);
    return [
      { kind: "formatted", offset: b0, length: b1 - b0, text: inserted, marks },
    ];
  }
  const found: InlineChange[] = [];
  if (deleted !== "")
    found.push({
      kind: "deleted",
      offset: b0,
      length: 0,
      text: deleted,
      marks: [],
    });
  if (inserted !== "")
    found.push({
      kind: "inserted",
      offset: b0,
      length: b1 - b0,
      text: inserted,
      marks: [],
    });
  return found;
}

function changedText(
  older: BlockJSON,
  newer: BlockJSON,
  mode: CompareMode,
): InlineChange[] {
  const same =
    mode === "full"
      ? JSON.stringify(older.content) === JSON.stringify(newer.content)
      : textOf(older) === textOf(newer);
  if (same) return [];
  const olderDoc = docOf(older);
  const newerDoc = docOf(newer);
  const changes = ChangeSet.create(
    olderDoc,
    undefined,
    createTokenEncoder({ mode }),
  ).addSteps(
    newerDoc,
    [new StepMap([0, olderDoc.content.size, newerDoc.content.size])],
    [0],
  ).changes;
  const sides = {
    olderDoc,
    olderText: textOf(older),
    newerText: textOf(newer),
  };
  const spans = mergeSpans(
    simplifyChanges(changes, newerDoc).map((change) =>
      pairedSpan(sides.olderText, sides.newerText, change),
    ),
  );
  return spans.flatMap((span) =>
    inlineOf(sides, span).map((found) => Object.freeze(found)),
  );
}

/**
 * How `newer` differs from `older`, both read in canonical form: the
 * attributes that differ and the changes to the text, by offset. Null when
 * the two are equal in this mode. In full mode a mark this build does not
 * know is not seen.
 */
export function compareBlock(
  older: BlockJSON,
  newer: BlockJSON,
  mode: CompareMode,
): { attrs: readonly string[]; inline: readonly InlineChange[] } | null {
  const [was, now] = [canonicalBlock(older), canonicalBlock(newer)];
  const attrs = changedAttrs(was, now, mode);
  const inline = changedText(was, now, mode);
  if (attrs.length === 0 && inline.length === 0) return null;
  return Object.freeze({
    attrs: Object.freeze(attrs),
    inline: Object.freeze(inline),
  });
}
