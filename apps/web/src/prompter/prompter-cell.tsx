// Prompter column cell for each rundown row: its state, with Send or Approve when the prompter lacks its latest text.
import type { RundownRowJSON } from "@manent/schema";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useI18n,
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
import { useRundownPrompterWords } from "./approval-words.ts";
import { titleForRow } from "./prompter-model.ts";
import { usePrompterRuntime } from "./prompter-session.ts";
import { SendRowButton } from "./send-row-button.tsx";

/** A state's words, with `detail` in a tooltip and for screen readers when there is more to say. */
function StateText(props: {
  readonly text: string;
  readonly detail: string | null;
}): ReactNode {
  const { text, detail } = props;
  const detailId = useId();
  if (detail === null)
    return <span className="min-w-0 flex-1 truncate">{text}</span>;
  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <span
              aria-describedby={detailId}
              className="min-w-0 flex-1 truncate"
            />
          }
        >
          {text}
        </TooltipTrigger>
        <TooltipContent>{detail}</TooltipContent>
      </Tooltip>
      <span id={detailId} className="sr-only">
        {detail}
      </span>
    </>
  );
}

/** Who approved the text on the prompter, and when; null while approval is not required or nothing is approved. */
function useApprovalDetail(rundownId: string, rowId: string): string | null {
  const words = useWords("prompterApproval");
  const { formatters } = useI18n();
  const view = useRundownView(rundownId);
  const sent =
    view?.rundown?.rows.find((row) => row.id === rowId)?.prompter ?? null;
  if (view?.rundown?.approvalRequired !== true || sent === null) return null;
  const time = formatters.formatClockTime(sent.sentAt);
  const name = view.people.find(
    (person) => person.userId === sent.sentByUserId,
  )?.name;
  const approved =
    name === undefined ? words.approvedAt(time) : words.approvedBy(name, time);
  return sent.state === "on" ? approved : `${words.changedDetail} ${approved}`;
}

/**
 * Draws the Prompter column state of `rowId` in `rundownId`:
 * empty on header rows, `Offline — not sending` on every row while offline, `—` on rows with no script,
 * `On prompter` when synced to the prompter, and `Changed — not on prompter` with an outline Send button otherwise.
 * While the rundown requires approval the same states read `Approved`, `Changed since approval` and `Not approved`, with
 * Approve in place of Send.
 */
export function PrompterCell(props: {
  rundownId: string;
  rowId: string;
}): ReactNode {
  const { rundownId, rowId } = props;
  const prompterWords = useRundownPrompterWords(rundownId);
  const approvalWords = useWords("prompterApproval");
  const detail = useApprovalDetail(rundownId, rowId);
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
        <StateText text={prompterWords.onPrompter} detail={detail} />
      </span>
    );
  }

  const title = titleForRow(view, rowId, rundownWords);
  const waiting = runtime.waitingByDocId.get(row.docId) ?? 0;
  const sending = runtime.inFlightRows.has(rowId);
  const neverApproved =
    view?.rundown?.approvalRequired === true && row.prompter === null;

  return (
    <span className="flex w-full min-w-0 items-center justify-between gap-2">
      <span className="flex min-w-0 flex-1 items-center gap-1 font-medium text-attention">
        <TriangleExclamationPointIcon
          aria-hidden="true"
          className="size-icon shrink-0"
        />
        <StateText
          text={
            neverApproved ? approvalWords.notApproved : prompterWords.changed
          }
          detail={detail}
        />
      </span>
      {runtime.canSend ? (
        <SendRowButton
          title={title}
          waiting={waiting}
          sending={sending}
          words={prompterWords}
          onSend={() => prompterActions.sendRow(rundownId, rowId)}
        />
      ) : null}
    </span>
  );
}

/** Read-only prompter status readout for `Can view` / `Can comment` (omits the `Send` button). */
export function ReadOnlyPrompterStatus(props: {
  readonly rundownId: string;
  readonly row: RundownRowJSON;
  readonly online: boolean;
}): ReactNode {
  const { rundownId, row, online } = props;
  const prompterWords = useRundownPrompterWords(rundownId);
  const approvalWords = useWords("prompterApproval");
  const detail = useApprovalDetail(rundownId, row.id);
  const neverApproved =
    useRundownView(rundownId)?.rundown?.approvalRequired === true &&
    row.prompter === null;
  if (row.kind === "header") return null;
  if (!online)
    return (
      <span className="inline-flex min-w-0 items-center gap-1 text-fg-muted">
        <CloudOffIcon aria-hidden="true" className="size-icon shrink-0" />
        <span className="truncate">{prompterWords.offline}</span>
      </span>
    );
  if (row.kind !== "script" || row.docId === null)
    return <span className="text-fg-muted">{prompterWords.noScript}</span>;
  if (row.prompter?.state === "on")
    return (
      <span className="inline-flex min-w-0 items-center gap-1 text-fg-muted">
        <CheckIcon aria-hidden="true" className="size-icon shrink-0" />
        <StateText text={prompterWords.onPrompter} detail={detail} />
      </span>
    );
  return (
    <span className="inline-flex min-w-0 items-center gap-1 font-medium text-attention">
      <TriangleExclamationPointIcon
        aria-hidden="true"
        className="size-icon shrink-0"
      />
      <StateText
        text={neverApproved ? approvalWords.notApproved : prompterWords.changed}
        detail={detail}
      />
    </span>
  );
}
