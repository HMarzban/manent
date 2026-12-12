// The history of each document as this tab reads it: the versions listed, the content of each, and the requests that
// name, save and restore them. Each action's key is made once and sent again with every retry of that action.
import { isRundownDocument } from "@manent/sync-client";
import type { DocHandle } from "@manent/sync-client";
import type {
  AuthorsRequest,
  AuthorsResponse,
  RestoreScopeBody,
  SaveRequest,
  SinceResponse,
  VersionContent,
  VersionPosition,
  WhoWroteResponse,
} from "@manent/sync-protocol";
import type { Subscribable, SurfaceStateValue } from "@manent/ui";
import type { WebI18nRuntime } from "../boot/i18n-runtime.ts";
import { isAuthors, isContentAnswer, isSince, isWhoWrote } from "./bodies.ts";
import { createContentCache } from "./content-cache.ts";
import { docOfContent } from "./content-doc.ts";
import type { HistoryRow } from "./history-rows.ts";
import { readLastOpened } from "./last-opened.ts";
import { createHistoryHttp, readBody } from "./requests.ts";
import {
  cacheKeyOf,
  createActionKeys,
  deviceContent,
  isKept,
  isRundownSnapshot,
  isSent,
  postRestoreWithRetry,
  waitForHistory,
} from "./rundown-source.ts";
import { listArchiveDrafts } from "./archive-drafts.ts";
import { createVersionLists } from "./version-list.ts";

export type { HistoryRow } from "./history-rows.ts";
export { createUploader } from "./rundown-source.ts";

export interface HistorySource {
  /** The device's rows first while the server's load. */
  rows(docId: string): Subscribable<{
    rows: readonly HistoryRow[];
    state: SurfaceStateValue;
    othersCanOpen: boolean | null;
  }>;
  /** All named drafts, independent of the visible History page and its subscriptions. */
  archiveDrafts(
    docId: string,
  ): Promise<readonly { id: string; name: string }[]>;
  /** Asks for the next page. */
  more(docId: string): void;
  /** From this tab's cache, then the device, then the server; null when none of them holds it. */
  content(
    docId: string,
    at: { versionId: string } | { position: VersionPosition },
  ): Promise<VersionContent | null>;
  /** Names Working (`fromVersionId` null) or that version as a draft. */
  name(
    docId: string,
    name: string,
    fromVersionId: string | null,
  ): Promise<{ ok: true } | { ok: false }>;
  /** `saved` (Cmd/Ctrl+S): on the server when it can be sent, else on the device. `export`: on the server only. */
  save(
    docId: string,
    kind: SaveRequest["kind"],
  ): Promise<{ ok: true } | { ok: false }>;
  /**
   * Offline restore is limited to scripts with a local target and a durable safety copy.
   * Once sent, a restore is only retried with the same key. An unconfirmed
   * request may have been committed and must never be replayed locally.
   */
  restore(
    docId: string,
    versionId: string,
    scope: RestoreScopeBody,
  ): Promise<
    | { ok: true; beforeVersionId: string }
    | {
        ok: false;
        reason: "offline" | "refused" | "unavailable" | "unconfirmed";
      }
  >;
  /** Null when no author is recorded; rejects when the server cannot tell. */
  whoWrote(docId: string, blockId: string): Promise<WhoWroteResponse | null>;
  /** Null when the person has not opened the script on this device before, or the server cannot tell. */
  sinceOpened(docId: string): Promise<SinceResponse | null>;
  /** Of each of `blockIds`, the person of its last change after `since`; null when the server cannot tell. */
  authors(
    docId: string,
    since: AuthorsRequest["since"],
    blockIds: readonly string[],
  ): Promise<AuthorsResponse | null>;
}

const DONE = Object.freeze({ ok: true } as const);
const NOT_DONE = Object.freeze({ ok: false } as const);

/**
 * `open` gives a view of the handle the document source already holds; the source closes each view it opens, once,
 * when it is done with it.
 */
