// Writes to the script body, addressed by block ID.
import { SECTION_TARGET_BLOCKS } from "@manent/schema";
import type {
  BlockAttrs,
  BlockJSON,
  DocJSON,
  MarkJSON,
  RawDoc,
} from "@manent/schema";
import * as Y from "yjs";
import { yDocOf } from "./doc.ts";
import type { CrdtDoc } from "./doc.ts";
import {
  FRAGMENT_NAME,
  blockElement,
  elementsNamed,
  isElement,
  markAttrs,
  materializeDoc,
  materializeRawDoc,
  runsOf,
  sectionElement,
  storedMark,
  textsOf,
} from "./mapping.ts";
import type { StoredElement } from "./mapping.ts";

/**
 * Offsets are UTF-16 code units: one past the end is clamped, one inside a
 * surrogate pair moves to the pair's start, and a range that would cut a pair
 * widens to the whole character. Every method returns false, and writes
 * nothing, when its block is gone.
 */
export interface BlockWriter {
  /**
   * After the block `after`, or at the very start when it is null. One block
   * stays in its anchor's section unless that section is full and the anchor
   * ends it; several blocks after the end of a section, or at the start, get
   * new sections of their own. No existing block changes section.
   */
  insertBlocks(after: string | null, blocks: readonly BlockJSON[]): boolean;
  /** Deleting the last block of a section deletes the section. */
  deleteBlock(id: string): boolean;
  /** Sets or removes only the keys given; a null value removes the attribute. */
  setBlockAttrs(id: string, attrs: Partial<BlockAttrs>): boolean;
  /** The text carries exactly `marks`, never the formatting around it; none means plain. */
  insertText(
    id: string,
    offset: number,
    text: string,
    marks?: readonly MarkJSON[],
  ): boolean;
  deleteText(id: string, offset: number, length: number): boolean;
  /** Adds one mark to existing text, leaving every other mark as it was. */
  addMark(id: string, offset: number, length: number, mark: MarkJSON): boolean;
}

/** A view of a document's script body. */
export interface ScriptBody {
  /** The canonical form of sections, blocks and text, with every stored attribute and mark, known or not. */
  materialize(): DocJSON;
  /** Everything stored, in the raw shape that validation reads. */
  materializeRaw(): RawDoc;
  /** Runs `fn` as one transaction, giving one update. A throw propagates, and what was written before it stays. */
  write(fn: (writer: BlockWriter) => void, origin?: unknown): void;
}

/**
 * Cached block-id lookup for a fragment. `null` marks an id that appears (or
 * appeared) on more than one block, so lookups for that id fall back to a full
 * document-order scan to guarantee returning the first match.
 */
interface BlockIndex {
  valid: boolean;
  readonly byId: Map<string, Y.XmlElement | null>;
  writerTr: Y.Transaction | null;
}

const blockIndexes = new WeakMap<Y.XmlFragment, BlockIndex>();

function registerBlock(index: BlockIndex, block: Y.XmlElement): void {
  const id = block.getAttribute("id");
  if (typeof id !== "string") return;
  if (index.byId.has(id)) index.byId.set(id, null);
  else index.byId.set(id, block);
}

function registerSections(
  index: BlockIndex,
  sections: readonly Y.XmlElement[],
): void {
  for (const section of sections)
    for (const block of elementsNamed(section, "block"))
      registerBlock(index, block);
}

function unregisterBlock(
  index: BlockIndex,
  id: string,
  block: Y.XmlElement,
): void {
  if (index.byId.get(id) === block) index.byId.delete(id);
}

function indexOf(fragment: Y.XmlFragment): BlockIndex {
  let index = blockIndexes.get(fragment);
  if (index !== undefined) return index;
  index = { valid: false, byId: new Map(), writerTr: null };
  blockIndexes.set(fragment, index);
  const yDoc = fragment.doc;
  if (yDoc !== null) {
    yDoc.on("beforeObserverCalls", (tr: Y.Transaction) => {
      if (!index.valid || tr === index.writerTr) return;
      for (const [type, keys] of tr.changed) {
        if ((type as unknown) === fragment || isElement(type, "section")) {
          index.valid = false;
          return;
        }
        if (isElement(type, "block") && keys.has("id")) {
          index.valid = false;
          return;
        }
      }
    });
  }
  return index;
}

