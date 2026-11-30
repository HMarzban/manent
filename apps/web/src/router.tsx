// The app's routes, defined in code: the root route here, and each group of screens in `routes/`.

import { PANEL_IDS } from "@manent/commands";
import { Button, Skeleton } from "@manent/ui";
import {
  createRootRoute,
  createRouter,
  redirect,
  useBlocker,
  useRouter,
} from "@tanstack/react-router";
import type { AnyRouter } from "@tanstack/react-router";
import { FileQuestionIcon } from "lucide-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { clearCompanionTabState } from "./boot/demo-appearance.ts";
import { getActiveWebUpdate } from "./boot/sw-lifecycle.ts";
import { preloadDemoBarControls } from "./demo/demo-bar.tsx";
import { isCleanWorkspace, setCleanWorkspace } from "./demo/demo-mode.ts";
import { EmptyHeroCard } from "./empty-hero-card.tsx";
import { RootLayout } from "./root-layout.tsx";
import { ROUTE_GROUPS } from "./routes/index.ts";
import type { AppRouterDeps } from "./routes/index.ts";
import { ScreenProblem } from "./routes/screen-problem.ts";
import { SEND_FORM_IDS, sendPath } from "./screens/send/form-ids.ts";
import { useServices } from "./services/context.tsx";
import type { PersonServices } from "./services/ports.ts";
import { choosePerson, chooseUrl, tabStorage } from "./session.ts";
import type { TabPerson } from "./session.ts";
import { preloadShellPalette } from "./shell/app-shell.tsx";
import { panelsActions } from "./state/panels.store.ts";
import type { PersonStore } from "./state/person.store.ts";
import { tourActions } from "./state/tour.store.ts";
import { TEXT } from "./text.ts";

const CHUNK_LOAD_PATTERNS = [
  "Failed to fetch dynamically imported module",
  "Importing a module script failed",
  "Loading chunk",
] as const;

/** True when `cause` looks like a stale or failed dynamic-import chunk fetch. */
export function isChunkLoadFailure(cause: unknown): boolean {
  const message =
    cause instanceof Error
      ? cause.message
      : typeof cause === "string"
        ? cause
        : "";
  return CHUNK_LOAD_PATTERNS.some((pattern) => message.includes(pattern));
}

/** `importer`, except that a load failing after the page has begun to leave never settles: a navigation cancels the pending load, and the router would take that failure for a newer build and reload the page, cancelling the navigation. */
export function loadScreen<T>(importer: () => Promise<T>): () => Promise<T> {
  return async () => {
    let leaving = false;
    const leave = () => {
      leaving = true;
    };
    window.addEventListener("beforeunload", leave);
    try {
      return await importer();
    } catch (cause) {
      if (leaving) return new Promise<T>(() => {});
      if (isChunkLoadFailure(cause)) void getActiveWebUpdate()?.check();
      // unchanged, so the router still reloads the page for a newer build
      throw cause;
    } finally {
      window.removeEventListener("beforeunload", leave);
    }
  };
}

// one first run per person's services, however often the Library is drawn
const firstRuns = new WeakMap<PersonServices, Promise<string | null>>();

/**
 * For a person with no session whose own workspace holds no project, once its index has been read from the device: the
 * address of a new film's blank first page, made once. Null otherwise.
 */
export function firstRunPath(services: PersonServices): Promise<string | null> {
  const known = firstRuns.get(services);
  if (known !== undefined) return known;
  const own = services.userId;
  const made = services.library.readProjects(own).then(async (projects) => {
    if (projects.length > 0) return null;
    const { docId } = await services.library.createProject(own, "film");
    return `/s/${docId}`;
  });
  firstRuns.set(services, made);
  return made;
}

// each services' `ready` once it has settled, so that a later visit draws Preferences at once
const settled = new WeakSet<Promise<void>>();

/**
 * Draws `children` once the person's preferences have been read from the device, so no control shows a value they do
 * not hold. It waits without a Suspense boundary, whose reveal React holds back for up to 300 ms.
 */
export function OncePreferencesRead(props: { children: ReactNode }): ReactNode {
  const { ready } = useServices();
  // the services whose `ready` this screen has seen settle: another person's services wait again
  const [seen, setSeen] = useState<Promise<void> | null>(null);
  useEffect(() => {
    let mounted = true;
    void ready.then(() => {
      settled.add(ready);
      if (mounted) setSeen(ready);
    });
    return () => {
      mounted = false;
    };
  }, [ready]);
  return settled.has(ready) || seen === ready ? (
    props.children
  ) : (
    <div aria-busy="true" className="min-h-0 flex-1 bg-chrome" />
  );
}

