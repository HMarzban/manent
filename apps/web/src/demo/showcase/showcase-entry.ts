// Pure chapter-entry preparation & config application: async waiters, heavy-workspace readiness, connectivity recovery, doc flush and cleanup registration.
import type {
  ShowcaseChapter,
  ShowcaseEntry,
  ShowcaseRunnerPorts,
} from "@manent/demo";
import { STUDIO_PALETTE_IDS } from "@manent/settings";
import type { StudioPaletteId } from "@manent/settings";
import type { DocHandle } from "@manent/sync-client";
import { DEMO_WORDS, SHOWCASE_WORDS, resolveWordDomain } from "@manent/ui";
import type { Announcer } from "@manent/ui";
import type { QueryClient } from "@tanstack/react-query";
import { beginDemoAppearanceSuspend } from "../../boot/demo-appearance.ts";
import { runAppearanceTransition } from "../../screens/preferences/view-transition.ts";
import type { Environment, PersonServices } from "../../services/ports.ts";
import { showcaseActions } from "../../state/showcase.store.ts";
import type { ConnectionControl } from "../connection-transport.ts";
import { asPersonPath } from "../demo-actions.ts";
import { SERVER_STATUS_QUERY } from "../use-demo.ts";
import type { DemoControl } from "../use-demo.ts";
import { registerChapterCleanup } from "./chapter-cleanups.ts";
import type { ShowcaseOverrideKind } from "./chapter-cleanups.ts";
import type { ShowcasePointerHandle } from "./pointer-overlay.tsx";

const PERSON_WAIT_MS = 6_000;
const REVERT_FLUSH_MS = 8_000;

export type Scheduler = (fn: () => void, delayMs: number) => () => void;

export interface ShowcaseSessionHost {
  readonly environment: Environment;
  readonly queryClient: QueryClient;
  readonly announcer: Announcer;
  readonly initialServices: PersonServices;
  readonly connection: ConnectionControl | null;
  readonly control: DemoControl | null;
  readonly navigateHref: (href: string) => Promise<void>;
  readonly getPointer: () => ShowcasePointerHandle | null;
  readonly closePopovers: () => void;
}

/** Resolves after `ms` or immediately on `signal` abort, cleaning up its timer and listener. */
export function sleepAbortable(
  ms: number,
  signal: AbortSignal,
  schedule: Scheduler,
): Promise<void> {
  if (ms <= 0 || signal.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    let cancel: (() => void) | null = null;
    const finish = (): void => {
      if (done) return;
      done = true;
      signal.removeEventListener("abort", finish);
      cancel?.();
      cancel = null;
      resolve();
    };
    cancel = schedule(finish, ms);
    if (done) cancel();
    else signal.addEventListener("abort", finish, { once: true });
  });
}

/** Subscribes until `read()` yields non-null, `timeoutMs` expires, or `signal` aborts. */
export function waitWithSignal<T>(
  read: () => T | null,
  subscribe: (check: () => void) => () => void,
  timeoutMs: number,
  signal: AbortSignal,
  schedule: Scheduler,
  onTimeout: () => T | null = read,
): Promise<T | null> {
  const first = read();
  if (first !== null || signal.aborted) return Promise.resolve(first);
  return new Promise((resolve) => {
    let done = false;
    let unsub: (() => void) | null = null;
    let cancel: (() => void) | null = null;
    const finish = (value: T | null): void => {
      if (done) return;
      done = true;
      unsub?.();
      cancel?.();
      unsub = cancel = null;
      signal.removeEventListener("abort", onAbort);
      resolve(value);
    };
    const onAbort = (): void => finish(null);
    const check = (): void => {
      const val = read();
      if (val !== null) finish(val);
    };
    unsub = subscribe(check);
    if (done) return unsub();
    cancel = schedule(() => finish(onTimeout()), timeoutMs);
    if (done) return cancel();
    signal.addEventListener("abort", onAbort, { once: true });
    check();
  });
}

/** Extracts the document ID from `/s/<docId>` paths, or null for non-script routes. */
export function docIdFromPath(path: string): string | null {
  try {
    const p = new URL(path, "http://manent.invalid").pathname
      .split("/")
      .filter(Boolean);
    return p.length === 2 && p[0] === "s" ? (p[1] ?? null) : null;
  } catch {
    return null;
  }
}

