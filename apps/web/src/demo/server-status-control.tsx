// Pre-shell controls, guarded Server status control, collapsed restore tab, active writers pill and hide button.
import {
  Avatar,
  Button,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  chooseStageHintFor,
  useWords,
} from "@manent/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  PowerIcon,
  UsersIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import { initialsOf } from "../initials.ts";
import {
  useEnvironment,
  useOptionalEnvironment,
} from "../services/context.tsx";
import type { TabPerson } from "../session.ts";
import { useAnnouncer } from "../shell/announcer-region.tsx";
import { serverStatusText, useWebText } from "../text.ts";
import { BarButton } from "./bar-button.tsx";
import { useBarSurfaceSync } from "./demo-stage-hooks.ts";
import { POLL_MS, SERVER_STATUS_QUERY, useServerState } from "./use-demo.ts";
import type { DemoControl } from "./use-demo.ts";

const COLLAPSED_KEY = "manent.demo.collapsed";

export function useCollapsedDemoBar(): [boolean, (next: boolean) => void] {
  const { tabStorage } = useEnvironment();
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return tabStorage?.getItem(COLLAPSED_KEY) === "1";
    } catch {
      return false;
    }
  });
  const persist = useCallback(
    (next: boolean) => {
      setCollapsed(next);
      try {
        if (next) tabStorage?.setItem(COLLAPSED_KEY, "1");
        else tabStorage?.removeItem(COLLAPSED_KEY);
      } catch {
        // storage refusing writes keeps collapsed state in memory only
      }
    },
    [tabStorage],
  );
  return [collapsed, persist];
}

export function CollapsedDemoTab(props: {
  readonly keystrokeP50: number | null;
  readonly onExpand: () => void;
}): ReactNode {
  const { keystrokeP50, onExpand } = props;
  const demoWords = useWords("demo");
  const speedLabel =
    keystrokeP50 === null ? null : demoWords.msShort(keystrokeP50);
  return (
    <button
      type="button"
      aria-label={demoWords.showDemoBar}
      onClick={onExpand}
      className="mn-demo-collapsed-tab focus-visible:outline-2 focus-visible:outline-focus"
    >
      <span aria-hidden="true" className="mn-demo-dot" data-tone="ok" />
      <span>{demoWords.demo}</span>
      {speedLabel !== null ? (
        <span className="text-fg-muted tabular-nums">{speedLabel}</span>
      ) : null}
      <ChevronDownIcon aria-hidden="true" className="size-3" />
    </button>
  );
}

export function ActiveWritersPill(props: {
  readonly count: number;
  readonly pending: boolean;
  readonly onStop: () => void;
}): ReactNode {
  const { count, pending, onStop } = props;
  const demoWords = useWords("demo");
  return (
    <div
      className="mn-demo-pill shrink-0 pe-1 font-medium tabular-nums"
      data-tone="active"
    >
      <UsersIcon aria-hidden="true" className="size-3.5 text-fg-accent" />
      <span className="hidden md:inline">{demoWords.writersTyping(count)}</span>
      <span className="md:hidden">{count}</span>
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        className="h-6 rounded-full px-2 text-micro"
        onClick={onStop}
      >
        {demoWords.stop}
      </Button>
    </div>
  );
}

export function HideDemoBarButton(props: {
  readonly onHide: () => void;
}): ReactNode {
  const demoWords = useWords("demo");
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={demoWords.hideDemoBar}
            onClick={props.onHide}
            className="hidden h-7 w-7 rounded-full text-fg-muted hover:text-fg sm:inline-flex"
          />
        }
      >
        <ChevronUpIcon aria-hidden="true" className="size-3.5" />
      </TooltipTrigger>
      <TooltipContent className="data-closed:hidden">
        {demoWords.hideDemoBar}
      </TooltipContent>
    </Tooltip>
  );
}

export function PreShellControls(props: {
  person: TabPerson | null;
  onPersonClick: () => void;
  control: DemoControl | null;
  resetting: boolean;
  barRef?: RefObject<HTMLElement | null>;
}): ReactNode {
  const { person, onPersonClick, control, resetting, barRef } = props;
  const demoWords = useWords("demo");
  const onDesktop = useOptionalEnvironment()?.where.shell === "desktop";
  return (
    <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-2">
      {person !== null ? (
        <Button
          variant="ghost"
          size="sm"
          data-tour="demo:person"
          aria-label={demoWords.person(person.name)}
          onClick={onPersonClick}
          className="h-7 rounded-full px-1.5 sm:px-2"
        >
          <Avatar
            name={person.name}
            initials={initialsOf(person.name)}
            colour={null}
            size="sm"
            decorative
          />
          <span className="hidden sm:inline">{person.name}</span>
        </Button>
      ) : (
        <span className="hidden truncate text-meta text-fg-muted md:inline">
          {chooseStageHintFor(onDesktop, demoWords)}
        </span>
      )}
      {control !== null ? (
        <PreShellServerSlot
          control={control}
          resetting={resetting}
          barRef={barRef}
        />
      ) : null}
    </div>
  );
}

