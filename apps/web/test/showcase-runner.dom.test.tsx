import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import { readBlocks, scriptBody, scriptDocFromJSON } from "@manent/crdt";
import { DEMO_SHOWCASE_CHAPTERS, seedDoc, seedProject } from "@manent/demo";
import { clearMarks, mark, setMarksEnabled } from "@manent/perf";
import {
  SETTINGS,
  createMemoryBag,
  createSettingsStore,
} from "@manent/settings";
import { indexDocId } from "@manent/sync-protocol";
import type { DemoResponse, WritersRequest } from "@manent/sync-protocol";
import { SHOWCASE_WORDS, createValue } from "@manent/ui";
import {
  QueryClient,
  QueryClientProvider,
  notifyManager,
} from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { act, useRef } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import {
  isDemoAppearanceSuspended,
  readDemoAppearance,
  writeDemoAppearance,
} from "../src/boot/demo-appearance.ts";
import type { ConnectionControl } from "../src/demo/connection-transport.ts";
import { clearTourUiState } from "../src/demo/demo-mode.ts";
import {
  CHAPTER_CLEANUPS,
  withHeldHandle,
} from "../src/demo/showcase/chapter-cleanups.ts";
import {
  clickDomElement,
  moveLibraryProjectToFolder,
  resolveTargetElement,
  runTypingSteps,
  toggleDomElement,
  typeIntoDomControl,
  waitForDomTarget,
} from "../src/demo/showcase/dom-adapters.ts";
import { ShowcasePointerOverlay } from "../src/demo/showcase/pointer-overlay.tsx";
import type { ShowcasePointerHandle } from "../src/demo/showcase/pointer-overlay.tsx";
import {
  prepareChapterEntry,
  sleepAbortable,
  waitWithSignal,
} from "../src/demo/showcase/showcase-entry.ts";
import { createShowcasePorts } from "../src/demo/showcase/showcase-ports.ts";
import {
  ShowcaseSession,
  flushDocBeforeSwitch,
  isHandleFlushed,
} from "../src/demo/showcase/showcase-session.ts";
import {
  installTakeoverGuard,
  isWorkspaceTakeoverEvent,
} from "../src/demo/showcase/takeover-guard.ts";
import { useShowcase } from "../src/demo/showcase/use-showcase.ts";
import { useLiveKeystrokeP50 } from "../src/demo/timings.tsx";
import { registerEditorDemoPort } from "../src/editor-host/demo-port.ts";
import type {
  DemoEditFence,
  EditorDemoPort,
} from "../src/editor-host/demo-port.ts";
import {
  noteTypingActivity,
  resetTypingActivity,
} from "../src/editor-host/typing-activity.ts";
import { RootLayout } from "../src/root-layout.tsx";
import {
  EnvironmentProvider,
  ServicesProvider,
} from "../src/services/context.tsx";
import type { PersonServices } from "../src/services/ports.ts";
import { createShellDom } from "../src/shell/regions.tsx";
import { bindGuard, createGuard } from "../src/state/guard.ts";
import { panelsActions } from "../src/state/panels.store.ts";
import { createPersonStore } from "../src/state/person.store.ts";
import {
  selectors as showcaseSelectors,
  showcaseActions,
} from "../src/state/showcase.store.ts";
import { tourActions } from "../src/state/tour.store.ts";
import {
  MemoryStorage,
  createClock,
  fakeApi,
  testEnvironment,
  testServices,
} from "./services.fixtures.ts";
import { until } from "./sync.fixtures.ts";

withDom();
notifyManager.setScheduler((notify) => notify());

let mounted: Root | null = null;
afterEach(() => {
  act(() => {
    mounted?.unmount();
    showcaseActions.stop();
    showcaseActions.reset();
    tourActions.suppress();
    panelsActions.close("side");
    panelsActions.close("left");
  });
  resetTypingActivity();
  clearMarks();
  mounted = null;
  document.body.replaceChildren();
});

test("showcase store tracks low-frequency state, rejects stale epochs, and runs stop handlers on clearTourUiState", () => {
  bindGuard(createGuard({ flavour: "test" }));
  const stopped: number[] = [];
  const unsub = showcaseActions.registerStopHandler(() => stopped.push(1));

  try {
    const epoch1 = showcaseActions.bumpEpoch();
    showcaseActions.enterChapter(0, "showcase-true-pages:intro", epoch1);
    expect(showcaseSelectors.isActive()).toBe(true);
    expect(showcaseSelectors.get().chapterIndex).toBe(0);
    expect(showcaseSelectors.get().visitedMask).toBe(1);
    expect(showcaseSelectors.get().phase).toBe("entering");

    const epoch2 = showcaseActions.bumpEpoch();
    showcaseActions.enterChapter(2, "showcase-writers-room:intro", epoch2);
    // Stale epoch writes must be ignored cleanly
    showcaseActions.setPhase("ambient", epoch1);
    showcaseActions.setCaptionKey("stale.key", epoch1);
    expect(showcaseSelectors.get().phase).toBe("entering");
    expect(showcaseSelectors.get().captionKey).toBe(
      "showcase-writers-room:intro",
    );
    expect(showcaseSelectors.get().visitedMask).toBe(1 | (1 << 2));

    // Clean workspace teardown invokes stop handler synchronously and resets mode to idle
    showcaseActions.requestLaunch(4);
    clearTourUiState();
    expect(stopped).toEqual([1]);
    expect(showcaseSelectors.isActive()).toBe(false);
    expect(showcaseSelectors.get().phase).toBe("idle");
    expect(showcaseSelectors.get().pendingLaunchChapter).toBeNull();
  } finally {
    unsub();
  }
});

function fakeTrustedEvent(
  type: string,
  target: EventTarget,
  extra?: Record<string, unknown>,
): Event {
  const ev =
    type === "keydown"
      ? new KeyboardEvent(type, {
          bubbles: true,
          key: (extra?.key as string | undefined) ?? "a",
        })
      : new Event(type, { bubbles: true });
  Object.defineProperty(ev, "isTrusted", { value: true });
  Object.defineProperty(ev, "target", { value: target });
  Object.defineProperty(ev, "composedPath", {
    value: () => {
      const path: EventTarget[] = [];
      let cur: Node | null = target instanceof Node ? target : null;
      while (cur !== null) {
        path.push(cur);
        cur = cur.parentNode;
      }
      return path;
    },
  });
  return ev;
}

test("takeover-guard ignores synthetic events, Demo chrome, modifiers and F6, and pauses on trusted workspace input", () => {
  const demoSurface = document.createElement("div");
  demoSurface.setAttribute("data-surface", "demo");
  const demoButton = document.createElement("button");
  demoSurface.append(demoButton);

  const workspace = document.createElement("main");
  const page = document.createElement("p");
  workspace.append(page);
  document.body.append(demoSurface, workspace);

  // Untrusted synthetic events never trigger takeover
  const syntheticClick = new Event("pointerdown", { bubbles: true });
  Object.defineProperty(syntheticClick, "target", { value: page });
  expect(isWorkspaceTakeoverEvent(syntheticClick)).toBeNull();

  // Trusted events inside [data-surface="demo"] never trigger takeover
  expect(
    isWorkspaceTakeoverEvent(fakeTrustedEvent("pointerdown", demoButton)),
  ).toBeNull();
  expect(
    isWorkspaceTakeoverEvent(
      fakeTrustedEvent("keydown", demoButton, { key: "Enter" }),
    ),
  ).toBeNull();

  // Trusted modifier keys and F6 never trigger takeover
  expect(
    isWorkspaceTakeoverEvent(
      fakeTrustedEvent("keydown", page, { key: "Shift" }),
    ),
  ).toBeNull();
  expect(
    isWorkspaceTakeoverEvent(fakeTrustedEvent("keydown", page, { key: "F6" })),
  ).toBeNull();

  // Trusted workspace interactions DO trigger takeover with exact reason
  expect(isWorkspaceTakeoverEvent(fakeTrustedEvent("pointerdown", page))).toBe(
    "pointer",
  );
  expect(isWorkspaceTakeoverEvent(fakeTrustedEvent("wheel", page))).toBe(
    "wheel",
  );
  expect(
    isWorkspaceTakeoverEvent(fakeTrustedEvent("keydown", page, { key: "a" })),
  ).toBe("keyboard");

  // Guard uninstall cleans up cleanly
  const reasons: string[] = [];
  const target = new EventTarget();
  const stop = installTakeoverGuard({
    target,
    onTakeover: (reason) => reasons.push(reason),
  });
  const ev = new Event("pointerdown");
  Object.defineProperty(ev, "isTrusted", { value: true });
  target.dispatchEvent(ev);
  stop();
  target.dispatchEvent(ev);
  expect(reasons).toEqual(["pointer"]);
});

test("ShowcasePointerOverlay moves imperatively with zero React re-renders and snaps cleanly under reduced motion", async () => {
  const originalMatchMedia = window.matchMedia;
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

  let renders = 0;
  let handle: ShowcasePointerHandle | null = null;
  function Harness(): ReactNode {
    renders += 1;
    const ref = useRef<ShowcasePointerHandle | null>(null);
    return (
      <ShowcasePointerOverlay
        ref={(value) => {
          ref.current = value;
          handle = value;
        }}
      />
    );
  }

  try {
    const container = document.createElement("div");
    document.body.append(container);
    mounted = createRoot(container);
    await act(async () => {
      mounted?.render(<Harness />);
    });
    const beforeRenders = renders;
    const layer = document.querySelector<HTMLElement>("[data-demo-pointer]");
    expect(layer).not.toBeNull();
    expect(layer?.getAttribute("aria-hidden")).toBe("true");
    expect(layer?.querySelectorAll("button, a, [tabindex]").length).toBe(0);

    const targetBtn = document.createElement("button");
    document.body.append(targetBtn);

    await handle!.moveTo(320, 180, 420);
    handle!.highlight(targetBtn);
    await handle!.press();

    const cursor = document.querySelector<HTMLElement>(
      "[data-demo-pointer-cursor]",
    );
    expect(cursor?.style.transform).toBe("translate3d(320px, 180px, 0)");
    expect(cursor?.style.opacity).toBe("1");
    expect(targetBtn.hasAttribute("data-tour-ring")).toBe(true);
    // Zero React re-renders across moveTo + highlight + press
    expect(renders).toBe(beforeRenders);

    handle!.hide();
    expect(cursor?.style.opacity).toBe("0");
    expect(targetBtn.hasAttribute("data-tour-ring")).toBe(false);
    expect(renders).toBe(beforeRenders);
  } finally {
    window.matchMedia = originalMatchMedia;
  }
});

