import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import { TOUR } from "@manent/demo";
import { SHOWCASE_WORDS } from "@manent/ui";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { act } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { TourScenarioRow } from "../src/demo/tour-scenario.tsx";
import {
  computePulseScales,
  computeSpotlightFrame,
} from "../src/demo/tour-spotlight-geometry.ts";
import {
  TourSpotlightOverlay,
  computeCalloutPlacement,
  tourSpotlightController,
} from "../src/demo/tour-spotlight.tsx";
import { EnvironmentProvider } from "../src/services/context.tsx";
import { AnnouncerRegion } from "../src/shell/announcer-region.tsx";
import { createShellDom } from "../src/shell/regions.tsx";
import { bindGuard } from "../src/state/guard.ts";
import { tourActions } from "../src/state/tour.store.ts";
import { createClock, testEnvironment } from "./services.fixtures.ts";

withDom();
bindGuard(testEnvironment().guard);

let mounted: Root | null = null;
afterEach(() => {
  act(() => mounted?.unmount());
  mounted = null;
  tourSpotlightController.reset();
  tourActions.close();
  document.body.replaceChildren();
});

const box = (left: number, top: number, width: number, height: number) => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
  width,
  height,
});

const calloutLabel = () =>
  document.querySelector("[data-tour-callout-text]")?.textContent;

function mockRect(el: Element, l: number, t: number, w: number, h: number) {
  Object.defineProperty(el, "getBoundingClientRect", {
    configurable: true,
    value: () => ({ ...box(l, t, w, h), x: l, y: t, toJSON: () => ({}) }),
  });
}

test("pure spotlight geometry clamps frames, rejects off-screen/empty boxes, and places callouts without overlap", () => {
  const vp = { width: 1280, height: 800 };
  const clip = { top: 80, bottom: 780 };
  expect(
    computeSpotlightFrame({ x: 0, y: 0, width: 0, height: 0 }, vp),
  ).toBeNull();
  expect(
    computeSpotlightFrame({ x: 200, y: 40, width: 300, height: 24 }, vp, clip),
  ).toBeNull();
  expect(
    computeSpotlightFrame({ x: 260, y: 360, width: 420, height: 24 }, vp, clip),
  ).toEqual(box(256, 356, 428, 32));
  expect(computePulseScales(0, 0)).toEqual({ sx: 1.08, sy: 1.24 });

  const callout = { width: 150, height: 28 };
  const wideLine = box(320, 380, 560, 28);
  const above = computeCalloutPlacement(wideLine, callout, vp);
  expect(above.placement).toBe("top");
  expect(above.x).toBe(320);
  expect(above.y + callout.height).toBeLessThanOrEqual(wideLine.top);
  expect(above.y).toBeGreaterThanOrEqual(44);

  const topControl = box(220, 46, 80, 28);
  const below = computeCalloutPlacement(topControl, callout, vp);
  expect(below.placement).toBe("bottom");
  expect(below.y).toBeGreaterThanOrEqual(topControl.bottom);
  expect(below.y + callout.height).toBeLessThanOrEqual(vp.height - 10);

  const tallRight = box(960, 44, 300, 746);
  const besideLeft = computeCalloutPlacement(tallRight, callout, vp);
  expect(besideLeft.placement).toBe("left");
  expect(besideLeft.x + callout.width).toBeLessThanOrEqual(tallRight.left);

  const rightEdge = box(1220, 320, 52, 32);
  const clampedRight = computeCalloutPlacement(rightEdge, callout, vp);
  expect(clampedRight.x + callout.width).toBeLessThanOrEqual(vp.width - 10);
  expect(clampedRight.x).toBeGreaterThanOrEqual(10);
});