export function createHistorySource(options: {
  fetch: typeof fetch;
  token: () => string | null;
  signal?: AbortSignal;
  open: (docId: string) => Promise<DocHandle>;
  userId: string;
  now: () => number;
  ids: () => string;
  i18n?: Pick<WebI18nRuntime, "store" | "uiCatalog">;
}): HistorySource {
  const { userId } = options;
  const http = createHistoryHttp(options);
  const cache = createContentCache();
  const keys = createActionKeys(options.ids);
  const lists = createVersionLists({
    http,
    open: options.open,
    userId,
    now: options.now,
    opened: (docId, versionId) => cache.has(cacheKeyOf(docId, { versionId })),
    i18n: options.i18n,
  });

  async function withView<T>(
    docId: string,
    use: (handle: DocHandle) => Promise<T>,
  ): Promise<T> {
    const handle = await options.open(docId);
    try {
      return await use(handle);
    } finally {
      await handle.close();
    }
  }

  async function fromServer(
    docId: string,
    at: { versionId: string } | { position: VersionPosition },
  ): Promise<VersionContent | null> {
    const query: Record<string, string> =
      "versionId" in at
        ? { docId, versionId: at.versionId }
        : {
            docId,
            generation: String(at.position.generation),
            seq: String(at.position.seq),
          };
    try {
      const response = await http.get("/api/versions/content", query);
      if (!response.ok) return null;
      const answer = await readBody(response, isContentAnswer);
      if (answer === null) return null;
      if (
        answer.value.content.rundown !== undefined &&
        !isRundownSnapshot(answer.value.content.rundown)
      )
        return null;
      cache.put(cacheKeyOf(docId, at), answer.value.content, answer.bytes);
      return answer.value.content;
    } catch {
      // the server cannot be reached: the content is not to be had now
      return null;
    }
  }

  /** True once the server has answered `action` with a success; a request that never reached it keeps its key. */
  async function sendKeyed(
    action: string,
    working: DocHandle | null,
    send: (key: string) => Promise<Response>,
  ): Promise<boolean> {
    try {
      const key = keys.of(action, working);
      const response = await send(key);
      keys.done(action, key);
      return response.ok;
    } catch {
      // the next try of this action sends the same key
      return false;
    }
  }

  /** On the device: only a version whose content this tab or the device holds. */
  async function restoreOnDevice(
    docId: string,
    handle: DocHandle,
    versionId: string,
    scope: RestoreScopeBody,
  ): ReturnType<HistorySource["restore"]> {
    const content =
      cache.get(cacheKeyOf(docId, { versionId })) ??
      (await deviceContent(handle, versionId));
    if (
      scope.kind === "row" ||
      content?.rundown !== undefined ||
      isRundownDocument(handle.doc())
    )
      return { ok: false, reason: "offline" };
    const target = content === null ? null : docOfContent(content);
    if (target === null) return { ok: false, reason: "offline" };
    try {
      const { beforeVersionId } = await handle.restoreLocally(target, scope);
      return { ok: true, beforeVersionId };
    } catch {
      return { ok: false, reason: "unavailable" };
    } finally {
      lists.refresh(docId);
    }
  }

  return {
    rows: (docId) => lists.rows(docId),
    more: (docId) => lists.more(docId),
    archiveDrafts: (docId) =>
      withView(docId, (handle) =>
        listArchiveDrafts(http, handle, docId, () =>
          lists
            .cached(docId)
            .filter((item) =>
              cache.has(cacheKeyOf(docId, { versionId: item.id })),
            ),
        ),
      ),
    async content(docId, at) {
      const kept = cache.get(cacheKeyOf(docId, at));
      if (kept !== null) return kept;
      const local =
        "versionId" in at
          ? await withView(docId, (handle) =>
              deviceContent(handle, at.versionId),
            )
          : null;
      return local ?? fromServer(docId, at);
    },
    name: (docId, name, fromVersionId) =>
      withView(docId, async (handle) => {
        const online = isSent(handle);
        if (
          online &&
          fromVersionId === null &&
          !(await waitForHistory(handle, options.signal))
        )
          return NOT_DONE;
        const named = online
          ? await sendKeyed(
              `name ${docId} ${fromVersionId} ${name}`,
              fromVersionId === null ? handle : null,
              (key) =>
                http.post("/api/versions/name", {
                  docId,
                  key,
                  name,
                  fromVersionId,
                }),
            )
          : fromVersionId === null &&
            !isRundownDocument(handle.doc()) &&
            (await isKept(handle.nameVersion(name)));
        if (named) lists.refresh(docId);
        return named ? DONE : NOT_DONE;
      }),
    save: (docId, kind) =>
      withView(docId, async (handle) => {
        const online = isSent(handle);
        if (online && !(await waitForHistory(handle, options.signal)))
          return NOT_DONE;
        const saved = online
          ? await sendKeyed(`${kind} ${docId}`, handle, (key) =>
              http.post("/api/versions/save", { docId, key, kind }),
            )
          : kind === "saved" &&
            !isRundownDocument(handle.doc()) &&
            (await isKept(handle.saveVersion("manual")));
        if (saved) lists.refresh(docId);
        return saved ? DONE : NOT_DONE;
      }),
    restore: (docId, versionId, scope) =>
      withView(docId, async (handle) => {
        if (!isSent(handle))
          return restoreOnDevice(docId, handle, versionId, scope);
        // what the server writes is this device's, set aside here if someone removes it unseen
        const clientId = await handle.reserveClientId();
        if (!(await waitForHistory(handle, options.signal)))
          return { ok: false, reason: "unavailable" };
        const key = options.ids();
        const request = { docId, key, versionId, scope, clientId };
        return postRestoreWithRetry({
          http,
          request,
          signal: options.signal,
          handle,
          refresh: (id) => lists.refresh(id),
        });
      }),
    async whoWrote(docId, blockId) {
      const response = await http.get("/api/versions/who", { docId, blockId });
      if (response.status === 404) return null;
      if (!response.ok)
        throw new Error(`GET /api/versions/who answered ${response.status}`);
      const answer = await readBody(response, isWhoWrote);
      if (answer === null)
        throw new Error(
          "GET /api/versions/who answered a body this build cannot read",
        );
      return answer.value;
    },
    async sinceOpened(docId) {
      const at = readLastOpened(userId, docId);
      if (at === null) return null;
      try {
        const response = await http.get("/api/versions/since", {
          docId,
          generation: String(at.generation),
          seq: String(at.seq),
        });
        if (!response.ok) return null;
        return (await readBody(response, isSince))?.value ?? null;
      } catch {
        // the server cannot be reached: nothing is said about others' changes
        return null;
      }
    },
    async authors(docId, since, blockIds) {
      try {
        const response = await http.post("/api/versions/authors", {
          docId,
          since,
          blockIds,
        });
        if (!response.ok) return null;
        return (await readBody(response, isAuthors))?.value ?? null;
      } catch {
        // the server cannot be reached: the changes are not told apart by person
        return null;
      }
    },
  };
}
