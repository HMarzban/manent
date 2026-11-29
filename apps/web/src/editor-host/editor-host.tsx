// The one element every editor is mounted into, above every route.

import { memo, useEffect, useRef } from "react";
import type { ReactNode } from "react";
import type { EditorMount } from "./mount.ts";

interface EditorHostProps {
  /** Null while no document is open: nothing is mounted. */
  docId: string | null;
  /** A screen is over the host: it is hidden and inert, never unmounted. */
  covered: boolean;
  mount: EditorMount;
  ports: Omit<Parameters<EditorMount["mount"]>[0], "element" | "docId">;
}

const COVERED = Object.freeze({ visibility: "hidden" });

/** Re-renders only when `docId` or `covered` changes; `mount` and `ports` are read when `docId` does. */
export const EditorHost = memo(
  function EditorHost(props: EditorHostProps): ReactNode {
    const ref = useRef<HTMLDivElement>(null);
    const { docId } = props;
    useEffect(() => {
      const element = ref.current;
      if (docId === null || element === null) return;
      const dispose = props.mount.mount({ element, docId, ...props.ports });
      return () => {
        dispose();
        props.ports.facts.reset?.();
      };
    }, [docId, props.ports.bare]);
    return (
      // the desk around the sheets, which sit in its middle; its padding stays one size at every zoom, so Fit width
      // never measures a moving edge
      <div
        ref={ref}
        data-editor-host=""
        data-tour="page"
        className="mn-desk min-h-full [--page-zoom:1] [&>.mn-zoom]:mx-auto"
        inert={props.covered}
        style={props.covered ? COVERED : undefined}
      />
    );
  },
  (before, after) =>
    before.docId === after.docId &&
    before.covered === after.covered &&
    before.ports.bare === after.ports.bare,
);
