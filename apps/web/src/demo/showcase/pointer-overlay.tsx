// Imperative ref-driven GPU pointer overlay and Spotlight Target coordination for the Live Demo Showcase.
// Uses Web Animations API translate3d glides, click ripples, and TourSpotlightOverlay with zero React re-renders.

import { isRtlElement } from "@manent/ui";
import { useEffect, useImperativeHandle, useRef } from "react";
import type { ReactNode, Ref } from "react";
import { createPortal } from "react-dom";
import { cancelSafe, prefersReducedMotion } from "../dom-utils.ts";
import {
  TourSpotlightOverlay,
  tourSpotlightController,
} from "../tour-spotlight.tsx";
import type { TourSpotlightRect } from "../tour-spotlight.tsx";

const DEFAULT_GLIDE_MS = 420;
const RIPPLE_MS = 320;
const PRESS_MS = 160;
const GLIDE_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
const ORIGIN_X = 240;
const ORIGIN_Y = 56;

interface ShowcaseHighlightOptions {
  readonly label?: string;
  readonly rect?: TourSpotlightRect | null;
  readonly pulse?: boolean;
}

export interface ShowcasePointerHandle {
  moveTo(
    x: number,
    y: number,
    durationMs?: number,
    signal?: AbortSignal,
  ): Promise<void>;
  press(signal?: AbortSignal): Promise<void>;
  highlight(element: Element | null, options?: ShowcaseHighlightOptions): void;
  hide(): void;
}

function waitAnimation(
  animation: Animation,
  signal?: AbortSignal,
): Promise<void> {
  if (signal?.aborted) {
    cancelSafe(animation);
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    const onAbort = (): void => {
      cancelSafe(animation);
      resolve();
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    void animation.finished.then(
      () => {
        signal?.removeEventListener("abort", onAbort);
        resolve();
      },
      () => {
        signal?.removeEventListener("abort", onAbort);
        resolve();
      },
    );
  });
}

/**
 * Portal-mounted decorative pointer and spotlight layer. Never enters the tab order, never intercepts input,
 * and never triggers React renders while moving, spotlighting, or clicking.
 */
