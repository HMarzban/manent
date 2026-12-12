// The status beside a document's title: where the words are, on this device and on the server.
import type { I18nFormatters } from "@manent/i18n";
import { formatCount, formatDate, formatDay, formatTime } from "./format.ts";

export type StatusFormatters = Pick<
  I18nFormatters,
  "formatDate" | "formatDay" | "formatTime"
>;

export const STATUS_WORDS = Object.freeze({
  viewOnly: "View only",
  readOnlyTooOld: "Read-only — update Manent to edit",
  cantSaveOffline: "Can't save on this device — export a copy",
  notSavedOnDevice: "Not saved on this device",
  saving: "Saving…",
  saved: "Saved",
  onThisDeviceOnly: "On this device only",
  onlyInThisBrowser: "Only in this browser — not backed up",
  accessRemoved: "Access removed",
  accessRemovedNotSent: (n: number): string =>
    `Access removed, ${formatCount(n)} not sent`,
  deleted: "Deleted",
  deletedNotSent: (n: number): string => `Deleted, ${formatCount(n)} not sent`,
  offline: "Offline",
  offlineSinceDate: (date: string): string => `Offline since ${date}`,
  offlineSinceDayTime: (day: string, time: string): string =>
    `Offline since ${day} ${time}`,
  signInToSync: "Sign in to sync",
  cantReachManent: "Can't reach Manent",
  serverOutOfDate: "Server out of date",
  updateToSync: "Update Manent to sync",
  syncing: "Syncing…",
  synced: "Synced",
  withWaiting: (head: string, n: number): string =>
    `${head}, ${formatCount(n)} waiting`,
  syncedToReview: (n: number): string => `Synced, ${formatCount(n)} to review`,
});

export type StatusWordTable = {
  readonly [
    K in keyof typeof STATUS_WORDS
  ]: (typeof STATUS_WORDS)[K] extends string
    ? string
    : (typeof STATUS_WORDS)[K];
};

const DEFAULT_FORMATTERS: StatusFormatters = Object.freeze({
  formatDate,
  formatDay,
  formatTime,
});

/** Everything the status is said from. `offlineSinceAt` is null when the moment the device went offline is not known; `now` is the clock's reading. */
export interface StatusFacts {
  access: "edit" | "comment" | "view" | "too_old";
  device: "ok" | "saving" | "failing";
  network: "online" | "offline";
  server:
    | "synced"
    | "syncing"
    | "unreachable"
    | "server_old"
    | "app_old"
    | "sign_in"
    | "access_removed"
    | "deleted";
  waiting: number;
  notSent: number;
  offlineSinceAt: number | null;
  neverSynced: boolean;
  shell: "web" | "desktop";
  toReview: number;
  now: number;
}

/** The two slots' words. When `spans`, `server` is one sentence across both slots and `device` is null. */
export interface StatusWords {
  device: string | null;
  server: string;
  tone: "quiet" | "normal" | "attention" | "alert";
  spans: boolean;
}

/** How long the waiting count stays at 0 before `Synced` is shown. */
export const SYNCED_AFTER_MS = 2000;

const DAY_MS = 86_400_000;
const DATE_ALONE_AFTER_MS = 6 * DAY_MS;

type ServerSlot = Pick<StatusWords, "server" | "tone">;

const spanning = (server: string, tone: StatusWords["tone"]): StatusWords => ({
  device: null,
  server,
  tone,
  spans: true,
});

/** `head`, then the waiting count if non-zero. */
const withWaiting = (
  words: StatusWordTable,
  head: string,
  n: number,
): string => (n === 0 ? head : words.withWaiting(head, n));

function offlineSince(
  at: number | null,
  now: number,
  words: StatusWordTable,
  fmt: StatusFormatters,
): string {
  if (at === null || now - at <= DAY_MS) return words.offline;
  if (now - at > DATE_ALONE_AFTER_MS)
    return words.offlineSinceDate(fmt.formatDate(at));
  return words.offlineSinceDayTime(fmt.formatDay(at), fmt.formatTime(at));
}

type OnlineServer = Exclude<
  StatusFacts["server"],
  "access_removed" | "deleted"
>;

/** The server slot of a device that can save, the first matching row in precedence order. */
function serverSlot(
  f: StatusFacts,
  words: StatusWordTable,
  fmt: StatusFormatters,
): ServerSlot {
  if (f.neverSynced)
    return {
      server:
        f.shell === "desktop"
          ? words.onThisDeviceOnly
          : words.onlyInThisBrowser,
      tone: "normal",
    };
  if (f.server === "access_removed")
    return {
      server:
        f.notSent === 0
          ? words.accessRemoved
          : words.accessRemovedNotSent(f.notSent),
      tone: "attention",
    };
  if (f.server === "deleted")
    return {
      server: f.notSent === 0 ? words.deleted : words.deletedNotSent(f.notSent),
      tone: "attention",
    };
  // Sign-in and the server's answers are known only online, so offline wins over them.
  if (f.network === "offline")
    return {
      server: withWaiting(
        words,
        offlineSince(f.offlineSinceAt, f.now, words, fmt),
        f.waiting,
      ),
      tone: "normal",
    };
  return onlineSlot(f.server, f.waiting, f.toReview, words);
}

function onlineSlot(
  server: OnlineServer,
  waiting: number,
  toReview: number,
  words: StatusWordTable,
): ServerSlot {
  switch (server) {
    case "sign_in":
      return {
        server: withWaiting(words, words.signInToSync, waiting),
        tone: "normal",
      };
    case "unreachable":
      return {
        server: withWaiting(words, words.cantReachManent, waiting),
        tone: "normal",
      };
    case "server_old":
      return {
        server: withWaiting(words, words.serverOutOfDate, waiting),
        tone: "normal",
      };
    case "app_old":
      return {
        server: withWaiting(words, words.updateToSync, waiting),
        tone: "normal",
      };
    case "syncing":
      return { server: words.syncing, tone: "normal" };
    case "synced":
      return toReview === 0
        ? { server: words.synced, tone: "quiet" }
        : {
            server: words.syncedToReview(toReview),
            tone: "attention",
          };
  }
}

/** The status for `facts`: the first row that matches, in the order device storage, access removed or deleted, sign-in, the server, offline. */
export function statusText(
  facts: StatusFacts,
  words: StatusWordTable = STATUS_WORDS,
  formatters: StatusFormatters = DEFAULT_FORMATTERS,
): StatusWords {
  if (facts.access === "view") return spanning(words.viewOnly, "normal");
  if (facts.access === "too_old")
    return spanning(words.readOnlyTooOld, "normal");
  if (facts.device === "failing" && facts.network === "offline")
    return spanning(words.cantSaveOffline, "alert");
  const slot = serverSlot(facts, words, formatters);
  if (facts.device === "failing")
    return {
      device: words.notSavedOnDevice,
      server: slot.server,
      tone: "alert",
      spans: false,
    };
  return {
    device: facts.device === "saving" ? words.saving : words.saved,
    ...slot,
    spans: false,
  };
}
