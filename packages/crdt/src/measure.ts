// How large a document has grown against what it holds: the numbers a rebuild is judged by.
import * as Y from "yjs";
import { yDocOf } from "./doc.ts";
import type { CrdtDoc } from "./doc.ts";
import { FRAGMENT_NAME, isElement, liveItemsOf } from "./mapping.ts";
import { readStateVector } from "./vectors.ts";

export interface DocMeasure {
  liveBytes: number;
  plainBytes: number;
  clientIds: number;
  largestSection: number;
}

/** Exact UTF-8 byte length of a JS string without allocating a Uint8Array (matches TextEncoder). */
function utf8ByteLength(text: string): number {
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        bytes += 4;
        i += 1;
      } else bytes += 3;
    } else bytes += 3;
  }
  return bytes;
}

interface SectionMeasure {
  blocks: number;
  plainBytes: number;
}

function measureSection(ydoc: Y.Doc, section: Y.XmlElement): SectionMeasure {
  let blocks = 0;
  let plainBytes = 0;
  for (const block of section.toArray()) {
    if (!isElement(block, "block")) continue;
    blocks += 1;
    for (const child of block.toArray()) {
      if (!(child instanceof Y.XmlText)) continue;
      for (const item of liveItemsOf(ydoc.store, child)) {
        if (item.content instanceof Y.ContentString)
          plainBytes += utf8ByteLength(item.content.str);
      }
    }
  }
  return { blocks, plainBytes };
}

const checkpointSections = new WeakMap<Y.XmlElement, SectionMeasure>();

// One observer until the first change. A long tail of edits need only invalidate a section once.
function checkpointSection(ydoc: Y.Doc, section: Y.XmlElement): SectionMeasure {
  const cached = checkpointSections.get(section);
  if (cached !== undefined) return cached;
  const measured = measureSection(ydoc, section);
  const invalidate = () => {
    checkpointSections.delete(section);
    section.unobserveDeep(invalidate);
  };
  section.observeDeep(invalidate);
  checkpointSections.set(section, measured);
  return measured;
}

function measure(
  doc: CrdtDoc,
  liveBytes: number,
  readSection: typeof measureSection,
): DocMeasure {
  const ydoc = yDocOf(doc);
  const fragment = ydoc.getXmlFragment(FRAGMENT_NAME);
  let plainBytes = 0;
  let largestSection = 0;
  for (const section of fragment.toArray()) {
    if (!isElement(section, "section")) continue;
    const measured = readSection(ydoc, section);
    plainBytes += measured.plainBytes;
    largestSection = Math.max(largestSection, measured.blocks);
  }
  return {
    liveBytes,
    plainBytes,
    clientIds: readStateVector(doc.encodeStateVector()).size,
    largestSection,
  };
}

/**
 * liveBytes: the encoded state's length. plainBytes: UTF-8 bytes of every block's text. clientIds: entries of the state vector.
 * largestSection: the most blocks in one section of the script body.
 */
export function measureDoc(doc: CrdtDoc, liveBytes?: number): DocMeasure {
  return measure(
    doc,
    liveBytes ?? doc.encodeState().byteLength,
    measureSection,
  );
}

/** Read after replay has finished, when all section observers have run. */
export function measureCheckpoint(doc: CrdtDoc, liveBytes: number): DocMeasure {
  return measure(doc, liveBytes, checkpointSection);
}
