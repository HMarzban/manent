// Zone C of the Demo Showcase Rail: 1-click connection toggle, Live Timings / Server status, quick Writers, Controls and Hide.
import {
  Popover,
  PopoverTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useWords,
} from "@manent/ui";
import {
  ChevronDownIcon,
  SlidersHorizontalIcon,
  UsersIcon,
  WifiIcon,
  WifiOffIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { ConnectionMode } from "../../services/sync/device-memory.ts";
import type { ConnectionControl } from "../connection-transport.ts";
import {
  HideDemoBarButton,
  ServerStatusControl,
} from "../server-status-control.tsx";
import { LiveInstrument } from "../timings.tsx";
import type { DemoControl } from "../use-demo.ts";
import { ShowcaseControlsPopover } from "./showcase-controls-popover.tsx";
import type { CompanionActions } from "./showcase-person-popover.tsx";
import type { ShowcaseController } from "./use-showcase.ts";

function ConnectionTogglePill(props: {
  readonly mode: ConnectionMode;
  readonly onToggle: () => void;
}): ReactNode {
  const { mode, onToggle } = props;
  const demoWords = useWords("demo");
  const showcaseWords = useWords("showcase");
  const offline = mode === "offline";
  const slow = mode === "slow";
  const copy =
    mode === "online"
      ? {
          label: demoWords.online,
          aria: showcaseWords.connectionToggle.onlineLabel,
          hint: showcaseWords.connectionToggle.onlineHint,
        }
      : mode === "offline"
        ? {
            label: demoWords.offline,
            aria: showcaseWords.connectionToggle.offlineLabel,
            hint: showcaseWords.connectionToggle.offlineHint,
          }
        : {
            label: demoWords.slow,
            aria: showcaseWords.connectionToggle.slowLabel,
            hint: showcaseWords.connectionToggle.slowHint,
          };
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            data-connection-toggle={mode}
            data-tone={offline || slow ? "attention" : "raised"}
            aria-label={copy.aria}
            onClick={onToggle}
            className="mn-demo-pill shrink-0 cursor-pointer font-medium focus-visible:outline-2 focus-visible:outline-focus"
          />
        }
      >
        {offline ? (
          <WifiOffIcon aria-hidden="true" className="size-3.5 shrink-0" />
        ) : (
          <WifiIcon
            aria-hidden="true"
            className={slow ? "size-3.5 shrink-0" : "size-3.5 shrink-0 text-ok"}
          />
        )}
        <span>{copy.label}</span>
      </TooltipTrigger>
      <TooltipContent className="data-closed:hidden">
        {copy.hint}
      </TooltipContent>
    </Tooltip>
  );
}

interface QuickWritersState {
  readonly enabled: boolean;
  readonly count: number;
  readonly pending: boolean;
  readonly onToggle: () => void;
}

interface ShowcaseZoneCProps {
  readonly showcase: ShowcaseController;
  readonly companion: CompanionActions;
  readonly sideTab: string | null;
  readonly docId: string | null;
  readonly signedIn: boolean;
  readonly unreachable: string | null;
  readonly mode: ConnectionMode;
  readonly serverStopped: boolean;
  readonly keystrokeP50: number | null;
  readonly missionShowsReconnect: boolean;
  readonly control: DemoControl | null;
  readonly connection: ConnectionControl | null;
  readonly writers: QuickWritersState;
  readonly liveOpen: boolean;
  readonly controlsOpen: boolean;
  readonly onLiveOpenChange: (open: boolean) => void;
  readonly onControlsOpenChange: (open: boolean) => void;
  readonly onEnterCleanWorkspace: () => void;
  readonly onHideDemoBar: () => void;
}

export function ShowcaseZoneC(props: ShowcaseZoneCProps): ReactNode {
  const { mode, serverStopped, control, connection, writers } = props;
  const demoWords = useWords("demo");
  const showcaseWords = useWords("showcase");

  return (
    <div className="ms-auto flex shrink-0 items-center gap-1">
      {!serverStopped && connection !== null ? (
        <ConnectionTogglePill
          mode={mode}
          onToggle={() =>
            connection.set(mode === "online" ? "offline" : "online")
          }
        />
      ) : null}

      {serverStopped && control !== null ? (
        <ServerStatusControl {...control} resetting={false} inline />
      ) : (
        <LiveInstrument
          docId={props.docId}
          connection={connection}
          mode={mode}
          serverStopped={serverStopped}
          keystrokeP50={props.keystrokeP50}
          missionShowsReconnect={props.missionShowsReconnect}
          open={props.liveOpen}
          onOpenChange={props.onLiveOpenChange}
        />
      )}

      {writers.enabled ? (
        <button
          type="button"
          disabled={writers.pending}
          data-tone={writers.count > 0 ? "active" : undefined}
          onClick={writers.onToggle}
          className="mn-demo-pill mn-demo-writers-quick cursor-pointer font-medium tabular-nums focus-visible:outline-2 focus-visible:outline-focus"
        >
          {writers.count > 0 ? (
            <span aria-hidden="true" className="mn-demo-dot" />
          ) : (
            <UsersIcon aria-hidden="true" className="size-3.5 text-fg-muted" />
          )}
          <span>
            {writers.count > 0
              ? showcaseWords.controls.writersQuickActive(writers.count)
              : showcaseWords.controls.writersQuickIdle}
          </span>
        </button>
      ) : null}

      <Popover
        open={props.controlsOpen}
        onOpenChange={props.onControlsOpenChange}
      >
        <PopoverTrigger
          render={
            <button
              type="button"
              data-tone={props.controlsOpen ? "active" : undefined}
              aria-label={demoWords.proofLab}
              className="mn-demo-pill cursor-pointer font-medium text-fg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-focus"
            />
          }
        >
          <SlidersHorizontalIcon aria-hidden="true" className="size-3.5" />
          <span className="hidden md:inline">
            {showcaseWords.controls.trigger}
          </span>
          <ChevronDownIcon
            aria-hidden="true"
            className="hidden size-3 md:inline"
          />
        </PopoverTrigger>
        <ShowcaseControlsPopover
          showcase={props.showcase}
          companion={props.companion}
          sideTab={props.sideTab}
          docId={props.docId}
          signedIn={props.signedIn}
          unreachable={props.unreachable}
          serverStopped={serverStopped}
          control={control}
          connection={connection}
          onClose={() => props.onControlsOpenChange(false)}
          onEnterCleanWorkspace={props.onEnterCleanWorkspace}
        />
      </Popover>

      <HideDemoBarButton onHide={props.onHideDemoBar} />
    </div>
  );
}
