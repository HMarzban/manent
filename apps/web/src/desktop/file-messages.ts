// The files the shell was asked to open: each it read goes to the person's file opener, each it refused is said in a brief message.
import type { MessageQueue, Subscribable, UiWordTables } from "@manent/ui";
import { captureFileOpen } from "../import/file-intake.ts";
import type { PersonServices } from "../services/ports.ts";
import type { DesktopHost } from "./host.ts";

/** Answers each `files_opened` once its answer has loaded, apart from the first load; the returned function stops. */
export function watchRefusedFiles(options: {
  host: DesktopHost;
  queue: MessageQueue;
  shown?: Subscribable<PersonServices | null>;
  readImportWords?: () => UiWordTables["import"];
}): () => void {
  const { host, queue, readImportWords, shown } = options;
  return host.onMessage((message) => {
    if (message.t !== "files_opened") return;
    const owner = shown?.get();
    const open =
      message.files.length && owner !== null ? captureFileOpen(owner) : null;
    // With no person at receipt, keep only the fact that the picker needs another try.
    const { refused } = message;
    const files =
      owner === null && message.files.length > 0 ? null : message.files;
    if (files !== null && !open && !refused.length) return;
    void import("./opened-files.ts").then(({ answerFilesOpened }) => {
      // An unclaimed refusal may wait for the chooser. A named person's filename stays theirs.
      if (owner && owner !== shown?.get()) return;
      answerFilesOpened(
        owner?.messages ?? queue,
        refused,
        files,
        open,
        readImportWords?.(),
      );
    });
  });
}