test("dom-adapters resolves all semantic targets, observes async mounts, toggles Segmented/Switch, types controlled inputs and moves folders", async () => {
  // 1. Tour aliases & sub-queries (alternate.show, details:footnotes [2], demo:connection [value])
  const altBtn = document.createElement("button");
  altBtn.setAttribute("data-tour", "alternate.show");

  const connWrap = document.createElement("div");
  connWrap.setAttribute("data-tour", "demo:connection");
  const offlineBtn = document.createElement("button");
  offlineBtn.setAttribute("value", "offline");
  offlineBtn.textContent = "Offline";
  connWrap.append(offlineBtn);

  const footnotes = document.createElement("div");
  footnotes.setAttribute("data-tour", "details:footnotes");
  const headerBtn = document.createElement("button");
  headerBtn.setAttribute("data-slot", "collapsible-trigger");
  headerBtn.setAttribute("aria-expanded", "false");
  const list = document.createElement("ol");
  const li1 = document.createElement("li");
  const fn1 = document.createElement("button");
  fn1.textContent = "Ardle Quay Harbour Book";
  li1.append(fn1);
  const li2 = document.createElement("li");
  const fn2 = document.createElement("button");
  fn2.textContent = "Harbour Pilots' Ledger, Vol. IV";
  li2.append(fn2);
  list.append(li1, li2);
  footnotes.append(headerBtn, list);

  // 2. Board card with Scene Peek pill -> clicking dispatches "i" shortcut
  const card = document.createElement("div");
  card.setAttribute("data-board-card", "c13");
  const peekPill = document.createElement("button");
  peekPill.className = "mn-board-scene-pill";
  card.append(peekPill);
  const cardKeys: string[] = [];
  card.addEventListener("keydown", (e) => cardKeys.push(e.key));

  // 3. Rundown news grid row with story + dur + prompter columns
  const rundown = document.createElement("div");
  rundown.setAttribute("data-rundown-page", "");
  const row = document.createElement("div");
  row.setAttribute("role", "row");
  const storyCell = document.createElement("div");
  storyCell.setAttribute("role", "gridcell");
  storyCell.setAttribute("data-col-id", "story");
  storyCell.textContent = "Gale warning: Wrenna ferries cancelled after eight";
  const prompterCell = document.createElement("div");
  prompterCell.setAttribute("role", "gridcell");
  prompterCell.setAttribute("data-col-id", "prompter");
  const sendBtn = document.createElement("button");
  sendBtn.textContent = "Send";
  prompterCell.append(sendBtn);
  row.append(storyCell, prompterCell);
  rundown.append(row);

  // 4. Segmented toggle (cards_switch)
  const cardsSwitch = document.createElement("div");
  cardsSwitch.setAttribute("data-tour", "cards_switch");
  const listOpt = document.createElement("button");
  listOpt.setAttribute("data-slot", "toggle-group-item");
  listOpt.setAttribute("aria-pressed", "true");
  const cardsOpt = document.createElement("button");
  cardsOpt.setAttribute("data-slot", "toggle-group-item");
  cardsOpt.setAttribute("aria-pressed", "false");
  cardsOpt.addEventListener("click", () => {
    listOpt.setAttribute("aria-pressed", "false");
    cardsOpt.setAttribute("aria-pressed", "true");
  });
  cardsSwitch.append(listOpt, cardsOpt);

  const peopleBtn = document.createElement("button");
  peopleBtn.setAttribute("data-demo-target", "people-trigger");

  const trashWrap = document.createElement("div");
  trashWrap.setAttribute("data-tour", "library:trash");
  const trashRow = document.createElement("div");
  trashRow.setAttribute("role", "button");
  trashWrap.append(trashRow);

  document.body.append(
    altBtn,
    peopleBtn,
    trashWrap,
    connWrap,
    footnotes,
    card,
    rundown,
    cardsSwitch,
  );

  expect(resolveTargetElement({ kind: "tour", id: "alternates" })).toBe(altBtn);
  expect(resolveTargetElement({ kind: "tour", id: "people_list" })).toBe(
    peopleBtn,
  );
  expect(resolveTargetElement({ kind: "tour", id: "library:trash" })).toBe(
    trashRow,
  );
  expect(
    resolveTargetElement({
      kind: "tour",
      id: "demo:connection",
      sub: "[data-value='offline']",
    }),
  ).toBe(offlineBtn);
  expect(resolveTargetElement({ kind: "tour", id: "details:footnotes" })).toBe(
    headerBtn,
  );
  expect(
    resolveTargetElement({
      kind: "tour",
      id: "details:footnotes",
      sub: "button",
    }),
  ).toBe(fn2);
  expect(
    resolveTargetElement({
      kind: "rundownCell",
      rowMatch: "Gale warning: Wrenna ferries",
      col: "prompter",
    }),
  ).toBe(sendBtn);
  expect(
    resolveTargetElement({
      kind: "rundownCell",
      rowMatch: "Gale warning: Wrenna ferries",
      col: "story",
    }),
  ).toBe(storyCell);

  clickDomElement(card, { kind: "boardCard", cardId: "c13" });
  expect(cardKeys).toEqual(["i"]);

  toggleDomElement(cardsSwitch, true);
  expect(cardsOpt.getAttribute("aria-pressed")).toBe("true");

  // 5. Bounded MutationObserver waits for async mount and disconnects cleanly on abort
  const ac = new AbortController();
  const waiting = waitForDomTarget(
    { kind: "demoTarget", id: "palette-input" },
    2000,
    ac.signal,
  );
  const input = document.createElement("input");
  input.setAttribute("data-demo-target", "palette-input");
  document.body.append(input);
  expect(await waiting).toBe(input);

  // 6. Controlled input typing + submit Enter
  const inputsSeen: string[] = [];
  const keysSeen: string[] = [];
  input.addEventListener("input", () => inputsSeen.push(input.value));
  input.addEventListener("keydown", (e) => keysSeen.push(e.key));
  const controls = document.createElement("button");
  controls.dataset.demoControls = "";
  document.body.append(controls);
  controls.focus();
  const typing = typeIntoDomControl({
    element: input,
    text: "Harbour",
    seedKey: "test-typing",
    cadence: "fast",
    speed: 1.5,
    replace: true,
    submit: true,
    sleep: async () => {},
    signal: new AbortController().signal,
  });
  const keptFocus = document.activeElement === controls;
  controls.remove();
  const typed = await typing;
  expect(keptFocus).toBe(true);
  expect(typed).toBe(true);
  expect(input.value).toBe("Harbour");
  expect(inputsSeen.at(-1)).toBe("Harbour");
  expect(keysSeen).toEqual(["Enter"]);

  // 7. Library moveProjectToFolder adapter delegates to services.folders.moveProject
  const moves: Array<{
    workspaceId: string;
    projectId: string;
    folderId: string | null;
  }> = [];
  const baseServices = testServices({ userId: "dana" });
  const services = {
    ...baseServices,
    folders: {
      ...baseServices.folders,
      async moveProject(
        workspaceId: string,
        projectId: string,
        folderId: string | null,
      ) {
        moves.push({ workspaceId, projectId, folderId });
        return { previousFolderId: null };
      },
    },
  };
  const moved = await moveLibraryProjectToFolder(services, {
    workspaceId: "medium",
    projectKey: "medium/the-lamp-room",
    folderId: "folder-features",
  });
  expect(moved).toEqual({
    projectId: seedProject("medium/the-lamp-room").projectId,
    previousFolderId: null,
  });
  expect(moves).toEqual([
    {
      workspaceId: "medium",
      projectId: seedProject("medium/the-lamp-room").projectId,
      folderId: "folder-features",
    },
  ]);
  baseServices.dispose();
});

test("useLiveKeystrokeP50 honours ADR 0031 quiet window when scripted typing calls noteTypingActivity", async () => {
  const clock = createClock();
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
  });
  const values: Array<number | null> = [];

  function Probe(): ReactNode {
    const p50 = useLiveKeystrokeP50();
    values.push(p50);
    return <span>{p50 === null ? "none" : String(p50)}</span>;
  }

  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  await act(async () => {
    mounted?.render(
      <EnvironmentProvider environment={environment}>
        <Probe />
      </EnvironmentProvider>,
    );
  });
  expect(values.at(-1)).toBeNull();

  // Record a real keystroke mark AND note recent scripted typing activity
  setMarksEnabled(true);
  mark("editor.keystroke", () => {});
  noteTypingActivity(performance.now());
  const rendersBeforePoll = values.length;

  // Poll fires inside the 1,500 ms quiet window -> zero re-renders!
  act(() => {
    clock.advance(2_000);
  });
  expect(values.length).toBe(rendersBeforePoll);

  // Once scripted typing goes quiet past 1,500 ms, next poll publishes fresh p50 cleanly
  noteTypingActivity(performance.now() - 2_000);
  act(() => {
    clock.advance(2_000);
  });
  expect(values.at(-1)).not.toBeNull();
});

