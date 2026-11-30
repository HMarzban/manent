// Shared clipboard + timed confirmation hook for copying a companion window URL.
import { useCallback, useEffect, useRef, useState } from "react";
import { useEnvironment } from "../../services/context.tsx";
import { companionUrlFor } from "../demo-stage-hooks.ts";

const COPIED_RESET_MS = 2_000;

function resolveAbsoluteUrl(path: string): string {
  const { origin, href } = window.location;
  const base =
    origin && origin !== "null"
      ? origin
      : href && href !== "about:blank"
        ? href
        : "http://manent.invalid";
  try {
    return new URL(path, base).href;
  } catch {
    return path;
  }
}

/** Copies the absolute companion window URL and resets `"Copied"` on timeout, target change or unmount. */
export function useCopyCompanionLink(
  userId: string,
  targetPath: string | null,
): { readonly copied: boolean; readonly copy: () => void } {
  const { schedule } = useEnvironment();
  const [copied, setCopied] = useState(false);
  const seqRef = useRef(0);
  const cancelRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    const invalidate = () => {
      seqRef.current += 1;
      cancelRef.current?.();
      cancelRef.current = null;
    };
    invalidate();
    setCopied(false);
    return invalidate;
  }, [userId, targetPath]);
  const copy = useCallback(() => {
    const clip =
      typeof navigator !== "undefined" ? navigator.clipboard : undefined;
    if (clip?.writeText === undefined) return;
    const token = (seqRef.current += 1);
    const url = resolveAbsoluteUrl(companionUrlFor(userId, true, targetPath));
    void clip.writeText(url).then(
      () => {
        if (seqRef.current !== token) return;
        cancelRef.current?.();
        setCopied(true);
        cancelRef.current = schedule(() => {
          cancelRef.current = null;
          if (seqRef.current === token) setCopied(false);
        }, COPIED_RESET_MS);
      },
      () => {},
    );
  }, [userId, targetPath, schedule]);
  return { copied, copy };
}
