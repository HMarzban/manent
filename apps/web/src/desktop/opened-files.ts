// What the shell's files_opened does. It loads apart from the first load, beside the file opener it imports: loaded
// without the opener, the import's words it says are bundled into the first load's entry.
import type {
  FileRefusal,
  OpenedFile,
  ShellMessage,
} from "@manent/sync-protocol";
import { IMPORT_WORDS } from "@manent/ui";
import type { MessageQueue, UiWordTables } from "@manent/ui";
import { readyFileOpener } from "../import/open-files.ts";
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

/** Pushes one brief message per file the shell refused, in its order, then hands the files it read to `readyFileOpener()`, as a drop does. */
export function answerFilesOpened(
  queue: MessageQueue,
  message: Extract<ShellMessage, { t: "files_opened" }>,
  words: UiWordTables["import"] = IMPORT_WORDS,
): void {
  for (const { name, reason } of message.refused)
    queue.push({
      id: "file_refused",
      text: refusalText(reason, name, words),
      actions: [],
      lifetime: "brief",
      ownWork: false,
    });
  if (message.files.length > 0)
    void readyFileOpener().then((opener) =>
      opener?.open(message.files.map(toImportFile)),
    );
}
