// Real EditorDemoPort implementation strictly inside src/editor-host/: untracked CrdtDoc writes + selection-only ProseMirror dispatches.
import { readBlocks, scriptBody } from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import { completeKey, paginationKey } from "@manent/editor";
import type { EditorView, ScriptEditor } from "@manent/editor";
import { markEnd, markStart } from "@manent/perf";
import { attrsForNewBlock, randomBlockId } from "@manent/schema";
import { afterNextPaint } from "../next-paint.ts";
import type {
  DemoBlockMatch,
  DemoEditFence,
  DemoPoint,
  EditorDemoPort,
} from "./demo-port.ts";
import {
  clearEditFence,
  createBlockScanMatcher,
  createEditFence,
  matchesBasicBlock,
  planFenceRevert,
  recordFenceInsert,
  recordFenceWrite,
  textOfBlock,
} from "./editor-demo-fence.ts";
import type { BlockMatchCandidate } from "./editor-demo-fence.ts";
import { noteTypingActivity } from "./typing-activity.ts";

const PAGE_REGION = "[data-region='page']";
const NO_SCROLL_TOP = Object.freeze({ blockId: "", offsetPx: 0 });
const VISIBLE_SCAN_WINDOW = 40;

type PmNode = EditorView["state"]["doc"];
type BlockHit = { readonly blockId: string; readonly pos: number };
type NodeHit = { readonly node: PmNode; readonly pos: number };
type SelCtor = {
  fromJSON?: (doc: PmNode, json: object) => EditorView["state"]["selection"];
};

const clamp = (n: number, max: number): number => Math.max(0, Math.min(n, max));

function isRectInScroller(r: DOMRect | null, s: DOMRect | null): boolean {
  if (!s) return true;
  return r !== null && r.height > 0 && r.bottom > s.top && r.top < s.bottom;
}

function readNodeMeta(node: PmNode): BlockMatchCandidate | null {
  if (node.type.name !== "block") return null;
  const id = node.attrs.id;
  if (typeof id !== "string" || id === "") return null;
  return { id, type: String(node.attrs.type ?? ""), text: node.textContent };
}

function waitOneFrame(): Promise<void> {
  if (typeof requestAnimationFrame !== "function") return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, 32);
    requestAnimationFrame(() => {
      clearTimeout(timer);
      resolve();
    });
  });
}

