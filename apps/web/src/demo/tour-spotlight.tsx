// Imperative, ADR 0031-compliant Tour Visual Guidance Spotlight & Directional Callout Overlay.
// Zero React renders on scroll, resize, typing, or target changes; WAAPI-only motion; strictly viewport-clamped.
import { isRtlElement, useI18n } from "@manent/ui";
import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { cancelSafe, prefersReducedMotion } from "./dom-utils.ts";
import {
  computeCalloutPlacement,
  computePulseScales,
  computeSpotlightFrame,
} from "./tour-spotlight-geometry.ts";
import type { TourSpotlightRect } from "./tour-spotlight-geometry.ts";

export { computeCalloutPlacement } from "./tour-spotlight-geometry.ts";
export type {
  CalloutPlacement,
  ComputedCalloutLayout,
  TourSpotlightRect,
} from "./tour-spotlight-geometry.ts";

type TourSpotlightSource = "tour" | "showcase";

interface TourSpotlightTarget {
  readonly element?: Element | null;
  readonly rect?: TourSpotlightRect | null;
  readonly label: string;
  readonly pulse?: boolean;
  readonly settled?: boolean;
}

const SETTLE_RESYNC_MS = 380;

function readHostRefs(layer: HTMLDivElement) {
  const frame = layer.querySelector<HTMLDivElement>("[data-tour-spotlight]");
  const pulse = layer.querySelector<HTMLDivElement>(
    "[data-tour-spotlight-pulse]",
  );
  const callout = layer.querySelector<HTMLDivElement>("[data-tour-callout]");
  const dot = layer.querySelector<HTMLSpanElement>("[data-tour-callout-dot]");
  const text = layer.querySelector<HTMLSpanElement>("[data-tour-callout-text]");
  return frame && pulse && callout && dot && text
    ? { layer, frame, pulse, callout, dot, text }
    : null;
}

type HostRefs = NonNullable<ReturnType<typeof readHostRefs>>;

function startAnim(
  el: Element,
  frames: Keyframe[],
  opts: KeyframeAnimationOptions,
): Animation | null {
  if (prefersReducedMotion() || typeof el.animate !== "function") return null;
  const anim = el.animate(frames, opts);
  void anim.finished?.catch(() => {});
  return anim;
}

