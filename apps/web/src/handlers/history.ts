// The handlers of the version history commands; what each does loads apart from the entry the first time one runs.
import type { CommandHandlers } from "@manent/commands";
import { liveEditor } from "../editor-host/live-editor.ts";
import { beforeRestoreRow, historyView } from "../history/history-view.ts";
import type { HandlerDeps } from "./index.ts";

type HistoryCommandId =
  | "history.markVersion"
  | "history.nameDraft"
  | "history.changesSince"
  | "history.hideChanges"
  | "history.showSinceOpened"
  | "history.dismissSinceOpened"
  | "history.backToWorking"
  | "history.nextChange"
  | "history.previousChange"
  | "history.restore"
  | "history.restoreScene"
  | "history.restoreBefore"
  | "history.seeWhatChanged"
  | "history.openRecoveredBeside"
  | "history.whoWrote";

export type HistoryCommands = Readonly<
  Record<HistoryCommandId, (stillCurrent: () => boolean) => void>
>;

// A restore can run without confirmation. The list may refresh during either
// import, but a different document, version or scene must never become its target.
function restoreGuard(deps: HandlerDeps, id: HistoryCommandId): () => boolean {
  if (
    id !== "history.restore" &&
    id !== "history.restoreScene" &&
    id !== "history.restoreBefore"
  )
    return () => true;
  const { docId } = deps.shellState();
  if (docId === null) return () => false;
  const sameDocument = () => deps.shellState().docId === docId;
  const selected = () => {
    if (id === "history.restoreBefore") {
      const { history, userId } = deps.services;
      return beforeRestoreRow(history.rows(docId).get().rows, userId)?.item.id;
    }
    const view = historyView.get();
    return view?.docId === docId ? view.selected?.item.id : undefined;
  };
  const versionId = selected();
  const caret =
    id === "history.restoreScene" ? liveEditor(docId)?.view.state : null;
  if (versionId === undefined || caret === undefined) return () => false;
  return () => {
    if (!sameDocument() || selected() !== versionId) return false;
    if (caret === null) return true;
    const now = liveEditor(docId)?.view.state;
    return (
      now?.doc === caret.doc && now.selection.head === caret.selection.head
    );
  };
}

export function historyHandlers(
  deps: HandlerDeps,
): Pick<CommandHandlers, HistoryCommandId> {
  let loaded: Promise<HistoryCommands> | null = null;
  const run = (id: HistoryCommandId) => (): void => {
    const stillCurrent = restoreGuard(deps, id);
    loaded ??= import("../history/history-commands.ts").then((module) =>
      module.createHistoryCommands(deps),
    );
    void loaded.then((commands) => {
      if (stillCurrent()) commands[id](stillCurrent);
    });
  };
  return {
    "history.markVersion": run("history.markVersion"),
    "history.nameDraft": run("history.nameDraft"),
    "history.changesSince": run("history.changesSince"),
    "history.hideChanges": run("history.hideChanges"),
    "history.showSinceOpened": run("history.showSinceOpened"),
    "history.dismissSinceOpened": run("history.dismissSinceOpened"),
    "history.backToWorking": run("history.backToWorking"),
    "history.nextChange": run("history.nextChange"),
    "history.previousChange": run("history.previousChange"),
    "history.restore": run("history.restore"),
    "history.restoreScene": run("history.restoreScene"),
    "history.restoreBefore": run("history.restoreBefore"),
    "history.seeWhatChanged": run("history.seeWhatChanged"),
    "history.openRecoveredBeside": run("history.openRecoveredBeside"),
    "history.whoWrote": run("history.whoWrote"),
  };
}