export function createEditorDemoPort(options: {
  readonly docId: string;
  readonly doc: CrdtDoc;
  readonly editor: ScriptEditor;
}): EditorDemoPort {
  const { docId, doc, editor } = options;
  const { view } = editor;

  const domRectOf = (pos: number): DOMRect | null => {
    const dom = view.nodeDOM(pos);
    return dom instanceof Element ? dom.getBoundingClientRect() : null;
  };

  const scanBlocks = (
    pred: (node: PmNode, pos: number, index: number) => boolean,
  ): NodeHit | null => {
    let idx = 0;
    let found: NodeHit | null = null;
    view.state.doc.descendants((node, pos) => {
      if (found !== null) return false;
      if (node.type.name !== "block") return true;
      if (pred(node, pos, idx)) found = { node, pos };
      idx += 1;
      return false;
    });
    return found;
  };

  const pointAtOffset = (pos: number, offset: number): DemoPoint | null => {
    if (view.isDestroyed) return null;
    try {
      const c = view.coordsAtPos(pos + 1 + offset);
      const ok = Number.isFinite(c.left) && Number.isFinite(c.top);
      if (ok && (c.left !== 0 || c.top !== 0 || c.bottom !== 0)) {
        return { x: c.left, y: (c.top + c.bottom) / 2 };
      }
    } catch {
      // Non-layout DOM environments fall back to the block element box.
    }
    const r = domRectOf(pos);
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
  };

  const caretOffset = (blockId: string, fallback: number): number => {
    if (view.isDestroyed) return fallback;
    const { $head, empty } = view.state.selection;
    const { parent } = $head;
    const same =
      empty && parent.type.name === "block" && parent.attrs.id === blockId;
    return same ? clamp($head.parentOffset, fallback) : fallback;
  };

  const setSelection = (
    blockId: string,
    aOff: number,
    hOff: number,
    knownHit?: NodeHit,
  ): void => {
    if (view.isDestroyed) return;
    const hit = knownHit ?? scanBlocks((n) => n.attrs.id === blockId);
    if (!hit) return;
    const max = hit.node.textContent.length;
    const anchor = hit.pos + 1 + clamp(aOff, max);
    const head = hit.pos + 1 + clamp(hOff, max);
    const ctor = view.state.selection.constructor as SelCtor;
    const fromJSON =
      (Object.getPrototypeOf(ctor) as SelCtor | null)?.fromJSON ??
      ctor.fromJSON;
    if (typeof fromJSON === "function") {
      const sel = fromJSON(view.state.doc, { type: "text", anchor, head });
      const tr = view.state.tr.setSelection(sel).scrollIntoView();
      view.dispatch(tr.setMeta("addToHistory", false));
      return;
    }
    const a = { blockId, offset: aOff };
    editor.restore({
      anchor: a,
      head: { blockId, offset: hOff },
      top: NO_SCROLL_TOP,
    });
  };

  const selectInBlock = (
    blockId: string,
    pick: (text: string) => readonly [number, number, number] | null,
  ): DemoPoint | null => {
    if (view.isDestroyed) return null;
    const hit = scanBlocks((n) => n.attrs.id === blockId);
    const range = hit ? pick(hit.node.textContent) : null;
    if (!hit || !range) return null;
    setSelection(blockId, range[0], range[1], hit);
    return pointAtOffset(hit.pos, range[2]);
  };

  const resultForHit = (hit: BlockHit | null) => {
    if (!hit) return null;
    const r = domRectOf(hit.pos);
    return {
      blockId: hit.blockId,
      rect: r
        ? { x: r.left, y: r.top, width: r.width, height: r.height }
        : { x: 0, y: 0, width: 0, height: 0 },
    };
  };

  const splice = (
    blockId: string,
    fence: DemoEditFence,
    compute: (cur: string) => readonly [number, number, string] | null,
  ): boolean => {
    const cur = textOfBlock(readBlocks(doc, new Set([blockId])).get(blockId));
    const op = cur === null ? null : compute(cur);
    if (cur === null || op === null) return false;
    const [start, del, ins] = op;
    noteTypingActivity();
    const token = markStart();
    if (token !== -1) afterNextPaint(() => markEnd("editor.keystroke", token));
    let wrote = false;
    scriptBody(doc).write((w) => {
      wrote = del > 0 ? w.deleteText(blockId, start, del) : true;
      if (wrote && ins !== "") wrote = w.insertText(blockId, start, ins);
    });
    if (!wrote) return false;
    const next = cur.slice(0, start) + ins + cur.slice(start + del);
    recordFenceWrite(fence, blockId, cur, next);
    setSelection(blockId, start + ins.length, start + ins.length);
    return true;
  };

  const probeVisible = (
    match: DemoBlockMatch,
    scroller: DOMRect | null,
  ): BlockHit | null => {
    const ok = (m: BlockMatchCandidate | null): m is BlockMatchCandidate =>
      m !== null &&
      matchesBasicBlock(m, match) &&
      (m.text.trim() !== "" || match.includes !== "");
    if (scroller) {
      try {
        const p = view.posAtCoords({
          left: scroller.left + scroller.width / 2,
          top: scroller.top + Math.min(scroller.height * 0.35, 220),
        });
        const $p = p ? view.state.doc.resolve(p.pos) : null;
        const m = $p && $p.depth >= 2 ? readNodeMeta($p.parent) : null;
        if (ok(m) && $p) return { blockId: m.id, pos: $p.before(2) };
      } catch {
        // Non-layout DOM environments continue to caret-window fallback.
      }
    }
    const { $head } = view.state.selection;
    let hit: BlockHit | null = null;
    let checked = 0;
    const from = $head.depth >= 2 ? $head.before(2) : 0;
    view.state.doc.nodesBetween(
      from,
      view.state.doc.content.size,
      (node, pos) => {
        if (hit || checked >= VISIBLE_SCAN_WINDOW) return false;
        if (node.type.name !== "block") return true;
        checked += 1;
        const m = readNodeMeta(node);
        if (ok(m) && isRectInScroller(domRectOf(pos), scroller)) {
          hit = { blockId: m.id, pos };
        }
        return false;
      },
    );
    return hit;
  };

  const insertText: EditorDemoPort["insertText"] = (id, text, fence) =>
    splice(id, fence, (c) => [caretOffset(id, c.length), 0, text]);

  return {
    docId,
    findBlock(match) {
      if (view.isDestroyed) return null;
      const unscoped =
        match.sceneNumber === undefined && match.afterCharacter === undefined;
      if (unscoped && match.visible !== true) {
        const { $head } = view.state.selection;
        const meta = $head.depth >= 2 ? readNodeMeta($head.parent) : null;
        if (meta && matchesBasicBlock(meta, match)) {
          return resultForHit({ blockId: meta.id, pos: $head.before(2) });
        }
      }
      const raw = view.dom
        .closest<HTMLElement>(PAGE_REGION)
        ?.getBoundingClientRect();
      const scroller = raw && raw.height > 0 ? raw : null;
      if (unscoped && match.visible === true) {
        const probed = probeVisible(match, scroller);
        if (probed) return resultForHit(probed);
      }
      const accepts = createBlockScanMatcher(match);
      let best: BlockHit | null = null;
      let fallback: BlockHit | null = null;
      view.state.doc.descendants((node, pos) => {
        if (best) return false;
        if (node.type.name !== "block") return true;
        const { num: rawNum, type: rawType } = node.attrs;
        const num = typeof rawNum === "string" && rawNum ? rawNum : null;
        const ok = accepts(String(rawType ?? ""), node.textContent, num);
        const meta = ok ? readNodeMeta(node) : null;
        if (!meta) return false;
        const hit: BlockHit = { blockId: meta.id, pos };
        const nonEmpty = meta.text.trim() !== "";
        if (match.visible !== true) {
          best = hit;
        } else if (
          scroller &&
          isRectInScroller(domRectOf(pos), scroller) &&
          (nonEmpty || !fallback)
        ) {
          best = hit;
        } else if (!fallback && (nonEmpty || match.includes !== "")) {
          fallback = hit;
          if (!scroller) best = hit;
        }
        return false;
      });
      return resultForHit(best ?? fallback);
    },
    placeCaret: (blockId, edge, matchText) =>
      selectInBlock(blockId, (text) => {
        let off = edge === "start" ? 0 : text.length;
        if (edge === "afterMatch" && matchText !== undefined) {
          const idx = text.indexOf(matchText);
          off = idx === -1 ? text.length : idx + matchText.length;
        }
        return [off, off, off];
      }),
    selectText: (blockId, sub) =>
      sub
        ? selectInBlock(blockId, (t) => {
            const i = t.indexOf(sub);
            const mid = i + Math.floor(sub.length / 2);
            return i === -1 ? null : [i, i + sub.length, mid];
          })
        : null,
    insertBlockAfter(afterBlockId, element, fence) {
      const newId = randomBlockId();
      const attrs = { ...attrsForNewBlock(element, newId) };
      let inserted = false;
      scriptBody(doc).write((w) => {
        inserted = w.insertBlocks(afterBlockId, [{ type: "block", attrs }]);
      });
      if (!inserted) return null;
      recordFenceInsert(fence, newId);
      setSelection(newId, 0, 0);
      return newId;
    },
    insertText,
    deleteBack: (blockId, chars, fence) =>
      chars > 0 &&
      splice(blockId, fence, (cur) => {
        const off = caretOffset(blockId, cur.length);
        const n = Math.min(chars, off);
        return n > 0 ? [off - n, n, ""] : null;
      }),
    replaceRange: (blockId, from, to, fence) =>
      splice(blockId, fence, (cur) => {
        const idx = cur.indexOf(from);
        return idx === -1 ? null : [idx, from.length, to];
      }),
    acceptAutocomplete(blockId, remainingText, fence) {
      if (remainingText && !insertText(blockId, remainingText, fence)) {
        return false;
      }
      if (!view.isDestroyed) {
        const tr = view.state.tr.setMeta(completeKey, { kind: "close" });
        view.dispatch(tr.setMeta("addToHistory", false));
      }
      return true;
    },
    async scrollToPage(pageNumber) {
      if (view.isDestroyed) return false;
      const pag = paginationKey.getState(view.state);
      const pages = pag?.pagination.pages;
      const page = pages?.length
        ? pages[clamp(Math.round(pageNumber) - 1, pages.length - 1)]
        : undefined;
      if (!pag || !page) return false;
      const id =
        pag.index.blocks[page.block]?.id ||
        scanBlocks((_n, _p, i) => i === page.block)?.node.attrs.id;
      if (typeof id !== "string" || !id) return false;
      const pos = { blockId: id, offset: 0 };
      editor.restore({
        anchor: pos,
        head: pos,
        top: { blockId: id, offsetPx: -24 },
      });
      await waitOneFrame();
      return true;
    },
    beginEditFence: () => createEditFence(docId),
    revertEditFence(fence) {
      if (fence.docId !== docId || fence.blocks.size === 0) return;
      const live = readBlocks(doc, new Set(fence.blocks.keys()));
      const { deleteBlockIds, restoreText } = planFenceRevert(fence, (id) =>
        textOfBlock(live.get(id)),
      );
      if (deleteBlockIds.length > 0 || restoreText.length > 0) {
        scriptBody(doc).write((w) => {
          for (const id of deleteBlockIds) w.deleteBlock(id);
          for (const { blockId: id, at, deleteCount, insert } of restoreText) {
            if (deleteCount > 0) w.deleteText(id, at, deleteCount);
            if (insert) w.insertText(id, at, insert);
          }
        });
      }
      clearEditFence(fence);
    },
  };
}
