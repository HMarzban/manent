import type { EditorView } from "prosemirror-view";
import { detectEngine } from "../page/sheet-geometry.ts";
import { deleteRangeKeepingSections } from "./delete-range.ts";

export function isWindowsWebKit(view: EditorView): boolean {
  const browser = view.dom.ownerDocument.defaultView?.navigator;
  return (
    browser?.platform === "Win32" &&
    detectEngine(browser.userAgent) === "webkit"
  );
}

/**
 * The Windows WebKit port can empty the clipboard on a cancelled copy or cut.
 * Let its default action take the serialised selection, free of page furniture.
 * On a cut the browser deletes from this temporary copy, never the live editor.
 */
export function selectForNativeCopy(
  view: EditorView,
  dom: HTMLElement,
  cut: boolean,
): boolean {
  const doc = view.dom.ownerDocument;
  const range = doc.getSelection();
  if (!range) return false;
  const { selection, doc: before } = view.state;
  dom.style.cssText =
    "position:fixed;left:-2px;top:0;width:1px;height:1px;overflow:hidden;white-space:pre";
  dom.setAttribute("aria-hidden", "true");
  // The page can skip offscreen sections and capitalise cues. Neither belongs on the clipboard.
  for (const node of dom.querySelectorAll(".section, p.el"))
    node.removeAttribute("class");
  // WebKit uses the paragraph's bottom margin to emit the second newline.
  for (const p of dom.querySelectorAll("p")) p.style.margin = "0 0 1em";
  let deleted = false;
  if (cut) {
    dom.contentEditable = "true";
    dom.addEventListener(
      "input",
      (event) => {
        deleted =
          event.isTrusted &&
          event.inputType === "deleteByCut" &&
          dom.textContent === "";
      },
      { once: true },
    );
  }
  doc.body.append(dom);
  setTimeout(() => {
    const restore = doc.activeElement === dom || doc.activeElement === view.dom;
    dom.remove();
    if (view.isDestroyed || !restore) return;
    if (
      deleted &&
      view.editable &&
      before === view.state.doc &&
      selection.eq(view.state.selection)
    )
      view.dispatch(
        deleteRangeKeepingSections(
          view.state.tr,
          selection.from,
          selection.to,
        ).scrollIntoView(),
      );
    view.focus();
  }, 0);
  range.selectAllChildren(dom);
  return (
    !range.isCollapsed &&
    dom.contains(range.anchorNode) &&
    dom.contains(range.focusNode)
  );
}
