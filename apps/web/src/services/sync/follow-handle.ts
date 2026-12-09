// What keeps an open document's status, facts, waiting changes and messages to its handle, loaded once a handle has opened.
import { scenesOf } from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import type { I18nFormatters } from "@manent/i18n";
import type { DocHandle, StoredEntry, ViewHandle } from "@manent/sync-client";
import type { RemovedDocResponse } from "@manent/sync-protocol";
import { messageFor } from "@manent/ui";
import type {
  MessageQueue,
  StateFact,
  StatusFacts,
  Subscribable,
  UiLocaleCatalog,
} from "@manent/ui";
import { historyEvents } from "../../history/history-events.ts";
import { watchTrashHandle } from "../../library/trash-api.ts";
import type { PersonSync } from "./create-sync.ts";
import { nameOf } from "./index-entries.ts";
import { toStatusFacts } from "./status-facts.ts";
import { trustEventsOf } from "./trust-events.ts";

/** What the document source needs of the review entries. */
export interface ReviewPort {
  openCount(docId: string): Subscribable<number>;
  /** Follows `doc` for the document's entries; the returned function stops. */
  follow(docId: string, doc: CrdtDoc): () => void;
}

/** What following a handle is given. */
export interface Following {
  review: ReviewPort;
  titles: (docId: string) => string;
  messages: MessageQueue;
  shell?: StatusFacts["shell"];
  now: () => number;
  schedule: (fn: () => void, delayMs: number) => () => void;
  removedInfo: (docId: string) => Promise<RemovedDocResponse | null>;
  /** Told each document once its handle has opened here; the returned function stops what it started. */
  opened: (docId: string, handle: DocHandle) => () => void;
  formatters?: () => I18nFormatters | undefined;
  uiCatalog?: () => UiLocaleCatalog | undefined;
}

type Value<T> = Subscribable<T> & { set(value: T): void };

export interface SceneWaiting {
  scene: string;
  count: number;
}

/** Each open document's values: what it shows before its handle opens, filled once it has. */
export interface Shown {
  status: Value<StatusFacts>;
  waitingByScene: Value<readonly SceneWaiting[]>;
  stateFacts: Value<readonly StateFact[]>;
  viewers: Value<number>;
}

/** An open document and the person's sync it is open in. */
interface Opened {
  docId: string;
  handle: DocHandle;
  sync: PersonSync;
  shown: Shown;
}

/** The waiting changes are grouped by scene at most this often. */
const WAITING_EVERY_MS = 250;

/** The same facts read at another time: nothing the status says has changed. */
const isSameStatus = (a: StatusFacts, b: StatusFacts): boolean =>
  Object.keys(a).every(
    (key) =>
      key === "now" || Object.is(Reflect.get(a, key), Reflect.get(b, key)),
  );

const NO_FACTS: readonly StateFact[] = Object.freeze([]);
const ROLE_COMMENT: readonly StateFact[] = Object.freeze([
  { kind: "role_comment" },
]);

/** The element ids of the own changes not yet acknowledged, each once. */
function waitingElements(entries: readonly StoredEntry[]): Set<string> {
  return new Set(
    entries.flatMap((e) =>
      e.kind === "update" && e.own && !e.acked ? e.elements : [],
    ),
  );
}

