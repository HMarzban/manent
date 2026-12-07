import {
  ManentMark,
  SurfaceState,
  TimingProvider,
  buttonVariants,
  useI18n,
  useWords,
} from "@manent/ui";
import type { SurfaceRenderers, SurfaceStateValue } from "@manent/ui";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { SignInChoice } from "@manent/sync-protocol";
import { ChevronLeftIcon, CloudExclamationPointIcon } from "lucide-react";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import type { Api } from "../api.ts";
import { AiPledge } from "../account/ai-pledge.tsx";
import { writeDemoAppearance } from "../boot/demo-appearance.ts";
import { enterCleanWorkspace, restoreDemoMode } from "../demo/demo-mode.ts";
import { focusHeading } from "../focus.ts";
import { useEnvironment, useServices } from "../services/context.tsx";
import type { CloseGuard } from "../services/sync/close-guard.ts";
import { CloseQuestion } from "../services/sync/close-question.tsx";
import { choosePerson } from "../session.ts";
import { FactsContext } from "../state/bridge-contexts.ts";
import { showcaseActions } from "../state/showcase.store.ts";
import type { TabPerson } from "../session.ts";
import { usePageTitle } from "../shell/use-page-title.ts";
import { chooseHintFor, useWebText } from "../text.ts";
import { resolveChooseNext } from "./choose/choose-next.ts";
import { ChooseBodySkeleton } from "./choose/choose-skeleton.tsx";
import { CleanWorkspaceCta } from "./choose/clean-workspace-cta.tsx";
import { LanguageStrip } from "./choose/language-strip.tsx";
import { PeopleGrid } from "./choose/people-grid.tsx";
import {
  PersonaSpotlight,
  StudioPillars,
} from "./choose/persona-spotlight.tsx";
import { StartLiveTourCta } from "./choose/start-live-tour-cta.tsx";
import { StudioFooter } from "./choose/studio-footer.tsx";
import { ThemeToggle } from "./choose/theme-toggle.tsx";

const RETRY_CHOICES_MS = 2000;

// with no list to draw, the alert above it says why when there is a reason
const nothing = (): ReactNode => null;
const WITHOUT_LIST = {
  empty: nothing,
  problem: nothing,
  offline: nothing,
  read_only: nothing,
  no_access: nothing,
} satisfies Omit<SurfaceRenderers, "ready" | "loading">;

function Back(props: { next: string }): ReactNode {
  const navigate = useNavigate();
  const text = useWebText();
  const hasLeadingChevron = text.back.startsWith("‹ ");
  const visible = hasLeadingChevron ? text.back.slice(2) : text.back;
  return (
    <a
      href={props.next}
      onClick={(event) => {
        event.preventDefault();
        void navigate({ href: props.next });
      }}
      className={buttonVariants({
        variant: "ghost",
        className: "gap-1 self-start text-fg-muted hover:text-fg",
      })}
    >
      <ChevronLeftIcon
        aria-hidden="true"
        className="mn-dir-icon size-icon shrink-0"
      />
      {hasLeadingChevron ? (
        <span className="sr-only">{text.back.slice(0, 2)}</span>
      ) : null}
      <span>{visible}</span>
    </a>
  );
}

/** Inside the shell, where a person's documents may be open, a switch first asks their close guard. */
function SwitchGuard(props: { into: RefObject<CloseGuard | null> }): ReactNode {
  // the shell provides the services together with the bridge's contexts
  const inShell = useContext(FactsContext) !== null;
  return inShell ? <PersonSwitchGuard {...props} /> : null;
}

function PersonSwitchGuard(props: {
  into: RefObject<CloseGuard | null>;
}): ReactNode {
  const { guard } = useServices().closing;
  const { into } = props;
  useEffect(() => {
    into.current = guard;
    return () => {
      into.current = null;
    };
  }, [guard, into]);
  return <CloseQuestion />;
}

/** Goes on unless a document this device cannot save is open and the person keeps it. */
async function mayLeave(guard: CloseGuard | null): Promise<boolean> {
  return guard === null || (await guard.ask()) === "leave";
}

/**
 * The people to choose from, and choosing one: on success the tab has that person and goes on to `next`. In the desktop
 * app every person, You included, signs in at the node, which keeps the person's work and keeps You off the cloud.
 */