test("rapid 10x Next coalescing settles cleanly on target chapter and Ch. 10 falls back to jumpox then upgrades to 2,000-page book", async () => {
  const clock = createClock();
  const local = new MemoryStorage();
  const session = new MemoryStorage();
  const demo: DemoResponse = { demo: true, seedId: "seed-1", control: null };
  let heavySeeding = true;
  const preparedIds: string[] = [];
  const writerCalls: WritersRequest[] = [];

  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    storage: local,
    tabStorage: session,
    dom: createShellDom(document),
  });
  bindGuard(environment.guard);
  const usePerson = createPersonStore(null);
  usePerson
    .getState()
    .setPerson({ token: "tok-sam", userId: "sam", name: "Sam Okafor" });

  const api = fakeApi({
    demo: async () => demo,
    prepareTour: async (id) => {
      preparedIds.push(id);
      if (id === "showcase-offline-scale" && heavySeeding) {
        return { ok: false, reason: "seeding" };
      }
      return { ok: true };
    },
    writers: async (req) => {
      writerCalls.push(req);
      return {
        count: req.count,
        asked: req.count,
        placement: req.placement,
        names: [],
        endsAt: null,
      };
    },
  });

  const rootRoute = createRootRoute({
    component: () => (
      <RootLayout api={api} fetch={fetch} usePerson={usePerson} />
    ),
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({ getParentRoute: () => rootRoute, path: "/" }),
      createRoute({ getParentRoute: () => rootRoute, path: "/s/$docId" }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/s/$docId/history",
      }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/s/$docId/prompter",
      }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/p/$projectId/board",
      }),
    ]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  router.subscribe("onResolved", ({ toLocation }) => {
    const personParam = new URLSearchParams(toLocation.searchStr).get("person");
    if (personParam === "dana") {
      usePerson
        .getState()
        .setPerson({ token: "tok-dana", userId: "dana", name: "Dana Reyes" });
    } else if (personParam === "sam") {
      usePerson
        .getState()
        .setPerson({ token: "tok-sam", userId: "sam", name: "Sam Okafor" });
    }
  });
  await router.load();
  const client = new QueryClient();
  client.setQueryData(["demo"], demo);

  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  await act(async () => {
    await Promise.all([
      import("../src/demo/demo-bar-controls.tsx"),
      import("../src/shell/shell-palette.tsx"),
    ]);
    mounted?.render(
      <QueryClientProvider client={client}>
        <EnvironmentProvider environment={environment}>
          <RouterProvider router={router} />
        </EnvironmentProvider>
      </QueryClientProvider>,
    );
  });

  const startBtn = await act(async () => {
    await until(
      () =>
        container.querySelector<HTMLButtonElement>(
          `button[aria-label='${SHOWCASE_WORDS.startTourLabel}']`,
        ) !== null,
    );
    return container.querySelector<HTMLButtonElement>(
      `button[aria-label='${SHOWCASE_WORDS.startTourLabel}']`,
    )!;
  });

  // Start Ch. 01 so the active transport rail renders, then clear preparedIds before rapid Next mashing.
  await act(async () => {
    startBtn.click();
  });
  const nextBtn = container.querySelector<HTMLButtonElement>(
    `button[aria-label='${SHOWCASE_WORDS.nextLabel}']`,
  );
  expect(nextBtn).not.toBeNull();
  preparedIds.length = 0;

  // Mash Next 9 times synchronously (Ch. 01 -> Ch. 10) and verify intermediate chapters coalesce cleanly.
  await act(async () => {
    for (let i = 0; i < 9; i += 1) {
      nextBtn?.click();
    }
    await Promise.resolve();
    await Promise.resolve();
  });

  expect(showcaseSelectors.get().chapterIndex).toBe(9);
  expect(DEMO_SHOWCASE_CHAPTERS[9]?.id).toBe("showcase-offline-scale");
  // Coalesced: intermediate Ch. 08 ("showcase-news-ready") was never prepared!
  expect(preparedIds).toEqual(["showcase-offline-scale"]);

  // Because heavy is seeding, Ch. 10 immediately enters fallback jumpox (291 pp) without stalling
  await act(async () => {
    await until(() => showcaseSelectors.get().heavyFallbackActive === true);
  });
  expect(router.state.location.pathname).toBe(
    `/s/${seedDoc("small/jumpox/manuscript").docId}`,
  );
  expect(container.textContent).toContain(SHOWCASE_WORDS.heavyPreparing);

  // Once background seeding finishes, next poll surfaces the 1-click "Open 2,000-page book" upgrade button
  heavySeeding = false;
  await act(async () => {
    clock.advance(2_600);
    await until(() => showcaseSelectors.get().heavyReady === true);
  });
  expect(container.textContent).toContain(SHOWCASE_WORDS.heavyReady);
  const upgradeBtn = [...container.querySelectorAll("button")].find(
    (b) => b.textContent === SHOWCASE_WORDS.openHeavyBook,
  );
  expect(upgradeBtn).toBeDefined();

  // Clicking "Open 2,000-page book" switches sam -> dana, tears down jumpox, and navigates to heavy/h33/manuscript
  await act(async () => {
    upgradeBtn?.click();
    await until(
      () =>
        router.state.location.pathname ===
        `/s/${seedDoc("heavy/h33/manuscript").docId}`,
    );
  });
  expect(usePerson.getState().person?.userId).toBe("dana");
  expect(showcaseSelectors.get().heavyFallbackActive).toBe(false);
  expect(writerCalls).toEqual([]);
});

function createStubEditorPort(
  docId: string,
  overrides: Partial<EditorDemoPort>,
): EditorDemoPort {
  return {
    docId,
    findBlock: () => null,
    placeCaret: () => ({ x: 100, y: 120 }),
    selectText: () => ({ x: 100, y: 120 }),
    insertBlockAfter: () => "blk-inserted",
    insertText: () => true,
    deleteBack: () => true,
    replaceRange: () => true,
    acceptAutocomplete: () => true,
    scrollToPage: async () => true,
    beginEditFence: () => ({ docId, blocks: new Map() }),
    revertEditFence: () => {},
    ...overrides,
  };
}

test("clickDomElement keeps library-folder-scripted & board-storylines open and closes menu on board-filter-c uncheck", () => {
  const folderBtn = document.createElement("button");
  folderBtn.dataset.demoTarget = "library-folder-scripted";
  folderBtn.setAttribute("aria-expanded", "true");
  let folderClicks = 0;
  folderBtn.addEventListener("click", () => {
    folderClicks += 1;
  });

  const storylinesBtn = document.createElement("button");
  storylinesBtn.dataset.demoTarget = "board-storylines";
  storylinesBtn.setAttribute("aria-expanded", "true");
  let storylinesClicks = 0;
  storylinesBtn.addEventListener("click", () => {
    storylinesClicks += 1;
  });

  const filterC = document.createElement("div");
  filterC.dataset.demoTarget = "board-filter-c";
  filterC.setAttribute("aria-checked", "false");
  let filterClicks = 0;
  let escapeCount = 0;
  filterC.addEventListener("click", () => {
    filterClicks += 1;
  });
  filterC.addEventListener("keydown", (event) => {
    if (event.key === "Escape") escapeCount += 1;
  });

  document.body.append(folderBtn, storylinesBtn, filterC);

  // Already expanded Scripted folder skips click on replay; collapsed folder clicks normally.
  expect(
    clickDomElement(folderBtn, {
      kind: "demoTarget",
      id: "library-folder-scripted",
    }),
  ).toBe(true);
  expect(folderClicks).toBe(0);
  folderBtn.setAttribute("aria-expanded", "false");
  expect(
    clickDomElement(folderBtn, {
      kind: "demoTarget",
      id: "library-folder-scripted",
    }),
  ).toBe(true);
  expect(folderClicks).toBe(1);

  // Already expanded Storylines trigger skips click; closed trigger clicks normally.
  expect(
    clickDomElement(storylinesBtn, {
      kind: "demoTarget",
      id: "board-storylines",
    }),
  ).toBe(true);
  expect(storylinesClicks).toBe(0);
  storylinesBtn.setAttribute("aria-expanded", "false");
  storylinesBtn.setAttribute("data-popup-open", "");
  expect(
    clickDomElement(storylinesBtn, {
      kind: "demoTarget",
      id: "board-storylines",
    }),
  ).toBe(true);
  expect(storylinesClicks).toBe(0);
  storylinesBtn.removeAttribute("data-popup-open");
  expect(
    clickDomElement(storylinesBtn, {
      kind: "demoTarget",
      id: "board-storylines",
    }),
  ).toBe(true);
  expect(storylinesClicks).toBe(1);

  // Toggling Storyline C on does not dispatch Escape; toggling back off closes the menu with Escape.
  expect(
    clickDomElement(filterC, { kind: "demoTarget", id: "board-filter-c" }),
  ).toBe(true);
  expect(filterClicks).toBe(1);
  expect(escapeCount).toBe(0);

  filterC.setAttribute("aria-checked", "true");
  expect(
    clickDomElement(filterC, { kind: "demoTarget", id: "board-filter-c" }),
  ).toBe(true);
  expect(filterClicks).toBe(2);
  expect(escapeCount).toBe(1);
});

test("Ch. 05 revertEditFence runs on captured EditorDemoPort even after EditorHost unmounts", async () => {
  const longNightDocId = seedDoc("medium/the-long-night/script").docId;
  const clock = createClock();
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    storage: new MemoryStorage(),
    tabStorage: new MemoryStorage(),
    dom: createShellDom(document),
  });
  bindGuard(environment.guard);
  const services = testServices({
    userId: "priya",
    api: fakeApi(),
    environment,
  });
  environment.personServices.set(services);
  environment.shellState.set({
    ...environment.shellState.get(),
    screen: "document",
    docId: longNightDocId,
  });

  const pageLock = document.createElement("div");
  pageLock.dataset.tour = "page_lock";
  document.body.append(pageLock);

  const reverted: DemoEditFence[] = [];
  let createdFence: DemoEditFence | null = null;
  let insertedCount = 0;
  const unregister = registerEditorDemoPort(
    createStubEditorPort(longNightDocId, {
      findBlock: () => ({
        blockId: "p18-anchor",
        rect: { x: 40, y: 80, width: 200, height: 24 },
      }),
      beginEditFence: () => {
        createdFence = { docId: longNightDocId, blocks: new Map() };
        return createdFence;
      },
      insertBlockAfter: (_after, _el, fence) => {
        insertedCount += 1;
        const id = `pink-${insertedCount}`;
        fence.blocks.set(id, {
          kind: "inserted",
          blockId: id,
          expectedText: "",
        });
        return id;
      },
      revertEditFence: (fence) => {
        reverted.push(fence);
      },
    }),
  );

  let controller: ReturnType<typeof useShowcase> | null = null;
  const Harness = (): ReactNode => {
    const pointerRef = useRef<ShowcasePointerHandle | null>(null);
    controller = useShowcase({
      person: { token: "tok-priya", userId: "priya", name: "Priya Nair" },
      control: null,
      connection: null,
      pointerRef,
      closePopovers: () => {},
    });
    return null;
  };

  const rootRoute = createRootRoute({ component: Harness });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({ getParentRoute: () => rootRoute, path: "/" }),
      createRoute({ getParentRoute: () => rootRoute, path: "/s/$docId" }),
    ]),
    history: createMemoryHistory({ initialEntries: [`/s/${longNightDocId}`] }),
  });
  await router.load();
  const client = new QueryClient();
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  await act(async () => {
    mounted?.render(
      <QueryClientProvider client={client}>
        <EnvironmentProvider environment={environment}>
          <ServicesProvider services={services}>
            <RouterProvider router={router} />
          </ServicesProvider>
        </EnvironmentProvider>
      </QueryClientProvider>,
    );
  });

  // Launch Ch. 05 (index 4: showcase-locked-pages) and advance until the first fenced block is written
  await act(async () => {
    controller?.goTo(4);
    for (let i = 0; i < 40; i += 1) {
      if (insertedCount > 0) break;
      clock.advance(200);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  });
  expect(createdFence).not.toBeNull();
  expect(insertedCount).toBeGreaterThan(0);

  // Unmount EditorHost (simulating production.issue navigating to /send/issue) BEFORE tearing down Ch. 05
  unregister();
  act(() => {
    controller?.stop();
  });
  expect(reverted).toEqual([createdFence!]);
});