test("clicking write-game-script Step 1 centres PIKE: FLAT · CAL: STUNG, guards ProseMirror DOM, settles on interaction, and re-pulses on re-click", async () => {
  const region = document.createElement("div");
  region.setAttribute("data-region", "page");
  mockRect(region, 0, 80, 960, 700);
  const page = document.createElement("div");
  page.setAttribute("data-tour", "page");
  mockRect(page, 160, 100, 620, 1400);

  const pm = document.createElement("div");
  pm.className = "ProseMirror";
  pm.setAttribute("contenteditable", "true");
  const emote = document.createElement("p");
  emote.className = "el el-emote";
  emote.setAttribute("data-type", "emote");
  emote.setAttribute("data-id", "blk-pike-emote");
  emote.textContent = "PIKE: FLAT · CAL: STUNG";
  mockRect(emote, 260, 360, 420, 24);
  const scrollCalls: ScrollIntoViewOptions[] = [];
  emote.scrollIntoView = ((arg?: boolean | ScrollIntoViewOptions) => {
    if (typeof arg === "object" && arg !== null) scrollCalls.push(arg);
  }) as Element["scrollIntoView"];
  pm.append(emote);
  page.append(pm);
  region.append(page);

  const readout = document.createElement("span");
  readout.setAttribute("data-tour", "readout:element");
  mockRect(readout, 24, 750, 120, 22);
  document.body.append(region, readout);

  const scenario = TOUR.scenarios.find((s) => s.id === "write-game-script")!;
  const clock = createClock();
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    dom: createShellDom(document),
  });
  bindGuard(environment.guard);

  let hostRenders = 0;
  const Harness = (): ReactNode => {
    hostRenders += 1;
    return (
      <>
        <TourScenarioRow
          scenario={scenario}
          hold={null}
          done={false}
          onDone={() => {}}
          setUp={async () => ({ ok: true })}
        />
        <AnnouncerRegion />
      </>
    );
  };

  const rootRoute = createRootRoute({ component: Harness });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({ getParentRoute: () => rootRoute, path: "/" }),
    ]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  await act(async () => {
    mounted?.render(
      <QueryClientProvider client={new QueryClient()}>
        <EnvironmentProvider environment={environment}>
          <RouterProvider router={router} />
        </EnvironmentProvider>
      </QueryClientProvider>,
    );
  });

  const pulseEl = document.querySelector<HTMLElement>(
    "[data-tour-spotlight-pulse]",
  )!;
  let pulseAnimations = 0;
  Object.defineProperty(pulseEl, "animate", {
    configurable: true,
    value: () => {
      pulseAnimations += 1;
      return { cancel() {}, finished: Promise.resolve() };
    },
  });

  const stepRows = [
    ...container.querySelectorAll<HTMLElement>("ol > li > div"),
  ];
  await act(async () => stepRows[0]?.click());

  const layer = document.querySelector<HTMLElement>(
    "[data-tour-spotlight-layer]",
  );
  const frame = document.querySelector<HTMLElement>("[data-tour-spotlight]");
  const calloutText = document.querySelector<HTMLElement>(
    "[data-tour-callout-text]",
  );

  expect(layer?.getAttribute("aria-hidden")).toBe("true");
  expect(layer?.querySelectorAll("button, a, [tabindex]").length).toBe(0);
  expect(layer?.getAttribute("data-visible")).toBe("true");
  expect(layer?.getAttribute("data-settled")).toBe("false");
  expect(calloutText?.textContent).toBe(SHOWCASE_WORDS.spotlight.putCaret);
  expect(frame?.style.transform).toBe("translate3d(256px, 356px, 0)");
  expect(frame?.style.width).toBe("428px");
  expect(frame?.style.height).toBe("32px");
  // ProseMirror DOMObserver safety guard: never mutate attributes inside contenteditable / .ProseMirror
  expect(emote.hasAttribute("data-tour-spotlight-active")).toBe(false);
  expect(page.hasAttribute("data-tour-ring")).toBe(true);
  expect(page.getAttribute("data-tour-pinpointed")).toBe("true");
  expect(scrollCalls).toEqual([
    { block: "center", inline: "nearest", behavior: "smooth" },
  ]);
  expect(pulseAnimations).toBe(1);

  // Even when a ProseMirror node also carries data-tour-ring, the guard refuses to set data-tour-spotlight-active
  emote.setAttribute("data-tour-ring", "");
  tourSpotlightController.sync();
  expect(emote.hasAttribute("data-tour-spotlight-active")).toBe(false);
  emote.removeAttribute("data-tour-ring");

  await new Promise((resolve) => setTimeout(resolve, 420));
  expect(pulseAnimations).toBe(1);

  const rendersBeforeSync = hostRenders;
  window.dispatchEvent(new Event("scroll"));
  window.dispatchEvent(new Event("resize"));
  tourSpotlightController.sync();
  expect(hostRenders).toBe(rendersBeforeSync);

  emote.dispatchEvent(new Event("pointerdown", { bubbles: true }));
  expect(layer?.getAttribute("data-settled")).toBe("true");

  const pulsesBeforeReclick = pulseAnimations;
  await act(async () => stepRows[0]?.click());
  expect(layer?.getAttribute("data-settled")).toBe("false");
  expect(scrollCalls.length).toBe(2);
  expect(pulseAnimations).toBeGreaterThan(pulsesBeforeReclick);

  await act(async () => stepRows[1]?.click());
  expect(calloutText?.textContent).toBe(SHOWCASE_WORDS.spotlight.lookHere);
  expect(readout.hasAttribute("data-tour-ring")).toBe(true);
  expect(readout.getAttribute("data-tour-spotlight-active")).toBe("true");
  expect(page.hasAttribute("data-tour-ring")).toBe(false);
  expect(page.hasAttribute("data-tour-pinpointed")).toBe(false);
});