function RoutePending(): ReactNode {
  return (
    <div aria-busy="true" className="flex min-h-0 flex-1 flex-col bg-chrome">
      <div
        aria-hidden="true"
        className="flex h-titlebar shrink-0 items-center justify-between gap-2 border-b border-line px-3"
      >
        <div className="flex items-center gap-2">
          <Skeleton className="h-control-sm w-24" />
          <Skeleton className="h-control-sm w-40" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-control-sm w-20" />
          <Skeleton className="size-avatar rounded-full" />
        </div>
      </div>
      <div
        aria-hidden="true"
        className="mx-auto flex w-full max-w-content-wide flex-1 flex-col gap-4 px-6 py-8"
      >
        <Skeleton className="h-5 w-48" />
        <div className="mn-table flex flex-col">
          <div className="mn-table-head flex items-center gap-3 px-3">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="ms-auto h-3 w-16" />
          </div>
          <div className="flex min-h-row-2 items-center gap-3 px-3">
            <Skeleton className="h-3.5 w-52" />
            <Skeleton className="ms-auto h-3.5 w-20" />
          </div>
          <div className="flex min-h-row-2 items-center gap-3 border-t border-line px-3">
            <Skeleton className="h-3.5 w-44" />
            <Skeleton className="ms-auto h-3.5 w-16" />
          </div>
          <div className="flex min-h-row-2 items-center gap-3 border-t border-line px-3">
            <Skeleton className="h-3.5 w-60" />
            <Skeleton className="ms-auto h-3.5 w-20" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Shown for any address that matches no route, inside the root layout with a direct way back to the Library. */
export function RouteNotFound(): ReactNode {
  const router = useRouter();
  return (
    <main className="flex min-h-0 flex-1 items-center justify-center bg-chrome p-6">
      <EmptyHeroCard
        icon={<FileQuestionIcon aria-hidden="true" className="size-5" />}
        headingAs="h2"
        title={TEXT.notFoundTitle}
        description={TEXT.notFoundBody}
        actions={
          <Button
            variant="outline"
            onClick={() => void router.navigate({ href: "/" })}
          >
            {TEXT.backToLibrary}
          </Button>
        }
      />
    </main>
  );
}

/**
 * Leaving a document this device cannot save asks first, though never for that document's own Send screen. Nothing
 * awaits a navigation this stops: its promise never settles.
 */
export function CloseBlocker(): null {
  const { guard } = useServices().closing;
  useBlocker({
    shouldBlockFn: async ({ next }) => {
      const failing = guard.failing();
      if (failing === null) return false;
      const ownSend = (form: (typeof SEND_FORM_IDS)[number]) =>
        next.pathname === sendPath(failing.docId, form);
      if (SEND_FORM_IDS.some(ownSend)) return false;
      return (await guard.ask()) !== "leave";
    },
    enableBeforeUnload: false,
  });
  return null;
}

// the code the frame draws apart from the entry, deferred until idle so it never competes with first paint
function preloadShell(): void {
  if (!isCleanWorkspace()) preloadDemoBarControls();
  preloadShellPalette();
}

interface StagedPerson {
  readonly person: TabPerson;
  readonly clearCleanWorkspace: boolean;
  awaitingRedirect: boolean;
  activePathname: string;
}

/** Keeps `staged` alive across `?person=`'s stripped redirect or a canonical child redirect; clears it otherwise. */
function advanceStaged(
  staged: StagedPerson | null,
  to: string,
): StagedPerson | null {
  if (staged === null) return null;
  const from = staged.activePathname;
  if (staged.awaitingRedirect) {
    if (to !== from) return null;
    staged.awaitingRedirect = false;
    return staged;
  }
  if (from === to) return null;
  const parts = from.split("/");
  const wsBase =
    parts[1] === "w" && parts[2] && parts[3] === "settings"
      ? `/w/${parts[2]}/settings`
      : null;
  const childRedirect =
    ((from === "/preferences" || from.startsWith("/preferences/")) &&
      to === "/preferences/writing") ||
    (wsBase !== null &&
      ((parts.length === 4 && to === `${wsBase}/people`) ||
        (parts.length === 5 && (to === `${wsBase}/people` || to === "/")))) ||
    (parts.length === 5 &&
      parts[1] === "s" &&
      Boolean(parts[2]) &&
      parts[3] === "send" &&
      to === `/s/${parts[2]}`);
  if (!childRedirect) return null;
  staged.activePathname = to;
  return staged;
}

export function createAppRouter(deps: AppRouterDeps): AnyRouter {
  const { api, usePerson } = deps;
  void ScreenProblem.preload?.();
  if (typeof requestIdleCallback === "function")
    requestIdleCallback(preloadShell, { timeout: 2000 });
  else queueMicrotask(preloadShell);

  // set by `?panels=closed` until the screen it opens has been drawn
  let closingPanels = false;
  // Person resolved by `?person=<id>` (or clean-workspace boot) in `beforeLoad`, committed atomically with the
  // destination route matches inside `onBeforeRouteMount` so outgoing screens never render with the incoming person.
  let staged: StagedPerson | null = null;
  const commitStaged = (): void => {
    if (staged === null) return;
    const next = staged;
    staged = null;
    if (next.clearCleanWorkspace) setCleanWorkspace(false);
    usePerson.getState().setPerson(next.person);
  };
  // Child route guards and loaders read `getState()` while the destination route resolves; React hook subscriptions
  // still read committed `usePerson` so mounted outgoing screens never re-render early.
  const routeUsePerson: PersonStore = new Proxy(usePerson, {
    get(target, prop, receiver) {
      if (prop !== "getState") return Reflect.get(target, prop, receiver);
      return () => {
        const state = target.getState();
        if (staged === null) return state;
        return {
          ...state,
          person: staged.person,
          setPerson(person: TabPerson | null) {
            staged = null;
            state.setPerson(person);
          },
        };
      };
    },
  });
  const routeDeps: AppRouterDeps = { ...deps, usePerson: routeUsePerson };

  const rootRoute = createRootRoute({
    // `?person=<id>` chooses that person for this tab, and `?panels=closed` beside it closes both panels once the screen
    // is drawn (a window the Tour opens beside another); both are then dropped. Without `?person=`, every screen but the
    // chooser is a person's: a tab with none is asked who it is, then comes back to the address.
    beforeLoad: async ({ location, matches, abortController }) => {
      const params = new URLSearchParams(location.searchStr);
      const userId = params.get("person");
      if (userId === null) {
        staged = advanceStaged(staged, location.pathname);
        const anonymous = matches.some(
          (m) => m.routeId === "/choose" || m.routeId === "/r/$token",
        );
        if (
          anonymous ||
          staged !== null ||
          usePerson.getState().person !== null
        )
          return;
        if (isCleanWorkspace()) {
          const cleanPerson = deps.desktop
            ? await api
                .signIn("you")
                .then((r) => (r.ok ? r.person : null))
                .catch(() => null)
            : { token: null, userId: "you", name: "You" };
          if (abortController.signal.aborted) return;
          if (cleanPerson !== null) {
            staged = {
              person: cleanPerson,
              clearCleanWorkspace: false,
              awaitingRedirect: false,
              activePathname: location.pathname,
            };
            return;
          }
        }
        throw redirect({ href: chooseUrl(location.href), replace: true });
      }
      staged = null;
      const isCompanionWindow = params.get("panels") === "closed";
      if (isCompanionWindow) {
        // Clear cloned opener tab state before signing in so the companion starts in a clean isolated session.
        clearCompanionTabState(tabStorage());
        tourActions.suppress();
      }
      // a server that cannot be reached leaves the tab who it was
      const choices = await api.choices().catch(() => []);
      if (abortController.signal.aborted) return;
      const choice = choices.find((c) => c.userId === userId);
      const result = choice
        ? deps.desktop
          ? await api.signIn(choice.userId)
          : await choosePerson(choice, api)
        : null;
      if (abortController.signal.aborted) return;
      if (result?.ok) {
        staged = {
          person: result.person,
          clearCleanWorkspace: choice?.registered === true,
          awaitingRedirect: true,
          activePathname: location.pathname,
        };
      }
      closingPanels = isCompanionWindow;
      params.delete("person");
      params.delete("panels");
      const search = params.toString();
      const hash = location.hash ? `#${location.hash}` : "";
      throw redirect({
        href: `${location.pathname}${search ? `?${search}` : ""}${hash}`,
        replace: true,
      });
    },
    component: function Root() {
      return <RootLayout {...deps} />;
    },
    notFoundComponent: RouteNotFound,
  });

  const router = createRouter({
    routeTree: rootRoute.addChildren(
      ROUTE_GROUPS.flatMap((group) => group(rootRoute, routeDeps)),
    ),
    defaultNotFoundComponent: RouteNotFound,
    defaultPendingComponent: RoutePending,
    defaultPendingMs: 250,
    defaultPendingMinMs: 0,
  });
  router.subscribe("onBeforeRouteMount", commitStaged);
  router.subscribe("onResolved", () => {
    staged = null;
  });
  // after the draw, which has put back the panels the person left open
  router.subscribe("onRendered", () => {
    if (!closingPanels) return;
    closingPanels = false;
    for (const panel of PANEL_IDS) panelsActions.close(panel);
    tourActions.close();
  });
  return router;
}
