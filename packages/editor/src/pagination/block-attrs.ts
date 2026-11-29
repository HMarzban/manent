// What each block shows of the pages, as the attributes of its node decoration.
import type {
  ElementSpec,
  Engine,
  LayoutBlock,
  Pagination,
} from "@manent/pagination";
import type { Dual } from "@manent/schema";
import { SLACK_LEFT } from "../page/profile-css.ts";

// A block's dual column, in a run only: a right column counts after a left one.
export function columnOf(
  blocks: readonly LayoutBlock[],
  i: number,
): Dual | null {
  const side = blocks[i]!.dual;
  if (side !== "right") return side;
  let at = i;
  while (blocks[at]?.dual === "right") at--;
  return blocks[at]?.dual === "left" ? "right" : null;
}

/** The first block of each column on pages intersecting `[from, to)`. */
export function firstsOnPagesIn(
  p: Pagination,
  from: number,
  to: number,
): Set<number> {
  const firsts = new Set<number>();
  const { pages } = p;
  if (from >= to || pages.length === 0) return firsts;
  let lo = 0;
  let hi = pages.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (pages[mid]!.block < from) lo = mid + 1;
    else hi = mid;
  }
  let k = Math.max(0, lo - 1);
  while (k > 0 && pages[k]!.blank === true) k--;
  for (; k < pages.length; k++) {
    const page = pages[k]!;
    if (page.blank === true) continue;
    if (page.block >= to) break;
    if (page.line === 0 && page.block >= from) firsts.add(page.block);
    if (
      page.right !== null &&
      page.right.line === 0 &&
      page.right.block >= from &&
      page.right.block < to
    )
      firsts.add(page.right.block);
    if (page.line > 0 || page.right !== null) continue;
    let split = page.block;
    while (p.blocks[split]?.dual === "left") split++;
    if (
      split > page.block &&
      p.blocks[split]?.dual === "right" &&
      split >= from &&
      split < to
    )
      firsts.add(split);
  }
  return firsts;
}

function overrideStyle(spec: ElementSpec): string {
  const first =
    spec.align !== "left" && spec.firstLineIndent > 0 ? "; --el-first: 0" : "";
  return `--el-indent: ${spec.indent}; --el-width: ${spec.width}; --el-before: ${spec.spaceBefore}; --el-slack-left: ${SLACK_LEFT[spec.align]}; text-align: ${spec.align}${first}`;
}

export interface BlockContext {
  readonly p: Pagination;
  readonly engine: Engine;
  readonly firsts: ReadonlySet<number>;
  /** The profile's own element specs: a block laid out by another has overrides. */
  readonly rows: ReadonlySet<ElementSpec>;
}

export function blockAttrs(
  context: BlockContext,
  i: number,
): Record<string, string> | null {
  const { p, engine } = context;
  const { furniture } = p.profile;
  const block = p.blocks[i]!;
  const { spec } = p.metrics[i]!;
  const column = columnOf(p.blocks, i);
  const classes = [
    ...(context.firsts.has(i) ? ["pg-first"] : []),
    ...(column === null ? [] : [column === "left" ? "dual-l" : "dual-r"]),
  ];
  const attrs: Record<string, string> = {};
  if (classes.length > 0) attrs["class"] = classes.join(" ");
  const scene = furniture.scenesNumbered ? engine.sceneNumber(p, i) : null;
  if (scene !== null) attrs["data-scene"] = scene;
  if (engine.contdSuffix(p, i)) attrs["data-contd"] = furniture.contdText;
  const speech = engine.speechNumber(p, i);
  if (speech !== null) attrs["data-speech"] = String(speech);
  if (spec.enclosure !== null) {
    attrs["data-open"] = spec.enclosure[0];
    attrs["data-close"] = spec.enclosure[1];
  }
  if (block.type === "break" && block.text === "")
    attrs["data-mark"] = furniture.breakMark;
  if (!context.rows.has(spec)) attrs["style"] = overrideStyle(spec);
  return Object.keys(attrs).length > 0 ? attrs : null;
}
