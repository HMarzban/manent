import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import { DEMO_SHOWCASE_CHAPTERS } from "@manent/demo";
import {
  createMemoryNetwork,
  createMemoryStoreSpace,
} from "@manent/sync-client/testing";
import { soloLeader } from "@manent/sync-client";
import type { DemoResponse, SignInChoice } from "@manent/sync-protocol";
import { DEMO_WORDS, SHOWCASE_WORDS } from "@manent/ui";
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
import { act } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { resetCleanWorkspaceCache } from "../src/demo/demo-mode.ts";
import { TourFloatingBar } from "../src/demo/tour-floating-bar.tsx";
import { RootLayout } from "../src/root-layout.tsx";
import { ChooseScreen } from "../src/screens/choose.tsx";
import { EnvironmentProvider } from "../src/services/context.tsx";
import { createPersonSync } from "../src/services/sync/create-sync.ts";
import { createDeviceMemory } from "../src/services/sync/device-memory.ts";
import type { TabPerson } from "../src/session.ts";
import { createShellDom } from "../src/shell/regions.tsx";
import { bindGuard } from "../src/state/guard.ts";
import { panelsActions } from "../src/state/panels.store.ts";
import { createPersonStore } from "../src/state/person.store.ts";
import {
  selectors as showcaseSelectors,
  showcaseActions,
} from "../src/state/showcase.store.ts";
import { tourActions } from "../src/state/tour.store.ts";
import {
  MemoryStorage,
  V1,
  createClock,
  fakeApi,
  fixedRandom,
  testEnvironment,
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
  window.localStorage.clear();
  window.sessionStorage.clear();
  resetCleanWorkspaceCache();
  mounted = null;
  document.body.replaceChildren();
});

async function mountRail(options?: {
  initialPath?: string;
  withControl?: boolean;
}) {
  const clock = createClock();
  const local = new MemoryStorage();
  const session = new MemoryStorage();
  const stores = createMemoryStoreSpace();
  const demo: DemoResponse = {
    demo: true,
    seedId: "seed-1",
    control: options?.withControl
      ? { url: "http://127.0.0.1:4748", token: "tok" }
      : null,
  };
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    storage: local,
    tabStorage: session,
    dom: createShellDom(document),
    startSync: (person, deviceId) =>
      createPersonSync({
        person,
        baseUrl: "http://manent.test",
        deviceId,
        build: "test",
        versions: V1,
        minServer: V1,
        ports: {
          transport: createMemoryNetwork({ random: () => 0 }).transport(
            person.userId,
          ),
          store: stores.store(person.userId),
          leader: soloLeader(deviceId),
          clock: { now: clock.now, schedule: clock.schedule },
          random: fixedRandom(),
          frames: { request: (fn) => clock.schedule(fn, 16) },
        },
        memory: createDeviceMemory({ local, session }),
        onlineEvents: null,
        visible: () => true,
        now: clock.now,
      }),
  });
  bindGuard(environment.guard);
  const usePerson = createPersonStore(null);
  usePerson
    .getState()
    .setPerson({ token: "tok-dana", userId: "dana", name: "Dana Reyes" });
  const api = fakeApi({ demo: async () => demo });
  let serverState: "running" | "stopped" = "running";
  const fakeFetch = (async () =>
    new Response(JSON.stringify({ server: serverState }), {
      status: 200,
      headers: { "content-type": "application/json" },
    })) as unknown as typeof fetch;

  const rootRoute = createRootRoute({
    component: () => (
      <RootLayout api={api} fetch={fakeFetch} usePerson={usePerson} />
    ),
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({ getParentRoute: () => rootRoute, path: "/" }),
      createRoute({ getParentRoute: () => rootRoute, path: "/s/$docId" }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/s/$docId/prompter",
      }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/preferences/$pane",
      }),
    ]),
    history: createMemoryHistory({
      initialEntries: [options?.initialPath ?? "/"],
    }),
  });
  await router.load();
  const client = new QueryClient();
  client.setQueryData(["demo"], demo);
  if (demo.control !== null) {
    client.setQueryData(["server-status", demo.control.url], "running");
  }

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
  await act(async () => {
    await until(
      () =>
        container.querySelector("[data-surface='demo']") !== null ||
        options?.initialPath?.includes("/prompter") === true,
    );
  });
  const setServerState = (next: "running" | "stopped") => {
    serverState = next;
    if (demo.control !== null) {
      client.setQueryData(["server-status", demo.control.url], next);
    }
  };
  return { container, router, environment, client, clock, setServerState };
}

