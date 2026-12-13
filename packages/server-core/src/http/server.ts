// The server: the host check, the routes, then the web app's files; and the socket's connections.
import type {
  ControlEndpoint,
  DemoControls,
  Identity,
  ServerVersions,
  WorkspaceRef,
} from "@manent/sync-protocol";
import { createAssetsService } from "../assets/service.ts";
import type { AssetsService } from "../assets/service.ts";
import type { Directory } from "../auth/directory.ts";
import type { SessionStore } from "../auth/sessions.ts";
import type { SignInProvider } from "../auth/sign-in.ts";
import type { CommentsService } from "../comments/service.ts";
import type { DraftsService } from "../drafts/service.ts";
import type { DriverService } from "../driver/service.ts";
import type { HistoryService } from "../history/service.ts";
import type { TrashService } from "../library/service.ts";
import type { MosBridgeService } from "../mos/bridge.ts";
import type { NotificationsService } from "../notifications/service.ts";
import type { PrivateCopyService } from "../private-copy/service.ts";
import type { ProductionService } from "../production/service.ts";
import type { ProjectService } from "../project/service.ts";
import type { PrompterService } from "../prompter/service.ts";
import type { PublicApiService } from "../public-api/service.ts";
import type { RundownService } from "../rundown/service.ts";
import type { SearchService } from "../search/service.ts";
import type { SharingService } from "../sharing/service.ts";
import type {
  ConnectionData,
  ConnectionHandler,
} from "../socket/connection.ts";
import { createConnectionHandler } from "../socket/handler.ts";
import type { TicketStore } from "../socket/tickets.ts";
import { syncError } from "../sync/errors.ts";
import { DEFAULT_LIMITS } from "../sync/ports.ts";
import { createSyncService } from "../sync/service.ts";
import type { SyncService, SyncSettings } from "../sync/ports.ts";
import type { WorkspaceService } from "../workspace/service.ts";
import { failure } from "./respond.ts";
import { hearRemovals } from "./routes/docs.ts";
import { answerMosRequest } from "./routes/mos.ts";
import { hearReplays } from "./routes/replay.ts";
import { ROUTES, handleAssetRoute } from "./routes/index.ts";
import { applySecurityHeaders, readBuildMeta } from "./security.ts";
import { serveStatic } from "./static.ts";

export interface RequestContext {
  /** The caller's address as the listener saw it; "" when it cannot tell. */
  remoteAddress: string;
  /** Asks the transport to turn this request into a socket that carries `data`; false when it is not an upgrade. */
  upgrade(data: ConnectionData): boolean;
}

/** Lazy per-locale demo workspace seeding seam (ADR 0098). */
export interface DemoLocaleSeed {
  /** Lazily seeds `locale` for `userId` when supported and authorised; returns the ready workspace ref or null. */
  ensure(locale: string, userId: string): Promise<WorkspaceRef | null>;
  /** Returns the seeded locale workspace ref for `userId` and `locale`, or null when unseeded/unsupported. */
  workspaceOf(userId: string, locale: string): WorkspaceRef | null;
  /** Every lazily seeded locale workspace id currently accessible to `userId`. */
  seededWorkspaceIds(userId: string): readonly string[];
}

export interface ServerConfig {
  http: {
    /** Exact `host:port` values this server answers to, e.g. `localhost:4747`. */
    allowedHosts: readonly string[];
    /** The address named to a visitor who used another host. */
    openUrl: string;
    /** The built web app; null or a missing directory serves the API only. */
    webDir: string | null;
  };
  auth: {
    signIn: SignInProvider;
    directory: Directory;
    sessions: SessionStore;
  };
  /** Null when the server is not in demo mode. */
  demo: {
    seedId(): string | null;
    control: ControlEndpoint | null;
    /** What the demo's control routes ask of the server; null: they answer not_found. */
    controls: DemoControls | null;
    /** False for a home whose documents are still being seeded; absent, every home is ready. */
    isHomeReady?: (home: string) => boolean;
    /** Optional lazy non-English demo studio seeder; absent disables locale studio hooks. */
    localeSeed?: DemoLocaleSeed | null;
    /** Optional sink for non-fatal locale seeding rejections during sign-in; omitted stays quiet. */
    onLocaleSeedError?: (error: unknown) => void;
  } | null;
  socket: {
    tickets: TicketStore;
    versions: ServerVersions;
    /** Origins of the app itself, e.g. `http://localhost:4747`. */
    allowedOrigins: readonly string[];
  };
  /** Null: every document frame is answered 4403, and the document routes answer not_found. */
  sync: SyncSettings | null;
  /** Absent: every history route answers not_found. */
  history?: HistoryService;
  /** Absent: every production route answers not_found. */
  production?: ProductionService;
  /** Absent: every comments route answers not_found. */
  comments?: CommentsService;
  /** Absent: every sharing route answers not_found. */
  sharing?: SharingService;
  /** Absent: every draft route answers not_found. */
  drafts?: DraftsService;
  /** Absent: every private-copy route answers not_found. */
  privateCopy?: PrivateCopyService;
  /** Absent: every driver route answers not_found. */
  driver?: DriverService;
  /** Absent: every project route answers not_found. */
  project?: ProjectService;
  /** Absent: every rundown route answers not_found. */
  rundown?: RundownService;
  /** Absent: every prompter route answers not_found. */
  prompter?: PrompterService;
  /** Absent: every MOS broadcast route answers not_found. */
  mos?: MosBridgeService;
  /** Absent: every Trash route answers not_found. */
  trash?: TrashService;
  /** Absent: every search route answers not_found. */
  search?: SearchService;
  /** Absent: every workspace route answers not_found. */
  workspace?: WorkspaceService;
  /** Absent: every notification route answers not_found. */
  notify?: NotificationsService;
  /** Absent: every public API route answers not_found. */
  publicApi?: PublicApiService;
  /** Optional override for project binary assets; created automatically from `sync.storage` when absent. */
  assets?: AssetsService;
}