test("Ch. 03 opens closed Comments panel immediately, auto-opens wheelhouse thread, passes caret_scene afterBlockId, and restores Ida on teardown", async () => {
  const slackWaterDocId = seedDoc("medium/harbour-lights/205").docId;
  const clock = createClock();
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    storage: new MemoryStorage(),
    tabStorage: new MemoryStorage(),
    dom: createShellDom(document),
  });
  bindGuard(environment.guard);

  const idaBlockId = "ida-blk-6";
  const crdtDoc = scriptDocFromJSON({
    type: "doc",
    content: [
      {
        type: "section",
        content: [
          {
            type: "block",
            attrs: { id: idaBlockId, element: "dialogue" },
            content: [{ type: "text", text: "Original wheelhouse line." }],
          },
        ],
      },
    ],
  });

  let closedHandles = 0;
  const writerCalls: WritersRequest[] = [];
  const baseServices = testServices({
    userId: "dana",
    api: fakeApi({
      writers: async (req) => {
        writerCalls.push(req);
        return {
          count: req.count,
          asked: req.count,
          placement: req.placement,
          names: [],
          endsAt: null,
        };
      },
    }),
    environment,
  });
  const services = {
    ...baseServices,
    openHandle: async (docId: string) => {
      if (docId === slackWaterDocId) {
        return {
          doc: () => crdtDoc,
          close: async () => {
            closedHandles += 1;
          },
        } as unknown as Awaited<ReturnType<typeof baseServices.openHandle>>;
      }
      return baseServices.openHandle(docId);
    },
  };
  environment.personServices.set(services);
  environment.shellState.set({
    ...environment.shellState.get(),
    screen: "document",
    docId: slackWaterDocId,
  });

  // Mount Ch. 03 interactive targets: alternates trigger + alt-use-1 (mutates CrdtDoc) + lazy Comments side panel
  const altTrigger = document.createElement("button");
  altTrigger.dataset.tour = "alternate.show";
  const altUse1 = document.createElement("button");
  altUse1.dataset.demoTarget = "alt-use-1";
  altUse1.addEventListener("click", () => {
    const live = readBlocks(crdtDoc, new Set([idaBlockId])).get(idaBlockId);
    const current = (live?.content ?? []).map((n) => n.text).join("");
    scriptBody(crdtDoc).write((w) => {
      w.deleteText(idaBlockId, 0, current.length);
      w.insertText(idaBlockId, 0, "Alternate wheelhouse line.");
    });
  });
  const panelHost = document.createElement("div");
  document.body.append(altTrigger, altUse1, panelHost);

  // Side panel starts CLOSED — verify clicking tab:comments opens it immediately (0 ms panel wait) and mounts ThreadRow.
  let popoverOpenedViaThreadRow = false;
  let commentResolved = false;
  const mountCommentsPanel = (): void => {
    if (panelHost.querySelector("[data-tour='tab:comments']") !== null) return;
    const tabBtn = document.createElement("button");
    tabBtn.dataset.tour = "tab:comments";
    const list = document.createElement("div");
    list.setAttribute("role", "list");
    const item = document.createElement("div");
    item.setAttribute("role", "listitem");
    const rowBtn = document.createElement("button");
    rowBtn.className = "mn-thread-row";
    rowBtn.textContent = "Trim the second wheelhouse beat";
    rowBtn.addEventListener("click", () => {
      popoverOpenedViaThreadRow = true;
      const input = document.createElement("textarea");
      input.dataset.demoTarget = "comment-reply-input";
      const submit = document.createElement("button");
      submit.dataset.demoTarget = "comment-submit";
      const resolve = document.createElement("button");
      resolve.dataset.demoTarget = "comment-resolve";
      resolve.addEventListener("click", () => {
        commentResolved = true;
      });
      panelHost.append(input, submit, resolve);
    });
    item.append(rowBtn);
    list.append(item);
    panelHost.append(tabBtn, list);
  };

  const unsubPanels = panelsActions.subscribe(() => {
    if (panelsActions.get().side.tab === "comments") {
      mountCommentsPanel();
    }
  });

  let placed = 0;
  const unregister = registerEditorDemoPort(
    createStubEditorPort(slackWaterDocId, {
      placeCaret: () => {
        placed++;
        return { x: 100, y: 120 };
      },
      findBlock: (match) =>
        match.afterCharacter === "IDA"
          ? {
              blockId: idaBlockId,
              rect: { x: 40, y: 120, width: 220, height: 24 },
            }
          : null,
    }),
  );

  let controller: ReturnType<typeof useShowcase> | null = null;
  let closePopoversCount = 0;
  const Harness = (): ReactNode => {
    const pointerRef = useRef<ShowcasePointerHandle | null>(null);
    controller = useShowcase({
      person: { token: "tok-dana", userId: "dana", name: "Dana Reyes" },
      control: null,
      connection: null,
      pointerRef,
      closePopovers: () => {
        closePopoversCount += 1;
      },
    });
    return null;
  };

  const rootRoute = createRootRoute({ component: Harness });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({ getParentRoute: () => rootRoute, path: "/" }),
      createRoute({ getParentRoute: () => rootRoute, path: "/s/$docId" }),
    ]),
    history: createMemoryHistory({ initialEntries: [`/s/${slackWaterDocId}`] }),
  });
  await router.load();
  const client = new QueryClient();
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  await act(async () => {
    mounted?.render(
      <QueryClientProvider client={client}>
        <EnvironmentProvider environment={environment}>
          <ServicesProvider services={services}>
            <RouterProvider router={router} />
          </ServicesProvider>
        </EnvironmentProvider>
      </QueryClientProvider>,
    );
  });

  // Run Ch. 03 (index 2: showcase-writers-room) to completion under fake clock
  const controls = document.createElement("div");
  controls.dataset.demoControls = "";
  document.body.append(controls);
  await act(async () => {
    controller?.goTo(2);
    for (let i = 0; i < 20; i++) {
      clock.advance(250);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    const before = placed;
    controls.remove();
    expect(before).toBe(0);
    for (
      let i = 0;
      i < 160 && showcaseSelectors.get().phase !== "ambient";
      i += 1
    ) {
      clock.advance(250);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  });

  expect(placed).toBe(1);
  expect(popoverOpenedViaThreadRow).toBe(true);
  expect(commentResolved).toBe(true);
  expect(
    writerCalls.some(
      (req) =>
        req.placement === "caret_scene" && req.afterBlockId === idaBlockId,
    ),
  ).toBe(true);

  // Confirm alt-use-1 mutated the doc while active, then verify teardown restores Ida's original text & closes handle
  const duringText = (
    readBlocks(crdtDoc, new Set([idaBlockId])).get(idaBlockId)?.content ?? []
  )
    .map((n) => n.text)
    .join("");
  expect(duringText).toBe("Alternate wheelhouse line.");

  act(() => {
    controller?.stop();
  });

  const restoredText = (
    readBlocks(crdtDoc, new Set([idaBlockId])).get(idaBlockId)?.content ?? []
  )
    .map((n) => n.text)
    .join("");
  expect(restoredText).toBe("Original wheelhouse line.");
  expect(closedHandles).toBe(1);
  expect(writerCalls.at(-1)?.count).toBe(0);
  expect(closePopoversCount).toBeGreaterThan(0);

  unsubPanels();
  unregister();
});