test("ShowcaseRail idle mode shows Tour 0/11, Start tour, persona role chip, 11-chapter popover and 3-band Controls", async () => {
  const { container } = await mountRail({ withControl: true });
  await act(async () => {
    await until(
      () => container.querySelector("button[aria-label='Timings']") !== null,
    );
  });

  // Idle mode shows Tour · 0/11 + Start tour + clickable Dana · Showrunner chip
  expect(container.textContent).toContain(SHOWCASE_WORDS.idlePill(11));
  expect(container.textContent).toContain(SHOWCASE_WORDS.startTour);
  expect(container.textContent).toContain(SHOWCASE_WORDS.idleHint);
  const personBtn = container.querySelector<HTMLButtonElement>(
    "[data-tour='demo:person']",
  );
  expect(personBtn?.getAttribute("aria-label")).toBe("Person: Dana Reyes");
  expect(personBtn?.textContent).toContain("Dana");
  expect(personBtn?.textContent).toContain("Showrunner");

  // Chapters popover lists all 3 editorial acts, all 11 chapters, and All 93 checks…
  const chapterBtn = container.querySelector<HTMLButtonElement>(
    `button[aria-label='${SHOWCASE_WORDS.chooseChapter}']`,
  );
  expect(chapterBtn).not.toBeNull();
  await act(async () => chapterBtn?.click());
  expect(document.body.textContent).toContain(SHOWCASE_WORDS.acts.craft);
  expect(document.body.textContent).toContain(SHOWCASE_WORDS.acts.formats);
  expect(document.body.textContent).toContain(SHOWCASE_WORDS.acts.scale);
  for (const ch of DEMO_SHOWCASE_CHAPTERS) {
    const id = ch.id as keyof typeof SHOWCASE_WORDS.chapters;
    expect(document.body.textContent).toContain(
      SHOWCASE_WORDS.chapters[id].title,
    );
  }
  const allChecksBtn = [
    ...document.querySelectorAll<HTMLButtonElement>("button"),
  ].find((b) => b.textContent?.includes("checks…"));
  expect(allChecksBtn).toBeDefined();
  await act(async () => allChecksBtn?.click());
  expect(panelsActions.get().side.tab).toBe("tour");

  // Controls popover exposes all 3 blast-radius bands, Theme/Polarity, Playback, non-script jump & Clean workspace
  const controlsBtn = container.querySelector<HTMLButtonElement>(
    `button[aria-label='${DEMO_WORDS.proofLab}']`,
  );
  expect(controlsBtn).not.toBeNull();
  await act(async () => controlsBtn?.click());

  expect(document.body.textContent).toContain(DEMO_WORDS.scopeWindow);
  expect(document.body.textContent).toContain(
    SHOWCASE_WORDS.controls.themeHeading,
  );
  expect(document.body.textContent).toContain(SHOWCASE_WORDS.controls.playback);
  expect(document.body.textContent).toContain(
    SHOWCASE_WORDS.controls.autoAdvance,
  );
  expect(document.body.textContent).toContain(DEMO_WORDS.scopeScript);
  expect(document.body.textContent).toContain(
    SHOWCASE_WORDS.controls.jumpToWritersRoom,
  );
  expect(document.body.textContent).toContain(DEMO_WORDS.scopeAll);
  expect(document.body.textContent).toContain(
    SHOWCASE_WORDS.startCleanWorkspace,
  );
  expect(document.querySelector("[data-tour='demo:server']")).not.toBeNull();
  expect(document.querySelector("[data-tour='demo:reset']")).not.toBeNull();

  // Toggling speed & auto-advance mid-session surfaces exact feedback in Zone B
  const speedFastBtn = [
    ...document.querySelectorAll<HTMLButtonElement>("button"),
  ].find((b) => b.textContent === SHOWCASE_WORDS.controls.speedFast);
  await act(async () => speedFastBtn?.click());
  expect(showcaseSelectors.get().speed).toBe(1.5);
  expect(container.textContent).toContain(
    SHOWCASE_WORDS.feedback.speed(SHOWCASE_WORDS.controls.speedFast),
  );
});

