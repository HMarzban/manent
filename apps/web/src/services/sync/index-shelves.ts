// Each workspace's index as the Library holds it: opened from the device first when it is first asked for, read, and
// drawn into that workspace's lists.
import { StoreError } from "@manent/sync-client";
import type { DocHandle, DocSummary } from "@manent/sync-client";
import { indexDocId, workspaceHome } from "@manent/sync-protocol";
import type { WorkspaceRef } from "@manent/sync-protocol";
import { createValue } from "@manent/ui";
import type { Subscribable } from "@manent/ui";
import type {
  ContinueItem,
  LibraryLoadState,
  ProjectItem,
  ProjectKind,
} from "../ports.ts";
import type { PersonSync } from "./create-sync.ts";
import { DRAIN_PARALLEL, createFetcher } from "./drain.ts";
import {
  continueItems,
  nameOf,
  projectItems,
  readContinueMap,
  readWorkspace,
} from "./index-entries.ts";
import type {
  DocumentEntry,
  RowFacts,
  WorkspaceEntries,
} from "./index-entries.ts";
import { readPrivateDocument, readPrivateProject } from "./private-folder.ts";
import { liveMap } from "./private-index.ts";
import type { PrivateIndex } from "./private-index.ts";

type Value<T> = Subscribable<T> & { set(value: T): void };

/** One workspace's lists, and its index once it has opened. */
export interface Shelf {
  projects: Value<readonly ProjectItem[]>;
  continueList: Value<readonly ContinueItem[]>;
  loadState: Value<LibraryLoadState>;
  handle: Promise<DocHandle>;
  /** Settles once the index has been read. */
  ready: Promise<void>;
  /** Null until the index has opened. */
  opened: { handle: DocHandle; index: WorkspaceEntries } | null;
}

/** A document an index holds, and the workspace (or null for the person's Private folder) whose index holds it. */
export interface Found {
  workspaceId: string | null;
  entry: DocumentEntry;
  handle: DocHandle;
  kind: ProjectKind | null;
  mapName: "documents" | "private_folder";
}

export interface Shelves {
  /** The workspace's shelf; its index opens the first time it is asked for, and stays open. */
  shelf(workspaceId: string): Shelf;
  /** Opens the index of each workspace a document of this person may be in: the listed ones and their own. */
  openKnown(): void;
  /** The opened index that holds `docId`; null when none does. */
  find(docId: string): Found | null;
  /** Reads what the device's store holds again, then draws; once more when asked while it reads. */
  refresh(): Promise<void>;
  /** Draws every opened shelf's lists again, then tells `drawn`. */
  show(): void;
}

function findIn(
  shelves: ReadonlyMap<string, Shelf>,
  privateIndex: PrivateIndex,
  docId: string,
): Found | null {
  for (const [workspaceId, { opened }] of shelves) {
    const entry = opened?.index.documents.get(docId);
    if (entry === undefined || opened === null) continue;
    const kind = opened.index.projects.get(entry.projectId)?.kind ?? null;
    return {
      workspaceId,
      entry,
      handle: opened.handle,
      kind,
      mapName: "documents",
    };
  }
  const privateFolder = liveMap(privateIndex.handle, "private_folder");
  const entry = readPrivateDocument(privateFolder.get(docId));
  if (entry === null) return null;
  const kind =
    readPrivateProject(privateFolder.get(entry.projectId))?.kind ?? null;
  return {
    workspaceId: null,
    entry,
    handle: privateIndex.handle,
    kind,
    mapName: "private_folder",
  };
}

/** Keeps `shelf` to its index, opened, and says when the person has no access to it; `read` is told each change. */
function fill(
  shelf: Shelf,
  handle: DocHandle,
  signedIn: boolean,
  read: () => void,
): void {
  const maps = {
    projects: liveMap(handle, "projects"),
    documents: liveMap(handle, "documents"),
  };
  const update = (): void => {
    shelf.opened = { handle, index: readWorkspace(maps) };
    read();
  };
  const access = (): void => {
    const status = handle.status.get();
    // A new browser store can be empty until the first sync. Offline and cached lists remain usable.
    const awaitingFirstSync =
      signedIn &&
      status.neverSynced &&
      status.link !== "offline" &&
      status.wentOfflineAt === null &&
      status.nodeReady !== true;
    shelf.loadState.set(
      status.side.includes("access_removed") ||
        (awaitingFirstSync && status.side.includes("sign_in"))
        ? "problem"
        : awaitingFirstSync && status.side.length === 0
          ? "opening"
          : "cached",
    );
  };
  access();
  handle.status.subscribe(access);
  maps.projects.subscribe(update);
  maps.documents.subscribe(update);
  update();
}

/** The shelf of `workspaceId`, whose index opens from the device first; `read` is told each time it is read. */
function openShelf(
  sync: PersonSync,
  workspaceId: string,
  read: () => void,
): Shelf {
  const handle = sync.client.open(indexDocId("workspace", workspaceId), {
    create: {
      kind: "index",
      home: workspaceHome(workspaceId),
      workspaceId: null,
    },
  });
  const shelf: Shelf = {
    projects: createValue<readonly ProjectItem[]>([]),
    continueList: createValue<readonly ContinueItem[]>([]),
    loadState: createValue<LibraryLoadState>("opening"),
    handle,
    ready: handle.then(
      (opened) => fill(shelf, opened, sync.signedIn, read),
      () => shelf.loadState.set("problem"),
    ),
    opened: null,
  };
  return shelf;
}

