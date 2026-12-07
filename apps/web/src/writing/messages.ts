// What the Writing switch says in the message slot.
import { WRITING_WORDS } from "@manent/ui";
import type { Message, UiWordTables } from "@manent/ui";

const restoreAction = (words: UiWordTables["writing"]) =>
  Object.freeze({
    label: words.restoreBeforeHandIn,
    commandId: "writing.restoreBeforeHandIn",
  });
const reviewAction = (words: UiWordTables["writing"]) =>
  Object.freeze({
    label: words.review,
    commandId: "history.review",
  });

/** Said until dismissed: a lock moved the person off As suggestions without their asking. */
export const LOCKED_BACK: Message = Object.freeze({
  id: "writing.locked_back",
  text: WRITING_WORDS.lockedBack,
  actions: [],
  lifetime: "until_dismissed",
  ownWork: true,
});

export function leftPrivatelyMessage(
  scenes: number,
  words: UiWordTables["writing"] = WRITING_WORDS,
): Message {
  return {
    id: "writing.left_privately",
    text: words.leftPrivately(scenes),
    actions: [],
    lifetime: "brief",
    ownWork: false,
  };
}

/** To the writer, offering the hand-in's reverse, and To review when it listed passages there. */
export function handedInMessage(
  scenes: number,
  overlaps: number,
  words: UiWordTables["writing"] = WRITING_WORDS,
): Message {
  const restore = restoreAction(words);
  return {
    id: "writing.handed_in",
    text: words.handedIn(scenes, overlaps),
    actions: overlaps === 0 ? [restore] : [reviewAction(words), restore],
    lifetime: "reverse",
    ownWork: false,
  };
}

/** To everyone else in the script. */
export function handedInByMessage(
  name: string,
  scenes: number,
  words: UiWordTables["writing"] = WRITING_WORDS,
): Message {
  return {
    id: "writing.handed_in_by",
    text: words.handedInBy(name, scenes),
    actions: [
      {
        label: words.seeWhatChanged,
        commandId: "writing.seeHandedIn",
      },
    ],
    lifetime: "brief",
    ownWork: false,
  };
}
