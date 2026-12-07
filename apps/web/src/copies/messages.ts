// What a copy says in the message slot; light, as the Lock dialog and the handlers read it.
import { COPIES_WORDS } from "@manent/ui";
import type { Message, UiWordTables } from "@manent/ui";

/** `title` is the copy's, which the Library refused. */
export function copyRefusedMessage(
  title: string,
  words: UiWordTables["copies"] = COPIES_WORDS,
): Message {
  return {
    id: "copy_refused",
    text: words.notSaved(title),
    actions: [],
    lifetime: "brief",
    ownWork: false,
  };
}

/** `title` is the copy's; Open beside opens the last copy this tab made. */
export function copyLockedMessage(
  title: string,
  words: UiWordTables["copies"] = COPIES_WORDS,
): Message {
  return {
    id: "copy_locked",
    text: words.copyLocked(title),
    actions: [{ label: words.openBeside, commandId: "copy.openCopyBeside" }],
    lifetime: "reverse",
    ownWork: false,
  };
}