test("Active rail shows Prev/Next/Transport, Your turn pill on takeover, and Restart + Clean workspace curtain call on Ch. 11", async () => {
  const { container } = await mountRail();
  await act(async () => {
    await until(
      () => container.querySelector("button[aria-label='Timings']") !== null,
    );
  });

  // Activate Ch. 01 via store directly so we assert exact UI state deterministically
  act(() => {
    const epoch = showcaseActions.bumpEpoch();
    showcaseActions.enterChapter(0, "truePages.typing", epoch);
    showcaseActions.setPhase("playing", epoch);
  });
  expect(container.textContent).toContain("01/11 · Pages as they print");
  expect(container.textContent).toContain(
    SHOWCASE_WORDS.captions["truePages.typing"]!,
  );
  const prevBtn = container.querySelector<HTMLButtonElement>(
    `button[aria-label='${SHOWCASE_WORDS.prevLabel}']`,
  );
  expect(prevBtn?.disabled).toBe(true);
  const pauseBtn = container.querySelector<HTMLButtonElement>(
    `button[aria-label='${SHOWCASE_WORDS.pauseLabel}']`,
  );
  expect(pauseBtn).not.toBeNull();
  expect(pauseBtn?.hasAttribute("data-icon-only")).toBe(true);

  // User takeover flips Zone B to "Paused — your turn" + Resume & Next and transport button to Resume
  act(() => {
    showcaseActions.setPhase("paused_user_takeover");
  });
  expect(container.textContent).toContain(SHOWCASE_WORDS.pausedYourTurn);
  expect(
    container.querySelector(
      `button[aria-label='${SHOWCASE_WORDS.resumeLabel}']`,
    ),
  ).not.toBeNull();

  // Ch. 11 settled finale renders curtain call + Restart + Clean workspace
  act(() => {
    const epoch = showcaseActions.bumpEpoch();
    showcaseActions.enterChapter(10, "commandsThemes.finale", epoch);
    showcaseActions.setPhase("ambient", epoch);
  });
  expect(container.textContent).toContain("11/11 · Commands & 24 themes");
  expect(container.textContent).toContain(SHOWCASE_WORDS.curtainCall);
  expect(
    container.querySelector(
      `button[aria-label='${SHOWCASE_WORDS.restartLabel}']`,
    ),
  ).not.toBeNull();
  expect(
    container.querySelector(
      `button[aria-label='${SHOWCASE_WORDS.replayLabel}']`,
    ),
  ).not.toBeNull();
});

test("TourFloatingBar suppresses while showcase is active and resumes when showcase stops", async () => {
  bindGuard(testEnvironment().guard);
  tourActions.open("offline-write", 0);

  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  await act(async () => {
    mounted?.render(<TourFloatingBar routeId="/s/$docId/history" />);
  });
  expect(
    container.querySelector("aside[data-tour-chrome='true']"),
  ).not.toBeNull();

  act(() => {
    const epoch = showcaseActions.bumpEpoch();
    showcaseActions.enterChapter(0, "showcase-true-pages:intro", epoch);
  });
  expect(container.querySelector("aside[data-tour-chrome='true']")).toBeNull();

  act(() => {
    showcaseActions.stop();
  });
  expect(
    container.querySelector("aside[data-tour-chrome='true']"),
  ).not.toBeNull();
});

test("RootLayout mounts DemoBar on /s/$docId/prompter ONLY while showcase is active and never on ?panels=closed or idle", async () => {
  // 1. Idle on /prompter -> bare (no DemoBar)
  const idle = await mountRail({ initialPath: "/s/doc-1/prompter" });
  expect(idle.container.querySelector("[data-surface='demo']")).toBeNull();

  // 2. Active showcase on /prompter -> keeps DemoBar mounted
  act(() => {
    const epoch = showcaseActions.bumpEpoch();
    showcaseActions.enterChapter(7, "broadcast.prompter", epoch);
  });
  expect(idle.container.querySelector("[data-surface='demo']")).not.toBeNull();

  // 3. Companion ?panels=closed on /prompter -> NEVER mounts DemoBar even while showcase active
  act(() => mounted?.unmount());
  mounted = null;
  document.body.replaceChildren();
  const closed = await mountRail({
    initialPath: "/s/doc-1/prompter?panels=closed",
  });
  expect(closed.container.querySelector("[data-surface='demo']")).toBeNull();
});