function createSpotlightController() {
  let host: HostRefs | null = null;
  let entries: Partial<Record<TourSpotlightSource, TourSpotlightTarget>> = {};
  let activeEl: Element | null = null;
  let pulseAnim: Animation | null = null;
  let beaconAnim: Animation | null = null;
  let rafId: number | null = null;
  let settleTimer: ReturnType<typeof setTimeout> | null = null;
  let ro: ResizeObserver | null = null;
  let bound = false;
  let lastBox = { width: 0, height: 0 };

  const activeSource = (): TourSpotlightSource | null =>
    entries.showcase ? "showcase" : entries.tour ? "tour" : null;
  const clearActive = () => {
    activeEl?.removeAttribute("data-tour-spotlight-active");
    activeEl = null;
  };
  const stopAnims = () => {
    cancelSafe(pulseAnim);
    cancelSafe(beaconAnim);
    pulseAnim = beaconAnim = null;
  };
  const observe = (el: Element | null) => {
    ro?.disconnect();
    if (!el || typeof ResizeObserver !== "function") return;
    ro ??= new ResizeObserver(scheduleSync);
    try {
      ro.observe(el);
    } catch {
      // ignore non-observable nodes
    }
  };
  const scheduleSync = () => {
    if (!host || !activeSource()) return;
    if (typeof requestAnimationFrame !== "function") return sync();
    if (rafId !== null) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      sync();
    });
  };
  const setListeners = (on: boolean) => {
    if (bound === on || typeof window === "undefined") return;
    const scrollOpt = { capture: true, passive: true };
    if (on) {
      window.addEventListener("scroll", scheduleSync, scrollOpt);
      window.addEventListener("resize", scheduleSync, { passive: true });
    } else {
      window.removeEventListener("scroll", scheduleSync, scrollOpt);
      window.removeEventListener("resize", scheduleSync);
    }
    bound = on;
  };
  const hideDom = () => {
    clearActive();
    stopAnims();
    observe(null);
    if (!host) return;
    host.layer.setAttribute("data-visible", "false");
    host.layer.setAttribute("data-settled", "false");
    host.layer.setAttribute("data-has-callout", "false");
    host.layer.removeAttribute("data-source");
  };
  const teardown = (hideLayer: boolean) => {
    if (rafId !== null) cancelAnimationFrame?.(rafId);
    if (settleTimer !== null) clearTimeout(settleTimer);
    rafId = settleTimer = null;
    setListeners(false);
    if (hideLayer) return hideDom();
    clearActive();
    stopAnims();
    observe(null);
  };
  const firePulse = (): boolean => {
    const l = host?.layer;
    if (
      !host ||
      l?.getAttribute("data-visible") !== "true" ||
      l.getAttribute("data-settled") === "true"
    )
      return false;
    cancelSafe(pulseAnim);
    const { sx, sy } = computePulseScales(lastBox.width, lastBox.height);
    const frames: Keyframe[] = [
      { transform: "scale(1, 1)", opacity: 0.72 },
      { transform: `scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`, opacity: 0 },
    ];
    pulseAnim = startAnim(host.pulse, frames, {
      duration: 650,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      iterations: 2,
    });
    return pulseAnim !== null;
  };
  const activate = (entry: TourSpotlightTarget, shouldPulse: boolean) => {
    setListeners(true);
    observe(entry.element ?? null);
    sync();
    if (!shouldPulse) return;
    const pulseLater = entry.pulse === true && !firePulse();
    if (settleTimer !== null) clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      settleTimer = null;
      sync();
      if (pulseLater) firePulse();
    }, SETTLE_RESYNC_MS);
  };

  const sync = (): void => {
    const src = activeSource();
    const entry = src ? entries[src] : undefined;
    const el = entry?.element ?? null;
    if (!src || !host || !entry || (el && !el.isConnected && !entry.rect))
      return hideDom();

    const label = entry.label.trim();
    if (host.text.textContent !== label) host.text.textContent = label;
    host.layer.setAttribute("data-source", src);
    host.layer.setAttribute("data-settled", entry.settled ? "true" : "false");
    host.layer.setAttribute("data-has-callout", label ? "true" : "false");

    const vp = { width: window.innerWidth, height: window.innerHeight };
    const mr = el?.isConnected ? el.getBoundingClientRect?.() : undefined;
    const raw =
      mr && (mr.width > 0 || mr.height > 0)
        ? { x: mr.left, y: mr.top, width: mr.width, height: mr.height }
        : (entry.rect ?? null);
    const pr = el?.isConnected
      ? el.closest('[data-region="page"]')?.getBoundingClientRect?.()
      : undefined;
    const clip =
      pr && pr.height > 0 ? { top: pr.top, bottom: pr.bottom } : undefined;
    const box = raw ? computeSpotlightFrame(raw, vp, clip) : null;
    if (!box) {
      clearActive();
      host.layer.setAttribute("data-visible", "false");
      return;
    }

    lastBox = { width: box.width, height: box.height };
    host.frame.style.transform = `translate3d(${box.left}px, ${box.top}px, 0)`;
    host.frame.style.width = `${box.width}px`;
    host.frame.style.height = `${box.height}px`;

    // Never mutate attributes inside ProseMirror (`[contenteditable="true"], .ProseMirror`):
    // doing so triggers ProseMirror's DOMObserver detach/re-render loop.
    const canMark =
      el?.isConnected === true &&
      el.hasAttribute("data-tour-ring") &&
      el.closest('[contenteditable="true"], .ProseMirror') === null;
    if (canMark && activeEl !== el) {
      clearActive();
      el.setAttribute("data-tour-spotlight-active", "true");
      activeEl = el;
    } else if (!canMark) clearActive();

    if (label) {
      const cr = host.callout.getBoundingClientRect();
      const size = {
        width: host.callout.offsetWidth || cr.width,
        height: host.callout.offsetHeight || cr.height,
      };
      const pos = computeCalloutPlacement(
        box,
        size,
        vp,
        isRtlElement(document.documentElement),
      );
      host.callout.setAttribute("data-placement", pos.placement);
      host.callout.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      host.callout.style.setProperty("--tour-arrow-x", `${pos.arrowX}px`);
    }

    host.layer.setAttribute("data-visible", "true");
    if (entry.settled) {
      cancelSafe(beaconAnim);
      beaconAnim = null;
    } else if (!beaconAnim) {
      beaconAnim = startAnim(
        host.dot,
        [
          { transform: "scale(1)", opacity: 1 },
          { transform: "scale(1.22)", opacity: 0.45 },
          { transform: "scale(1)", opacity: 1 },
        ],
        { duration: 1_600, easing: "ease-in-out", iterations: Infinity },
      );
    }
  };

  return {
    attach(refs: HostRefs): void {
      host = refs;
      const src = activeSource();
      const entry = src ? entries[src] : undefined;
      if (entry) activate(entry, entry.pulse === true && !entry.settled);
      else hideDom();
    },
    detach(refs: HostRefs): void {
      if (host !== refs) return;
      teardown(false);
      host = null;
    },
    show(source: TourSpotlightSource, target: TourSpotlightTarget): void {
      const prev = entries[source];
      const changed =
        prev?.element !== target.element ||
        prev?.label !== target.label ||
        target.pulse === true;
      entries[source] = target;
      if (activeSource() === source)
        activate(target, target.pulse === true || changed);
    },
    pulse(source?: TourSpotlightSource): void {
      const src = activeSource();
      if (!src || (source && source !== src)) return;
      const entry = entries[src];
      if (entry?.settled) entries[src] = { ...entry, settled: false };
      sync();
      firePulse();
    },
    settle(source: TourSpotlightSource): void {
      const entry = entries[source];
      if (!entry || entry.settled) return;
      entries[source] = { ...entry, settled: true };
      if (activeSource() !== source) return;
      stopAnims();
      sync();
    },
    hide(source: TourSpotlightSource): void {
      if (!entries[source]) return;
      delete entries[source];
      const next = activeSource();
      if (!next) return teardown(true);
      observe(entries[next]?.element ?? null);
      sync();
    },
    reset(): void {
      entries = {};
      teardown(true);
    },
    sync,
  };
}