test("Ch. 02 pressKey(Escape) closes controlled ShowcaseRail popovers", async () => {
  const clock = createClock();
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    storage: new MemoryStorage(),
    tabStorage: new MemoryStorage(),
    dom: createShellDom(document),
  });
  bindGuard(environment.guard);
  const services = testServices({
    userId: "dana",
    api: fakeApi(),
    environment,
  });
  environment.personServices.set(services);

  // Mount Ch. 02 targets up through library-search + Escape so pressKey("Escape") executes.
  const folderBtn = document.createElement("button");
  folderBtn.dataset.demoTarget = "library-folder-scripted";
  folderBtn.setAttribute("aria-expanded", "true");
  const projRow = document.createElement("div");
  projRow.dataset.demoTarget = "library-project-lamp-room";
  const featRow = document.createElement("div");
  featRow.dataset.demoTarget = "library-folder-features";
  const favBtn = document.createElement("button");
  favBtn.dataset.tour = "library:favourites";
  const privBtn = document.createElement("button");
  privBtn.dataset.tour = "library:private";
  const searchInput = document.createElement("input");
  searchInput.dataset.demoTarget = "library-search";
  const trashBtn = document.createElement("button");
  trashBtn.dataset.tour = "library:trash";
  document.body.append(
    folderBtn,
    projRow,
    featRow,
    favBtn,
    privBtn,
    searchInput,
    trashBtn,
  );

  let controller: ReturnType<typeof useShowcase> | null = null;
  let closePopoversCount = 0;
  const Harness = (): ReactNode => {
    const pointerRef = useRef<ShowcasePointerHandle | null>(null);
    controller = useShowcase({
      person: { token: "tok-dana", userId: "dana", name: "Dana Reyes" },
      control: null,
      connection: null,
      pointerRef,
      closePopovers: () => {
        closePopoversCount += 1;
      },
    });
    return null;
  };

  const rootRoute = createRootRoute({ component: Harness });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({ getParentRoute: () => rootRoute, path: "/" }),
    ]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();
  const client = new QueryClient();
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  await act(async () => {
    mounted?.render(
      <QueryClientProvider client={client}>
        <EnvironmentProvider environment={environment}>
          <ServicesProvider services={services}>
            <RouterProvider router={router} />
          </ServicesProvider>
        </EnvironmentProvider>
      </QueryClientProvider>,
    );
  });

  // Start Ch. 02 (index 1: showcase-organise-studio); record closePopovers calls after initial entry teardown.
  await act(async () => {
    controller?.goTo(1);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  const countAfterEntry = closePopoversCount;

  await act(async () => {
    for (
      let i = 0;
      i < 160 && showcaseSelectors.get().phase !== "ambient";
      i += 1
    ) {
      clock.advance(250);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  });

  // pressKey("Escape") on library-search must have invoked closePopovers at least once during playback.
  expect(closePopoversCount).toBeGreaterThan(countAfterEntry);
});

test("useShowcase stays alive across ServicesProvider person switches and flushes reverted fenced edits before switching person", async () => {
  const longNightDocId = seedDoc("medium/the-long-night/script").docId;
  const clock = createClock();
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    storage: new MemoryStorage(),
    tabStorage: new MemoryStorage(),
    dom: createShellDom(document),
  });
  bindGuard(environment.guard);

  const waitingState = createValue({
    link: "online" as const,
    synced: false,
    neverSynced: false,
    waiting: 1,
    parked: null,
    side: [] as readonly never[],
    lastSyncedAt: null,
  });
  let flushedBeforeNavigate = false;
  let closeCount = 0;

  const priyaServices: PersonServices = {
    ...testServices({ userId: "priya", api: fakeApi(), environment }),
    openHandle: async () =>
      ({
        status: waitingState,
        close: async () => {
          closeCount += 1;
        },
      }) as unknown as Awaited<ReturnType<PersonServices["openHandle"]>>,
  };
  const danaServices = testServices({
    userId: "dana",
    api: fakeApi(),
    environment,
  });
  environment.personServices.set(priyaServices);
  environment.shellState.set({
    screen: "document",
    docId: longNightDocId,
    panels: { left: null, side: null },
    historyPresent: false,
    spaceBeforeSet: false,
  });

  const pageLock = document.createElement("div");
  pageLock.dataset.tour = "page_lock";
  document.body.append(pageLock);

  let reverted = 0;
  let fenceStarted = false;
  const unregister = registerEditorDemoPort(
    createStubEditorPort(longNightDocId, {
      findBlock: () => ({
        blockId: "blk-adeyemi",
        rect: { x: 100, y: 120, width: 320, height: 22 },
      }),
      beginEditFence: () => {
        fenceStarted = true;
        return {
          docId: longNightDocId,
          blocks: new Map([
            [
              "blk-demo",
              { kind: "inserted", blockId: "blk-demo", expectedText: "demo" },
            ],
          ]),
        };
      },
      revertEditFence: () => {
        reverted += 1;
      },
    }),
  );

  let controller: ReturnType<typeof useShowcase> | null = null;
  const Harness = (): ReactNode => {
    const pointerRef = useRef<ShowcasePointerHandle | null>(null);
    controller = useShowcase({
      person: { token: "tok-priya", userId: "priya", name: "Priya Nair" },
      control: null,
      connection: null,
      pointerRef,
      closePopovers: () => {},
    });
    return null;
  };

  const rootRoute = createRootRoute({ component: Harness });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({ getParentRoute: () => rootRoute, path: "/s/$docId" }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/s/$docId/history",
      }),
    ]),
    history: createMemoryHistory({
      initialEntries: [`/s/${longNightDocId}`],
    }),
  });
  await router.load();
  const originalNavigate = router.navigate.bind(router);
  router.navigate = (async (opts: Parameters<typeof router.navigate>[0]) => {
    if (String(opts.href ?? "").includes("/history")) {
      flushedBeforeNavigate = waitingState.get().waiting === 0;
    }
    return originalNavigate(opts);
  }) as typeof router.navigate;

  const client = new QueryClient();
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  const renderWith = async (svc: PersonServices): Promise<void> => {
    await act(async () => {
      mounted?.render(
        <QueryClientProvider client={client}>
          <EnvironmentProvider environment={environment}>
            <ServicesProvider services={svc}>
              <RouterProvider router={router} />
            </ServicesProvider>
          </EnvironmentProvider>
        </QueryClientProvider>,
      );
    });
  };
  await renderWith(priyaServices);

  // Start Ch. 05 (priya) and let fenced edit begin
  await act(async () => {
    controller?.goTo(4);
    for (let i = 0; i < 60; i += 1) {
      if (fenceStarted) break;
      clock.advance(250);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  });
  expect(fenceStarted).toBe(true);
  expect(showcaseSelectors.get().chapterIndex).toBe(4);
  expect(showcaseSelectors.get().mode).toBe("active");

  // Re-rendering ServicesProvider with a new PersonServices reference must NOT abort the active chapter
  await renderWith({ ...priyaServices });
  expect(showcaseSelectors.get().mode).toBe("active");

  // Switching to Ch. 06 (dana) reverts the fence and waits for Priya's handle waiting -> 0 before navigating
  const switchPromise = act(async () => {
    controller?.goTo(5);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(reverted).toBe(1);
    expect(flushedBeforeNavigate).toBe(false);
    waitingState.set({ ...waitingState.get(), waiting: 0, synced: true });
    environment.personServices.set(danaServices);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  await switchPromise;

  expect(flushedBeforeNavigate).toBe(true);
  expect(closeCount).toBe(1);
  unregister();
});

test("ShowcasePointerOverlay shows Spotlight Frame + floating action callout with zero re-renders, glides onto editorBlock typing targets, and hides both immediately on takeover", async () => {
  const originalMatchMedia = window.matchMedia;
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

  const clock = createClock();
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    storage: new MemoryStorage(),
    tabStorage: new MemoryStorage(),
    dom: createShellDom(document),
  });
  bindGuard(environment.guard);
  const services = testServices({ userId: "sam", api: fakeApi(), environment });
  environment.personServices.set(services);
  const ekboDocId = seedDoc("small/every-key-but-one/script").docId;
  environment.shellState.set({
    screen: "document",
    docId: ekboDocId,
    panels: { left: null, side: null },
    historyPresent: false,
    spaceBeforeSet: false,
  });

  const pageRegion = document.createElement("div");
  pageRegion.setAttribute("data-region", "page");
  Object.defineProperty(pageRegion, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      left: 0,
      top: 60,
      width: 1000,
      height: 700,
      right: 1000,
      bottom: 760,
      x: 0,
      y: 60,
      toJSON: () => ({}),
    }),
  });
  const blk = document.createElement("p");
  blk.className = "el el-dialogue";
  blk.setAttribute("data-id", "blk-ekbo-dlg");
  blk.textContent = "Two strings that have stopped arguing.";
  Object.defineProperty(blk, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      left: 240,
      top: 260,
      width: 420,
      height: 24,
      right: 660,
      bottom: 284,
      x: 240,
      y: 260,
      toJSON: () => ({}),
    }),
  });
  const insertedBlk = document.createElement("p");
  insertedBlk.className = "el el-dialogue";
  insertedBlk.setAttribute("data-id", "blk-ekbo-new");
  Object.defineProperty(insertedBlk, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      left: 260,
      top: 320,
      width: 400,
      height: 24,
      right: 660,
      bottom: 344,
      x: 260,
      y: 320,
      toJSON: () => ({}),
    }),
  });
  pageRegion.append(blk, insertedBlk);

  // Place autocomplete option far from the editor block to prove typing glides back onto the typed block.
  const autocompleteBox = document.createElement("div");
  autocompleteBox.setAttribute("role", "listbox");
  const lilyOption = document.createElement("button");
  lilyOption.setAttribute("role", "option");
  lilyOption.textContent = "LILY";
  Object.defineProperty(lilyOption, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      left: 880,
      top: 80,
      width: 100,
      height: 28,
      right: 980,
      bottom: 108,
      x: 880,
      y: 80,
      toJSON: () => ({}),
    }),
  });
  autocompleteBox.append(lilyOption);
  document.body.append(pageRegion, autocompleteBox);

  let insertedTypingCount = 0;
  const unregister = registerEditorDemoPort(
    createStubEditorPort(ekboDocId, {
      findBlock: () => ({
        blockId: "blk-ekbo-dlg",
        rect: { x: 240, y: 260, width: 420, height: 24 },
      }),
      insertBlockAfter: () => "blk-ekbo-new",
      insertText: (blockId) => {
        if (blockId === "blk-ekbo-new") insertedTypingCount += 1;
        return true;
      },
      placeCaret: () => ({ x: 480, y: 272 }),
    }),
  );

  let controller: ReturnType<typeof useShowcase> | null = null;
  let renders = 0;
  const Harness = (): ReactNode => {
    renders += 1;
    const pointerRef = useRef<ShowcasePointerHandle | null>(null);
    controller = useShowcase({
      person: { token: "tok-sam", userId: "sam", name: "Sam Okafor" },
      control: null,
      connection: null,
      pointerRef,
      closePopovers: () => {},
    });
    return <ShowcasePointerOverlay ref={pointerRef} />;
  };

  try {
    const rootRoute = createRootRoute({ component: Harness });
    const router = createRouter({
      routeTree: rootRoute.addChildren([
        createRoute({ getParentRoute: () => rootRoute, path: "/s/$docId" }),
      ]),
      history: createMemoryHistory({ initialEntries: [`/s/${ekboDocId}`] }),
    });
    await router.load();

    const container = document.createElement("div");
    document.body.append(container);
    mounted = createRoot(container);

    await act(async () => {
      mounted?.render(
        <QueryClientProvider client={new QueryClient()}>
          <EnvironmentProvider environment={environment}>
            <ServicesProvider services={services}>
              <RouterProvider router={router} />
            </ServicesProvider>
          </EnvironmentProvider>
        </QueryClientProvider>,
      );
    });

    // Advance Ch. 01 past LILY autocomplete click (930, 94) into dialogue typing on blk-ekbo-new (480, 332)
    await act(async () => {
      controller?.goTo(0);
      for (let i = 0; i < 40; i += 1) {
        if (insertedTypingCount >= 4) break;
        clock.advance(120);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    });

    const spotlightLayer = document.querySelector<HTMLElement>(
      "[data-tour-spotlight-layer]",
    );
    const calloutText = document.querySelector<HTMLElement>(
      "[data-tour-callout-text]",
    );
    const cursor = document.querySelector<HTMLElement>(
      "[data-demo-pointer-cursor]",
    );
    expect(insertedTypingCount).toBeGreaterThanOrEqual(4);
    expect(spotlightLayer?.getAttribute("data-visible")).toBe("true");
    expect(spotlightLayer?.getAttribute("data-source")).toBe("showcase");
    expect((calloutText?.textContent ?? "").length).toBeGreaterThan(0);
    expect(cursor?.style.opacity).toBe("1");
    // Gliding pointer moved off autocomplete (930, 94) onto the live typing block (480, 332)
    expect(cursor?.style.transform).toBe("translate3d(480px, 332px, 0)");

    // Trusted workspace pointerdown triggers "Your turn" takeover and hides BOTH pointer and spotlight immediately
    const rendersBeforeTakeover = renders;
    await act(async () => {
      const takeoverEv = new Event("pointerdown", {
        bubbles: true,
        composed: true,
      });
      Object.defineProperty(takeoverEv, "isTrusted", { value: true });
      blk.dispatchEvent(takeoverEv);
    });
    expect(showcaseSelectors.get().phase).toBe("paused_user_takeover");
    expect(cursor?.style.opacity).toBe("0");
    expect(spotlightLayer?.getAttribute("data-visible")).toBe("false");
    expect(renders).toBeGreaterThanOrEqual(rendersBeforeTakeover);
  } finally {
    window.matchMedia = originalMatchMedia;
    unregister();
    services.dispose();
  }
});

