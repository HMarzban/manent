// Shared HistorySource utilities, device content and rundown snapshot validation.
import type { CrdtDoc } from "@manent/crdt";
import { SCHEMA_VERSION } from "@manent/schema";
import type { RundownJSON } from "@manent/schema";
import { uploadRequestOf } from "@manent/sync-client";
import type { DeviceVersion, DocHandle } from "@manent/sync-client";
import type {
  RestoreRequest,
  VersionContent,
  VersionPosition,
} from "@manent/sync-protocol";
import { isRecord, isRestoreAnswer } from "./bodies.ts";
import { createHistoryHttp, readBody } from "./requests.ts";

const RESTORE_BACKOFF_MS = [250, 500, 1000, 2000];

/** POST /api/versions/upload of a device version: true once the server holds it, or has said it never will (422). */
export function createUploader(options: {
  fetch: typeof fetch;
  token: () => string | null;
  deviceId: string;
}): (version: DeviceVersion) => Promise<boolean> {
  const http = createHistoryHttp(options);
  return async (version) => {
    try {
      const response = await http.post(
        "/api/versions/upload",
        uploadRequestOf(version, options.deviceId, SCHEMA_VERSION),
      );
      return response.status === 200 || response.status === 422;
    } catch {
      // the upload is tried again on the next connection
      return false;
    }
  };
}

/** A key per action, kept until the action has an answer, so that a retry of it sends the same key. */
export function createActionKeys(ids: () => string) {
  const kept = new Map<
    string,
    { key: string; revision: number | symbol | null }
  >();
  const followers = new WeakMap<CrdtDoc, symbol>();
  // A follower has no server sequence. A document replacement or any change,
  // including a deletion that leaves its state vector unchanged, ends this revision.
  function followerRevision(doc: CrdtDoc): symbol {
    const known = followers.get(doc);
    if (known !== undefined) return known;
    const revision = Symbol();
    followers.set(doc, revision);
    const stop = doc.subscribe(() => {
      stop();
      followers.delete(doc);
    });
    return revision;
  }
  return {
    of(action: string, working: DocHandle | null): string {
      const revision =
        working === null
          ? null
          : (working.lastServerSeq() ?? followerRevision(working.doc()));
      const previous = kept.get(action);
      if (previous?.revision === revision) return previous.key;
      const key = ids();
      kept.set(action, { key, revision });
      return key;
    },
    done(action: string, key: string): void {
      if (kept.get(action)?.key === key) kept.delete(action);
    },
  };
}

export const cacheKeyOf = (
  docId: string,
  at: { versionId: string } | { position: VersionPosition },
): string =>
  "versionId" in at
    ? `${docId} version ${at.versionId}`
    : `${docId} position ${at.position.generation}:${at.position.seq}`;

/** The request can reach the server, and the server holds the document. */
export function isSent(handle: DocHandle): boolean {
  const status = handle.status.get();
  return status.link === "online" && !status.neverSynced;
}

/** True once the device has kept the version; false when its store refused it. */
export const isKept = (stored: Promise<unknown>): Promise<boolean> =>
  stored.then(
    () => true,
    () => false,
  );

/**
 * A Working snapshot needs the server to have received every edit. Stop if
 * the requested draft changes in the meantime. A restore retry already has a
 * fixed request, so it only needs the link back after its backoff.
 */
export function waitForHistory(
  handle: DocHandle,
  signal: AbortSignal | undefined,
  retryAfter?: number,
): Promise<boolean> {
  const doc = handle.doc();
  return new Promise((resolve) => {
    let ready = retryAfter === undefined;
    const finish = (ok: boolean) => {
      clearTimeout(timeout);
      clearTimeout(delay);
      stopStatus();
      stopChanges?.();
      signal?.removeEventListener("abort", cancel);
      resolve(ok);
    };
    const cancel = () => finish(false);
    const check = () => {
      const status = handle.status.get();
      if (
        signal?.aborted ||
        status.side.some(
          (s) => s === "sign_in" || s === "access_removed" || s === "deleted",
        )
      )
        return cancel();
      if (!ready) return;
      if (retryAfter !== undefined) {
        if (status.link === "online") finish(true);
        return;
      }
      if (
        !isSent(handle) ||
        handle.doc() !== doc ||
        status.side.includes("not_saved")
      )
        return cancel();
      if (status.synced && status.saved && status.waiting === 0) finish(true);
    };
    const timeout = setTimeout(cancel, 30_000);
    const delay =
      retryAfter === undefined
        ? undefined
        : setTimeout(() => {
            ready = true;
            check();
          }, retryAfter);
    const stopStatus = handle.status.subscribe(check);
    const stopChanges =
      retryAfter === undefined ? doc.subscribe(cancel) : undefined;
    signal?.addEventListener("abort", cancel, { once: true });
    check();
  });
}

/** A device version's content, laid out with the script's settings as the device holds them now. */
export async function deviceContent(
  handle: DocHandle,
  versionId: string,
): Promise<VersionContent | null> {
  const version = (await handle.deviceVersions()).find(
    (v) => v.id === versionId,
  );
  if (version === undefined) return null;
  return {
    v: 1,
    blocks: (version.content.content ?? []).flatMap((s) => s.content ?? []),
    settings: { ...handle.settings.get() },
    schemaVersion: SCHEMA_VERSION,
    engineVersion: null,
    locks: null,
    authors: {},
  };
}

/** Shallow shape check for a `VersionContent.rundown` snapshot. */
export function isRundownSnapshot(value: unknown): value is RundownJSON {
  if (!isRecord(value)) return false;
  return (
    isRecord(value.rundown) &&
    typeof value.rundown.airDate === "string" &&
    Array.isArray(value.columns) &&
    Array.isArray(value.rows)
  );
}

/** Returns `content.rundown` when valid, else null. */
export function rundownOfContent(
  content: VersionContent | null,
): RundownJSON | null {
  if (content === null || !isRundownSnapshot(content.rundown)) return null;
  return content.rundown;
}

/** A lost reply may follow a commit. Never invent a new key or fall back to a local restore. */
export async function postRestoreWithRetry(options: {
  readonly http: ReturnType<typeof createHistoryHttp>;
  readonly request: RestoreRequest;
  readonly handle: DocHandle;
  readonly signal?: AbortSignal;
  readonly refresh: (docId: string) => void;
}): Promise<
  | { readonly ok: true; readonly beforeVersionId: string }
  | { readonly ok: false; readonly reason: "refused" | "unconfirmed" }
> {
  const { http, request, handle, refresh, signal } = options;
  for (const delay of [undefined, ...RESTORE_BACKOFF_MS]) {
    if (
      signal?.aborted ||
      (delay !== undefined && !(await waitForHistory(handle, signal, delay)))
    )
      break;
    const response = await http
      .post("/api/versions/restore", request)
      .catch(() => null);
    if (response === null || response.status === 429 || response.status >= 500)
      continue;
    if (!response.ok) return { ok: false, reason: "refused" };
    const answer = await readBody(response, isRestoreAnswer).catch(() => null);
    if (answer === null) continue;
    refresh(request.docId);
    return { ok: true, beforeVersionId: answer.value.beforeVersionId };
  }
  return { ok: false, reason: "unconfirmed" };
}
