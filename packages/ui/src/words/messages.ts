// What the message slot says at each moment that tests trust, with the actions it offers.

import type { Message } from "../components/message-slot/message.ts";
import type { UiLocaleCatalog, UiWordTables } from "../i18n-react/catalog.ts";
import { DIALOG_WORDS } from "./dialog.ts";
import { EDITOR_WORDS } from "./editor.ts";
import { formatCount, joinNames } from "./format.ts";
import { RECEIPT_WORDS, receiptText } from "./receipt.ts";

/** Something that happened which the message slot reports. `before` is the day this device last synced the script, null when no day is known. */
export type TrustEvent =
  | { kind: "reconnected"; synced: number; overlaps: number; unplaced: number }
  | {
      kind: "offline_data_cleared";
      restored: number;
      lostTitles: readonly string[];
    }
  | { kind: "rebuilt"; reapplied: number }
  | { kind: "old_offline_work"; before: string | null }
  | { kind: "access_removed"; title: string; notSent: number }
  | {
      kind: "deleted_while_offline";
      title: string;
      byName: string;
      on: string;
      notSent: number;
    }
  | { kind: "changes_refused"; reapplied: number }
  | { kind: "crash_recovered"; count: number }
  | {
      kind: "setting_changed";
      byName: string | null;
      noun: string;
      valueLabel: string;
      pagesBefore: number | null;
      pagesAfter: number | null;
    }
  | { kind: "setting_refused"; noun: string }
  | { kind: "command_unavailable"; label: string; reason: string }
  | { kind: "preferences_reset"; count: number }
  | { kind: "past_comfort_limit"; title: string }
  | {
      kind: "review_settled";
      choice: "theirs" | "other" | "mine" | "merged" | "recovered";
      names: string | null;
      scene: string | null;
    };

type Words = Omit<Message, "id">;
type ReviewSettled = Extract<TrustEvent, { kind: "review_settled" }>;

const USED_OTHER = "Used the other wording";
// what a review action did, before the scene it did it in; "theirs" without a name is the other wording
const REVIEW_SETTLED: Readonly<
  Record<ReviewSettled["choice"], (names: string | null) => string>
> = Object.freeze({
  theirs: (names) => (names === null ? USED_OTHER : `Used ${names}'s wording`),
  other: () => USED_OTHER,
  mine: () => "Used your wording",
  merged: () => "Kept the merged wording",
  recovered: () => "Put the recovered text back",
});

