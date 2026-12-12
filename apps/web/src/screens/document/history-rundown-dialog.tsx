// Shared History baseline menu, draft-naming hook, and safe ConsequenceDialog for rundown full/row restore.
import type { SinceResponse } from "@manent/sync-protocol";
import {
  Button,
  CommandButton,
  ConsequenceDialog,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  createValue,
  historyMessage,
  useI18n,
  useSubscribable,
  useWords,
} from "@manent/ui";
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  TriangleExclamationPointIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import {
  baselineOfRow,
  defaultBaseline,
  sinceOpenedBaseline,
} from "../../history/baseline.ts";
import type { HistoryRow } from "../../history/history-rows.ts";
import { readLastOpened } from "../../history/last-opened.ts";
import { useRundownView } from "../../rundown/rundown-session.ts";
import { useEnvironment, useServices } from "../../services/context.tsx";
import { historyActions, useHistory } from "../../state/history.store.ts";
import type { HistoryState } from "../../state/history.store.ts";
import { rundownRestoreDialogCopy } from "./history-rundown-format.ts";
import type { RundownRestoreTarget } from "./history-rundown-format.ts";

export type { RundownRestoreTarget };

const CHEVRON = (
  <ChevronDownIcon
    aria-hidden="true"
    className="size-icon shrink-0 text-fg-muted"
  />
);

export interface PendingDraftName {
  name: string;
  fromVersionId: string | null;
  failed: boolean;
}

export interface DraftNaming {
  pending: PendingDraftName | null;
  target: string | null;
  nameVersion(versionId: string): void;
  name(draft: string, fromVersionId: string | null): void;
  working: RefObject<HTMLElement | null>;
}

export function useDraftNaming(docId: string): DraftNaming {
  const { history } = useServices();
  const naming = useHistory("naming");
  const [pending, setPending] = useState<PendingDraftName | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  const working = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!naming) setTarget(null);
  }, [naming]);
  return {
    pending,
    target,
    working,
    nameVersion(versionId) {
      setTarget(versionId);
      historyActions.setNaming(true);
    },
    name(draft, fromVersionId) {
      historyActions.setNaming(false);
      setPending({ name: draft, fromVersionId, failed: false });
      working.current?.focus();
      void history
        .name(docId, draft, fromVersionId)
        .catch(() => ({ ok: false }))
        .then((named) => {
          setPending(
            named.ok ? null : { name: draft, fromVersionId, failed: true },
          );
        });
    },
  };
}

/** The baseline Changes since offers until one is chosen: since you last opened when others edited, else newest draft. */
export function useOfferedBaseline(
  docId: string,
  rows: readonly HistoryRow[],
): HistoryState["baseline"] {
  const { history, userId } = useServices();
  const { formatters } = useI18n();
  const baseline = useHistory("baseline");
  const [since, setSince] = useState<SinceResponse | null>(null);
  useEffect(() => {
    let shown = true;
    setSince(null);
    void history.sinceOpened(docId).then((answer) => {
      if (shown) setSince(answer);
    });
    return () => {
      shown = false;
    };
  }, [history, docId]);
  return (
    baseline ??
    defaultBaseline(rows, since, readLastOpened(userId, docId), formatters)
  );
}

const chooseBaseline = (baseline: HistoryState["baseline"]) => (): void =>
  historyActions.setBaseline(baseline);