/** A store closed under a reading, as when the tab's person changes, leaves the rows as last read; anything else is thrown. */
function keepRowsOnClose(error: unknown): void {
  if (!(error instanceof StoreError && error.code === "unavailable"))
    throw error;
}

/** Maximum missing documents eagerly prefetched when opening the Library, preventing storms on large workspaces. */
const MAX_EAGER_FETCH = 12;

/**
 * Rows say where each document is from what the device's store holds, read again as the indexes and the link change.
 * While the link is online, a bounded budget of missing documents is fetched in the background.
 */
export function createShelves(options: {
  sync: PersonSync;
  privateIndex: PrivateIndex;
  userId: string;
  workspaces: Subscribable<readonly WorkspaceRef[]>;
  localWorkspaceId: string | null;
  drawn: () => void;
}): Shelves {
  const { sync, privateIndex, userId } = options;
  const shelves = new Map<string, Shelf>();
  const budgeted = new Set<string>();
  let summaries: ReadonlyMap<string, DocSummary> = new Map();
  let refreshScheduled = false;
  const scheduleRefresh = (): void => {
    if (refreshScheduled) return;
    refreshScheduled = true;
    queueMicrotask(() => {
      refreshScheduled = false;
      void refresh().catch(keepRowsOnClose);
    });
  };
  const fetcher = createFetcher({
    client: sync.client,
    parallel: DRAIN_PARALLEL,
    ended: scheduleRefresh,
  });
  const show = (): void => {
    const facts: RowFacts = {
      userId,
      signedIn: sync.signedIn,
      online: sync.link.get().state === "online",
      summaries,
      fetched: fetcher.fetched,
      refused: fetcher.refused,
      continued: readContinueMap(privateIndex.continueMap),
      nameOf,
    };
    const eager: string[] = [];
    const eagerSet = new Set<string>();
    const perShelf: {
      projects: Value<readonly ProjectItem[]>;
      continueList: Value<readonly ContinueItem[]>;
      rows: ProjectItem[];
      continued: ContinueItem[];
    }[] = [];
    const reserve = (docId: string): void => {
      if (!budgeted.has(docId)) {
        if (budgeted.size >= MAX_EAGER_FETCH) return;
        budgeted.add(docId);
      }
      if (eagerSet.has(docId)) return;
      eagerSet.add(docId);
      eager.push(docId);
    };
    for (const [ws, { opened, projects, continueList }] of shelves) {
      if (opened === null) continue;
      const rows = projectItems(opened.index, facts);
      const continued = continueItems(ws, opened.index, facts);
      // prioritise recently opened Continue items ahead of older projects
      for (const { docId, place } of continued)
        if (place.kind === "fetching") reserve(docId);
      for (const { firstDocId, place } of rows)
        if (place.kind === "fetching" && firstDocId !== null)
          reserve(firstDocId);
      perShelf.push({ projects, continueList, rows, continued });
    }
    for (const { projects, continueList, rows, continued } of perShelf) {
      projects.set(
        rows.map((row) =>
          row.place.kind === "fetching" &&
          row.firstDocId !== null &&
          !budgeted.has(row.firstDocId)
            ? { ...row, place: { kind: "on_server" } }
            : row,
        ),
      );
      continueList.set(
        continued.map((item) =>
          item.place.kind === "fetching" && !budgeted.has(item.docId)
            ? { ...item, place: { kind: "on_server" } }
            : item,
        ),
      );
    }
    fetcher.fetch(eager);
    options.drawn();
  };
  // Opening a new script waits for a fresh listing. Later background fetches share the
  // next read, so they cannot keep that opening waiting until the whole Library is quiet.
  let reading: Promise<void> | null = null;
  let queued: Promise<void> | null = null;
  const readSummaries = async (): Promise<void> => {
    try {
      const listed = await sync.client.documents();
      summaries = new Map(listed.map((s) => [s.docId, s]));
      show();
    } finally {
      reading = null;
    }
  };
  const start = (): Promise<void> => {
    queued = null;
    reading = readSummaries();
    return reading;
  };
  const refresh = (): Promise<void> => {
    if (queued !== null) return queued;
    if (reading === null) return start();
    queued = reading.then(start, start);
    return queued;
  };
  const read = (): void => {
    show();
    scheduleRefresh();
  };
  const shelf = (ws: string): Shelf => {
    const known = shelves.get(ws);
    if (known !== undefined) return known;
    const opened = openShelf(sync, ws, read);
    shelves.set(ws, opened);
    return opened;
  };
  privateIndex.continueMap.subscribe(show);
  liveMap(privateIndex.handle, "private_folder").subscribe(show);
  privateIndex.onDevice.subscribe(scheduleRefresh);
  sync.link.subscribe(scheduleRefresh);
  return {
    shelf,
    openKnown() {
      for (const ref of options.workspaces.get()) shelf(ref.id);
      if (options.localWorkspaceId !== null) shelf(options.localWorkspaceId);
    },
    find: (docId) => findIn(shelves, privateIndex, docId),
    refresh,
    show,
  };
}