function PreShellServerSlot(props: {
  control: DemoControl;
  resetting: boolean;
  barRef?: RefObject<HTMLElement | null>;
}): ReactNode {
  const { control, resetting, barRef } = props;
  const server = useServerState(control);
  const state = resetting ? "resetting" : server;
  const edge =
    state === "stopped" || state === "failed"
      ? "danger"
      : state === "resetting"
        ? "attention"
        : null;
  useBarSurfaceSync(barRef, edge, false);

  return (
    <div className="ms-auto flex shrink-0 items-center gap-2">
      <ServerStatusControl {...control} resetting={resetting} inline />
    </div>
  );
}

export function ServerStatusControl(
  props: DemoControl & {
    resetting: boolean;
    inline: boolean;
    onAction?: () => void;
  },
): ReactNode {
  const { client, resetting, inline, onAction } = props;
  const queryClient = useQueryClient();
  const environment = useOptionalEnvironment();
  const schedule = environment?.schedule;
  const queryKey = [SERVER_STATUS_QUERY, props.id];
  const answered = useServerState(props);
  const state = resetting ? "resetting" : answered;
  const announcer = useAnnouncer();
  const demoWords = useWords("demo");
  const text = useWebText();

  const action = useMutation({
    mutationKey: queryKey,
    mutationFn: async (kind: "stop" | "start") => {
      let cancel: (() => void) | undefined;
      try {
        const connection = environment?.personServices.get()?.connection;
        if (kind === "stop" && connection && schedule) {
          // A local link goes offline before the browser completes the close.
          // If the socket is unresponsive, still let the user stop the server.
          const closed = connection.then(
            (link) => link.closing?.(),
            () => {},
          );
          await Promise.race([
            closed,
            new Promise<void>((resolve) => {
              cancel = schedule(resolve, 1000);
            }),
          ]);
          cancel?.();
        }
        const change = kind === "stop" ? client.stop() : client.start();
        if (kind === "start" || !schedule)
          return await change.finally(() => {
            void queryClient.invalidateQueries({ queryKey });
          });
        const refreshed = change.finally(() =>
          queryClient.invalidateQueries({ queryKey }),
        );
        // A lost stop or status response cannot hold retries indefinitely.
        const deadline = new Promise<never>((_, reject) => {
          cancel = schedule(() => {
            void queryClient.invalidateQueries({ queryKey });
            reject(new Error("No supervisor reply"));
          }, 2 * POLL_MS);
        });
        await Promise.race([refreshed, deadline]);
      } catch (err) {
        announcer.announce(demoWords.serverRefused);
        throw err;
      } finally {
        cancel?.();
      }
    },
  });

  const known = useRef(state);
  useEffect(() => {
    const before = known.current;
    known.current = state;
    if (before !== null && state !== null && state !== before)
      announcer.announce(serverStatusText(state, { demo: demoWords }));
  }, [announcer, demoWords, state]);

  const kind =
    state === "running"
      ? "stop"
      : state === "stopped" || state === "failed"
        ? "start"
        : null;

  if (inline) {
    return (
      <div
        data-tour="demo:server"
        className="flex min-w-0 items-center gap-1.5"
      >
        <span
          data-slot="bar-status"
          className={
            kind === "start" ? "sr-only" : "truncate text-meta text-fg-muted"
          }
        >
          {state && serverStatusText(state, { demo: demoWords })}
        </span>
        {kind === "start" ? (
          <div className="mn-demo-pill pe-1 font-medium" data-tone="danger">
            <span
              aria-hidden="true"
              className="mn-demo-dot"
              data-tone="danger"
            />
            <span className="hidden sm:inline">{demoWords.serverPaused}</span>
            <Button
              variant="destructive"
              size="sm"
              disabled={action.isPending}
              className="h-6 rounded-full px-2 text-micro font-semibold"
              onClick={() => action.mutate("start")}
            >
              {text.startServer}
            </Button>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div data-tour="demo:server" className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5 text-meta font-medium text-fg">
        <span
          aria-hidden="true"
          className="mn-demo-dot"
          data-tone={
            state === "running"
              ? "ok"
              : state === "stopped" || state === "failed"
                ? "danger"
                : "attention"
          }
        />
        <span>
          {state === "running"
            ? demoWords.serverLive
            : state === "stopped" || state === "failed"
              ? demoWords.serverPaused
              : state
                ? serverStatusText(state, { demo: demoWords })
                : demoWords.serverLive}
        </span>
      </div>
      {kind !== null ? (
        <BarButton
          label={kind === "stop" ? text.stopServer : text.startServer}
          icon={PowerIcon}
          hint={kind === "stop" ? demoWords.stopServerHint : undefined}
          disabled={action.isPending}
          onClick={() => {
            action.mutate(kind);
            onAction?.();
          }}
        />
      ) : null}
    </div>
  );
}