function rebuildIndex(fragment: Y.XmlFragment, index: BlockIndex): void {
  index.byId.clear();
  for (const section of fragment.toArray()) {
    if (!isElement(section, "section")) continue;
    for (const block of elementsNamed(section, "block"))
      registerBlock(index, block);
  }
  index.valid = true;
}

/** Slow full-fragment scan returning the first block element with `id`. */
function findBlockSlow(
  fragment: Y.XmlFragment,
  id: string,
): Y.XmlElement | null {
  for (const section of fragment.toArray()) {
    if (!isElement(section, "section")) continue;
    for (const block of elementsNamed(section, "block"))
      if (block.getAttribute("id") === id) return block;
  }
  return null;
}

/** The first block element with this ID, in document order. */
export function findBlockElement(
  fragment: Y.XmlFragment,
  id: string,
): Y.XmlElement | null {
  const index = indexOf(fragment);
  if (!index.valid) rebuildIndex(fragment, index);
  const hit = index.byId.get(id);
  if (hit === undefined) return null;
  if (hit === null) return findBlockSlow(fragment, id);
  if (
    hit.parent !== null &&
    isElement(hit.parent, "section") &&
    hit.parent.parent === fragment &&
    hit.getAttribute("id") === id
  )
    return hit;
  index.valid = false;
  return findBlockSlow(fragment, id);
}

/** Sections of SECTION_TARGET_BLOCKS blocks each, the last holding the rest. */
function sectionsOf(blocks: readonly BlockJSON[]): Y.XmlElement[] {
  const sections: Y.XmlElement[] = [];
  for (let start = 0; start < blocks.length; start += SECTION_TARGET_BLOCKS)
    sections.push(
      sectionElement(blocks.slice(start, start + SECTION_TARGET_BLOCKS)),
    );
  return sections;
}

function insertAtStart(
  fragment: Y.XmlFragment,
  blocks: readonly BlockJSON[],
  index: BlockIndex,
): void {
  const first = elementsNamed(fragment, "section")[0];
  if (blocks.length === 1 && first !== undefined) {
    const created = blocks.map(blockElement);
    first.insert(0, created);
    if (index.valid) for (const block of created) registerBlock(index, block);
  } else {
    const created = sectionsOf(blocks);
    fragment.insert(0, created);
    if (index.valid) registerSections(index, created);
  }
}

function insertBlocks(
  fragment: Y.XmlFragment,
  after: string,
  blocks: readonly BlockJSON[],
  index: BlockIndex,
): boolean {
  const block = findBlockElement(fragment, after);
  if (block === null) return false;
  const section = block.parent;
  if (!isElement(section, "section")) return false;
  const sectionBlocks = elementsNamed(section, "block");
  const last = sectionBlocks.at(-1) === block;
  const opensSections =
    blocks.length > 1
      ? last
      : last && sectionBlocks.length >= SECTION_TARGET_BLOCKS;
  if (opensSections) {
    const sectionIndex = fragment.toArray().indexOf(section);
    const created = sectionsOf(blocks);
    fragment.insert(sectionIndex + 1, created);
    if (index.valid) registerSections(index, created);
  } else {
    const childIndex = section.toArray().indexOf(block);
    const created = blocks.map(blockElement);
    section.insert(childIndex + 1, created);
    if (index.valid) for (const added of created) registerBlock(index, added);
  }
  return true;
}

/** A text child of a block and where it starts in the block's text. */
interface Piece {
  text: Y.XmlText;
  start: number;
  value: string;
}

function piecesOf(block: Y.XmlElement): Piece[] {
  let start = 0;
  return textsOf(block).map((text) => {
    const value = runsOf(text)
      .map((run) => run.text)
      .join("");
    const piece = { text, start, value };
    start += value.length;
    return piece;
  });
}

function isInsidePair(text: string, offset: number): boolean {
  const high = text.charCodeAt(offset - 1);
  const low = text.charCodeAt(offset);
  return high >= 0xd800 && high <= 0xdbff && low >= 0xdc00 && low <= 0xdfff;
}