test("TourSpotlightOverlay stays static under prefers-reduced-motion, deduplicates mounts, and isolates tour vs showcase channels", async () => {
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    matches: query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;

  try {
    const [c1, c2] = [
      document.createElement("div"),
      document.createElement("div"),
    ];
    document.body.append(c1, c2);
    const [r1, r2] = [createRoot(c1), createRoot(c2)];
    await act(async () => {
      r1.render(<TourSpotlightOverlay />);
      r2.render(<TourSpotlightOverlay />);
    });
    expect(
      document.querySelectorAll("[data-tour-spotlight-layer]").length,
    ).toBe(1);

    const pulseEl = document.querySelector<HTMLElement>(
      "[data-tour-spotlight-pulse]",
    )!;
    let pulseCalls = 0;
    Object.defineProperty(pulseEl, "animate", {
      configurable: true,
      value: () => {
        pulseCalls += 1;
        return { cancel() {}, finished: Promise.resolve() };
      },
    });

    const tourBtn = document.createElement("button");
    mockRect(tourBtn, 100, 200, 120, 32);
    const showcaseBtn = document.createElement("button");
    mockRect(showcaseBtn, 400, 260, 140, 32);
    document.body.append(tourBtn, showcaseBtn);

    tourSpotlightController.show("tour", {
      element: tourBtn,
      label: SHOWCASE_WORDS.spotlight.clickHere,
      pulse: true,
    });
    expect(pulseCalls).toBe(0);
    expect(calloutLabel()).toBe(SHOWCASE_WORDS.spotlight.clickHere);

    tourSpotlightController.show("showcase", {
      element: showcaseBtn,
      label: SHOWCASE_WORDS.spotlight.clicking("Use"),
      pulse: true,
    });
    expect(calloutLabel()).toBe("Clicking Use");

    tourSpotlightController.hide("showcase");
    expect(calloutLabel()).toBe(SHOWCASE_WORDS.spotlight.clickHere);

    await act(async () => r1.unmount());
    expect(
      document.querySelectorAll("[data-tour-spotlight-layer]").length,
    ).toBe(1);
    expect(calloutLabel()).toBe(SHOWCASE_WORDS.spotlight.clickHere);

    await act(async () => r2.unmount());
    expect(
      document.querySelectorAll("[data-tour-spotlight-layer]").length,
    ).toBe(0);
  } finally {
    window.matchMedia = original;
  }
});
