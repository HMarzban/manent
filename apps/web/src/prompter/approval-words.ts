// The prompter's words for one rundown: sending, or approving while its stories need approval.
import type { RundownJSON, RundownRowJSON } from "@manent/schema";
import { useWords } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import { useMemo } from "react";
import { useRundownView } from "../rundown/rundown-view-store.ts";

type PrompterWords = UiWordTables["prompter"];

export type ApprovalStateWords = Pick<
  UiWordTables["prompterApproval"],
  "approved" | "notApproved" | "changed"
>;

/** `prompter`, with the words for a send and its states replaced by those for an approval while `rundown` requires it. */
export function prompterWordsFor(
  rundown: RundownJSON | null,
  prompter: PrompterWords,
  approval: UiWordTables["prompterApproval"],
): PrompterWords {
  if (rundown?.approvalRequired !== true) return prompter;
  return {
    ...prompter,
    send: approval.approve,
    sendRowLabel: approval.approveRowLabel,
    sendToPrompter: approval.approveAndSend,
    onPrompter: approval.approved,
    changed: approval.changed,
    sent: approval.approvedAndSent,
    waitingChanges: approval.approveNeedsSync,
    refusedOffline: approval.approveNeedsConnection,
    refusedNoPrevious: approval.noneApprovedBefore,
  };
}

/** A row's prompter state as printed; `approval` is null while the rundown does not require it. */
export function printedPrompterState(
  row: RundownRowJSON,
  prompter: Pick<PrompterWords, "noScript" | "onPrompter" | "changed">,
  approval: ApprovalStateWords | null,
): string {
  if (row.kind !== "script" || row.docId === null) return prompter.noScript;
  if (row.prompter === null) return approval?.notApproved ?? prompter.noScript;
  return row.prompter.state === "on"
    ? (approval?.approved ?? prompter.onPrompter)
    : (approval?.changed ?? prompter.changed);
}

/** The prompter's words for the rundown open as `rundownId`. */
export function useRundownPrompterWords(rundownId: string): PrompterWords {
  const prompter = useWords("prompter");
  const approval = useWords("prompterApproval");
  const rundown = useRundownView(rundownId)?.rundown ?? null;
  return useMemo(
    () => prompterWordsFor(rundown, prompter, approval),
    [rundown, prompter, approval],
  );
}