/** True when a doc handle is offline or has synced every pending mutation and persisted it. */
export function isHandleFlushed(s: {
  readonly link: string;
  readonly synced: boolean;
  readonly waiting: number;
  readonly saved?: boolean;
}): boolean {
  return (
    s.link === "offline" || (s.synced && s.waiting === 0 && s.saved !== false)
  );
}

/** Opens `docId` briefly and waits until its pending revert edits flush (or `timeoutMs` / `signal` fires). */
export async function flushDocBeforeSwitch(
  services: PersonServices,
  docId: string,
  timeoutMs: number,
  signal: AbortSignal,
  schedule: Scheduler,
): Promise<void> {
  if (signal.aborted) return;
  let handle: DocHandle | null = null;
  try {
    handle = await services.openHandle(docId);
    if (signal.aborted || isHandleFlushed(handle.status.get())) return;
    const opened = handle;
    await waitWithSignal(
      () => (isHandleFlushed(opened.status.get()) ? true : null),
      (check) => opened.status.subscribe(check),
      timeoutMs,
      signal,
      schedule,
      () => true,
    );
  } catch {
  } finally {
    void handle?.close().catch(() => {});
  }
}

/** True when the 2,000-page `heavy` workspace has finished seeding and is ready for Chapter 10. */
export async function checkHeavyWorkspaceReady(
  services: PersonServices,
): Promise<boolean> {
  try {
    const res = await services.api.prepareTour("showcase-offline-scale");
    if (res.ok) return true;
    if (res.reason === "seeding") return false;
  } catch {}
  try {
    const me = await services.api.me();
    const heavy = me.ok && me.me.workspaces.find((w) => w.id === "heavy");
    return Boolean(heavy && heavy.seeding == null);
  } catch {
    return false;
  }
}

async function recoverConnectivity(
  host: ShowcaseSessionHost,
  needed: boolean,
  signal: AbortSignal,
): Promise<boolean> {
  if (!needed) return true;
  const { connection, control, queryClient, announcer } = host;
  if (connection?.mode.get() === "offline") connection.set("online");
  if (!control) return !signal.aborted;
  const queryKey = [SERVER_STATUS_QUERY, control.id];
  const cached = queryClient.getQueryData<string>(queryKey);
  if (cached !== "stopped" && cached !== "failed") return !signal.aborted;
  try {
    await control.client.start();
    if (signal.aborted) return false;
    await queryClient.invalidateQueries({ queryKey });
  } catch {
    const catalog = host.environment.i18n?.uiCatalog.get();
    const demoWords =
      catalog !== undefined ? resolveWordDomain(catalog, "demo") : DEMO_WORDS;
    announcer.announce(demoWords.serverRefused);
    return false;
  }
  return !signal.aborted;
}