/** The range [from, to) clamped to the text and widened to whole characters. */
function rangeOf(
  pieces: readonly Piece[],
  offset: number,
  length: number,
): [number, number] {
  const text = pieces.map((piece) => piece.value).join("");
  const clamp = (at: number) => Math.min(Math.max(at, 0), text.length);
  const from = clamp(offset);
  const to = clamp(offset + length);
  return [
    isInsidePair(text, from) ? from - 1 : from,
    isInsidePair(text, to) ? to + 1 : to,
  ];
}

/** Calls `fn` with each piece's share of [from, to), in the piece's own offsets. */
function eachShare(
  pieces: readonly Piece[],
  [from, to]: [number, number],
  fn: (text: Y.XmlText, at: number, length: number) => void,
): void {
  for (const piece of pieces) {
    const start = Math.max(from, piece.start);
    const end = Math.min(to, piece.start + piece.value.length);
    if (end > start) fn(piece.text, start - piece.start, end - start);
  }
}

function insertText(
  block: Y.XmlElement,
  offset: number,
  text: string,
  marks: readonly MarkJSON[],
): void {
  const pieces = piecesOf(block);
  const [at] = rangeOf(pieces, offset, 0);
  const target = pieces.find((piece) => at <= piece.start + piece.value.length);
  if (target !== undefined) {
    target.text.insert(at - target.start, text, markAttrs(marks));
    return;
  }
  const created = new Y.XmlText();
  block.insert(block.length, [created]);
  created.insert(0, text, markAttrs(marks));
}

function setBlockAttrs(block: StoredElement, attrs: Partial<BlockAttrs>): void {
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null) block.removeAttribute(key);
    else if (value !== undefined) block.setAttribute(key, value);
  }
}

/** Deletes a block of the body; the last block of a section goes with its section, so that none is left empty. */
export function deleteBlockElement(
  fragment: Y.XmlFragment,
  block: Y.XmlElement,
): void {
  const section = block.parent;
  if (!isElement(section, "section"))
    throw new RangeError("a block of the body lies in a section");
  if (elementsNamed(section, "block").length === 1)
    fragment.delete(fragment.toArray().indexOf(section), 1);
  else section.delete(section.toArray().indexOf(block), 1);
}

function createBlockWriter(
  fragment: Y.XmlFragment,
  index: BlockIndex,
): BlockWriter {
  /** Runs `fn` on the block when it exists. */
  const onBlock = (id: string, fn: (block: Y.XmlElement) => void): boolean => {
    const block = findBlockElement(fragment, id);
    if (block === null) return false;
    fn(block);
    return true;
  };
  return {
    insertBlocks: (after, blocks) => {
      if (after !== null) return insertBlocks(fragment, after, blocks, index);
      insertAtStart(fragment, blocks, index);
      return true;
    },
    deleteBlock: (id) =>
      onBlock(id, (block) => {
        deleteBlockElement(fragment, block);
        if (index.valid) unregisterBlock(index, id, block);
      }),
    setBlockAttrs: (id, attrs) =>
      onBlock(id, (block) => {
        setBlockAttrs(block, attrs);
        if ("id" in attrs && attrs.id !== undefined) index.valid = false;
      }),
    insertText: (id, offset, text, marks = []) =>
      onBlock(id, (block) => insertText(block, offset, text, marks)),
    deleteText: (id, offset, length) =>
      onBlock(id, (block) => {
        const pieces = piecesOf(block);
        eachShare(pieces, rangeOf(pieces, offset, length), (text, at, n) =>
          text.delete(at, n),
        );
      }),
    addMark: (id, offset, length, mark) =>
      onBlock(id, (block) => {
        const [key, value] = storedMark(mark);
        const pieces = piecesOf(block);
        eachShare(pieces, rangeOf(pieces, offset, length), (text, at, n) =>
          text.format(at, n, { [key]: value }),
        );
      }),
  };
}

export function scriptBody(doc: CrdtDoc): ScriptBody {
  const ydoc = yDocOf(doc);
  const fragment = ydoc.getXmlFragment(FRAGMENT_NAME);
  return {
    materialize: () => materializeDoc(fragment),
    materializeRaw: () => materializeRawDoc(fragment),
    write: (fn, origin) => {
      const index = indexOf(fragment);
      const prevTr = index.writerTr;
      try {
        ydoc.transact((tr) => {
          index.writerTr = tr;
          fn(createBlockWriter(fragment, index));
        }, origin);
      } finally {
        index.writerTr = prevTr;
      }
    },
  };
}