export const MESSAGES_WORDS = Object.freeze({
  receipt: RECEIPT_WORDS,
  actions: Object.freeze({
    review: "Review",
    seeWhatChanged: "See what changed",
    openBeside: "Open beside",
    openThem: "Open them",
    exportCopy: "Export",
    scriptSettings: "Script settings",
    undo: "Undo",
  }),
  offlineDataCleared: (
    restored: number,
    lostTitles: readonly string[],
  ): string => {
    const back =
      restored === 1
        ? "1 synced script is back."
        : `${formatCount(restored)} synced scripts are back.`;
    if (lostTitles.length === 0)
      return `This browser cleared Manent's offline data. ${back}`;
    const quoted = lostTitles.map((title) => `'${title}'`);
    return `This browser cleared Manent's offline data. ${back} ${joinNames(quoted)} existed only here and cannot be recovered.`;
  },
  rebuiltNone:
    "Manent reorganised how this script is stored. Undo history for this script starts again from now.",
  rebuiltReapplied: (reapplied: number): string =>
    `Manent reorganised how this script is stored while you were away. ${reapplied === 1 ? "Your 1 change was" : `Your ${formatCount(reapplied)} changes were`} re-applied. Undo history for this script starts again from now.`,
  oldOfflineWork: (before: string | null): string =>
    before === null
      ? "Your changes made offline could not be merged automatically. They are saved as 'Recovered — this device'."
      : `Your changes made offline since ${before} could not be merged automatically. They are saved as 'Recovered — this device, ${before}'.`,
  accessRemoved: (title: string, notSent: number): string =>
    `You no longer have access to '${title}'. Your ${formatCount(notSent)} changes that were not sent are kept on this device.`,
  deletedWhileOffline: (
    title: string,
    byName: string,
    on: string,
    notSent: number,
  ): string =>
    `'${title}' was deleted by ${byName} on ${on}. Your ${formatCount(notSent)} changes that were not sent are kept on this device.`,
  changesRefusedAll:
    "Manent could not accept this device's changes. They are saved as 'Recovered — this device'.",
  changesRefusedSome:
    "Manent could not accept some changes from this device. They are saved as 'Recovered — this device' and the rest were re-applied.",
  crashRecovered: (count: number): string =>
    count === 1
      ? "Your last 1 change was already saved."
      : `Your last ${formatCount(count)} changes were already saved.`,
  settingChangedByOther: (
    byName: string,
    noun: string,
    valueLabel: string,
    pagesBefore: number | null,
    pagesAfter: number | null,
  ): string => {
    const pages =
      pagesBefore === null || pagesAfter === null
        ? ""
        : ` · ${formatCount(pagesBefore)} → ${formatCount(pagesAfter)} pages`;
    return `${byName} changed ${noun} to ${valueLabel}${pages}.`;
  },
  settingChangedByYou: (
    noun: string,
    valueLabel: string,
    pagesBefore: number | null,
    pagesAfter: number | null,
  ): string => {
    const pages =
      pagesBefore === null || pagesAfter === null
        ? ""
        : ` · ${formatCount(pagesBefore)} → ${formatCount(pagesAfter)} pages`;
    const capitalised = noun.charAt(0).toUpperCase() + noun.slice(1);
    return `${capitalised} is now ${valueLabel}${pages}.`;
  },
  settingRefused: (noun: string): string =>
    `Your change to ${noun} was made before page numbers were locked and was not applied.`,
  preferencesReset: (count: number): string =>
    count === 1
      ? "1 preference reset."
      : `${formatCount(count)} preferences reset.`,
  reviewSettled: (
    choice: ReviewSettled["choice"],
    names: string | null,
    scene: string | null,
  ): string => {
    const where = scene === null ? "" : ` in ${scene}`;
    return `${REVIEW_SETTLED[choice](names)}${where}.`;
  },
});

/** Optional localised word tables for `messageFor`; omitted entries fall back to canonical English. */
export interface MessageForOptions {
  readonly words?: UiLocaleCatalog;
  readonly messagesWords?: UiWordTables["messages"];
  readonly dialogWords?: UiWordTables["dialog"];
  readonly editorWords?: UiWordTables["editor"];
}

// A message about the person's own work stays until dismissed; anything else leaves after its time.
const OWN_WORK = { lifetime: "until_dismissed", ownWork: true } as const;
const BRIEF = { lifetime: "brief", ownWork: false } as const;
const REVERSE = { lifetime: "reverse", ownWork: false } as const;

function resolveTables(options?: MessageForOptions): {
  readonly messages: UiWordTables["messages"];
  readonly dialog: UiWordTables["dialog"];
  readonly editor: UiWordTables["editor"];
} {
  const catalog = options?.words;
  const rawMessages = options?.messagesWords ?? catalog?.messages;
  const messages: UiWordTables["messages"] =
    rawMessages === undefined
      ? MESSAGES_WORDS
      : {
          ...MESSAGES_WORDS,
          ...rawMessages,
          receipt: { ...RECEIPT_WORDS, ...rawMessages.receipt },
          actions: { ...MESSAGES_WORDS.actions, ...rawMessages.actions },
        };
  const dialog: UiWordTables["dialog"] =
    options?.dialogWords ??
    (catalog?.dialog === undefined
      ? DIALOG_WORDS
      : { ...DIALOG_WORDS, ...catalog.dialog });
  const editor: UiWordTables["editor"] =
    options?.editorWords ??
    (catalog?.editor === undefined
      ? EDITOR_WORDS
      : { ...EDITOR_WORDS, ...catalog.editor });
  return { messages, dialog, editor };
}