test("Chapter 11 automated theme and palette auditions run inside beginDemoAppearanceSuspend and restore the visitor's pinned theme on exit", async () => {
  const originalMatchMedia = window.matchMedia;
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

  const clock = createClock();
  const tabStorage = new MemoryStorage();
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    storage: new MemoryStorage(),
    tabStorage,
    dom: createShellDom(document),
  });
  bindGuard(environment.guard);

  const services = testServices({
    userId: "dana",
    api: fakeApi(),
    environment,
  });
  try {
    await services.ready;
    services.settings.set("appearance.theme", "light");
    services.settings.set("appearance.palette", "studio");
    writeDemoAppearance(tabStorage, { theme: "light", palette: "studio" });

    // Mirror usePersonServices pin listener: writes to tabStorage ONLY when !isDemoAppearanceSuspended().
    const seenThemes: string[] = [];
    const seenPalettes: string[] = [];
    const unsubTheme = services.settings.subscribe("appearance.theme", () => {
      const next = services.settings.get("appearance.theme");
      seenThemes.push(next);
      if (!isDemoAppearanceSuspended()) {
        writeDemoAppearance(tabStorage, { theme: next });
      }
    });
    const unsubPalette = services.settings.subscribe(
      "appearance.palette",
      () => {
        const next = services.settings.get("appearance.palette");
        seenPalettes.push(next);
        if (!isDemoAppearanceSuspended()) {
          writeDemoAppearance(tabStorage, { palette: next });
        }
      },
    );
    environment.personServices.set(services);

    const paletteBtn = document.createElement("button");
    paletteBtn.setAttribute("data-tour", "app.palette");
    const paletteInput = document.createElement("input");
    paletteInput.setAttribute("data-demo-target", "palette-input");
    const paletteGem = document.createElement("button");
    paletteGem.setAttribute("data-demo-target", "palette-gem");
    document.body.append(paletteBtn, paletteInput, paletteGem);

    const doc205 = seedDoc("medium/harbour-lights/205").docId;
    let controller: ReturnType<typeof useShowcase> | null = null;
    const Harness = (): ReactNode => {
      const pointerRef = useRef<ShowcasePointerHandle | null>(null);
      controller = useShowcase({
        person: { token: "tok-dana", userId: "dana", name: "Dana Reyes" },
        control: null,
        connection: null,
        pointerRef,
        closePopovers: () => {},
      });
      return <ShowcasePointerOverlay ref={pointerRef} />;
    };

    const rootRoute = createRootRoute({ component: Harness });
    const router = createRouter({
      routeTree: rootRoute.addChildren([
        createRoute({ getParentRoute: () => rootRoute, path: "/s/$docId" }),
      ]),
      history: createMemoryHistory({ initialEntries: [`/s/${doc205}`] }),
    });
    await router.load();
    const container = document.createElement("div");
    document.body.append(container);
    mounted = createRoot(container);

    await act(async () => {
      mounted?.render(
        <QueryClientProvider client={new QueryClient()}>
          <EnvironmentProvider environment={environment}>
            <ServicesProvider services={services}>
              <RouterProvider router={router} />
            </ServicesProvider>
          </EnvironmentProvider>
        </QueryClientProvider>,
      );
    });

    // Run Chapter 11 (index 10: showcase-commands-themes) through clothbound -> nightfreq -> dark
    await act(async () => {
      controller?.goTo(10);
      for (
        let i = 0;
        i < 160 && showcaseSelectors.get().phase !== "ambient";
        i += 1
      ) {
        clock.advance(250);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    });

    expect(seenPalettes).toContain("clothbound");
    expect(seenPalettes).toContain("nightfreq");
    expect(seenThemes).toContain("dark");
    // Tab pin was NEVER overwritten by Ch. 11's automated audition!
    expect(readDemoAppearance(tabStorage)).toEqual({
      theme: "light",
      palette: "studio",
    });
    expect(isDemoAppearanceSuspended()).toBe(false);

    // Stopping / leaving Ch. 11 cleanly restores the visitor's pinned Light / Studio appearance
    await act(async () => {
      controller?.stop();
    });
    expect(services.settings.get("appearance.theme")).toBe("light");
    expect(services.settings.get("appearance.palette")).toBe("studio");
    expect(readDemoAppearance(tabStorage)).toEqual({
      theme: "light",
      palette: "studio",
    });
    expect(isDemoAppearanceSuspended()).toBe(false);

    unsubTheme();
    unsubPalette();
  } finally {
    window.matchMedia = originalMatchMedia;
    services.dispose();
  }
});

test("Chapter 11 Replay with async document.startViewTransition restores synchronously and never leaks dark/nightfreq as the baseline", async () => {
  const originalMatchMedia = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;

  const pendingVtCallbacks: (() => void)[] = [];
  const vtProp = "startViewTransition";
  const originalStartVt: unknown = Reflect.get(document, vtProp);
  Reflect.set(document, vtProp, (cb: () => void) => {
    let skipped = false;
    const { promise: done, resolve } = Promise.withResolvers<void>();
    pendingVtCallbacks.push(() => {
      if (!skipped) cb();
      resolve();
    });
    return {
      ready: done,
      updateCallbackDone: done,
      finished: done,
      skipTransition() {
        skipped = true;
        resolve();
      },
    };
  });

  const clock = createClock();
  const tabStorage = new MemoryStorage();
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    storage: new MemoryStorage(),
    tabStorage,
    dom: createShellDom(document),
  });
  bindGuard(environment.guard);

  const baseServices = testServices({
    userId: "dana",
    api: fakeApi(),
    environment,
  });
  const userIndexId = indexDocId("user", "dana");
  const userIndexStatus = createValue({
    link: "online" as const,
    synced: false,
    saved: true,
    neverSynced: false,
    waiting: 0,
    parked: null,
    side: [] as readonly never[],
    lastSyncedAt: null,
  });
  const flushedDocIds: string[] = [];
  const services: PersonServices = {
    ...baseServices,
    openHandle: async (docId) => {
      if (docId === userIndexId) {
        flushedDocIds.push(docId);
        return {
          status: userIndexStatus,
          close: async () => {},
        } as unknown as Awaited<ReturnType<PersonServices["openHandle"]>>;
      }
      return baseServices.openHandle(docId);
    },
  };

  try {
    await services.ready;
    services.settings.set("appearance.theme", "light");
    services.settings.set("appearance.palette", "studio");
    writeDemoAppearance(tabStorage, { theme: "light", palette: "studio" });

    const unsubTheme = services.settings.subscribe("appearance.theme", () => {
      if (!isDemoAppearanceSuspended()) {
        writeDemoAppearance(tabStorage, {
          theme: services.settings.get("appearance.theme"),
        });
      }
    });
    const unsubPalette = services.settings.subscribe(
      "appearance.palette",
      () => {
        if (!isDemoAppearanceSuspended()) {
          writeDemoAppearance(tabStorage, {
            palette: services.settings.get("appearance.palette"),
          });
        }
      },
    );
    environment.personServices.set(services);

    const paletteBtn = document.createElement("button");
    paletteBtn.setAttribute("data-tour", "app.palette");
    const paletteInput = document.createElement("input");
    paletteInput.setAttribute("data-demo-target", "palette-input");
    const paletteGem = document.createElement("button");
    paletteGem.setAttribute("data-demo-target", "palette-gem");
    document.body.append(paletteBtn, paletteInput, paletteGem);

    const doc205 = seedDoc("medium/harbour-lights/205").docId;
    let controller: ReturnType<typeof useShowcase> | null = null;
    const Harness = (): ReactNode => {
      const pointerRef = useRef<ShowcasePointerHandle | null>(null);
      controller = useShowcase({
        person: { token: "tok-dana", userId: "dana", name: "Dana Reyes" },
        control: null,
        connection: null,
        pointerRef,
        closePopovers: () => {},
      });
      return null;
    };

    const rootRoute = createRootRoute({ component: Harness });
    const router = createRouter({
      routeTree: rootRoute.addChildren([
        createRoute({ getParentRoute: () => rootRoute, path: "/s/$docId" }),
      ]),
      history: createMemoryHistory({ initialEntries: [`/s/${doc205}`] }),
    });
    await router.load();
    const container = document.createElement("div");
    document.body.append(container);
    mounted = createRoot(container);

    await act(async () => {
      mounted?.render(
        <QueryClientProvider client={new QueryClient()}>
          <EnvironmentProvider environment={environment}>
            <ServicesProvider services={services}>
              <RouterProvider router={router} />
            </ServicesProvider>
          </EnvironmentProvider>
        </QueryClientProvider>,
      );
    });

    const flushPendingVt = (): void => {
      while (pendingVtCallbacks.length > 0) {
        pendingVtCallbacks.shift()?.();
      }
    };

    // First Ch. 11 run reaches nightfreq + dark asynchronously through startViewTransition
    await act(async () => {
      controller?.goTo(10);
      for (
        let i = 0;
        i < 160 && showcaseSelectors.get().phase !== "ambient";
        i += 1
      ) {
        flushPendingVt();
        clock.advance(250);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      flushPendingVt();
    });
    expect(services.settings.get("appearance.theme")).toBe("dark");
    expect(services.settings.get("appearance.palette")).toBe("nightfreq");

    // Replay Ch. 11: synchronous teardown MUST restore light/studio BEFORE the new run captures prevTheme/prevPalette,
    // AND flush indexDocId("user", "dana") even when waiting === 0 (Y.Map index doc) until synced === true
    await act(async () => {
      flushedDocIds.length = 0;
      userIndexStatus.set({ ...userIndexStatus.get(), synced: false });
      controller?.replay();
      await Promise.resolve();
      await Promise.resolve();
      userIndexStatus.set({ ...userIndexStatus.get(), synced: true });
      for (
        let i = 0;
        i < 160 && showcaseSelectors.get().phase !== "ambient";
        i += 1
      ) {
        flushPendingVt();
        clock.advance(250);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      flushPendingVt();
    });
    expect(flushedDocIds).toContain(userIndexId);
    expect(services.settings.get("appearance.theme")).toBe("dark");
    expect(services.settings.get("appearance.palette")).toBe("nightfreq");

    // Exiting after Replay restores Light / Studio immediately (never Dark / Nightfreq) and leaves tab pin intact
    await act(async () => {
      controller?.stop();
      flushPendingVt();
    });
    expect(services.settings.get("appearance.theme")).toBe("light");
    expect(services.settings.get("appearance.palette")).toBe("studio");
    expect(readDemoAppearance(tabStorage)).toEqual({
      theme: "light",
      palette: "studio",
    });

    unsubTheme();
    unsubPalette();
  } finally {
    if (originalStartVt === undefined) Reflect.deleteProperty(document, vtProp);
    else Reflect.set(document, vtProp, originalStartVt);
    window.matchMedia = originalMatchMedia;
    services.dispose();
  }
});

