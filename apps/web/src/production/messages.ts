// What production says in the message slot.
import { PRODUCTION_WORDS, SHARING_WORDS } from "@manent/ui";
import type { Message, UiWordTables } from "@manent/ui";

export function omittedMessage(
  scene: string,
  words: UiWordTables["production"] = PRODUCTION_WORDS,
  undoLabel: string = SHARING_WORDS.undo,
): Message {
  return {
    id: "production.omitted",
    text: words.omittedMessage(scene),
    actions: [{ label: undoLabel, commandId: "edit.undo" }],
    lifetime: "reverse",
    ownWork: false,
  };
}

export function broughtBackMessage(
  scene: string,
  words: UiWordTables["production"] = PRODUCTION_WORDS,
  undoLabel: string = SHARING_WORDS.undo,
): Message {
  return {
    id: "production.brought_back",
    text: words.broughtBack(scene),
    actions: [{ label: undoLabel, commandId: "edit.undo" }],
    lifetime: "reverse",
    ownWork: false,
  };
}

/** Told once, until the person dismisses it. */
export function issuedOfflineMessage(
  issue: {
    byName: string;
    name: string;
    active: string;
  },
  words: UiWordTables["production"] = PRODUCTION_WORDS,
): Message {
  return {
    id: "production.issued_offline",
    text: words.issuedOffline(issue.byName, issue.name, issue.active),
    actions: [],
    lifetime: "until_dismissed",
    ownWork: true,
  };
}

export function lockedMessage(
  next: string,
  words: UiWordTables["production"] = PRODUCTION_WORDS,
): Message {
  return {
    id: "production.locked",
    text: words.locked(next),
    actions: [{ label: "Unlock…", commandId: "production.unlock" }],
    lifetime: "reverse",
    ownWork: false,
  };
}
