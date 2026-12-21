// The app's requests to the server and to the demo's server control.

import type {
  ControlEndpoint,
  DemoResponse,
  DescribeResponse,
  DocClientsResponse,
  DocRole,
  HttpErrorCode,
  MeResponse,
  RemovedDocResponse,
  ServerState,
  SignInChoice,
  SignInOptions,
  SignInResponse,
  TourPrepareResponse,
  WritersRequest,
  WritersResponse,
} from "@manent/sync-protocol";
import type { TabPerson } from "./session.ts";

export type ControlState = ServerState | "unreachable";

export type SignInResult =
  | { ok: true; person: TabPerson }
  | { ok: false; reason: "unknown_user" | "unreachable" };

export type MeResult =
  | { ok: true; me: MeResponse }
  | { ok: false; reason: "unauthenticated" | "unreachable" };

export type DemoLocaleSeedResult =
  | {
      readonly ok: true;
      readonly workspaceId: string | null;
      readonly ready: boolean;
    }
  | { readonly ok: false; readonly reason: "unavailable" | "unreachable" };

export interface ApiRequestOptions {
  readonly timeoutMs?: number;
  readonly signal?: AbortSignal;
}

export interface CachedChoicesStore {
  read(): readonly SignInChoice[] | null;
  write(choices: readonly SignInChoice[]): void;
}

export interface Api {
  /** Throws when the server cannot be reached and no cached choices exist. */
  choices(options?: ApiRequestOptions): Promise<readonly SignInChoice[]>;
  signIn(userId: string, locale?: string): Promise<SignInResult>;
  me(
    options?: ApiRequestOptions & {
      readonly token?: string | null;
      readonly locale?: string | null;
    },
  ): Promise<MeResult>;
  /** Ensures the lazy non-English demo locale workspace is seeded on demand. */
  ensureDemoLocaleSeed?(
    locale: string,
    options?: ApiRequestOptions,
  ): Promise<DemoLocaleSeedResult>;
  /** Null outside demo mode; throws when it cannot tell. */
  demo(options?: ApiRequestOptions): Promise<DemoResponse | null>;
  /** Who deleted the document and when; null when the server holds no record of it; throws when it cannot tell. */
  removedDoc(docId: string): Promise<RemovedDocResponse | null>;
  /** The person's role on the document; null without a session, and when the server cannot be reached or gives them none. */
  role(docId: string): Promise<DocRole | null>;
  /** Who wrote under each of the document's client ids the server knows; throws when it cannot tell. */
  docClients(
    docId: string,
    clientIds: readonly number[],
  ): Promise<DocClientsResponse>;
  /** Puts the scenario's state in place on the demo's server; an answer other than 200 is `unknown`; throws when the server cannot be reached. */
  prepareTour(scenarioId: string): Promise<TourPrepareResponse>;
  /** Starts or stops the demo's simulated writers in a script; throws for any other answer than 200. */
  writers(request: WritersRequest): Promise<WritersResponse>;
  /** The demo's simulated writers typing in a script now, whichever tab started them; throws for any other answer than 200. */
  runningWriters(docId: string): Promise<WritersResponse>;
}

export interface ServerControl {
  status(): Promise<ControlState>;
  stop(): Promise<void>;
  start(): Promise<void>;
  /** Stops the server, seeds the demo again and starts it; the state the server is left in. */
  reset(): Promise<ControlState>;
}

function bearer(token: string | null): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** A JSON response from this build's server follows the shared contract. */
async function readAs<T>(response: Response): Promise<T> {
  const body: unknown = await response.json();
  return body as T;
}

/** The body of a success, as `readAs` trusts it; throws, naming the request `what`, for any other answer. */
async function readOk<T>(response: Response, what: string): Promise<T> {
  if (!response.ok) throw new Error(`${what} answered ${response.status}`);
  return readAs<T>(response);
}

/** The body as JSON; null when there is none or it is not JSON. */
async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    // no body, or not JSON: there is nothing to read
    return null;
  }
}

/** The code a refusal's body names; null when it names none. */
async function errorCodeOf(response: Response): Promise<HttpErrorCode | null> {
  const body = await readJson(response);
  if (typeof body !== "object" || body === null || !("error" in body))
    return null;
  // the protocol's guards are loaded apart from the entry
  const { isHttpErrorCode } = await import("@manent/sync-protocol");
  return isHttpErrorCode(body.error) ? body.error : null;
}