/** `Changes since ▾` menu shared by script and rundown History tabs. */
export function BaselineMenu(props: {
  readonly docId: string;
  readonly rows: readonly HistoryRow[];
  readonly offered: HistoryState["baseline"];
  readonly hideCopyLink?: boolean;
}): ReactNode {
  const { userId } = useServices();
  const { formatters } = useI18n();
  const historyWords = useWords("history");
  const lastOpened = readLastOpened(userId, props.docId);
  const sinceOpened =
    lastOpened === null ? null : sinceOpenedBaseline(lastOpened);
  return (
    <div className="flex items-center gap-2 text-ui">
      <span className="shrink-0">{historyWords.changesSince}</span>
      <DropdownMenu>
        <DropdownMenuTrigger
          data-changes-since=""
          data-tour="history.changesSince"
          render={
            <Button
              variant="outline"
              size="sm"
              className="min-w-0 flex-1 justify-between"
            />
          }
        >
          {props.offered === null ? (
            <span className="truncate text-fg-muted">
              {historyWords.chooseBaseline}
            </span>
          ) : (
            <span className="truncate" title={props.offered.title}>
              {props.offered.title}
            </span>
          )}
          {CHEVRON}
        </DropdownMenuTrigger>
        <DropdownMenuContent className="max-h-80 overflow-auto">
          {sinceOpened === null ? null : (
            <>
              <DropdownMenuItem onClick={chooseBaseline(sinceOpened)}>
                {sinceOpened.title}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          {props.rows.map((row) => (
            <DropdownMenuItem
              key={row.item.id}
              onClick={chooseBaseline(baselineOfRow(row, formatters))}
            >
              {row.title}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {!props.hideCopyLink && props.offered?.versionId != null ? (
        <CommandButton id="history.copyLink" variant="outline" size="sm" />
      ) : null}
    </div>
  );
}

const restoreTarget = createValue<RundownRestoreTarget | null>(null);

/** Opens the rundown restore `ConsequenceDialog` for a full rundown or single row. */
export function openRundownRestore(target: RundownRestoreTarget | null): void {
  restoreTarget.set(target);
}

/** Safe `ConsequenceDialog` for rundown full and row restores, including the air-window notice when live. */
export function RundownRestoreDialog(props: {
  readonly docId: string;
}): ReactNode {
  const target = useSubscribable(restoreTarget);
  const { history, messages } = useServices();
  const { dom, now } = useEnvironment();
  const historyWords = useWords("history");
  const rundownHistoryWords = useWords("rundownHistory");
  const writingWords = useWords("writing");
  const offline =
    useSubscribable(history.rows(props.docId)).state.kind === "offline";
  const view = useRundownView(props.docId);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isOpen = target !== null && target.docId === props.docId;
  const wasOpen = useRef(false);
  const opener = useRef<HTMLElement | null>(null);

  if (isOpen && !wasOpen.current && typeof document !== "undefined") {
    const active = document.activeElement;
    if (
      active instanceof HTMLElement &&
      active !== document.body &&
      active.closest("[role='dialog'], [role='alertdialog']") === null
    )
      opener.current = active;
  }

  useEffect(() => {
    setRefusal(null);
    setBusy(false);
  }, [target]);

  useEffect(() => {
    if (isOpen) {
      wasOpen.current = true;
      return;
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    const prev = opener.current;
    opener.current = null;
    if (prev?.isConnected && prev.closest("[inert]") === null) {
      prev.focus({ preventScroll: true });
      if (document.activeElement === prev) return;
    }
    dom.restoreFocus();
  }, [isOpen, dom]);

  if (!isOpen) return null;
  const copy = rundownRestoreDialogCopy(target, rundownHistoryWords);
  const airWindow = view?.clock?.airWindow ?? null;
  const currentMs = now();
  const inAirWindow =
    airWindow !== null &&
    currentMs >= airWindow.startsAt &&
    currentMs <= airWindow.endsAt;

  const runRestore = (): void => {
    if (busy || offline) return;
    setBusy(true);
    setRefusal(null);
    void history
      .restore(target.docId, target.versionId, copy.scope)
      .then((result) => {
        setBusy(false);
        if (result.ok) {
          restoreTarget.set(null);
          messages.push(
            historyMessage(
              { kind: "restored_you", ref: target.ref },
              "history.restored_you",
              historyWords,
            ),
          );
          return;
        }
        if (result.reason === "unconfirmed") {
          restoreTarget.set(null);
          messages.push({
            id: "history.restoreStopped",
            text: historyWords.restoreUnconfirmed,
            actions: [],
            lifetime: "until_dismissed",
            ownWork: true,
          });
          return;
        }
        setRefusal(
          result.reason === "offline"
            ? historyWords.rundownOffline
            : result.reason === "unavailable"
              ? historyWords.restoreUnavailable
              : historyWords.refused(target.ref),
        );
      })
      .catch(() => {
        setBusy(false);
        setRefusal(historyWords.restoreUnconfirmed);
      });
  };

  return (
    <ConsequenceDialog
      open
      title={copy.title}
      body={copy.body}
      action={copy.action}
      disabledReason={offline ? writingWords.needsConnection : undefined}
      busyLabel={busy ? copy.action : null}
      refusal={refusal}
      destructive={false}
      onAction={runRestore}
      onCancel={() => restoreTarget.set(null)}
    >
      {inAirWindow ? (
        <p className="flex items-start gap-2 text-ui">
          <TriangleExclamationPointIcon
            aria-hidden="true"
            className="mt-0.5 size-icon shrink-0 text-attention"
          />
          <span>{rundownHistoryWords.inAirWindow}</span>
        </p>
      ) : null}
    </ConsequenceDialog>
  );
}

/** Previous/Next change stepper shared by script History changes. */
export function HistoryChangeStepper(props: { count: number }): ReactNode {
  const { commands } = useServices();
  const historyWords = useWords("history");
  const { formatters } = useI18n();
  const step = useHistory("step") ?? 0;
  const renderStep = (
    id: "history.previousChange" | "history.nextChange",
    label: string,
    Icon: typeof ChevronLeftIcon,
  ): ReactNode => (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            data-tour={id}
            className="size-5 cursor-pointer text-fg-muted hover:text-fg"
            onClick={() => commands.run(id, "control")}
          />
        }
      >
        <Icon aria-hidden="true" className="mn-dir-icon size-3.5" />
        <span className="sr-only">{label}</span>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
  return (
    <div className="inline-flex h-control-sm items-center rounded-control border border-line bg-raised p-0.5 text-meta">
      {renderStep(
        "history.previousChange",
        historyWords.previousChange,
        ChevronLeftIcon,
      )}
      <span
        aria-label={historyWords.stepName(step, props.count)}
        dir="ltr"
        className="px-1.5 tnum text-fg-muted"
      >
        {formatters.formatPosition(step, props.count)}
      </span>
      {renderStep(
        "history.nextChange",
        historyWords.nextChange,
        ChevronRightIcon,
      )}
    </div>
  );
}
