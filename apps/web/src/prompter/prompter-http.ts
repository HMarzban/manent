// HTTP requests, response parsers and message builders for Send to prompter, Send previous and remote prompter scroll control.
import type {
  PrompterSendRequest,
  PrompterSendResponse,
} from "@manent/sync-protocol";
export {
  fetchPrompterControlStatus,
  postPrompterOperatorRelease,
  postPrompterOperatorTake,
  postPrompterScrollCommand,
} from "./prompter-control-http.ts";
export type {
  PrompterControlCommandOutcome,
  PrompterControlStatusSnapshot,
  PrompterTakeOutcome,
} from "./prompter-control-http.ts";
import { PROMPTER_WORDS, formatClockTime } from "@manent/ui";
import type { Message, UiWordTables } from "@manent/ui";

export interface PrompterMessageI18n {
  readonly words?: UiWordTables["prompter"];
  readonly formatClockTime?: (at: number) => string;
}

export type PrompterSendKind = "send" | "sendPrevious";

export type PrompterSendRefusal =
  | "forbidden"
  | "not_in_rundown"
  | "cannot_send"
  | "deleted"
  | "offline"
  | "other";

export type PrompterSendOutcome =
  | { readonly ok: true; readonly response: PrompterSendResponse }
  | { readonly ok: false; readonly code: PrompterSendRefusal };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const authHeaders = (token: string | null): Record<string, string> =>
  token === null ? {} : { Authorization: `Bearer ${token}` };

function parseSendResponse(body: unknown): PrompterSendResponse | null {
  if (!isRecord(body)) return null;
  const { rowId, storyId, versionId, sentAt, senderUserId } = body;
  if (typeof rowId !== "string" || typeof storyId !== "string") return null;
  if (versionId !== null && typeof versionId !== "string") return null;
  if (typeof sentAt !== "number" || !Number.isSafeInteger(sentAt)) return null;
  if (senderUserId !== null && typeof senderUserId !== "string") return null;
  return { rowId, storyId, versionId, sentAt, senderUserId };
}

function refusalFromError(body: unknown, status: number): PrompterSendRefusal {
  const code = isRecord(body) ? body.error : null;
  if (code === "forbidden" || status === 403) return "forbidden";
  if (code === "not_in_rundown" || status === 404) return "not_in_rundown";
  if (code === "cannot_send" || status === 409) return "cannot_send";
  if (code === "deleted" || status === 410) return "deleted";
  return "other";
}

/** Asks `/api/docs/describe` whether the signed-in person holds `send_to_prompter` on `docId`; null when unreachable. */
export async function fetchCanSendPrompter(
  docId: string,
  token: string | null,
  fetchFn: typeof fetch = fetch,
): Promise<boolean | null> {
  const answer = await fetchFn("/api/docs/describe", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify({ docId }),
  }).catch(() => null);
  if (answer === null || answer.status !== 200) return null;
  const body: unknown = await answer.json().catch(() => null);
  if (!isRecord(body) || !Array.isArray(body.capabilities)) return null;
  return body.capabilities.includes("send_to_prompter");
}

/** Posts `/api/prompter/send` or `/api/prompter/send-previous` with an idempotent request key. */
export async function postPrompterSend(
  kind: PrompterSendKind,
  request: PrompterSendRequest,
  token: string | null,
  fetchFn: typeof fetch = fetch,
): Promise<PrompterSendOutcome> {
  const path =
    kind === "send" ? "/api/prompter/send" : "/api/prompter/send-previous";
  const answer = await fetchFn(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(request),
  }).catch(() => null);
  if (answer === null) return { ok: false, code: "other" };
  const body: unknown = await answer.json().catch(() => null);
  if (answer.status !== 200)
    return { ok: false, code: refusalFromError(body, answer.status) };
  const parsed = parseSendResponse(body);
  return parsed === null
    ? { ok: false, code: "other" }
    : { ok: true, response: parsed };
}