/** Runs full chapter entry: fallback check, connectivity recovery, doc flush, navigation, person switch and cleanup registration. */
export async function prepareChapterEntry(p: {
  readonly chapter: ShowcaseChapter;
  readonly epoch: number;
  readonly signal: AbortSignal;
  readonly isStale: () => boolean;
  readonly getHost: () => ShowcaseSessionHost;
  readonly initialServices: PersonServices;
  readonly lastRequestedUserId: string | null;
  readonly pendingFlushDocs: Set<string>;
  readonly userOverrides: ReadonlySet<ShowcaseOverrideKind>;
  readonly onRouteTarget: (userId: string, docId: string | null) => void;
  readonly onCleanup: (cleanup: () => void) => void;
  readonly onSetIdaCapturer: (
    fn: ((id: string | null) => Promise<void>) | null,
  ) => void;
}): Promise<{ readonly useFallback: boolean } | null> {
  const { environment } = p.getHost();
  let activeServices = p.initialServices;
  let useFallback = false;
  let entry: ShowcaseEntry = p.chapter.entry;

  if (p.chapter.fallbackEntry) {
    const ready = await checkHeavyWorkspaceReady(activeServices);
    if (p.isStale()) return null;
    if (!ready) [entry, useFallback] = [p.chapter.fallbackEntry, true];
  }
  const needsRecovery =
    entry.userId !== activeServices.userId || entry.prepare !== null;
  const recovered = await recoverConnectivity(
    p.getHost(),
    needsRecovery,
    p.signal,
  );
  if (!recovered || p.isStale()) return null;
  if (entry.prepare !== null) {
    try {
      await activeServices.api.prepareTour(entry.prepare);
    } catch {}
    if (p.isStale()) return null;
  }
  const needsSwitch =
    entry.userId !== activeServices.userId ||
    (p.lastRequestedUserId !== null && p.lastRequestedUserId !== entry.userId);
  const toFlush = [...p.pendingFlushDocs];
  if (toFlush.length > 0) {
    if (p.getHost().connection?.mode.get() === "offline") {
      for (const id of toFlush) p.pendingFlushDocs.delete(id);
    } else {
      const { schedule } = environment;
      const flush = async (id: string): Promise<void> => {
        await flushDocBeforeSwitch(
          activeServices,
          id,
          REVERT_FLUSH_MS,
          p.signal,
          schedule,
        );
        // Only clear after an unaborted flush so rapid Prev/Next mashes never drop unflushed reverts.
        if (!p.signal.aborted && !p.isStale()) p.pendingFlushDocs.delete(id);
      };
      await Promise.all(toFlush.map(flush));
      if (p.isStale()) return null;
    }
  }
  const targetOpen =
    entry.open === "/" && p.chapter.id === "showcase-organise-studio"
      ? "/?w=medium"
      : entry.open;
  p.onRouteTarget(entry.userId, docIdFromPath(targetOpen));
  const href = needsSwitch
    ? asPersonPath(targetOpen, entry.userId)
    : targetOpen;
  await p.getHost().navigateHref(href);
  if (p.isStale()) return null;

  const switched = await waitWithSignal(
    () => {
      const cur = environment.personServices.get();
      return cur?.userId === entry.userId ? cur : null;
    },
    (check) => environment.personServices.subscribe(check),
    PERSON_WAIT_MS,
    p.signal,
    environment.schedule,
    () => environment.personServices.get(),
  );
  if (p.isStale()) return null;
  if (switched) activeServices = switched;
  if (useFallback) {
    const catalog = environment.i18n?.uiCatalog.get();
    const showcaseWords =
      catalog !== undefined
        ? resolveWordDomain(catalog, "showcase")
        : SHOWCASE_WORDS;
    showcaseActions.setHeavyFallback(true, false);
    p.getHost().announcer.announce(showcaseWords.sr.heavyPreparing);
  }
  const cleanup = registerChapterCleanup(p.chapter.id, {
    services: activeServices,
    now: environment.now,
    getConnection: () => p.getHost().connection,
    hasOverride: (kind) => p.userOverrides.has(kind),
    queueFlush: (docId) => void p.pendingFlushDocs.add(docId),
    setCaptureOriginalIda: p.onSetIdaCapturer,
  });
  if (cleanup) p.onCleanup(cleanup);
  showcaseActions.setPhase("playing", p.epoch);
  return { useFallback };
}

/** Applies declarative `setConfig` settings (connection, suspended appearance audition, script engine/paper) with epoch/abort guards. */
export function applyShowcaseSettingsPatch(p: {
  readonly patch: Parameters<ShowcaseRunnerPorts["setConfig"]>[0];
  readonly services: PersonServices;
  readonly connection: ConnectionControl | null;
  readonly activeDocId: string | null;
  readonly isLive: () => boolean;
}): void {
  const { patch, services } = p;
  const audition = (kind: "iris" | "crossfade", apply: () => void): void =>
    runAppearanceTransition({
      kind,
      mutate: () => {
        if (!p.isLive()) return;
        const resumePin = beginDemoAppearanceSuspend();
        try {
          apply();
        } finally {
          resumePin();
        }
      },
    });
  if (patch.connection !== undefined) p.connection?.set(patch.connection);
  if (patch.theme !== undefined) {
    const next = patch.theme;
    audition("iris", () => services.settings.set("appearance.theme", next));
  }
  const palettes: readonly string[] = STUDIO_PALETTE_IDS;
  if (patch.palette !== undefined && palettes.includes(patch.palette)) {
    const next = patch.palette as StudioPaletteId;
    audition("crossfade", () =>
      services.settings.set("appearance.palette", next),
    );
  }
  if (
    !p.activeDocId ||
    (patch.engineVersion === undefined && patch.paper === undefined)
  )
    return;
  const store = services.openScriptStore(p.activeDocId);
  if (patch.engineVersion !== undefined)
    store.set("script.engineVersion", patch.engineVersion);
  if (patch.paper !== undefined) {
    type PaperVal = ReturnType<typeof store.get<"script.paper">>;
    store.set("script.paper", patch.paper as PaperVal);
  }
}