/** A POST of `body` as JSON. */
const jsonPost = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const UNREACHABLE = Object.freeze({
  ok: false,
  reason: "unreachable",
} as const);

function withTimeoutSignal(
  init: RequestInit,
  reqOptions?: ApiRequestOptions,
): RequestInit {
  const timeoutMs = reqOptions?.timeoutMs;
  const callerSignal = reqOptions?.signal ?? init.signal;
  const hasTimeout =
    timeoutMs !== undefined &&
    timeoutMs > 0 &&
    typeof AbortSignal !== "undefined" &&
    typeof AbortSignal.timeout === "function";
  if (!hasTimeout)
    return callerSignal === undefined
      ? init
      : { ...init, signal: callerSignal };
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (callerSignal === undefined || callerSignal === null)
    return { ...init, signal: timeoutSignal };
  if (typeof AbortSignal.any === "function")
    return { ...init, signal: AbortSignal.any([callerSignal, timeoutSignal]) };
  return { ...init, signal: timeoutSignal };
}

export function createApi(options: {
  fetch: typeof fetch;
  getToken: () => string | null;
  onBuildId?: (buildId: string) => void;
  cachedChoices?: CachedChoicesStore;
}): Api {
  const { fetch: fetchFn, getToken, onBuildId, cachedChoices } = options;
  const writers = new Map<string, Promise<WritersResponse>>();
  const request = async (
    path: string,
    init: RequestInit = {},
    reqOptions?: ApiRequestOptions & { readonly token?: string | null },
  ): Promise<Response> => {
    const authToken =
      reqOptions?.token !== undefined ? reqOptions.token : getToken();
    const response = await fetchFn(
      path,
      withTimeoutSignal(
        {
          ...init,
          headers: { ...bearer(authToken), ...init.headers },
        },
        reqOptions,
      ),
    );
    const buildId = response.headers.get("X-Manent-Build-Id")?.trim();
    if (buildId && buildId.length > 0) onBuildId?.(buildId);
    return response;
  };
  /** The answer; null when the server cannot be reached. */
  const attempt = async (
    path: string,
    init?: RequestInit,
    reqOptions?: ApiRequestOptions & { readonly token?: string | null },
  ): Promise<Response | null> => {
    try {
      return await request(path, init, reqOptions);
    } catch {
      // the request never reached the server
      return null;
    }
  };

  return {
    async choices(reqOptions) {
      let response: Response;
      try {
        response = await request("/api/sign-in", {}, reqOptions);
      } catch (cause) {
        const cached = cachedChoices?.read() ?? null;
        if (cached !== null && cached.length > 0) return cached;
        throw cause;
      }
      const list = (await readOk<SignInOptions>(response, "GET /api/sign-in"))
        .choices;
      cachedChoices?.write(list);
      return list;
    },

    async signIn(userId, locale) {
      const payload =
        locale !== undefined && locale !== "" && locale !== "en"
          ? { userId, locale }
          : { userId };
      const response = await attempt("/api/sign-in", jsonPost(payload));
      if (response === null) return UNREACHABLE;
      if (!response.ok)
        return (await errorCodeOf(response)) === "unknown_user"
          ? { ok: false, reason: "unknown_user" }
          : UNREACHABLE;
      const { token, user } = await readAs<SignInResponse>(response);
      return {
        ok: true,
        person: { token, userId: user.userId, name: user.name },
      };
    },

    async me(reqOptions) {
      const authToken =
        reqOptions?.token !== undefined ? reqOptions.token : getToken();
      // the server knows nobody without a session, so it is not asked
      if (authToken === null) return { ok: false, reason: "unauthenticated" };
      const locale = reqOptions?.locale;
      const path =
        locale !== undefined &&
        locale !== null &&
        locale !== "" &&
        locale !== "en"
          ? `/api/me?locale=${encodeURIComponent(locale)}`
          : "/api/me";
      const response = await attempt(path, {}, reqOptions);
      if (response === null) return UNREACHABLE;
      if (!response.ok)
        return (await errorCodeOf(response)) === "unauthenticated"
          ? { ok: false, reason: "unauthenticated" }
          : UNREACHABLE;
      return { ok: true, me: await readAs<MeResponse>(response) };
    },

    async ensureDemoLocaleSeed(locale, reqOptions) {
      const response = await attempt(
        "/api/demo/locale-seed",
        jsonPost({ locale }),
        reqOptions,
      );
      if (response === null) return UNREACHABLE;
      if (!response.ok) return { ok: false, reason: "unavailable" };
      const body = await readJson(response);
      const record =
        typeof body === "object" && body !== null
          ? (body as Record<string, unknown>)
          : null;
      const workspaceObj =
        record !== null &&
        typeof record.workspace === "object" &&
        record.workspace !== null
          ? (record.workspace as Record<string, unknown>)
          : null;
      const workspaceId =
        typeof workspaceObj?.id === "string"
          ? workspaceObj.id
          : typeof record?.workspaceId === "string"
            ? record.workspaceId
            : null;
      const ready =
        typeof record?.ready === "boolean"
          ? record.ready
          : record?.ok !== false;
      return { ok: true, workspaceId, ready };
    },

    async demo(reqOptions) {
      const response = await request("/api/demo", {}, reqOptions);
      if (response.status === 404) return null;
      return readOk<DemoResponse>(response, "GET /api/demo");
    },

    async removedDoc(docId) {
      const response = await request("/api/docs/removed", jsonPost({ docId }));
      if (response.status === 404) return null;
      return readOk<RemovedDocResponse>(response, "POST /api/docs/removed");
    },

    async role(docId) {
      if (getToken() === null) return null;
      const response = await attempt("/api/docs/describe", jsonPost({ docId }));
      if (response === null || !response.ok) return null;
      return (await readAs<DescribeResponse>(response)).role;
    },

    async docClients(docId, clientIds) {
      const response = await request(
        "/api/docs/clients",
        jsonPost({ docId, clientIds }),
        { timeoutMs: 2_500 },
      );
      return readOk<DocClientsResponse>(response, "POST /api/docs/clients");
    },

    async prepareTour(scenarioId) {
      const response = await request(
        "/api/demo/tour/prepare",
        jsonPost({ scenarioId }),
      );
      if (response.status !== 200) return { ok: false, reason: "unknown" };
      return readAs<TourPrepareResponse>(response);
    },

    writers(body) {
      // A chapter's stop must reach the server after its start, even across a person switch.
      const token = getToken();
      const path = "/api/demo/writers";
      const send = async () =>
        readOk<WritersResponse>(
          await request(path, jsonPost(body), { token }),
          `POST ${path}`,
        );
      const previous = writers.get(body.docId);
      const next = previous ? previous.then(send, send) : send();
      writers.set(body.docId, next);
      return next.finally(() => {
        if (writers.get(body.docId) === next) writers.delete(body.docId);
      });
    },

    async runningWriters(docId) {
      const path = "/api/demo/writers/running";
      const response = await request(path, jsonPost({ docId }));
      return readOk<WritersResponse>(response, `POST ${path}`);
    },
  };
}