/** What an app hands to its listener; this package never listens itself. */
export interface ManentServer {
  /** Null: the request was upgraded to a socket. */
  fetch(request: Request, context: RequestContext): Promise<Response | null>;
  connections: ConnectionHandler;
  /** Null when the configuration serves no document. */
  readonly sync: SyncService | null;
}

const BEARER = /^Bearer +(\S+)$/i;

/** How long a client waits before it asks again for a document whose home is being seeded. */
const SEEDING_RETRY_MS = 5000;

function userOf(request: Request, auth: ServerConfig["auth"]): Identity | null {
  const token = BEARER.exec(request.headers.get("authorization") ?? "")?.[1];
  const session = token === undefined ? null : auth.sessions.resolve(token);
  return session === null ? null : auth.directory.user(session.userId);
}

/** `service` as the socket reaches it: a SUBSCRIBE for a document in a home that is not ready is answered busy. */
function guardHomes(
  config: ServerConfig,
  settings: SyncSettings,
  service: SyncService,
): SyncService {
  const isReady = (docId: string): boolean => {
    const place = settings.storage.directory.placeOf(docId);
    if (place === null) return true;
    const { kind, id } = place.home;
    return config.demo?.isHomeReady?.(`${kind}:${id}`) !== false;
  };
  return {
    ...service,
    receive(peer, message) {
      if (message.type !== "SUBSCRIBE" || isReady(message.docId))
        return service.receive(peer, message);
      const doc = { docId: message.docId, generation: message.generation };
      peer.send(syncError("busy", doc, { retryAfterMs: SEEDING_RETRY_MS }));
    },
  };
}

export function createServer(config: ServerConfig): ManentServer {
  const allowedHosts = new Set(config.http.allowedHosts);
  const { webDir } = config.http;
  const { versions } = config.socket;
  const settings = config.sync;
  const sync =
    settings === null
      ? null
      : {
          service: createSyncService({
            ...settings,
            versions,
            draftReaders: settings.draftReaders ?? config.drafts,
          }),
          clock: settings.clock,
          limits: { ...DEFAULT_LIMITS, ...settings.limits },
        };
  const socketSync =
    settings === null || sync === null
      ? null
      : { ...sync, service: guardHomes(config, settings, sync.service) };
  if (sync !== null) hearRemovals(config, sync.service);
  if (sync !== null) hearReplays(config, sync.service);
  const assets: AssetsService | null =
    config.assets ??
    (settings !== null && settings.mode !== "relay"
      ? createAssetsService({
          storage: settings.storage,
          clock: settings.clock,
          draftReaders: settings.draftReaders ?? config.drafts,
        })
      : null);

  return {
    sync: sync?.service ?? null,
    connections: createConnectionHandler({
      tickets: config.socket.tickets,
      directory: config.auth.directory,
      versions,
      sync: socketSync,
      webBuildId: () => readBuildMeta(webDir)?.buildId ?? null,
    }),
    async fetch(request, peer) {
      const url = new URL(request.url);
      const isApi = url.pathname === "/api" || url.pathname.startsWith("/api/");
      const connectOrigins: string[] = [];
      if (allowedHosts.has(url.host)) {
        if (url.protocol === "https:") {
          connectOrigins.push(`wss://${url.host}`);
        } else {
          connectOrigins.push(`ws://${url.host}`, `wss://${url.host}`);
        }
      }
      if (config.demo?.control?.url) {
        try {
          connectOrigins.push(new URL(config.demo.control.url).origin);
        } catch {
          // ignore malformed control URL
        }
      }
      const finish = (response: Response | null): Response | null =>
        response === null
          ? null
          : applySecurityHeaders(response, {
              isApi,
              meta: readBuildMeta(webDir),
              connectOrigins,
            });
      if (!allowedHosts.has(url.host)) {
        if (isApi) return finish(failure("forbidden_host", 403));
        return finish(
          new Response(`Open Manent at ${config.http.openUrl}.`, {
            status: 403,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          }),
        );
      }
      const user = () => userOf(request, config.auth);
      const context = {
        request,
        peer,
        config,
        user,
        scriptImports: sync?.service.scriptImports ?? null,
      };
      const assetResponse = await handleAssetRoute(
        url.pathname,
        context,
        assets,
      );
      if (assetResponse !== null) return finish(assetResponse);
      const route = ROUTES.find(
        (r) => r.method === request.method && r.path === url.pathname,
      );
      if (route !== undefined) {
        return finish(await route.handle(context));
      }
      if (config.mos !== undefined) {
        const answered = await answerMosRequest(request, {
          mos: config.mos,
          user: () => userOf(request, config.auth),
        });
        if (answered !== null) return finish(answered);
      }
      const staticMethod =
        request.method === "GET" || request.method === "HEAD";
      if (isApi || !staticMethod || webDir === null)
        return finish(failure("not_found", 404));
      return finish(
        (await serveStatic(webDir, url.pathname, request)) ??
          failure("not_found", 404),
      );
    },
  };
}
