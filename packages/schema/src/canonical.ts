// The one spelling in which documents are compared, hashed and stored.
import { DEFAULT_BLOCK_ATTRS, GRAPHIC_ATTR_KEYS } from "./attrs.ts";
import type { BlockAttrs } from "./attrs.ts";
import type {
  BlockJSON,
  DocJSON,
  MarkJSON,
  SectionJSON,
  TextJSON,
} from "./json.ts";
import { MARK_NAMES, isMarkName } from "./marks.ts";
import { schema } from "./schema.ts";
import { isObject } from "./shape.ts";

const KNOWN_BLOCK_ATTR_KEYS = Object.keys(
  DEFAULT_BLOCK_ATTRS,
) as (keyof BlockAttrs)[];

/** Code-unit order, the same on every machine (no locale). */
function compareText(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/** The keys of `given` that `known` lacks, by name; an undefined one is absent. */
function unknownEntries(
  given: Record<string, unknown>,
  known: Record<string, unknown>,
): [string, unknown][] {
  return Object.entries(given)
    .filter(([key, value]) => !Object.hasOwn(known, key) && value !== undefined)
    .toSorted(([a], [b]) => compareText(a, b));
}

function canonicalMark(mark: MarkJSON): MarkJSON {
  const given = mark.attrs ?? {};
  const known: Record<string, unknown> = isMarkName(mark.type)
    ? { ...schema.marks[mark.type].create(given).attrs }
    : {};
  const attrs = Object.fromEntries([
    ...Object.entries(known),
    ...unknownEntries(given, known),
  ]);
  return Object.keys(attrs).length === 0
    ? { type: mark.type }
    : { type: mark.type, attrs };
}

function markRank(mark: MarkJSON): number {
  return isMarkName(mark.type)
    ? MARK_NAMES.indexOf(mark.type)
    : MARK_NAMES.length;
}

/** Known marks in declared order, then unknown ones by name; one name by its attributes. */
function compareMarks(a: MarkJSON, b: MarkJSON): number {
  return (
    markRank(a) - markRank(b) ||
    compareText(a.type, b.type) ||
    compareText(JSON.stringify(a.attrs ?? {}), JSON.stringify(b.attrs ?? {}))
  );
}

function canonicalText(text: TextJSON): TextJSON {
  const marks = (text.marks ?? []).map(canonicalMark).toSorted(compareMarks);
  return marks.length === 0
    ? { type: "text", text: text.text }
    : { type: "text", text: text.text, marks };
}

/** Runs without text dropped, and neighbours with equal marks joined. */
function canonicalRuns(runs: readonly TextJSON[]): TextJSON[] {
  if (runs.length === 0) return [];
  if (runs.length === 1) {
    const only = runs[0]!;
    if (only.text === "") return [];
    const marks = only.marks;
    if (marks === undefined || marks.length === 0)
      return [{ type: "text", text: only.text }];
    return [canonicalText(only)];
  }
  const joined: TextJSON[] = [];
  for (const run of runs) {
    if (run.text === "") continue;
    const text =
      run.marks === undefined || run.marks.length === 0
        ? { type: "text" as const, text: run.text }
        : canonicalText(run);
    const last = joined.at(-1);
    if (
      last !== undefined &&
      ((last.marks === undefined && text.marks === undefined) ||
        JSON.stringify(last.marks) === JSON.stringify(text.marks))
    )
      joined[joined.length - 1] = { ...last, text: last.text + text.text };
    else joined.push(text);
  }
  return joined;
}

const GRAPHIC_KEY_SET: ReadonlySet<string> = new Set(GRAPHIC_ATTR_KEYS);

/** Declared key order for `attrs.graphic`, followed by any unknown keys sorted by name. */
function canonicalGraphic(value: unknown): unknown {
  if (!isObject(value)) return value;
  const known: [string, unknown][] = [];
  for (const key of GRAPHIC_ATTR_KEYS)
    if (Object.hasOwn(value, key) && value[key] !== undefined)
      known.push([key, value[key]]);
  const unknown = Object.entries(value)
    .filter(([key, val]) => !GRAPHIC_KEY_SET.has(key) && val !== undefined)
    .toSorted(([a], [b]) => compareText(a, b));
  return Object.fromEntries([...known, ...unknown]);
}

/**
 * One block in canonical form: every known attribute in declared order with
 * its default filled, each holding null or an empty list left out, then every
 * unknown attribute by name, each holding null left out; runs without text
 * dropped and neighbours with equal marks joined.
 */
export function canonicalBlock(block: BlockJSON): BlockJSON {
  const given = block.attrs;
  const attrs: Record<string, unknown> = {};
  for (let i = 0; i < KNOWN_BLOCK_ATTR_KEYS.length; i++) {
    const key = KNOWN_BLOCK_ATTR_KEYS[i]!;
    const raw =
      given !== undefined && Object.hasOwn(given, key) ? given[key] : undefined;
    let value: unknown = raw !== undefined ? raw : DEFAULT_BLOCK_ATTRS[key];
    if (key === "graphic" && value !== null) value = canonicalGraphic(value);
    if (value !== null && !(Array.isArray(value) && value.length === 0))
      attrs[key] = value;
  }
  if (given !== undefined) {
    let unknown: [string, unknown][] | null = null;
    for (const key in given) {
      if (
        Object.hasOwn(given, key) &&
        !Object.hasOwn(DEFAULT_BLOCK_ATTRS, key)
      ) {
        const value = given[key];
        if (value !== undefined && value !== null) {
          if (unknown === null) unknown = [];
          unknown.push([key, value]);
        }
      }
    }
    if (unknown !== null) {
      for (const [key, value] of unknown.toSorted(([a], [b]) =>
        compareText(a, b),
      ))
        Object.defineProperty(attrs, key, {
          value,
          enumerable: true,
          writable: true,
          configurable: true,
        });
    }
  }
  const content = canonicalRuns(block.content ?? []);
  return content.length === 0
    ? { type: "block", attrs }
    : { type: "block", attrs, content };
}

function canonicalSection(section: SectionJSON): SectionJSON {
  const content = (section.content ?? []).map(canonicalBlock);
  return content.length === 0
    ? { type: "section" }
    : { type: "section", content };
}

/**
 * The canonical form: empty is absent, everything else present in a fixed
 * order, so equal documents give equal JSON.stringify output. Never validates
 * and never throws.
 */
export function canonicalDoc(json: DocJSON): DocJSON {
  const content = (json.content ?? []).map(canonicalSection);
  return content.length === 0 ? { type: "doc" } : { type: "doc", content };
}

function jsonValuesEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (
    a === null ||
    b === null ||
    typeof a !== "object" ||
    typeof b !== "object"
  ) {
    if (
      (typeof a === "string" && typeof b === "string") ||
      (typeof a === "boolean" && typeof b === "boolean") ||
      (typeof a === "number" &&
        typeof b === "number" &&
        Number.isFinite(a) &&
        Number.isFinite(b))
    )
      return false;
    return JSON.stringify(a) === JSON.stringify(b);
  }
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++)
      if (!jsonValuesEqual(a[i], b[i])) return false;
    return true;
  }
  if (Array.isArray(b)) return false;
  const recA = a as Record<string, unknown>;
  const recB = b as Record<string, unknown>;
  const keysA = Object.keys(recA);
  const keysB = Object.keys(recB);
  let ia = 0;
  let ib = 0;
  while (ia < keysA.length || ib < keysB.length) {
    while (ia < keysA.length && recA[keysA[ia]!] === undefined) ia++;
    while (ib < keysB.length && recB[keysB[ib]!] === undefined) ib++;
    if (ia === keysA.length || ib === keysB.length)
      return ia === keysA.length && ib === keysB.length;
    const ka = keysA[ia]!;
    const kb = keysB[ib]!;
    if (ka !== kb || !jsonValuesEqual(recA[ka], recB[kb])) return false;
    ia++;
    ib++;
  }
  return true;
}

/** Whether two canonical blocks have identical JSON representation, without serialising them. */
export function blocksEqual(a: BlockJSON, b: BlockJSON): boolean {
  if (a === b) return true;
  if (a.type !== b.type) return false;
  const contentA = a.content;
  const contentB = b.content;
  if (contentA !== contentB) {
    if (
      contentA === undefined ||
      contentB === undefined ||
      contentA.length !== contentB.length
    )
      return false;
    for (let i = 0; i < contentA.length; i++) {
      const ra = contentA[i]!;
      const rb = contentB[i]!;
      if (ra.text !== rb.text || ra.type !== rb.type) return false;
      if (ra.marks !== rb.marks) {
        const ma = ra.marks;
        const mb = rb.marks;
        if (ma === undefined || mb === undefined || ma.length !== mb.length)
          return false;
        for (let j = 0; j < ma.length; j++) {
          if (
            ma[j]!.type !== mb[j]!.type ||
            !jsonValuesEqual(ma[j]!.attrs, mb[j]!.attrs)
          )
            return false;
        }
      }
    }
  }
  return jsonValuesEqual(a.attrs, b.attrs);
}
