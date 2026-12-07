// One Tour scenario: whether it is done, its promise, its set-up control, its steps with the one ringed control, and what to check.
import type { TourScenario } from "@manent/demo";
import { Button, Row, useWords } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLinkIcon } from "lucide-react";
import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";
import type { ControlState } from "../api.ts";
import { useAnnouncer } from "../shell/announcer-region.tsx";
import {
  tourActions,
  useTourLocateNonce,
  useTourRefusal,
  useTourStep,
} from "../state/tour.store.ts";
import type { TourRefusal } from "../state/tour.store.ts";
import { otherWindowNameOfStep } from "./tour-highlights.ts";
import { useTourRing } from "./tour-ring.ts";
import type { SetupOutcome } from "./tour-setup.ts";
import { TourSpotlightOverlay } from "./tour-spotlight.tsx";
import { ScopeNotice } from "./tour-stepper-chrome.tsx";
import { SERVER_STATUS_QUERY } from "./use-demo.ts";

/**
 * What stands in Set it up's place whatever the last set-up answered: the desktop app is needed, the workspace is
 * getting ready, or it could not get ready.
 */
export type SetupHold =
  | { kind: "desktop_only" }
  | { kind: "seeding"; workspace: string; done: number; total: number }
  | { kind: "seeding_failed"; workspace: string };

/** `again`: the line is followed by Set it up again; otherwise by no button. */
function refusalOf(
  refusal: TourRefusal,
  tourWords: UiWordTables["tour"],
): { line: string; again: boolean } {
  switch (refusal) {
    case "used":
      return { line: tourWords.setupUsed, again: false };
    case "seeding":
    case "unknown":
      return { line: tourWords.setupFailed, again: true };
    case "unreachable":
      return { line: tourWords.setupUnreachable, again: true };
    case "popup_blocked":
      return { line: tourWords.setupPopupBlocked, again: true };
  }
}

const UNREACHABLE: SetupOutcome = Object.freeze({
  ok: false,
  reason: "unreachable",
});

/** The line in Set it up's place, and the button after it: null for none. */
function setupControl(
  hold: SetupHold | null,
  refusal: TourRefusal | null,
  tourWords: UiWordTables["tour"],
): { line: string | null; button: "set_up" | "again" | "disabled" | null } {
  if (hold?.kind === "desktop_only")
    return { line: tourWords.desktopOnly, button: null };
  if (hold?.kind === "seeding")
    return {
      line: tourWords.setupSeeding(hold.workspace, hold.done, hold.total),
      button: "disabled",
    };
  if (hold?.kind === "seeding_failed")
    return {
      line: tourWords.setupSeedingFailed(hold.workspace),
      button: "disabled",
    };
  if (refusal === null) return { line: null, button: "set_up" };
  const { line, again } = refusalOf(refusal, tourWords);
  return { line, button: again ? "again" : null };
}

/** The server's state as the demo bar last heard it; null before its first answer and outside demo mode. */
function useServerState(): ControlState | null {
  const cache = useQueryClient().getQueryCache();
  const subscribe = useCallback(
    (onChange: () => void) => cache.subscribe(onChange),
    [cache],
  );
  // the bar's own query is the one being watched; one left by an earlier control is not
  const read = (): ControlState | null =>
    cache.find<ControlState>({
      queryKey: [SERVER_STATUS_QUERY],
      exact: false,
      type: "active",
    })?.state.data ?? null;
  return useSyncExternalStore(subscribe, read, read);
}

/**
 * `setUp` runs the scenario's set-up and never rejects; a server the demo bar hears as anything but running is not
 * asked. The last answer's sentence stands in the scenario's place and is announced politely; `hold` stands there
 * whatever it was.
 */
