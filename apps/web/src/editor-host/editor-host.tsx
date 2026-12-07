// The one element every editor is mounted into, above every route.

import { memo, useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { EditorMount } from "./mount.ts";

interface EditorHostProps {
  /** Null while no document is open: nothing is mounted. */
  docId: string | null;
  /** A screen is over the host: it is hidden and inert, never unmounted. */
  covered: boolean;
  mount: EditorMount;
  ports: Omit<Parameters<EditorMount["mount"]>[0], "element" | "docId">;
}

const ISOLATED: CSSProperties = Object.freeze({ unicodeBidi: "isolate" });
const COVERED: CSSProperties = Object.freeze({
  visibility: "hidden",
  unicodeBidi: "isolate",
});

/** Re-renders only when `docId`, `mount`, `covered` or `bare` changes; `ports` are read on each mount. */
export const EditorHost = memo(
  function EditorHost(props: EditorHostProps): ReactNode {
    const ref = useRef<HTMLDivElement>(null);
    const { docId, mount } = props;
    useEffect(() => {
      const element = ref.current;
      if (docId === null || element === null) return;
      const dispose = mount.mount({ element, docId, ...props.ports });
      return () => {
        dispose();
        props.ports.facts.reset?.();
      };
    }, [docId, mount, props.ports.bare]);
    return (
      // the desk around the sheets, which sit in its middle; its padding stays one size at every zoom, so Fit width
      // never measures a moving edge
      <div
        ref={ref}
        dir="ltr"
        data-editor-host=""
        data-tour="page"
        className="mn-desk min-h-full [--page-zoom:1] [&>.mn-zoom]:mx-auto"
        inert={props.covered}
        style={props.covered ? COVERED : ISOLATED}
      />
    );
  },
  (before, after) =>
    before.docId === after.docId &&
    before.mount === after.mount &&
    before.covered === after.covered &&
    before.ports.bare === after.ports.bare,
);
