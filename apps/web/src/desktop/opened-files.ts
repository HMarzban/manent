// The response to the desktop file picker loads separately so its words stay off the first load.
import type {
  FileRefusal,
  OpenedFile,
  ShellMessage,
} from "@manent/sync-protocol";
import { IMPORT_WORDS } from "@manent/ui";
import type { MessageQueue, UiWordTables } from "@manent/ui";
import type { captureFileOpen } from "../import/file-intake.ts";
import type { ImportFile } from "../import/open-files.ts";
import { IMPORTABLE_EXTENSIONS } from "../import/readers.ts";

function refusalText(
  reason: FileRefusal,
  name: string,
  words: UiWordTables["import"],
): string {
  return reason === "type"
    ? words.notImportable(name, IMPORTABLE_EXTENSIONS)
    : words.tooLarge(name);
}

const toImportFile = ({ name, bytes }: OpenedFile): ImportFile => ({
  name,
  bytes: Uint8Array.fromBase64(bytes),
});

/** Pushes one brief message per file the shell refused, in its order, then hands accepted files to the original recipient. */
export function answerFilesOpened(
  queue: MessageQueue,
  refused: Extract<ShellMessage, { t: "files_opened" }>["refused"],
  files: readonly OpenedFile[] | null,
  open: ReturnType<typeof captureFileOpen>,
  words: UiWordTables["import"] = IMPORT_WORDS,
): void {
  for (const { name, reason } of refused)
    queue.push({
      id: "file_refused",
      text: refusalText(reason, name, words),
      actions: [],
      lifetime: "brief",
      ownWork: false,
    });
  if (files === null)
    queue.push({
      id: "file_retry",
      text: words.retryFromLibrary,
      actions: [],
      lifetime: "brief",
      ownWork: false,
    });
  else if (open && files.length > 0) void open(files.map(toImportFile));
}