const bookBag = () => createMemoryBag({ initial: {}, writable: () => true });

function enterBookStudio() {
  bindGuard(createGuard({ flavour: "test" }));
  const writes: string[] = [];
  const script = bookBag();
  const store = createSettingsStore({
    registry: SETTINGS,
    bags: { script, personal: bookBag(), device: bookBag(), project: null },
    beforeWrite: (key) => writes.push(key),
    deferRemote: (apply) => apply(),
    locked: () => false,
  });
  const services = testServices({ userId: "dana" });
  const cleanup = CHAPTER_CLEANUPS["showcase-book-studio"]({
    services: { ...services, openScriptStore: () => store },
    now: Date.now,
    getConnection: () => null,
    hasOverride: () => false,
    queueFlush: () => {},
    setCaptureOriginalIda: () => {},
  });
  return {
    store,
    script,
    writes,
    leave() {
      cleanup?.();
      services.dispose();
    },
  };
}

test("a rapid Prev from Book studio before the manuscript opens queues no setting writes", () => {
  const book = enterBookStudio();
  book.leave();
  expect(book.writes).toEqual([]);
});

test("Book studio restores only changed settings to the values loaded with the manuscript", () => {
  const { script, store, writes, leave } = enterBookStudio();
  script.receive(
    { "script.engineVersion": 2, "script.paper": "trade_6x9" },
    null,
  );
  store.set("script.engineVersion", 3);
  store.set("script.paper", "trade_5_5x8_5");
  store.set("script.paper", "trade_6x9");
  writes.length = 0;
  leave();
  expect(writes).toEqual(["script.engineVersion"]);
  expect(store.get("script.engineVersion")).toBe(2);
  expect(store.get("script.paper")).toBe("trade_6x9");
});

test("Book studio keeps a later remote change when leaving during the trim preview", () => {
  const { script, store, writes, leave } = enterBookStudio();
  script.receive(
    { "script.engineVersion": 3, "script.paper": "trade_6x9" },
    null,
  );
  store.set("script.paper", "trade_5_5x8_5");
  script.receive({ "script.paper": "a4" }, "sam");
  writes.length = 0;
  leave();
  expect(writes).toEqual([]);
  expect(store.get("script.paper")).toBe("a4");
});

test("CHAPTER_CLEANUPS covers all 11 chapters, withHeldHandle prevents late-resolve leaks, and isHandleFlushed honours saved & synced", async () => {
  expect(Object.keys(CHAPTER_CLEANUPS).toSorted()).toEqual(
    DEMO_SHOWCASE_CHAPTERS.map((c) => c.id).toSorted(),
  );

  // Case 1: handle resolves before cleanup -> onCleanup runs once, handle closes once, double cleanup is idempotent.
  let closed1 = 0;
  let cleaned1 = 0;
  const fakeHandle1 = {
    close: async () => {
      closed1 += 1;
    },
  } as unknown as Awaited<ReturnType<PersonServices["openHandle"]>>;
  const svc1 = {
    openHandle: async () => fakeHandle1,
  } as unknown as PersonServices;
  const held1 = withHeldHandle(svc1, "doc-1", () => {
    cleaned1 += 1;
  });
  expect(await held1.ready()).toBe(fakeHandle1);
  held1.cleanup();
  held1.cleanup();
  expect(await held1.ready()).toBeNull();
  expect([cleaned1, closed1]).toEqual([1, 1]);

  // Case 2: cleanup runs BEFORE openHandle resolves -> onCleanup never runs, late handle closes immediately.
  let closed2 = 0;
  let cleaned2 = 0;
  const deferred =
    Promise.withResolvers<Awaited<ReturnType<PersonServices["openHandle"]>>>();
  const svc2 = {
    openHandle: () => deferred.promise,
  } as unknown as PersonServices;
  const held2 = withHeldHandle(svc2, "doc-2", () => {
    cleaned2 += 1;
  });
  held2.cleanup();
  deferred.resolve({
    close: async () => {
      closed2 += 1;
    },
  } as unknown as Awaited<ReturnType<PersonServices["openHandle"]>>);
  expect(await held2.ready()).toBeNull();
  expect([cleaned2, closed2]).toEqual([0, 1]);

  // Case 3: isHandleFlushed checks offline, synced, waiting === 0, and saved !== false.
  expect(
    isHandleFlushed({
      link: "offline",
      synced: false,
      waiting: 3,
      saved: false,
    }),
  ).toBe(true);
  expect(
    isHandleFlushed({ link: "online", synced: true, waiting: 0, saved: true }),
  ).toBe(true);
  expect(isHandleFlushed({ link: "online", synced: true, waiting: 0 })).toBe(
    true,
  );
  expect(
    isHandleFlushed({ link: "online", synced: true, waiting: 0, saved: false }),
  ).toBe(false);
  expect(
    isHandleFlushed({ link: "online", synced: false, waiting: 0, saved: true }),
  ).toBe(false);
  expect(
    isHandleFlushed({ link: "online", synced: true, waiting: 1, saved: true }),
  ).toBe(false);

  // Case 4: flushDocBeforeSwitch waits until synced && waiting === 0 && saved !== false, then closes the handle.
  const flushStatus = createValue({
    link: "online" as const,
    synced: false,
    waiting: 1,
    saved: false,
  });
  let flushClosed = 0;
  const flushSvc = {
    openHandle: async () =>
      ({
        status: flushStatus,
        close: async () => {
          flushClosed += 1;
        },
      }) as unknown as Awaited<ReturnType<PersonServices["openHandle"]>>,
  } as unknown as PersonServices;
  const clock = createClock();
  let flushDone = false;
  const flushing = flushDocBeforeSwitch(
    flushSvc,
    "doc-flush",
    1_500,
    new AbortController().signal,
    clock.schedule,
  ).then(() => {
    flushDone = true;
  });
  await Promise.resolve();
  await Promise.resolve();
  expect([flushDone, flushClosed]).toEqual([false, 0]);
  flushStatus.set({ link: "online", synced: true, waiting: 0, saved: false });
  await Promise.resolve();
  expect(flushDone).toBe(false);
  flushStatus.set({ link: "online", synced: true, waiting: 0, saved: true });
  await flushing;
  expect([flushDone, flushClosed]).toEqual([true, 1]);

  // Case 5: sleepAbortable and waitWithSignal tolerate synchronous schedule/subscribe callbacks without TDZ.
  let syncCancel = 0;
  await sleepAbortable(50, new AbortController().signal, (fn) => {
    fn();
    return () => {
      syncCancel += 1;
    };
  });
  expect(syncCancel).toBe(1);

  let readyValue: string | null = null;
  let syncUnsub = 0;
  let syncScheduled = 0;
  const resolved = await waitWithSignal(
    () => readyValue,
    (check) => {
      readyValue = "ok";
      check();
      return () => {
        syncUnsub += 1;
      };
    },
    50,
    new AbortController().signal,
    () => {
      syncScheduled += 1;
      return () => {};
    },
  );
  expect([resolved, syncUnsub, syncScheduled]).toEqual(["ok", 1, 0]);
});

test("ShowcaseSession.dispose drains held handles/cleanups/timers/writers on unmount and update(host) refreshes Ch. 10 connection", async () => {
  const clock = createClock();
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    storage: new MemoryStorage(),
    tabStorage: new MemoryStorage(),
    dom: createShellDom(document),
  });
  bindGuard(environment.guard);
  const queryClient = new QueryClient();
  const announcer = { announce: () => {} };

  // Part 1: dispose() drains Ch. 03 held handle, custom cleanups, writers, feedback timer, and isolates throwing fence revert.
  let openedHandles = 0;
  let closedHandles = 0;
  const stoppedWriters: string[] = [];
  const danaCh03Services: PersonServices = {
    ...testServices({
      userId: "dana",
      api: fakeApi({
        writers: async (req: WritersRequest) => {
          if (req.count === 0) stoppedWriters.push(req.docId);
          return {
            ok: true,
            asked: req.count,
            count: req.count,
            names: [],
            endsAt: null,
            placement: req.placement,
          };
        },
      }),
      environment,
    }),
    openHandle: async () => {
      openedHandles += 1;
      return {
        close: async () => {
          closedHandles += 1;
        },
      } as unknown as Awaited<ReturnType<PersonServices["openHandle"]>>;
    },
  };
  environment.personServices.set(danaCh03Services);

  const session = new ShowcaseSession({
    environment,
    queryClient,
    announcer,
    initialServices: danaCh03Services,
    connection: null,
    control: null,
    navigateHref: async () => {},
    getPointer: () => null,
    closePopovers: () => {},
  });

  // Start Ch. 03 (index 2: showcase-writers-room, dana) so withHeldHandle opens and registers its cleanup.
  const run3 = session.launchChapter(2);
  for (let i = 0; i < 8; i += 1) await Promise.resolve();
  expect([openedHandles, closedHandles]).toEqual([1, 0]);

  let customCleaned = 0;
  session.pushCleanup(() => {
    customCleaned += 1;
  });
  session.ensureFence(
    createStubEditorPort("doc-throw", {
      revertEditFence: () => {
        throw new Error("boom");
      },
    }),
  );
  session.actions.trackWritersDoc("doc-writers");
  session.actions.pushFeedback("temporary");

  session.dispose();
  await run3;
  expect([closedHandles, customCleaned]).toEqual([1, 1]);
  expect(stoppedWriters).toEqual([
    seedDoc("medium/harbour-lights/205").docId,
    "doc-writers",
  ]);
  showcaseActions.setFeedback("after-dispose");
  clock.advance(5_000);
  expect(showcaseSelectors.get().feedbackText).toBe("after-dispose");

  // Part 2: session.update(host) propagates a fresh connection into an already-registered Ch. 10 cleanup.
  const conn1Sets: string[] = [];
  const conn1: ConnectionControl = {
    mode: createValue("online"),
    set: (mode) => void conn1Sets.push(mode),
  };
  const conn2Sets: string[] = [];
  const conn2: ConnectionControl = {
    mode: createValue("offline"),
    set: (mode) => void conn2Sets.push(mode),
  };
  const danaServices = testServices({
    userId: "dana",
    api: fakeApi({
      prepareTour: async () => ({ ok: true }) as const,
    }),
    environment,
  });
  environment.personServices.set(danaServices);

  const makeCh10Host = (connection: ConnectionControl) => ({
    environment,
    queryClient,
    announcer,
    initialServices: danaServices,
    connection,
    control: null,
    navigateHref: async () => {},
    getPointer: () => null,
    closePopovers: () => {},
  });
  const ch10Session = new ShowcaseSession(makeCh10Host(conn1));
  const run10 = ch10Session.launchChapter(9);
  for (let i = 0; i < 10; i += 1) await Promise.resolve();
  expect(showcaseSelectors.get().phase).toBe("playing");

  ch10Session.update(makeCh10Host(conn2));
  ch10Session.dispose();
  await run10;

  expect(conn1Sets).toEqual([]);
  expect(conn2Sets).toEqual(["online"]);
});