export function TourScenarioRow(props: {
  scenario: TourScenario;
  hold: SetupHold | null;
  done: boolean;
  onDone: (done: boolean) => void;
  setUp: (scenario: TourScenario) => Promise<SetupOutcome>;
  currentUserId?: string;
  docId?: string | null;
}): ReactNode {
  const { scenario, hold, done, onDone, setUp, currentUserId, docId } = props;
  const tourWords = useWords("tour");
  const server = useServerState();
  const announcer = useAnnouncer();
  const promiseId = useId();
  const refusal = useTourRefusal(scenario.id);
  const [running, setRunning] = useState(false);
  const at = useTourStep(scenario.id);
  const locateNonce = useTourLocateNonce();
  const activeStepText =
    at === null ? null : (scenario.steps[at]?.text ?? null);
  const otherWindow =
    activeStepText === null
      ? null
      : otherWindowNameOfStep(activeStepText, scenario);

  const currentStep = useRef<HTMLElement | null>(null);
  // Keep the active step row visible inside the Tour list BEFORE scrolling the page target to centre
  // so browser scroll calls in the side panel never cancel the target's smooth scroll.
  useLayoutEffect(() => {
    currentStep.current?.scrollIntoView({ block: "nearest" });
  }, [at]);

  useTourRing(scenario.steps, at, otherWindow === null, locateNonce, docId);

  const run = async (): Promise<void> => {
    setRunning(true);
    // a server the demo bar hears as anything but running would not answer the windows set-up opens
    const outcome =
      server !== null && server !== "running"
        ? UNREACHABLE
        : await setUp(scenario);
    setRunning(false);
    const next = outcome.ok ? null : outcome.reason;
    tourActions.setRefusal(scenario.id, next);
    if (outcome.ok) tourActions.open(scenario.id, 0);
    if (next !== null) announcer.announce(refusalOf(next, tourWords).line);
  };

  const { line, button } = setupControl(hold, refusal, tourWords);

  return (
    <div className="flex flex-col gap-3 text-ui">
      <div className="flex flex-col items-start gap-2.5 rounded-surface border border-line bg-raised p-3">
        <div className="flex items-start gap-2">
          <input
            type="checkbox"
            aria-labelledby={promiseId}
            checked={done}
            onChange={(event) => {
              const ticked = event.currentTarget.checked;
              onDone(ticked);
              if (ticked && at !== null) tourActions.close();
            }}
            className="mt-0.5 size-4 shrink-0 accent-primary"
          />
          <p id={promiseId} className="font-medium text-fg">
            {scenario.promise}
          </p>
        </div>
        {currentUserId !== undefined ? (
          <ScopeNotice scenario={scenario} currentUserId={currentUserId} />
        ) : null}
        {line === null ? null : (
          <p className="text-meta text-fg-muted">{line}</p>
        )}
        {button === null ? null : (
          <Button
            variant="outline"
            disabled={button === "disabled" || running}
            onClick={() => void run()}
          >
            {button === "again" || at !== null
              ? tourWords.setItUpAgain
              : tourWords.setItUp}
          </Button>
        )}
      </div>

      <ol className="flex flex-col gap-0.5 self-stretch">
        {scenario.steps.map((step, index) => {
          const companion = otherWindowNameOfStep(step.text, scenario);
          return (
            <li key={index}>
              <Row
                current={index === at}
                leading={
                  <span className="w-6 tabular-nums text-fg-muted">
                    {index + 1}
                  </span>
                }
                onActivate={() => tourActions.open(scenario.id, index)}
                rowRef={index === at ? currentStep : undefined}
              >
                {/* a step is read whole, never cut short */}
                <span className="flex flex-col gap-1 whitespace-normal">
                  {companion !== null ? (
                    <span className="mn-tag self-start gap-1">
                      <ExternalLinkIcon
                        aria-hidden="true"
                        className="size-3 shrink-0"
                      />
                      {tourWords.inWindow(companion)}
                    </span>
                  ) : null}
                  <span>{step.text}</span>
                </span>
              </Row>
            </li>
          );
        })}
      </ol>

      <dl className="flex flex-col gap-1 rounded-surface border border-line bg-raised p-3">
        <dt className="text-micro font-semibold tracking-wide text-fg-muted uppercase">
          {tourWords.whatToCheck}
        </dt>
        <dd className="text-ui text-fg">{scenario.check}</dd>
      </dl>
      <TourSpotlightOverlay />
    </div>
  );
}
