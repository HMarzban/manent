// Unified 38 px Archival Stone & Studio Ochre Demo Showcase Rail.
// Orchestrates Zone A navigation, Zone B persona & status caption, and Zone C live controls in one zero-occlusion bar.
import { useCommandState, useSubscribable, useWords } from "@manent/ui";
import type { Subscribable } from "@manent/ui";
import { useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import { useEnvironment, useServices } from "../../services/context.tsx";
import type { ConnectionMode } from "../../services/sync/device-memory.ts";
import { asUiSubscribable } from "../../services/sync/subscribable.ts";
import { clearDemoStorageState } from "../../session.ts";
import type { TabPerson } from "../../session.ts";
import { TitleBarDivider } from "../../shell/title-bar-pieces.tsx";
import { useTourBlockedUrl, useTourTrack } from "../../state/tour.store.ts";
import { serverStatusText } from "../../text.ts";
import type { ConnectionControl } from "../connection-transport.ts";
import { useConnectionControl } from "../connection.tsx";
import { useDemoWindowActions } from "../demo-actions.ts";
import { useDemoContext } from "../demo-context.ts";
import { clearTourUiState, setCleanWorkspace } from "../demo-mode.ts";
import {
  useActiveDemoTourTarget,
  useBarSurfaceSync,
  useTourPopoverSync,
} from "../demo-stage-hooks.ts";
import {
  CollapsedDemoTab,
  useCollapsedDemoBar,
} from "../server-status-control.tsx";
import { useLiveKeystrokeP50 } from "../timings.tsx";
import { useServerPause, useServerState } from "../use-demo.ts";
import type { DemoControl } from "../use-demo.ts";
import { useTourProgress } from "../use-tour-progress.ts";
import { useScriptWriters } from "../writers-control.tsx";
import { ShowcasePointerOverlay } from "./pointer-overlay.tsx";
import type { ShowcasePointerHandle } from "./pointer-overlay.tsx";
import { ShowcasePersonPopover } from "./showcase-person-popover.tsx";
import type { CompanionActions } from "./showcase-person-popover.tsx";
import { ShowcaseZoneA } from "./showcase-zone-a.tsx";
import { ShowcaseZoneB } from "./showcase-zone-b.tsx";
import { ShowcaseZoneC } from "./showcase-zone-c.tsx";
import { useCopyCompanionLink } from "./use-copy-companion-link.ts";
import { useShowcase } from "./use-showcase.ts";

type RailPopover = "chapters" | "person" | "live" | "controls" | null;
const ONLINE: Subscribable<ConnectionMode> = Object.freeze({
  get: () => "online",
  subscribe: () => () => {},
});

export function ShowcaseRail(props: {
  readonly person: TabPerson;
  readonly onPersonClick: () => void;
  readonly control: DemoControl | null;
  readonly barRef?: RefObject<HTMLElement | null>;
}): ReactNode {
  const { person, onPersonClick, control, barRef } = props;
  const env = useEnvironment();
  const services = useServices();
  const router = useRouter();
  const demoWords = useWords("demo");
  const showcaseWords = useWords("showcase");
  const pointerRef = useRef<ShowcasePointerHandle | null>(null);
  const connection = useConnectionControl();
  const mode = useSubscribable(
    connection === null ? ONLINE : asUiSubscribable(connection.mode),
  );
  const offline = mode === "offline";
  const slow = mode === "slow";
  const server = useServerState(control);
  const serverStopped = server === "stopped" || server === "failed";
  const pause = useServerPause(control, server);
  const unreachable = offline
    ? demoWords.needsConnection
    : !pause && (server === null || server === "running")
      ? null
      : demoWords.needsServer;

  const progress = useTourProgress();
  const activeTrackId = useTourTrack();
  const blockedWindowUrl = useTourBlockedUrl();
  const ctx = useDemoContext({
    userId: person.userId,
    activeTrackId,
    doneSet: progress.doneSet,
  });
  const { docId } = ctx;
  const signedIn = !useCommandState("app.signInToSync").visible;
  const keystrokeP50 = useLiveKeystrokeP50();
  const writers = useScriptWriters({ docId, signedIn, unreachable });
  const writersCount = writers.running?.count ?? 0;

  const [openPopover, setOpenPopover] = useState<RailPopover>(null);
  const [collapsed, persistCollapsed] = useCollapsedDemoBar();
  const closePopover = useCallback(() => setOpenPopover(null), []);

  const showcase = useShowcase({
    person,
    control,
    connection,
    pointerRef,
    closePopovers: closePopover,
  });
  const { trackWritersDoc } = showcase;
  useEffect(() => {
    if (writersCount > 0 && docId !== null) trackWritersDoc(docId);
  }, [docId, trackWritersDoc, writersCount]);
  useTourPopoverSync({
    activeDemoTarget: useActiveDemoTourTarget(),
    collapsed,
    serverStopped,
    onExpand: useCallback(() => persistCollapsed(false), [persistCollapsed]),
    onOpenLive: useCallback(() => setOpenPopover("live"), []),
    onOpenLabControls: useCallback(() => setOpenPopover("controls"), []),
    onClose: closePopover,
  });

  const isCollapsed = collapsed && !(offline || slow || serverStopped);
  useBarSurfaceSync(
    barRef,
    serverStopped ? "danger" : offline || slow ? "attention" : null,
    isCollapsed,
  );

  const { openSecondWindow, switchInPlace } = useDemoWindowActions({
    currentUserId: person.userId,
    companion: ctx.companion,
    companionTargetPath: ctx.companionTargetPath,
    companionNeedsSharedScript: ctx.companionNeedsSharedScript,
  });
  const { copied, copy } = useCopyCompanionLink(
    ctx.companion.userId,
    ctx.companionTargetPath,
  );
  const companion: CompanionActions = {
    name: ctx.companion.name,
    copied,
    onCopy: copy,
    onOpen: () => {
      closePopover();
      openSecondWindow();
      showcase.pushFeedback(
        showcaseWords.feedback.secondWindow(ctx.companion.name),
      );
    },
  };

  const { state: sc, chapter } = showcase;
  const canQuickWriters =
    docId !== null && signedIn && writers.canEdit && unreachable === null;
  const isScriptedOffline =
    sc.mode === "active" &&
    chapter.id === "showcase-offline-scale" &&
    (sc.phase === "playing" || sc.phase === "entering");

  const interactiveConnection = useMemo<ConnectionControl | null>(() => {
    if (connection === null) return null;
    return {
      mode: connection.mode,
      set(next) {
        const prev = connection.mode.get();
        connection.set(next);
        if (next === prev || isScriptedOffline) return;
        showcase.noteUserOverride("connection");
        const fb = showcaseWords.feedback;
        showcase.pushFeedback(
          next === "offline"
            ? fb.offline(writersCount > 0)
            : next === "slow"
              ? fb.slow
              : fb.online,
        );
      },
    };
  }, [connection, isScriptedOffline, showcase, showcaseWords, writersCount]);

  const toggleQuickWriters = (): void => {
    if (!canQuickWriters || docId === null) return;
    showcase.noteUserOverride("writers");
    const next = writersCount > 0 ? 0 : 5;
    if (next > 0) showcase.trackWritersDoc(docId);
    writers.ask(next, "own_scenes");
    showcase.pushFeedback(
      next > 0
        ? showcaseWords.feedback.writersJoined(next)
        : showcaseWords.feedback.writersStopped,
    );
  };

  const enterCleanWorkspace = (): void => {
    closePopover();
    void (async () => {
      if ((await services.closing.guard.ask()) !== "leave") return;
      clearTourUiState();
      clearDemoStorageState();
      setCleanWorkspace(true);
      connection?.set("online");
      const desktop = env.where.shell === "desktop" ? env.desktop : null;
      if (desktop !== null) {
        await desktop.setDemoMode?.(true).catch(() => {});
        await desktop.setConnection("online", 0).catch(() => {});
      }
      await router.navigate({ href: "/?person=you", replace: true });
    })();
  };

  const serverReadout =
    control !== null && (!serverStopped || isCollapsed) ? (
      <span data-slot="bar-status" className="sr-only">
        {server && serverStatusText(server, { demo: demoWords })}
      </span>
    ) : null;

  if (isCollapsed) {
    return (
      <>
        {serverReadout}
        <CollapsedDemoTab
          keystrokeP50={keystrokeP50}
          onExpand={() => persistCollapsed(false)}
        />
        <ShowcasePointerOverlay ref={pointerRef} />
      </>
    );
  }

  const bindPopover = (id: Exclude<RailPopover, null>) => (next: boolean) =>
    setOpenPopover(next ? id : null);

  return (
    <>
      <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-1.5 sm:gap-2">
        {serverReadout}
        <ShowcaseZoneA
          showcase={showcase}
          totalLegacyChecks={progress.totalCount}
          routeId={ctx.routeId}
          suggestedScenarioId={ctx.suggestedScenario.id}
          activeTrackId={activeTrackId}
          connection={connection}
          control={control}
          chaptersOpen={openPopover === "chapters"}
          onChaptersOpenChange={bindPopover("chapters")}
        />
        <TitleBarDivider className="hidden sm:block" />
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <ShowcasePersonPopover
            person={person}
            companion={companion}
            serverStopped={serverStopped}
            open={openPopover === "person"}
            onOpenChange={bindPopover("person")}
            onClose={closePopover}
            onSwitchInPlace={switchInPlace}
            onAllPeople={onPersonClick}
          />
          <ShowcaseZoneB
            showcase={showcase}
            serverStopped={serverStopped}
            hasControl={control !== null}
            offline={offline}
            isScriptedOffline={isScriptedOffline}
            hasConnection={connection !== null}
            onReconnect={() => interactiveConnection?.set("online")}
            onEnterCleanWorkspace={enterCleanWorkspace}
          />
        </div>
        <ShowcaseZoneC
          showcase={showcase}
          companion={companion}
          sideTab={ctx.sideTab}
          docId={docId}
          signedIn={signedIn}
          unreachable={unreachable}
          mode={mode}
          serverStopped={serverStopped}
          keystrokeP50={keystrokeP50}
          missionShowsReconnect={
            offline && !isScriptedOffline && blockedWindowUrl === null
          }
          control={control}
          connection={interactiveConnection}
          writers={{
            enabled: canQuickWriters,
            count: writersCount,
            pending: writers.pending,
            onToggle: toggleQuickWriters,
          }}
          liveOpen={openPopover === "live"}
          controlsOpen={openPopover === "controls"}
          onLiveOpenChange={bindPopover("live")}
          onControlsOpenChange={bindPopover("controls")}
          onEnterCleanWorkspace={enterCleanWorkspace}
          onHideDemoBar={() => {
            closePopover();
            persistCollapsed(true);
          }}
        />
      </div>
      <ShowcasePointerOverlay ref={pointerRef} />
    </>
  );
}