function wordsFor(event: TrustEvent, options?: MessageForOptions): Words {
  const { messages, dialog, editor } = resolveTables(options);
  const { actions } = messages;
  const review = { label: actions.review, commandId: "history.review" };
  const seeWhatChanged = {
    label: actions.seeWhatChanged,
    commandId: "history.seeWhatChanged",
  };
  const openBeside = {
    label: actions.openBeside,
    commandId: "history.openRecoveredBeside",
  };
  const openThem = { label: actions.openThem, commandId: "doc.openLocal" };
  const exportCopy = { label: actions.exportCopy, commandId: "doc.export" };
  const scriptSettings = {
    label: actions.scriptSettings,
    commandId: "doc.scriptSettings",
  };
  const undoSetting = { label: actions.undo, commandId: "settings.undo" };
  const undoEdit = { label: actions.undo, commandId: "edit.undo" };
  const undoReview = { label: actions.undo, commandId: "review.undo" };
  const splitIntoParts = {
    label: editor.splitIntoParts,
    commandId: "doc.splitIntoParts",
  };

  switch (event.kind) {
    case "reconnected":
      return {
        text: receiptText(event, messages.receipt),
        actions: event.overlaps + event.unplaced > 0 ? [review] : [],
        ...OWN_WORK,
      };
    case "offline_data_cleared":
      return {
        text: messages.offlineDataCleared(event.restored, event.lostTitles),
        actions: [],
        ...OWN_WORK,
      };
    case "rebuilt":
      return event.reapplied === 0
        ? { text: messages.rebuiltNone, actions: [], ...BRIEF }
        : {
            text: messages.rebuiltReapplied(event.reapplied),
            actions: [seeWhatChanged],
            ...OWN_WORK,
          };
    case "old_offline_work":
      return {
        text: messages.oldOfflineWork(event.before),
        actions: [openBeside],
        ...OWN_WORK,
      };
    case "access_removed":
      return {
        text: messages.accessRemoved(event.title, event.notSent),
        actions: [openThem, exportCopy],
        ...OWN_WORK,
      };
    case "deleted_while_offline":
      return {
        text: messages.deletedWhileOffline(
          event.title,
          event.byName,
          event.on,
          event.notSent,
        ),
        actions: [openThem, exportCopy],
        ...OWN_WORK,
      };
    case "changes_refused":
      return event.reapplied === 0
        ? {
            text: messages.changesRefusedAll,
            actions: [openBeside],
            ...OWN_WORK,
          }
        : {
            text: messages.changesRefusedSome,
            actions: [seeWhatChanged],
            ...OWN_WORK,
          };
    case "crash_recovered":
      return {
        text: messages.crashRecovered(event.count),
        actions: [],
        ...OWN_WORK,
      };
    case "setting_changed":
      return event.byName !== null
        ? {
            text: messages.settingChangedByOther(
              event.byName,
              event.noun,
              event.valueLabel,
              event.pagesBefore,
              event.pagesAfter,
            ),
            actions: [scriptSettings],
            ...BRIEF,
          }
        : {
            text: messages.settingChangedByYou(
              event.noun,
              event.valueLabel,
              event.pagesBefore,
              event.pagesAfter,
            ),
            actions: [undoSetting],
            ...REVERSE,
          };
    case "setting_refused":
      return {
        text: messages.settingRefused(event.noun),
        actions: [scriptSettings],
        ...OWN_WORK,
      };
    case "command_unavailable":
      return {
        text: dialog.disabledLine(event.label, event.reason),
        actions: [],
        ...BRIEF,
      };
    case "preferences_reset":
      return {
        text: messages.preferencesReset(event.count),
        actions: [undoSetting],
        ...REVERSE,
      };
    case "past_comfort_limit":
      return {
        text: editor.pastComfortLimit(event.title),
        actions: [splitIntoParts],
        lifetime: "until_dismissed",
        ownWork: false,
      };
    case "review_settled":
      return {
        text: messages.reviewSettled(event.choice, event.names, event.scene),
        actions: [event.choice === "merged" ? undoReview : undoEdit],
        ...REVERSE,
      };
  }
}

/** The message for `event`. Its id is the event's kind; an action is drawn only once its command is registered. */
export function messageFor(
  event: TrustEvent,
  options?: MessageForOptions,
): Message {
  return { id: event.kind, ...wordsFor(event, options) };
}