test("runTypingSteps types char-by-char on fast writes and batches behind-schedule chars on slow writes while honouring typo backspaces", async () => {
  const sample = "He takes them at eight, Jane. Not ten.";

  // Fast device (0 ms per write): every character and backspace fires individually.
  let fastNow = 0;
  const fastChunks: string[] = [];
  let fastOut = "";
  const fastOk = await runTypingSteps({
    text: sample,
    seedKey: "fast-catchup",
    cadence: "human",
    speed: 1,
    typo: { at: 9, wrong: "tehm" },
    now: () => fastNow,
    sleep: async (ms) => {
      fastNow += ms;
    },
    signal: new AbortController().signal,
    isLive: () => true,
    onChars: (chunk) => {
      fastChunks.push(chunk);
      fastOut += chunk;
    },
    onBackspace: (count) => {
      fastOut = fastOut.slice(0, -count);
    },
  });
  expect(fastOk).toBe(true);
  expect(fastOut).toBe(sample);
  expect(fastChunks.every((c) => c.length === 1)).toBe(true);

  // Slow device (320 ms per write): behind-schedule chars batch into fewer writes with exact output.
  let slowNow = 0;
  const slowChunks: string[] = [];
  let slowOut = "";
  const slowOk = await runTypingSteps({
    text: sample,
    seedKey: "slow-catchup",
    cadence: "human",
    speed: 1,
    typo: { at: 9, wrong: "tehm" },
    now: () => slowNow,
    sleep: async (ms) => {
      slowNow += ms;
    },
    signal: new AbortController().signal,
    isLive: () => true,
    onChars: (chunk) => {
      slowNow += 320;
      slowChunks.push(chunk);
      slowOut += chunk;
    },
    onBackspace: (count) => {
      slowNow += 320;
      slowOut = slowOut.slice(0, -count);
    },
  });
  expect(slowOk).toBe(true);
  expect(slowOut).toBe(sample);
  expect(slowChunks.length).toBeLessThan(sample.length / 2);
  expect(slowChunks.some((c) => c.length > 1)).toBe(true);
});

function commandPorts() {
  const clock = createClock();
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    storage: new MemoryStorage(),
    tabStorage: new MemoryStorage(),
    dom: createShellDom(document),
  });
  bindGuard(environment.guard);
  const epoch = showcaseActions.bumpEpoch();
  let enabled = false;
  const listeners = new Set<() => void>();
  const ran: string[] = [];
  const fakeServices = {
    commands: {
      state: (id: string) => ({
        id,
        label: id,
        visible: true,
        enabled,
        whyNot: enabled ? null : "waiting",
        checked: null,
        keys: [],
      }),
      subscribe: (listener: () => void) => {
        listeners.add(listener);
        return () => void listeners.delete(listener);
      },
      run: (id: string) => {
        ran.push(id);
        return "ran" as const;
      },
    },
  } as unknown as PersonServices;
  const runtime = {
    activeCaptionKey: null,
    lastActionIndex: -1,
    lastCaretBlockId: null,
    lastTypedBlock: null,
    guards: new Set<string>(),
    spawnedWriterDocs: new Set<string>(),
    getActiveDocId: () => null,
    setExpectedDocId: () => {},
    ensureFence: () => ({ docId: "d", blocks: new Map() }),
    captureOriginalIda: async () => {},
    pushCleanup: () => {},
  };
  const ports = createShowcasePorts({
    chapter: DEMO_SHOWCASE_CHAPTERS[4]!,
    epoch,
    environment,
    runtime,
    navigateHref: async () => {},
    getServices: () => fakeServices,
    getConnection: () => null,
    getPointer: () => null,
    closePopovers: () => {},
  });

  return {
    ports,
    ran,
    enable: () => {
      enabled = true;
      for (const listener of listeners) listener();
    },
    disable: () => {
      enabled = false;
    },
  };
}

test("a scripted Escape waits for the open Demo controls and cancels on chapter change", async () => {
  const { ports } = commandPorts();
  const panel = document.createElement("div");
  panel.dataset.demoControls = "";
  document.body.append(panel);
  const seen: string[] = [];
  const onKey = (event: KeyboardEvent) => {
    seen.push(event.key);
  };
  document.addEventListener("keydown", onKey);
  try {
    const first = new AbortController();
    const aborted = ports.pressKey("Escape", undefined, first.signal);
    first.abort();
    expect(await aborted).toBe(false);
    const next = ports.pressKey(
      "Escape",
      undefined,
      new AbortController().signal,
    );
    await Promise.resolve();
    expect(seen).toEqual([]);
    panel.remove();
    expect(await next).toBe(true);
    expect(seen).toEqual(["Escape"]);
  } finally {
    panel.remove();
    document.removeEventListener("keydown", onKey);
  }
});

test("createShowcasePorts.runCommand waits until a temporarily disabled command becomes ready", async () => {
  const { ports, ran, enable, disable } = commandPorts();
  const controller = new AbortController();
  const pending = ports.runCommand(
    "production.issue",
    undefined,
    controller.signal,
  );
  await Promise.resolve();
  expect(ran).toEqual([]);

  enable();
  expect(await pending).toBe(true);
  expect(ran).toEqual(["production.issue"]);

  // Aborting while still disabled returns false without invoking commands.run
  disable();
  const abortController = new AbortController();
  const aborted = ports.runCommand(
    "production.issue",
    undefined,
    abortController.signal,
  );
  abortController.abort();
  expect(await aborted).toBe(false);
  expect(ran).toEqual(["production.issue"]);
});

test("prepareChapterEntry keeps pendingFlushDocs when a flush is aborted by a rapid switch and clears after completing", async () => {
  const clock = createClock();
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    storage: new MemoryStorage(),
    tabStorage: new MemoryStorage(),
    dom: createShellDom(document),
  });
  bindGuard(environment.guard);
  const queryClient = new QueryClient();
  const docId = seedDoc("small/every-key-but-one/script").docId;
  const docStatus = createValue({
    link: "online" as const,
    synced: false,
    saved: false,
    neverSynced: false,
    waiting: 1,
    parked: null,
    side: [] as readonly never[],
    lastSyncedAt: null,
  });
  const baseServices = testServices({
    userId: "sam",
    api: fakeApi(),
    environment,
  });
  const services: PersonServices = {
    ...baseServices,
    openHandle: async () =>
      ({
        status: docStatus,
        close: async () => {},
      }) as unknown as Awaited<ReturnType<PersonServices["openHandle"]>>,
  };
  const host = {
    environment,
    queryClient,
    announcer: { announce: () => {} },
    initialServices: services,
    connection: { mode: createValue("online" as const), set: () => {} },
    control: null,
    navigateHref: async () => {},
    getPointer: () => null,
    closePopovers: () => {},
  };

  // First rapid switch aborts mid-flush -> docId MUST stay queued in pendingFlushDocs
  const pendingFlushDocs = new Set([docId]);
  const abort1 = new AbortController();
  const epoch1 = showcaseActions.bumpEpoch();
  const first = prepareChapterEntry({
    chapter: DEMO_SHOWCASE_CHAPTERS[1]!,
    epoch: epoch1,
    signal: abort1.signal,
    isStale: () => abort1.signal.aborted,
    getHost: () => host,
    initialServices: services,
    lastRequestedUserId: "sam",
    pendingFlushDocs,
    userOverrides: new Set(),
    onRouteTarget: () => {},
    onCleanup: () => {},
    onSetIdaCapturer: () => {},
  });
  await Promise.resolve();
  await Promise.resolve();
  abort1.abort("rapid-switch");
  expect(await first).toBeNull();
  expect(pendingFlushDocs.has(docId)).toBe(true);

  // Subsequent surviving switch finishes flushing -> docId is removed cleanly
  const abort2 = new AbortController();
  const epoch2 = showcaseActions.bumpEpoch();
  const second = prepareChapterEntry({
    chapter: DEMO_SHOWCASE_CHAPTERS[1]!,
    epoch: epoch2,
    signal: abort2.signal,
    isStale: () => abort2.signal.aborted,
    getHost: () => host,
    initialServices: services,
    lastRequestedUserId: "sam",
    pendingFlushDocs,
    userOverrides: new Set(),
    onRouteTarget: () => {},
    onCleanup: () => {},
    onSetIdaCapturer: () => {},
  });
  await Promise.resolve();
  await Promise.resolve();
  docStatus.set({ ...docStatus.get(), synced: true, saved: true, waiting: 0 });
  await Promise.resolve();
  await Promise.resolve();
  // Stop person-switch wait cleanly now that flush already finished
  abort2.abort("done");
  await second;
  expect(pendingFlushDocs.has(docId)).toBe(false);
  services.dispose();
});