/** Reads `createdAt` of `versionId` on `storyId` from `/api/versions`, or null when unavailable. */
export async function lookupVersionCreatedAt(
  storyId: string,
  versionId: string,
  token: string | null,
  fetchFn: typeof fetch = fetch,
): Promise<number | null> {
  const answer = await fetchFn(
    `/api/versions?docId=${encodeURIComponent(storyId)}`,
    { headers: authHeaders(token) },
  ).catch(() => null);
  if (answer === null || answer.status !== 200) return null;
  const body: unknown = await answer.json().catch(() => null);
  if (!isRecord(body) || !Array.isArray(body.versions)) return null;
  for (const item of body.versions) {
    if (
      isRecord(item) &&
      item.id === versionId &&
      typeof item.createdAt === "number" &&
      Number.isSafeInteger(item.createdAt)
    ) {
      return item.createdAt;
    }
  }
  return null;
}

/** Parses `CONTROL sent_to_prompter` JSON bytes; null for malformed payloads. */
export function parseSentControl(
  bytes: Uint8Array,
): PrompterSendResponse | null {
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return parseSendResponse(parsed);
  } catch {
    // malformed control frame is ignored
    return null;
  }
}

export function prompterSendMessage(
  id: string,
  title: string,
  sentAt: number,
  i18n?: PrompterMessageI18n,
): Message {
  const words = i18n?.words ?? PROMPTER_WORDS;
  const fmtClock = i18n?.formatClockTime ?? formatClockTime;
  return {
    id,
    text: words.sent(title, fmtClock(sentAt)),
    actions: [
      {
        label: words.sendPrevious,
        commandId: "prompter.sendPrevious",
      },
    ],
    lifetime: "reverse",
    ownWork: false,
  };
}

export function prompterSendPreviousMessage(
  id: string,
  title: string,
  sentAt: number,
  firstSentAt: number | null,
  i18n?: PrompterMessageI18n,
): Message {
  const words = i18n?.words ?? PROMPTER_WORDS;
  const fmtClock = i18n?.formatClockTime ?? formatClockTime;
  const nowText = fmtClock(sentAt);
  const text =
    firstSentAt !== null
      ? words.sentPrevious(title, nowText, fmtClock(firstSentAt))
      : words.sent(title, nowText);
  return {
    id,
    text,
    actions: [
      {
        label: words.sendPrevious,
        commandId: "prompter.sendPrevious",
      },
      { label: words.sendToPrompter, commandId: "prompter.send" },
    ],
    lifetime: "reverse",
    ownWork: false,
  };
}

export function prompterRefusalMessage(
  id: string,
  kind: PrompterSendKind,
  code: PrompterSendRefusal,
  title: string,
  words: UiWordTables["prompter"] = PROMPTER_WORDS,
): Message {
  switch (code) {
    case "forbidden":
      return {
        id,
        text: words.refusedForbidden(title),
        actions: [],
        lifetime: "brief",
        ownWork: false,
      };
    case "not_in_rundown":
      return {
        id,
        text: words.refusedNotInRundown(title),
        actions: [],
        lifetime: "brief",
        ownWork: false,
      };
    case "cannot_send":
      return {
        id,
        text:
          kind === "send"
            ? words.refusedNoScript(title)
            : words.refusedNoPrevious(title),
        actions: [],
        lifetime: "brief",
        ownWork: false,
      };
    case "deleted":
      return {
        id,
        text: words.refusedDeleted(title),
        actions: [],
        lifetime: "brief",
        ownWork: false,
      };
    case "offline":
      return {
        id,
        text: words.refusedOffline(title),
        actions: [],
        lifetime: "brief",
        ownWork: false,
      };
    case "other":
      return {
        id,
        text: words.refusedOther(title),
        actions: [
          {
            label: words.tryAgain,
            commandId:
              kind === "send" ? "prompter.send" : "prompter.sendPrevious",
          },
        ],
        lifetime: "brief",
        ownWork: false,
      };
  }
}
