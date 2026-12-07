// Marks the control of an active Tour step with `[data-tour-ring]`, locates exact in-page targets,
// centres them smoothly, and drives the imperative Tour Visual Guidance Spotlight & Callout overlay.
import type { TourScenario } from "@manent/demo";
import { useWords } from "@manent/ui";
import { useLayoutEffect } from "react";
import { subscribeEditorDemoPorts } from "../editor-host/demo-port.ts";
import { useOptionalEnvironment } from "../services/context.tsx";
import { escapeCss } from "./dom-utils.ts";
import { tourSpotlightController } from "./tour-spotlight.tsx";
import {
  bringTourStepTargetIntoView,
  resolveTourStepTarget,
  scrollTargetToCenter,
} from "./tour-step-locator.ts";
import type { TourResolvedTarget } from "./tour-step-locator.ts";

function docIdFromLocation(): string | null {
  if (typeof window === "undefined") return null;
  const parts = window.location.pathname
    .split("/")
    .filter((part) => part.length > 0);
  return parts.length >= 2 && parts[0] === "s" ? (parts[1] ?? null) : null;
}

/**
 * Marks the control of step `at` with `[data-tour-ring]` when `enabled` is true, pinpoints exact in-page
 * blocks/lines when `step.highlight === "page"`, smoothly centres the target, and drives the imperative
 * Spotlight Frame + Directional Callout Pill.
 */
