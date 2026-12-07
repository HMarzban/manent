// Prompter column cell for each rundown row: On prompter, Changed — not on prompter (with Send), —, or Offline.
import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useWords,
} from "@manent/ui";
import {
  CheckIcon,
  CloudOffIcon,
  TriangleExclamationPointIcon,
} from "lucide-react";
import { useId } from "react";
import type { ReactNode } from "react";
import { useRundownView } from "../rundown/rundown-view-store.ts";
import { prompterActions } from "../state/prompter.store.ts";
import { titleForRow } from "./prompter-model.ts";
import { usePrompterRuntime } from "./prompter-session.ts";

function SendRowButton(props: {
  readonly title: string;
  readonly waiting: number;
  readonly sending: boolean;
  onSend(): void;
}): ReactNode {
  const { title, waiting, sending, onSend } = props;
  const prompterWords = useWords("prompter");
  const reasonId = useId();
  const label = prompterWords.sendRowLabel(title);
  if (waiting > 0) {
    const waitingText = prompterWords.waitingChanges(waiting);
    return (
      <>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-tour="prompter.send"
                aria-disabled="true"
                aria-describedby={reasonId}
                aria-label={label}
                className="shrink-0 cursor-not-allowed opacity-50"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                }}
              />
            }
          >
            {prompterWords.send}
          </TooltipTrigger>
          <TooltipContent>{waitingText}</TooltipContent>
        </Tooltip>
        <span id={reasonId} className="sr-only">
          {waitingText}
        </span>
      </>
    );
  }
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      data-tour="prompter.send"
      disabled={sending}
      aria-label={label}
      className={
        sending ? "shrink-0 cursor-not-allowed" : "shrink-0 cursor-pointer"
      }
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        onSend();
      }}
    >
      {prompterWords.send}
    </Button>
  );
}

/**
 * Draws the Prompter column state of `rowId` in `rundownId`:
 * empty on header rows, `Offline — not sending` on every row while offline, `—` on rows with no script,
 * `On prompter` when synced to the prompter, and `Changed — not on prompter` with an outline Send button otherwise.
 */
export function PrompterCell(props: {
  rundownId: string;
  rowId: string;
}): ReactNode {
  const { rundownId, rowId } = props;
  const prompterWords = useWords("prompter");
  const rundownWords = useWords("rundown");
  const view = useRundownView(rundownId);
  const runtime = usePrompterRuntime(rundownId);
  const row = view?.rundown?.rows.find((candidate) => candidate.id === rowId);
  if (row === undefined || row.kind === "header") return null;

  if (!runtime.online) {
    return (
      <span className="flex w-full min-w-0 items-center gap-1 text-fg-muted">
        <CloudOffIcon aria-hidden="true" className="size-icon shrink-0" />
        <span className="min-w-0 flex-1 truncate">{prompterWords.offline}</span>
      </span>
    );
  }

  if (row.kind !== "script" || row.docId === null) {
    return <span className="text-fg-muted">{prompterWords.noScript}</span>;
  }

  if (row.prompter?.state === "on") {
    return (
      <span className="flex w-full min-w-0 items-center gap-1 text-fg-muted">
        <CheckIcon aria-hidden="true" className="size-icon shrink-0" />
        <span className="min-w-0 flex-1 truncate">
          {prompterWords.onPrompter}
        </span>
      </span>
    );
  }

  const title = titleForRow(view, rowId, rundownWords);
  const waiting = runtime.waitingByDocId.get(row.docId) ?? 0;
  const sending = runtime.inFlightRows.has(rowId);

  return (
    <span className="flex w-full min-w-0 items-center justify-between gap-2">
      <span className="flex min-w-0 flex-1 items-center gap-1 font-medium text-attention">
        <TriangleExclamationPointIcon
          aria-hidden="true"
          className="size-icon shrink-0"
        />
        <span className="min-w-0 flex-1 truncate">{prompterWords.changed}</span>
      </span>
      {runtime.canSend ? (
        <SendRowButton
          title={title}
          waiting={waiting}
          sending={sending}
          onSend={() => prompterActions.sendRow(rundownId, rowId)}
        />
      ) : null}
    </span>
  );
}