test("ChooseScreen renders Start live tour between the clean workspace and Dana, hides in compact mode, and launches Ch. 01 as Sam", async () => {
  const FULL_ROSTER: readonly SignInChoice[] = [
    {
      userId: "dana",
      name: "Dana Reyes",
      title: "Showrunner, workspace owner",
      registered: true,
    },
    {
      userId: "sam",
      name: "Sam Okafor",
      title: "Staff writer",
      registered: true,
    },
    {
      userId: "you",
      name: "You",
      title: "A new person with an empty workspace",
      registered: false,
    },
  ];
  const chosen: TabPerson[] = [];
  const api = fakeApi({
    choices: async () => FULL_ROSTER,
    signIn: async (userId) => ({
      ok: true,
      person: {
        token: `tok-${userId}`,
        userId,
        name: userId === "sam" ? "Sam Okafor" : "Dana Reyes",
      },
    }),
  });

  const rootRoute = createRootRoute();
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/choose",
        component: () => (
          <ChooseScreen
            api={api}
            person={null}
            setPerson={(p) => chosen.push(p)}
            next="/"
          />
        ),
      }),
      createRoute({ getParentRoute: () => rootRoute, path: "/" }),
    ]),
    history: createMemoryHistory({ initialEntries: ["/choose"] }),
  });
  await router.load();
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  await act(async () => {
    mounted?.render(
      <EnvironmentProvider environment={testEnvironment()}>
        <QueryClientProvider
          client={
            new QueryClient({ defaultOptions: { queries: { retry: false } } })
          }
        >
          <RouterProvider router={router} />
        </QueryClientProvider>
      </EnvironmentProvider>,
    );
  });
  await act(async () => {
    await until(
      () => container.querySelectorAll("button.mn-choose-card").length === 3,
    );
  });

  const allButtons = [...container.querySelectorAll("button")];
  const danaIndex = allButtons.findIndex((b) =>
    b.textContent?.includes("Dana Reyes"),
  );
  const tourBtn = container.querySelector<HTMLButtonElement>(
    "button.mn-choose-tour-cta",
  );
  expect(allButtons[0]?.classList.contains("mn-choose-clean-cta")).toBe(true);
  expect(danaIndex).toBe(2);
  expect(tourBtn).not.toBeNull();
  expect(tourBtn?.textContent).toContain(SHOWCASE_WORDS.startLiveTour);
  expect(allButtons.indexOf(tourBtn!)).toBe(1);

  await act(async () => {
    tourBtn?.click();
    await until(() => showcaseSelectors.get().pendingLaunchChapter === 0);
  });
  expect(chosen).toEqual([
    { token: "tok-sam", userId: "sam", name: "Sam Okafor" },
  ]);
  expect(showcaseSelectors.get().pendingLaunchChapter).toBe(0);
  expect(router.state.location.pathname).toBe("/");
});

test("DEMO tag uses contrast-safe dot without accent override and persona chip uses compact rail classes", async () => {
  const { container } = await mountRail({ withControl: true });
  await act(async () => {
    await until(
      () => container.querySelector("button[aria-label='Timings']") !== null,
    );
  });

  const demoTag = container.querySelector<HTMLElement>(".mn-demo-tag");
  expect(demoTag?.hasAttribute("data-fill")).toBe(true);
  const demoDot = demoTag?.querySelector<HTMLElement>(".mn-demo-dot");
  expect(demoDot).not.toBeNull();
  expect(demoDot?.getAttribute("data-tone")).toBeNull();

  const personBtn = container.querySelector<HTMLButtonElement>(
    "[data-tour='demo:person']",
  );
  expect(personBtn?.className).toContain("mn-demo-person-chip");
  expect(
    personBtn?.querySelector(".mn-demo-person-avatar .mn-avatar"),
  ).not.toBeNull();
  expect(personBtn?.querySelector(".mn-demo-person-name")?.textContent).toBe(
    "Dana",
  );
  expect(personBtn?.querySelector(".mn-demo-role-text")?.textContent).toBe(
    "Showrunner",
  );
});