function useChooser(
  api: Api,
  setPerson: (person: TabPerson) => void,
  next: string,
  guard: RefObject<CloseGuard | null>,
) {
  const navigate = useNavigate();
  const { where, desktop, tabStorage } = useEnvironment();
  const { locale } = useI18n();
  const [unreachable, setUnreachable] = useState(false);
  const signInLocale = locale !== "en" ? locale : undefined;

  const choices = useQuery({
    queryKey: ["choices"],
    queryFn: api.choices,
    refetchInterval: (query) =>
      query.state.status === "error" ? RETRY_CHOICES_MS : false,
  });

  const choose = useMutation({
    mutationFn: (choice: SignInChoice) =>
      where.shell === "desktop" || choice.registered
        ? api.signIn(choice.userId, signInLocale)
        : choosePerson(choice, api),
    onSuccess: async (result, choice) => {
      setUnreachable(!result.ok && result.reason === "unreachable");
      if (!result.ok) {
        if (result.reason === "unknown_user") await choices.refetch();
        return;
      }
      if (!(await mayLeave(guard.current))) return;
      if (choice.registered) {
        restoreDemoMode(desktop);
        writeDemoAppearance(tabStorage, { language: locale });
      }
      setPerson(result.person);
      await navigate({ href: resolveChooseNext(next, locale) });
    },
  });

  const clean = useMutation({
    mutationFn: (choice: SignInChoice) =>
      enterCleanWorkspace({
        choice,
        api,
        desktop: where.shell === "desktop" ? desktop : null,
        mayLeave: () => mayLeave(guard.current),
        setPerson,
        navigateHome: () => navigate({ href: "/", replace: true }),
      }),
    onSuccess: async (result) => {
      setUnreachable(!result.ok && result.reason === "unreachable");
      if (!result.ok && result.reason === "unknown_user")
        await choices.refetch();
    },
  });

  const startTour = useMutation({
    mutationFn: (choice: SignInChoice) =>
      api.signIn(choice.userId, signInLocale),
    onSuccess: async (result) => {
      setUnreachable(!result.ok && result.reason === "unreachable");
      if (!result.ok) {
        if (result.reason === "unknown_user") await choices.refetch();
        return;
      }
      if (!(await mayLeave(guard.current))) return;
      restoreDemoMode(desktop);
      writeDemoAppearance(tabStorage, { language: locale });
      setPerson(result.person);
      await navigate({ href: "/", replace: true });
      showcaseActions.requestLaunch(0);
    },
  });

  return { choices, choose, clean, startTour, unreachable };
}

