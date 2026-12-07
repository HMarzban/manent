// Zone A of the Demo Showcase Rail: Prev, Chapter Jump popover, Next/Restart, Play/Pause/Replay and Start tour.
import type { TourTrackId } from "@manent/demo";
import { Tooltip, TooltipContent, TooltipTrigger, useWords } from "@manent/ui";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { routeHasTourPanel } from "../../shell/shell-screens.ts";
import { panelsActions } from "../../state/panels.store.ts";
import type { ShowcasePhase } from "../../state/showcase.store.ts";
import type { ConnectionControl } from "../connection-transport.ts";
import { useLaunchTourById } from "../demo-actions.ts";
import type { DemoControl } from "../use-demo.ts";
import { ChapterJumpSheet } from "./chapter-jump-sheet.tsx";
import type { ShowcaseController } from "./use-showcase.ts";

function RailTip(props: {
  readonly label: string;
  readonly tip: string;
  readonly tone?: "primary";
  readonly iconOnly?: boolean;
  readonly disabled?: boolean;
  readonly onClick: () => void;
  readonly children: ReactNode;
}): ReactNode {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            disabled={props.disabled}
            data-tone={props.tone}
            data-icon-only={props.iconOnly ? "" : undefined}
            aria-label={props.label}
            onClick={props.onClick}
            className="mn-demo-rail-btn shrink-0 focus-visible:outline-2 focus-visible:outline-focus"
          />
        }
      >
        {props.children}
      </TooltipTrigger>
      <TooltipContent className="data-closed:hidden">
        {props.tip}
      </TooltipContent>
    </Tooltip>
  );
}

function transportFor(
  phase: ShowcasePhase,
  showcase: ShowcaseController,
  words: ReturnType<typeof useWords<"showcase">>,
) {
  if (phase === "playing" || phase === "entering") {
    return {
      label: words.pauseLabel,
      tip: words.pause,
      icon: <PauseIcon aria-hidden="true" className="size-3.5" />,
      onClick: showcase.pause,
    };
  }
  if (phase === "paused_manual" || phase === "paused_user_takeover") {
    return {
      label: words.resumeLabel,
      tip: words.resume,
      icon: <PlayIcon aria-hidden="true" className="size-3.5" />,
      onClick: showcase.resume,
    };
  }
  return {
    label: words.replayLabel,
    tip: words.replay,
    icon: <RotateCcwIcon aria-hidden="true" className="size-3.5" />,
    onClick: showcase.replay,
  };
}

interface ShowcaseZoneAProps {
  readonly showcase: ShowcaseController;
  readonly totalLegacyChecks: number;
  readonly routeId: string;
  readonly suggestedScenarioId: string;
  readonly activeTrackId: TourTrackId | null;
  readonly connection: ConnectionControl | null;
  readonly control: DemoControl | null;
  readonly chaptersOpen: boolean;
  readonly onChaptersOpenChange: (open: boolean) => void;
}

export function ShowcaseZoneA(props: ShowcaseZoneAProps): ReactNode {
  const { showcase } = props;
  const words = useWords("showcase");
  const { state: sc, totalChapters } = showcase;
  const { launchScenario } = useLaunchTourById({
    openSidePanel: true,
    connection: props.connection,
    control: props.control,
    autoRecover: true,
  });
  const isActive = sc.mode === "active";
  const isLast = sc.chapterIndex >= totalChapters - 1;
  const transport = transportFor(sc.phase, showcase, words);
  const nextLabel = isLast ? words.restartLabel : words.nextLabel;
  const openAllChecks = () => {
    showcase.stop();
    if (routeHasTourPanel(props.routeId)) panelsActions.open("side", "tour");
    else void launchScenario(props.suggestedScenarioId, props.activeTrackId);
  };

  return (
    <div className="flex min-w-0 shrink items-center gap-1">
      {isActive ? (
        <RailTip
          label={words.prevLabel}
          tip={words.prevLabel}
          disabled={sc.chapterIndex <= 0}
          onClick={showcase.prev}
        >
          <ChevronLeftIcon
            aria-hidden="true"
            className="mn-dir-icon size-3.5"
          />
          <span className="hidden lg:inline">{words.prev}</span>
        </RailTip>
      ) : null}

      <ChapterJumpSheet
        mode={sc.mode}
        chapterIndex={sc.chapterIndex}
        visitedMask={sc.visitedMask}
        totalLegacyChecks={props.totalLegacyChecks}
        open={props.chaptersOpen}
        onOpenChange={props.onChaptersOpenChange}
        onSelectChapter={showcase.goTo}
        onReplay={showcase.replay}
        onOpenAllChecks={openAllChecks}
      />

      {isActive ? (
        <>
          <RailTip
            label={nextLabel}
            tip={nextLabel}
            tone="primary"
            onClick={showcase.next}
          >
            <span className="hidden sm:inline">
              {isLast ? words.restart : words.next}
            </span>
            {isLast ? (
              <RotateCcwIcon aria-hidden="true" className="size-3.5" />
            ) : (
              <ChevronRightIcon
                aria-hidden="true"
                className="mn-dir-icon size-3.5"
              />
            )}
          </RailTip>
          <RailTip
            label={transport.label}
            tip={transport.tip}
            iconOnly
            onClick={transport.onClick}
          >
            {transport.icon}
          </RailTip>
        </>
      ) : (
        <button
          type="button"
          data-tone="primary"
          aria-label={words.startTourLabel}
          onClick={showcase.start}
          className="mn-demo-rail-btn focus-visible:outline-2 focus-visible:outline-focus"
        >
          <span>{words.startTour}</span>
          <ChevronRightIcon
            aria-hidden="true"
            className="mn-dir-icon size-3.5"
          />
        </button>
      )}
    </div>
  );
}