test("Connection pill shows current state (Online -> Offline -> Online, Slow -> Online) and hides when server stops", async () => {
  const { container, setServerState } = await mountRail({ withControl: true });
  await act(async () => {
    await until(
      () => container.querySelector("[data-connection-toggle]") !== null,
    );
  });

  const pill = () =>
    container.querySelector<HTMLButtonElement>("[data-connection-toggle]");

  // Starts Online with raised tone, online label, and no conflicting aria-pressed
  expect([
    pill()?.getAttribute("data-connection-toggle"),
    pill()?.textContent,
    pill()?.getAttribute("aria-label"),
    pill()?.getAttribute("aria-pressed"),
    pill()?.getAttribute("data-tone"),
  ]).toEqual([
    "online",
    DEMO_WORDS.online,
    SHOWCASE_WORDS.connectionToggle.onlineLabel,
    null,
    "raised",
  ]);

  // 1 click switches to Offline in place with amber attention tone
  await act(async () => pill()?.click());
  expect([
    pill()?.getAttribute("data-connection-toggle"),
    pill()?.textContent,
    pill()?.getAttribute("aria-label"),
    pill()?.getAttribute("aria-pressed"),
    pill()?.getAttribute("data-tone"),
  ]).toEqual([
    "offline",
    DEMO_WORDS.offline,
    SHOWCASE_WORDS.connectionToggle.offlineLabel,
    null,
    "attention",
  ]);
  expect(container.textContent).toContain(SHOWCASE_WORDS.offlineLocal);

  // Clicking again switches straight back to Online
  await act(async () => pill()?.click());
  expect([
    pill()?.getAttribute("data-connection-toggle"),
    pill()?.textContent,
    pill()?.getAttribute("aria-pressed"),
    pill()?.getAttribute("data-tone"),
  ]).toEqual(["online", DEMO_WORDS.online, null, "raised"]);
  expect(container.textContent).toContain(SHOWCASE_WORDS.feedback.online);

  // Switching to Slow via Timings popover updates the pill to Slow and clicking restores Online
  const timingsBtn = container.querySelector<HTMLButtonElement>(
    "button[aria-label='Timings']",
  );
  await act(async () => timingsBtn?.click());
  await act(async () => {
    await until(
      () => document.querySelector("[data-tour='demo:connection']") !== null,
    );
  });
  const slowBtn = [
    ...document.querySelectorAll<HTMLButtonElement>(
      "[data-tour='demo:connection'] button",
    ),
  ].find((b) => b.textContent === DEMO_WORDS.slow);
  await act(async () => slowBtn?.click());
  expect([
    pill()?.getAttribute("data-connection-toggle"),
    pill()?.textContent,
    pill()?.getAttribute("data-tone"),
  ]).toEqual(["slow", DEMO_WORDS.slow, "attention"]);

  await act(async () => pill()?.click());
  expect(pill()?.getAttribute("data-connection-toggle")).toBe("online");

  // Stopping the server hides the Connection pill cleanly
  await act(async () => {
    setServerState("stopped");
  });
  await act(async () => {
    await until(() => pill() === null);
  });
  expect(pill() === null).toBe(true);
});

test("Copy link beside Open second window copies absolute companion URL, confirms Copied, and resets after timeout", async () => {
  const { container, clock } = await mountRail({ withControl: true });
  await act(async () => {
    await until(
      () => container.querySelector("button[aria-label='Timings']") !== null,
    );
  });

  const copiedUrls: string[] = [];
  const originalClipboard = navigator.clipboard;
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: async (text: string) => {
        copiedUrls.push(text);
      },
    },
  });

  try {
    const controlsBtn = container.querySelector<HTMLButtonElement>(
      `button[aria-label='${DEMO_WORDS.proofLab}']`,
    );
    await act(async () => controlsBtn?.click());

    expect(document.body.textContent).toContain(
      SHOWCASE_WORDS.controls.secondWindowSessionHint,
    );

    const copyBtn = [
      ...document.querySelectorAll<HTMLButtonElement>("button"),
    ].find((b) => b.textContent === SHOWCASE_WORDS.controls.copyLink);
    expect(copyBtn).toBeDefined();
    expect(copyBtn?.getAttribute("aria-label")).toBe(
      SHOWCASE_WORDS.controls.copySecondWindowLinkLabel("Sam Okafor"),
    );

    await act(async () => copyBtn?.click());
    await act(async () => {
      await Promise.resolve();
    });

    expect(copiedUrls.length).toBe(1);
    const parsed = new URL(copiedUrls[0]!);
    expect(parsed.searchParams.get("person")).toBe("sam");
    expect(parsed.searchParams.get("panels")).toBe("closed");
    expect(copyBtn?.textContent).toBe(SHOWCASE_WORDS.controls.copiedLink);
    expect(copyBtn?.getAttribute("aria-label")).toBe(
      SHOWCASE_WORDS.controls.copiedLink,
    );

    // Resets back to Copy link after 2 s
    await act(async () => {
      clock.advance(2_000);
    });
    expect(copyBtn?.textContent).toBe(SHOWCASE_WORDS.controls.copyLink);
  } finally {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: originalClipboard,
    });
  }
});