export function useTourRing(
  steps: TourScenario["steps"],
  at: number | null,
  enabled = true,
  locateNonce = 0,
  docId?: string | null,
): void {
  const environment = useOptionalEnvironment();
  const { spotlight } = useWords("showcase");

  useLayoutEffect(() => {
    if (!enabled || at === null) {
      tourSpotlightController.hide("tour");
      return;
    }
    const step = steps[at];
    if (step === undefined) {
      tourSpotlightController.hide("tour");
      return;
    }

    const selector = `[data-tour="${escapeCss(step.highlight)}"]`;
    const isPageStep = step.highlight === "page";
    const ringed = new Set<Element>();
    const abortController = new AbortController();

    let currentTarget: Element | null = null;
    let currentRingHost: Element | null = null;
    let hasExactMatch = false;
    let scrolledTarget: Element | null = null;
    let settled = false;
    let pendingRaf: number | null = null;
    let recenterTimer: ReturnType<typeof setTimeout> | null = null;
    let asyncLocateStarted = false;

    const resolveDocId = (): string | null =>
      docId ?? environment?.shellState.get().docId ?? docIdFromLocation();

    const markHost = (control: Element): void => {
      control.setAttribute("data-tour-ring", "");
      ringed.add(control);
    };

    const syncPinpointAttr = (resolved: TourResolvedTarget | null): void => {
      for (const control of ringed) {
        if (
          isPageStep &&
          resolved !== null &&
          resolved.pinpointed &&
          control === resolved.ringElement
        ) {
          control.setAttribute("data-tour-pinpointed", "true");
        } else {
          control.removeAttribute("data-tour-pinpointed");
        }
      }
    };

    const ringAllHosts = (root: Element | Document): void => {
      if (root instanceof Element) {
        if (root.matches(selector)) markHost(root);
        else if (ringed.delete(root)) {
          root.removeAttribute("data-tour-ring");
          root.removeAttribute("data-tour-pinpointed");
        }
      }
      for (const control of root.querySelectorAll(selector)) markHost(control);
    };

    const applyResolved = (
      resolved: TourResolvedTarget | null,
      forcePulse: boolean,
    ): void => {
      if (abortController.signal.aborted) return;
      syncPinpointAttr(resolved);
      if (resolved === null) {
        currentTarget = null;
        currentRingHost = null;
        hasExactMatch = false;
        tourSpotlightController.hide("tour");
        return;
      }

      const targetChanged = currentTarget !== resolved.element;
      currentTarget = resolved.element;
      currentRingHost = resolved.ringElement;
      hasExactMatch = resolved.exactMatch;

      const shouldScroll =
        forcePulse ||
        scrolledTarget !== resolved.element ||
        (resolved.pinpointed && scrolledTarget === null);
      if (shouldScroll) {
        const laidOut = scrollTargetToCenter(resolved.element, {
          force: forcePulse || resolved.pinpointed,
        });
        if (laidOut) {
          scrolledTarget = resolved.element;
          if (recenterTimer !== null) clearTimeout(recenterTimer);
          // If initial pagination shifts a newly opened long script right after centering, recenter once before settling.
          if (isPageStep && !settled) {
            const targetEl = resolved.element;
            recenterTimer = setTimeout(() => {
              recenterTimer = null;
              if (
                abortController.signal.aborted ||
                settled ||
                currentTarget !== targetEl ||
                !targetEl.isConnected
              )
                return;
              const scroller = targetEl.closest('[data-region="page"]');
              const sr = scroller?.getBoundingClientRect?.();
              const tr = targetEl.getBoundingClientRect?.();
              const outside =
                sr &&
                tr &&
                sr.height > 0 &&
                (tr.bottom <= sr.top + 4 || tr.top >= sr.bottom - 4);
              if (outside) {
                scrollTargetToCenter(targetEl, { force: true });
                tourSpotlightController.sync();
              }
            }, 420);
          }
        }
      }

      tourSpotlightController.show("tour", {
        element: resolved.element,
        label: resolved.cue.label,
        pulse: forcePulse || targetChanged,
        settled: forcePulse ? false : settled,
      });
    };

    const triggerAsyncLocate = (): void => {
      if (!isPageStep || hasExactMatch || asyncLocateStarted) return;
      const activeDocId = resolveDocId();
      if (activeDocId === null) return;
      asyncLocateStarted = true;
      void bringTourStepTargetIntoView(
        step,
        activeDocId,
        abortController.signal,
        spotlight,
      ).then((resolved) => {
        if (abortController.signal.aborted || resolved === null) return;
        if (resolved.exactMatch || currentTarget === null) {
          applyResolved(resolved, resolved.element !== currentTarget);
        }
      });
    };

    const evaluate = (forcePulse: boolean): void => {
      if (abortController.signal.aborted) return;
      const resolved = resolveTourStepTarget(step, {
        docId: resolveDocId(),
        spotlight,
      });
      applyResolved(resolved, forcePulse);
      if (isPageStep && (resolved === null || !resolved.exactMatch)) {
        triggerAsyncLocate();
      }
    };

    const scheduleEvaluate = (): void => {
      if (abortController.signal.aborted) return;
      if (typeof requestAnimationFrame !== "function") {
        evaluate(false);
        return;
      }
      if (pendingRaf !== null) return;
      pendingRaf = requestAnimationFrame(() => {
        pendingRaf = null;
        evaluate(false);
      });
    };

    const onInteract = (event: Event): void => {
      if (settled || currentTarget === null) return;
      const node = event.target instanceof Node ? event.target : null;
      if (node === null) return;
      const hitTarget =
        currentTarget.contains(node) ||
        (isPageStep &&
          currentRingHost !== null &&
          currentRingHost.contains(node) &&
          (event.type === "keydown" || event.type === "pointerdown"));
      if (hitTarget) {
        settled = true;
        tourSpotlightController.settle("tour");
      }
    };

    ringAllHosts(document);
    evaluate(true);

    document.addEventListener("pointerdown", onInteract, {
      capture: true,
      passive: true,
    });
    document.addEventListener("focusin", onInteract, {
      capture: true,
      passive: true,
    });
    document.addEventListener("keydown", onInteract, {
      capture: true,
      passive: true,
    });

    const unsubPorts = isPageStep
      ? subscribeEditorDemoPorts(() => {
          if (!hasExactMatch) {
            asyncLocateStarted = false;
            scheduleEvaluate();
          }
        })
      : () => {};

    const arrivals = new MutationObserver((records) => {
      let hostChanged = false;
      let addedElements = false;
      for (const record of records) {
        if (record.target instanceof Element && record.type === "attributes") {
          ringAllHosts(record.target);
          hostChanged = true;
        }
        for (const node of record.addedNodes) {
          if (node instanceof Element) {
            ringAllHosts(node);
            addedElements = true;
          }
        }
      }
      // ADR 0031: once settled or holding a connected exact match, do zero work on keystroke DOM mutations.
      if (settled) return;
      if (
        currentTarget !== null &&
        currentTarget.isConnected &&
        hasExactMatch &&
        !hostChanged
      ) {
        return;
      }
      if (
        hostChanged ||
        addedElements ||
        currentTarget === null ||
        !currentTarget.isConnected
      ) {
        scheduleEvaluate();
      }
    });

    if (document.body !== null) {
      arrivals.observe(document.body, {
        childList: true,
        subtree: true,
        attributeFilter: ["data-tour"],
      });
    }

    return () => {
      abortController.abort();
      if (recenterTimer !== null) {
        clearTimeout(recenterTimer);
        recenterTimer = null;
      }
      if (pendingRaf !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(pendingRaf);
        pendingRaf = null;
      }
      arrivals.disconnect();
      unsubPorts();
      document.removeEventListener("pointerdown", onInteract, {
        capture: true,
      });
      document.removeEventListener("focusin", onInteract, { capture: true });
      document.removeEventListener("keydown", onInteract, { capture: true });
      for (const control of ringed) {
        control.removeAttribute("data-tour-ring");
        control.removeAttribute("data-tour-pinpointed");
      }
      for (const control of document.querySelectorAll(selector)) {
        control.removeAttribute("data-tour-ring");
        control.removeAttribute("data-tour-pinpointed");
      }
      tourSpotlightController.hide("tour");
    };
  }, [steps, at, enabled, locateNonce, docId, environment, spotlight]);
}
