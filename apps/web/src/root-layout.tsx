// The frame every screen sits in: the person's services around the shell, the demo bar and the screen.

import { useQueryClient } from "@tanstack/react-query";
import type { TrustEvent } from "@manent/ui";
import { Outlet, useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useMemo } from "react";
import type { ReactNode } from "react";
import type { Api } from "./api.ts";
import { DemoBar } from "./demo/demo-bar.tsx";
import { clearTourUiState, useCleanWorkspace } from "./demo/demo-mode.ts";
import { ResettingScreen, useResetting } from "./demo/resetting-screen.tsx";
import { useDemo, useServerState, watchDemoServer } from "./demo/use-demo.ts";
import { focusHeading } from "./focus.ts";
import { DesktopTitleBar } from "./desktop/desktop-title-bar.tsx";
import { forgetSelection } from "./handlers/shown-workspace.ts";
import type { Navigation } from "./handlers/index.ts";
import { OfflineReadinessNotice } from "./pwa/offline-readiness-notice.tsx";
import {
  ServicesProvider,
  useEnvironment,
  usePersonServices,
} from "./services/context.tsx";
import { chooseUrl } from "./session.ts";
import { AppShell, ScreenArea, useShellScreen } from "./shell/app-shell.tsx";
import { ShellRegion } from "./shell/regions.tsx";
import { SHELL_SCREENS } from "./shell/shell-screens.ts";
import type { PersonStore } from "./state/person.store.ts";
import { useShowcaseActive } from "./state/showcase.store.ts";

// why a control or a key did nothing belongs to the screen it was pressed on, and leaves with it
const SCREEN_REASON: TrustEvent["kind"] = "command_unavailable";

/**
 * Until a person is chosen there are no services, so the screen (Choose who you are) is drawn without the shell; nor is
 * there a shell while the demo resets, when nothing in it could act.
 */
export function RootLayout(props: {
  api: Api;
  fetch: typeof fetch;
  usePerson: PersonStore;
}): ReactNode {
  const { api, usePerson } = props;
  const environment = useEnvironment();
  const person = usePerson((s) => s.person);
  const router = useRouter();
  useLayoutEffect(
    () =>
      router.subscribe("onBeforeRouteMount", () => {
        const match = router.state.matches.at(-1);
        const routeId = match?.routeId ?? null;
        // `/__stand-in` publishes its synthetic docId inside AppShell; leave shellState intact across Back from Send.
        if (routeId === "/__stand-in") return;
        const screen =
          SHELL_SCREENS.find((row) => row.routeId === routeId)?.screen ??
          "library";
        const rawDocId: unknown = match?.params
          ? Reflect.get(match.params, "docId")
          : null;
        const docId = typeof rawDocId === "string" ? rawDocId : null;
        const prev = environment.shellState.get();
        if (prev.screen !== screen || prev.docId !== docId) {
          environment.shellState.set({ ...prev, screen, docId });
        }
      }),
    [router, environment.shellState],
  );
  const location = useRouterState({ select: (s) => s.location });
  const cleanWorkspace = useCleanWorkspace();
  const { demo, control } = useDemo({
    api,
    fetch: props.fetch,
    disabled: cleanWorkspace,
  });
  const server = useServerState(control);
  const { resetting, reseeded } = useResetting(server, demo?.seedId ?? null);
  useEffect(() => {
    if (cleanWorkspace) clearTourUiState();
  }, [cleanWorkspace]);
  const isAbout = location.pathname === "/about";
  const shellScreen = useShellScreen();
  const showcaseActive = useShowcaseActive();
  const panelsClosed =
    new URLSearchParams(location.searchStr).get("panels") === "closed";
  const bare = shellScreen.page === "bare" || isAbout;
  const keepRailOnPrompter =
    showcaseActive &&
    shellScreen.routeId === "/s/$docId/prompter" &&
    !panelsClosed;
  const navigation = useMemo(
    (): Navigation => ({
      navigate(href) {
        void router.navigate({ href });
      },
      here() {
        const { location: at, matches } = router.state;
        return {
          routeId: matches.at(-1)?.routeId ?? null,
          href: at.href,
          search: at.search,
        };
      },
    }),
    [router],
  );
  const services = usePersonServices({
    person,
    demo: demo !== null,
    api,
    usePerson,
    router: navigation,
  });

  // Watch for a lost link while the supervisor handles Stop. A live socket stays live.
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!control || !services) return;
    let active = true;
    let resume: (() => void) | undefined;
    void services.connection.then(
      (connection) => {
        if (!active) return;
        resume = watchDemoServer(queryClient, control.id, connection);
      },
      () => {},
    );
    return () => {
      active = false;
      resume?.();
    };
  }, [services, control, queryClient]);

  // Retire an early command even if the lazy Library never mounted.
  useLayoutEffect(() => {
    if (services && location.pathname === "/")
      return () => forgetSelection(services);
  }, [services, location.pathname]);

  useEffect(
    () =>
      router.subscribe("onBeforeNavigate", (event) => {
        if (event.pathChanged) services?.messages.withdraw(SCREEN_REASON);
      }),
    [router, services],
  );

  const openChooser = () => {
    if (location.pathname === "/choose") {
      focusHeading(document);
      return;
    }
    navigation.navigate(chooseUrl(location.href));
  };
  const showDemoBar =
    !isAbout && demo !== null && (!bare || resetting || keepRailOnPrompter);
  const demoBar = showDemoBar && (
    <DemoBar
      person={person}
      onPersonClick={openChooser}
      control={control}
      resetting={resetting}
    />
  );

  const suppressOfflineNotice =
    bare ||
    resetting ||
    location.pathname === "/__states" ||
    location.pathname === "/__stand-in" ||
    location.pathname.startsWith("/r/");
  const notice = (
    <OfflineReadinessNotice
      inShell={services !== null && !resetting}
      suppressed={suppressOfflineNotice}
    />
  );

  const windowBar = (
    <DesktopTitleBar bare={bare} pathname={location.pathname} />
  );

  if (isAbout)
    return (
      <div className="relative flex h-dvh w-full flex-col overflow-hidden overscroll-none bg-chrome text-fg">
        {windowBar}
        <main className="relative flex min-h-0 flex-1 flex-col overflow-auto overscroll-contain">
          <Outlet />
        </main>
      </div>
    );

  if (services === null || resetting)
    return (
      <>
        <div className="relative flex h-dvh w-full flex-col overflow-hidden overscroll-none bg-chrome text-fg">
          {windowBar}
          {demoBar}
          <main className="relative flex min-h-0 flex-1 flex-col overflow-auto overscroll-contain">
            {resetting ? <ResettingScreen reseeded={reseeded} /> : <Outlet />}
          </main>
          {notice}
        </div>
      </>
    );
  return (
    <>
      <ServicesProvider services={services}>
        <AppShell windowBar={windowBar} demoBarActive={showDemoBar}>
          {demoBar && (
            <ShellRegion region="demo_bar" className="min-w-0">
              {demoBar}
            </ShellRegion>
          )}
          <ScreenArea>
            <Outlet />
          </ScreenArea>
        </AppShell>
      </ServicesProvider>
      {notice}
    </>
  );
}