export function ChooseScreen(props: {
  api: Api;
  person: TabPerson | null;
  setPerson: (person: TabPerson) => void;
  next: string;
  compact?: boolean;
}): ReactNode {
  const { api, person, setPerson, next, compact = false } = props;
  const { now, schedule, where } = useEnvironment();
  const onDesktop = where.shell === "desktop";
  // before a person is chosen the chooser is drawn outside the shell, which times every other surface
  const timing = useMemo(() => ({ now, schedule }), [now, schedule]);
  const [loadingSince] = useState(now);
  const [hoveredUserId, setHoveredUserId] = useState<string | null>(null);
  const [cleanSpotlight, setCleanSpotlight] = useState(false);
  const guard = useRef<CloseGuard | null>(null);
  const { choices, choose, clean, startTour, unreachable } = useChooser(
    api,
    setPerson,
    next,
    guard,
  );

  const { formatters } = useI18n();
  const brandWords = useWords("brand");
  const chooseWords = useWords("choose");
  const text = useWebText();
  usePageTitle(text.chooseTitle, null);
  useEffect(() => {
    focusHeading(document);
  }, []);

  const list = choices.data ?? [];
  const state: SurfaceStateValue =
    choices.data !== undefined
      ? { kind: choices.data.length === 0 ? "empty" : "ready" }
      : choices.isError
        ? { kind: "problem", reason: "unreachable" }
        : { kind: "loading", sinceMs: loadingSince };

  const activeChoice =
    list.find((c) => c.userId === (hoveredUserId ?? person?.userId)) ??
    list[0] ??
    null;
  const youChoice = list.find((c) => !c.registered);
  const tourChoice = list.find((c) => c.userId === "sam" && c.registered);
  const pendingUserId = choose.isPending
    ? (choose.variables?.userId ?? null)
    : null;
  const busy = choose.isPending || clean.isPending || startTour.isPending;
  const showStudio =
    !compact && state.kind === "ready" && activeChoice !== null;

  const render: SurfaceRenderers = {
    ...WITHOUT_LIST,
    loading: () => (
      <ChooseBodySkeleton compact={compact} showPillars={person === null} />
    ),
    ready: () => (
      <div
        className="mn-choose-split animate-in fade-in-0 duration-(--dur-fast) ease-out"
        data-split={showStudio ? "two" : undefined}
      >
        <div className="flex min-w-0 flex-col">
          {showStudio && <LanguageStrip />}
          {showStudio && (
            <div className="mn-choose-step-head mb-2">
              <span className="mn-choose-step-label">
                <span className="mn-choose-step-num" aria-hidden="true">
                  {formatters.formatNumber(2)}
                </span>
                <span>{chooseWords.stepPersonLabel}</span>
              </span>
            </div>
          )}
          <PeopleGrid
            choices={list}
            chosenUserId={person?.userId ?? null}
            spotlightUserId={hoveredUserId}
            pendingUserId={pendingUserId}
            dimAll={clean.isPending || startTour.isPending}
            disabled={busy}
            compact={compact}
            onChoose={(choice) => choose.mutate(choice)}
            onSpotlight={(userId) => {
              setHoveredUserId(userId);
              if (userId !== null) setCleanSpotlight(false);
            }}
          />
          {!compact && tourChoice !== undefined && (
            <StartLiveTourCta
              pending={startTour.isPending}
              dimmed={choose.isPending || clean.isPending}
              disabled={busy}
              onStart={() => startTour.mutate(tourChoice)}
              onSpotlight={(active) => {
                setCleanSpotlight(false);
                setHoveredUserId(active ? tourChoice.userId : null);
              }}
            />
          )}
          {!compact && youChoice !== undefined && (
            <CleanWorkspaceCta
              onDesktop={onDesktop}
              pending={clean.isPending}
              dimmed={choose.isPending || startTour.isPending}
              disabled={busy}
              onEnter={() => clean.mutate(youChoice)}
              onSpotlight={(active) => {
                setCleanSpotlight(active);
                if (active) setHoveredUserId(null);
              }}
            />
          )}
          {!compact && person === null && <StudioPillars />}
        </div>
        {showStudio && (
          <PersonaSpotlight
            choice={activeChoice}
            choices={list}
            cleanSpotlight={cleanSpotlight}
          />
        )}
      </div>
    ),
  };

  return (
    <div
      className="mn-choose-stage flex min-h-full w-full flex-1 flex-col"
      data-compact={compact ? "" : undefined}
    >
      <div
        className={
          compact
            ? "mn-choose-shell mx-auto flex w-full max-w-content-wide flex-col px-6 py-8"
            : "mn-choose-shell mx-auto flex w-full max-w-[68rem] flex-col px-6 py-10 sm:py-12"
        }
      >
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="mn-choose-brand-badge inline-flex size-9 shrink-0 items-center justify-center rounded-surface">
              <ManentMark className="size-6 text-fg" decorative />
            </span>
            {showStudio && (
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5 animate-in fade-in-0 duration-(--dur-fast) ease-out">
                <span className="text-heading tracking-tight text-fg">
                  {brandWords.name}
                </span>
                <span
                  aria-hidden="true"
                  className="hidden h-3.5 w-px self-center bg-line sm:inline-block"
                />
                <span className="hidden text-meta text-fg-muted sm:inline">
                  {brandWords.tagline}
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            {showStudio && <ThemeToggle />}
            {person && <Back next={next} />}
          </div>
        </div>

        <h1 tabIndex={-1} className="text-display text-fg outline-none">
          {text.chooseTitle}
        </h1>
        <p className="mt-1.5 max-w-[38rem] text-ui text-fg-muted">
          {chooseHintFor(onDesktop, chooseWords)}
        </p>

        {(choices.isError || unreachable) && (
          <p
            role="alert"
            className="mt-5 flex items-center gap-2.5 rounded-surface border border-line bg-raised px-3.5 py-2.5 text-ui text-attention"
          >
            <CloudExclamationPointIcon
              aria-hidden="true"
              className="size-icon-lg shrink-0"
            />
            {text.chooseUnreachable}
          </p>
        )}

        <div className="mt-6">
          <TimingProvider timing={timing}>
            <SurfaceState surface="choose" state={state} render={render} />
          </TimingProvider>
        </div>

        <div className="mt-8 flex flex-col gap-5 border-t border-line pt-6">
          {showStudio && <StudioFooter />}
          <AiPledge />
        </div>
        {person && <SwitchGuard into={guard} />}
      </div>
    </div>
  );
}
