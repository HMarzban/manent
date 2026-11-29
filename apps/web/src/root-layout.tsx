// The frame every screen sits in: the person's services around the shell, the demo bar and the screen.

import type { TrustEvent } from "@manent/ui";
import { Outlet, useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import type { Api } from "./api.ts";
import { DemoBar } from "./demo/demo-bar.tsx";
import { clearTourUiState, useCleanWorkspace } from "./demo/demo-mode.ts";
import { ResettingScreen, useResetting } from "./demo/resetting-screen.tsx";
import { useDemo, useServerState } from "./demo/use-demo.ts";
import { DesktopTitleBar } from "./desktop/desktop-title-bar.tsx";
import type { Navigation } from "./handlers/index.ts";
import { OfflineReadinessNotice } from "./pwa/offline-readiness-notice.tsx";
import { ServicesProvider, usePersonServices } from "./services/context.tsx";
import { chooseUrl } from "./session.ts";
import { AppShell, ScreenArea, useShellScreen } from "./shell/app-shell.tsx";
import { ShellRegion } from "./shell/regions.tsx";
import type { PersonStore } from "./state/person.store.ts";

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
  const person = usePerson((s) => s.person);
  const router = useRouter();
  const location = useRouterState({ select: (s) => s.location });
  const cleanWorkspace = useCleanWorkspace();
  const { demo, control } = useDemo({
    api,
    fetch: props.fetch,
    disabled: cleanWorkspace,
  });
  const { resetting, reseeded } = useResetting(
    useServerState(control),
    demo?.seedId ?? null,
  );
  useEffect(() => {
    if (cleanWorkspace) clearTourUiState();
  }, [cleanWorkspace]);
  const isAbout = location.pathname === "/about";
  const bare = useShellScreen().page === "bare" || isAbout;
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

  useEffect(
    () =>
      router.subscribe("onBeforeNavigate", (event) => {
        if (event.pathChanged) services?.messages.withdraw(SCREEN_REASON);
      }),
    [router, services],
  );

  const openChooser = () => {
    if (location.pathname === "/choose") return;
    navigation.navigate(chooseUrl(location.href));
  };
  const demoBar = demo !== null && (!bare || resetting) && (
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
        </div>
        {notice}
      </>
    );
  return (
    <>
      <ServicesProvider services={services}>
        <AppShell windowBar={windowBar}>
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