/** The waiting changes by scene, grouped again at most every WAITING_EVERY_MS once the count changes. */
function groupWaiting(options: Following, open: Opened): () => void {
  const { docId, handle, sync, shown } = open;
  let cancel: (() => void) | null = null;
  let groupedAt = Number.NEGATIVE_INFINITY;
  let count = -1;
  let runSeq = 0;
  const group = async (): Promise<void> => {
    const thisSeq = ++runSeq;
    if (handle.status.get().waiting === 0) {
      shown.waitingByScene.set([]);
      return;
    }
    const loaded = await sync.store.load(docId);
    if (thisSeq !== runSeq) return;
    const scenes = new Map<string, number>();
    const waiting = waitingElements(loaded?.entries ?? []);
    // one pass over the document: a script just opened waits on every one of its elements
    for (const scene of scenesOf(handle.doc(), waiting).values())
      if (scene !== null) scenes.set(scene, (scenes.get(scene) ?? 0) + 1);
    shown.waitingByScene.set(
      [...scenes]
        .map(([scene, n]) => ({ scene, count: n }))
        .toSorted((a, b) =>
          a.scene.localeCompare(b.scene, "en", { numeric: true }),
        ),
    );
  };
  const follow = (): void => {
    const { waiting } = handle.status.get();
    if (waiting === count || cancel !== null) return;
    count = waiting;
    const waitMs = Math.max(0, groupedAt + WAITING_EVERY_MS - options.now());
    cancel = options.schedule(() => {
      cancel = null;
      groupedAt = options.now();
      void group();
      follow();
    }, waitMs);
  };
  follow();
  const stop = handle.status.subscribe(follow);
  return () => {
    runSeq += 1;
    stop();
    cancel?.();
  };
}

/** Keeps `open.shown` to the handle's facts and tells its events; the returned function stops. */
export function followHandle(options: Following, open: Opened): () => void {
  const { docId, handle, sync, shown } = open;
  const toReview = options.review.openCount(docId);
  let view: ViewHandle | null = null;
  const show = (): void => {
    const role = view?.status.get().role ?? null;
    const facts = toStatusFacts({
      status: handle.status.get(),
      link: sync.link.get(),
      network: sync.network.get(),
      viewRole: role,
      viewLive: view?.status.get().live ?? false,
      offlineSinceAt: sync.offlineSince.get(),
      signedIn: sync.signedIn,
      shell: options.shell,
      toReview: toReview.get(),
      now: options.now(),
    });
    // a keystroke changes the handle's status as it is saved, which the status never says
    if (!isSameStatus(shown.status.get(), facts)) shown.status.set(facts);
    shown.stateFacts.set(role === "comment" ? ROLE_COMMENT : NO_FACTS);
  };
  const showViewers = (): void =>
    shown.viewers.set((view ?? handle).viewers.get());
  let stopView: (() => void) | null = null;
  const viewing = (next: ViewHandle | null): void => {
    stopView?.();
    view = next;
    const stops = [
      next?.status.subscribe(show),
      next?.viewers.subscribe(showViewers),
    ];
    stopView = () => {
      for (const stop of stops) stop?.();
    };
    show();
    showViewers();
  };
  let unfollow = options.review.follow(docId, handle.doc());
  viewing(handle.readOnly.get());
  const stops = [
    handle.readOnly.subscribe(viewing),
    handle.viewers.subscribe(showViewers),
    ...[
      handle.status,
      sync.link,
      sync.network,
      sync.offlineSince,
      toReview,
    ].map((source: Subscribable<unknown>) => source.subscribe(show)),
    handle.on((event) => {
      if (event.type !== "replaced") return;
      unfollow();
      unfollow = options.review.follow(docId, handle.doc());
    }),
    trustEventsOf({
      handle,
      title: () => options.titles(docId),
      removedInfo: options.removedInfo,
      lastSyncedAt: async () =>
        (await sync.store.load(docId))?.meta.lastSyncedAt ?? null,
      push: (event) =>
        options.messages.push(
          messageFor(event, { words: options.uiCatalog?.() }),
        ),
      formatters: options.formatters,
    }),
    historyEvents({
      handle,
      messages: options.messages,
      nameOf,
      viewerUserId: sync.userId,
      uiCatalog: options.uiCatalog,
      formatters: options.formatters,
    }),
    watchTrashHandle({
      docId,
      handle,
      userId: sync.userId,
      title: () => options.titles(docId),
      messages: options.messages,
      nameOf,
    }),
    groupWaiting(options, open),
    options.opened(docId, handle),
  ];
  return () => {
    for (const stop of stops) stop();
    stopView?.();
    unfollow();
  };
}