export const tourSpotlightController = createSpotlightController();

// Singleton portal host coordinator: multiple `<TourSpotlightOverlay />` mounts share strictly one DOM layer.
let nextHostToken = 1;
const hostQueue: number[] = [];
const hostListeners = new Set<() => void>();

/** Portal-mounted decorative Tour Visual Guidance overlay. Never enters tab order or re-renders on scroll/resize. */
export function TourSpotlightOverlay(): ReactNode {
  const { locale, dir } = useI18n();
  const tokenRef = useRef<number | null>(null);
  tokenRef.current ??= nextHostToken++;
  const token = tokenRef.current;
  const [primary, setPrimary] = useState(false);
  const layerRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const update = () => setPrimary(hostQueue[0] === token);
    hostListeners.add(update);
    hostQueue.push(token);
    for (const fn of hostListeners) fn();
    return () => {
      hostListeners.delete(update);
      const i = hostQueue.indexOf(token);
      if (i !== -1) hostQueue.splice(i, 1);
      for (const fn of hostListeners) fn();
    };
  }, [token]);

  useLayoutEffect(() => {
    const refs =
      primary && layerRef.current ? readHostRefs(layerRef.current) : null;
    if (!refs) return undefined;
    tourSpotlightController.attach(refs);
    return () => tourSpotlightController.detach(refs);
  }, [primary]);

  useLayoutEffect(() => {
    if (primary) tourSpotlightController.sync();
  }, [primary, locale, dir]);

  if (!primary || typeof document === "undefined") return null;
  return createPortal(
    <div
      ref={layerRef}
      data-tour-spotlight-layer=""
      data-visible="false"
      data-settled="false"
      data-has-callout="false"
      aria-hidden="true"
    >
      <div data-tour-spotlight="">
        <div data-tour-spotlight-pulse="" />
      </div>
      <div data-tour-callout="" data-placement="top">
        <span data-tour-callout-dot="" />
        <span data-tour-callout-text="" />
        <span data-tour-callout-arrow="" />
      </div>
    </div>,
    document.body,
  );
}