export function ShowcasePointerOverlay(props: {
  readonly ref?: Ref<ShowcasePointerHandle | null>;
}): ReactNode {
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const arrowRef = useRef<SVGSVGElement | null>(null);
  const rippleRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef<{ x: number; y: number; visible: boolean }>({
    x: ORIGIN_X,
    y: ORIGIN_Y,
    visible: false,
  });
  const glideAnimRef = useRef<Animation | null>(null);
  const rippleAnimRef = useRef<Animation | null>(null);
  const pressAnimRef = useRef<Animation | null>(null);
  const ringRef = useRef<Element | null>(null);

  const clearRing = (): void => {
    const prev = ringRef.current;
    if (prev !== null) {
      prev.removeAttribute("data-tour-ring");
      ringRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cancelSafe(glideAnimRef.current);
      cancelSafe(rippleAnimRef.current);
      cancelSafe(pressAnimRef.current);
      clearRing();
      tourSpotlightController.hide("showcase");
    };
  }, []);

  useImperativeHandle(
    props.ref,
    (): ShowcasePointerHandle => ({
      async moveTo(x, y, durationMs = DEFAULT_GLIDE_MS, signal) {
        const el = cursorRef.current;
        if (el === null || signal?.aborted) return;

        const targetX = Math.round(x);
        const targetY = Math.round(y);
        const reduced = prefersReducedMotion();
        const prev = posRef.current;
        const defaultOriginX = isRtlElement(document.documentElement)
          ? window.innerWidth - ORIGIN_X
          : ORIGIN_X;
        const startX = prev.visible
          ? prev.x
          : Math.max(24, Math.min(window.innerWidth - 24, defaultOriginX));
        const startY = prev.visible ? prev.y : ORIGIN_Y;

        cancelSafe(glideAnimRef.current);
        glideAnimRef.current = null;

        el.style.opacity = "1";
        posRef.current = { x: targetX, y: targetY, visible: true };

        if (
          reduced ||
          durationMs <= 0 ||
          typeof el.animate !== "function" ||
          (startX === targetX && startY === targetY)
        ) {
          el.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
          return;
        }

        const anim = el.animate(
          [
            { transform: `translate3d(${startX}px, ${startY}px, 0)` },
            { transform: `translate3d(${targetX}px, ${targetY}px, 0)` },
          ],
          {
            duration: durationMs,
            easing: GLIDE_EASING,
            fill: "forwards",
          },
        );
        glideAnimRef.current = anim;
        void anim.finished?.catch(() => {});
        await waitAnimation(anim, signal);
        if (glideAnimRef.current === anim) glideAnimRef.current = null;
        if (!signal?.aborted && cursorRef.current === el) {
          el.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
        }
        cancelSafe(anim);
      },

      async press(signal) {
        if (signal?.aborted || prefersReducedMotion()) return;
        const ripple = rippleRef.current;
        const arrow = arrowRef.current;
        const { x, y } = posRef.current;
        const waits: Promise<void>[] = [];

        if (ripple !== null && typeof ripple.animate === "function") {
          cancelSafe(rippleAnimRef.current);
          const rippleAnim = ripple.animate(
            [
              {
                transform: `translate3d(${x}px, ${y}px, 0) translate3d(-50%, -50%, 0) scale(0.35)`,
                opacity: 0.72,
              },
              {
                transform: `translate3d(${x}px, ${y}px, 0) translate3d(-50%, -50%, 0) scale(1.75)`,
                opacity: 0,
              },
            ],
            { duration: RIPPLE_MS, easing: "ease-out" },
          );
          rippleAnimRef.current = rippleAnim;
          void rippleAnim.finished?.catch(() => {});
          waits.push(
            waitAnimation(rippleAnim, signal).then(() => {
              if (rippleAnimRef.current === rippleAnim)
                rippleAnimRef.current = null;
            }),
          );
        }

        if (arrow !== null && typeof arrow.animate === "function") {
          cancelSafe(pressAnimRef.current);
          const pressAnim = arrow.animate(
            [
              { transform: "scale(1)" },
              { transform: "scale(0.86)" },
              { transform: "scale(1)" },
            ],
            { duration: PRESS_MS, easing: "ease-out" },
          );
          pressAnimRef.current = pressAnim;
          void pressAnim.finished?.catch(() => {});
          waits.push(
            waitAnimation(pressAnim, signal).then(() => {
              if (pressAnimRef.current === pressAnim)
                pressAnimRef.current = null;
            }),
          );
        }

        if (waits.length > 0) await Promise.all(waits);
      },

      highlight(element, options) {
        clearRing();
        if (
          element !== null &&
          prefersReducedMotion() &&
          !element.hasAttribute("data-tour-ring")
        ) {
          element.setAttribute("data-tour-ring", "");
          ringRef.current = element;
        }
        if (element !== null || options?.rect != null) {
          tourSpotlightController.show("showcase", {
            element,
            rect: options?.rect ?? null,
            label: options?.label ?? "",
            pulse: options?.pulse ?? true,
          });
        } else {
          tourSpotlightController.hide("showcase");
        }
      },

      hide() {
        cancelSafe(glideAnimRef.current);
        cancelSafe(rippleAnimRef.current);
        cancelSafe(pressAnimRef.current);
        glideAnimRef.current = null;
        rippleAnimRef.current = null;
        pressAnimRef.current = null;
        clearRing();
        tourSpotlightController.hide("showcase");
        posRef.current.visible = false;
        if (cursorRef.current !== null) {
          cursorRef.current.style.opacity = "0";
        }
        if (rippleRef.current !== null) {
          rippleRef.current.style.opacity = "0";
        }
      },
    }),
    [],
  );

  if (typeof document === "undefined") return null;

  return (
    <>
      <TourSpotlightOverlay />
      {createPortal(
        <div data-demo-pointer="" aria-hidden="true">
          <div
            ref={rippleRef}
            data-demo-pointer-ripple=""
            className="mn-demo-ripple"
          />
          <div
            ref={cursorRef}
            data-demo-pointer-cursor=""
            className="mn-demo-cursor"
          >
            <svg
              ref={arrowRef}
              aria-hidden="true"
              viewBox="0 0 22 24"
              className="mn-demo-cursor-svg"
            >
              <path d="M3 2.5L18.5 12.2L11.2 13.7L8.1 20.5L3 2.5Z" />
            </svg>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