export function createServerControl(options: {
  fetch: typeof fetch;
  endpoint: ControlEndpoint;
}): ServerControl {
  const { fetch: fetchFn, endpoint } = options;
  const send = (method: "GET" | "POST", path: string) =>
    fetchFn(`${endpoint.url}${path}`, {
      method,
      headers: bearer(endpoint.token),
      signal: method === "GET" ? AbortSignal.timeout(2_000) : null,
    });
  const post = async (path: string) => {
    const { ok, status } = await send("POST", path);
    if (!ok) throw new Error(`POST ${path} answered ${status}`);
  };
  /** The server's state the control answers with; unreachable when it answers nothing or anything else. */
  const stateOf = async (
    method: "GET" | "POST",
    path: string,
  ): Promise<ControlState> => {
    let response: Response;
    try {
      response = await send(method, path);
    } catch {
      // the control answers nothing: the demo is not running
      return "unreachable";
    }
    if (!response.ok) return "unreachable";
    const body = await readJson(response);
    const { isServerState } = await import("@manent/sync-protocol");
    return typeof body === "object" &&
      body !== null &&
      "server" in body &&
      isServerState(body.server)
      ? body.server
      : "unreachable";
  };

  return {
    status: () => stateOf("GET", "/status"),
    stop: () => post("/stop-server"),
    start: () => post("/start-server"),
    reset: () => stateOf("POST", "/reset"),
  };
}
