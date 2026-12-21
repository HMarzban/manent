// A document held by a tab that does not lead: its own copy, its edits posted to the leader and
// kept until saved, and everything else as the leader tells it.
import {
  ORIGIN_LOAD,
  ORIGIN_REMOTE,
  loadDoc,
  observeScript,
  scriptSettings,
} from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import { createCoalescer } from "../coalescer/coalescer.ts";
import type { Coalescer } from "../coalescer/coalescer.ts";
import { createSubscribable } from "../outbox/subscribable.ts";
import type {
  DocMeta,
  DocStatus,
  SideState,
  SyncClientPorts,
} from "../ports/ports.ts";
import type { DocEvent, DocHandle } from "../session/doc-handle.ts";
import { elementsOf } from "../session/edits.ts";
import type { UnsavedEdit } from "../session/edits.ts";
import { createViewerCount } from "../session/viewer-count.ts";
import type { TabBody } from "../tabs/messages.ts";
import { readEvent } from "../upstream/events.ts";
import type { UpstreamStatus } from "../upstream/status.ts";
import type { ViewHandle } from "../view/view.ts";
import { holdsEdit } from "./edit-receipts.ts";
import { TabRecovered } from "./tab-recovered.ts";

/** One document of a tab that does not lead, as its client drives it. */
export interface Follower {
  readonly handle: DocHandle;
  /** Resolves once the leader's state is loaded. */
  readonly loaded: Promise<void>;
  /** A leader is known: `open`, then every unsaved edit again under its `n`. */
  announce(): void;
  /** A message of the leader's about this document. */
  receive(body: TabBody): void;
  /** The tab now leads: its document and what the leader never saved. */
  detach(): { doc: CrdtDoc; unsaved: UnsavedEdit[] };
}

const OFFLINE: DocStatus = Object.freeze({
  saved: true,
  synced: false,
  waiting: 0,
  link: "offline",
  docSync: "local",
  wentOfflineAt: null,
  neverSynced: false,
  recovered: 0,
  side: [],
});

type Unsaved = UnsavedEdit & { generation: number; clientId: number };

/** What only the tab that leads can answer, as it holds the store. */
const BY_LEADER = Object.freeze({
  versions:
    "a device version is kept by the tab that leads, which holds the store",
});

interface FollowerOptions {
  docId: string;
  doc: CrdtDoc;
  create: DocMeta["create"];
  unsaved: UnsavedEdit[];
  ports: SyncClientPorts;
  writeSchema: number;
  /** The next `n` of an edit of this document, from the client's one allocator for it. */
  nextEdit(): number;
  post(body: TabBody): void;
  closed(): void;
}

class TabFollower implements Follower {
  readonly handle: DocHandle;
  readonly loaded: Promise<void>;
  private doc: CrdtDoc;
  /** The generation of the document this tab holds, as the leader names it. */
  private generation = 0;
  /** Each unsaved edit under its `n`, with the generation and the client ID of the document it was made in. */
  private readonly unsaved = new Map<number, Unsaved>();
  private readonly refused = new Set<number>();
  private readonly replayed = new Set<number>();
  private checking = false;
  private checkAgain = false;
  private leaderStatus: DocStatus = OFFLINE;
  private readonly recovered: TabRecovered;
  private readonly status = createSubscribable<DocStatus>(OFFLINE);
  private readonly settings = createSubscribable<
    Readonly<Record<string, unknown>>
  >({});
  private readonly viewers = createViewerCount();
  private readonly listeners = new Set<(event: DocEvent) => void>();
  private readonly awarenessListeners = new Set<(update: Uint8Array) => void>();
  private coalescer: Coalescer;
  private unobserve: () => void = () => {};
  private markLoaded: () => void = () => {};
  private readonly options: FollowerOptions;

  constructor(options: FollowerOptions) {
    this.options = options;
    this.doc = options.doc;
    this.recovered = new TabRecovered(options);
    const { clientId } = this.doc;
    for (const edit of options.unsaved)
      this.unsaved.set(options.nextEdit(), {
        ...edit,
        generation: 0,
        clientId,
      });
    this.loaded = new Promise((resolve) => {
      this.markLoaded = resolve;
    });
    this.coalescer = this.bind(this.doc);
    this.handle = this.handleOf(options.writeSchema);
    this.show();
  }

  announce(): void {
    const { docId, create } = this.options;
    this.options.post({
      t: "open",
      docId,
      clientId: this.doc.clientId,
      create,
    });
    for (const [n, edit] of this.unsaved) {
      this.replayed.add(n);
      this.options.post({ t: "edit", docId, n, ...edit });
    }
  }

  private confirm(n: number): void {
    this.unsaved.delete(n);
    this.replayed.delete(n);
    this.refused.delete(n);
  }

  /** Only a replay or a legacy refusal needs a second source of evidence.
   * Coalesce replies received during the same store read. */
  private async checkStore(): Promise<void> {
    this.checkAgain = true;
    if (this.checking) return;
    this.checking = true;
    try {
      while (this.checkAgain) {
        this.checkAgain = false;
        const loaded = await this.options.ports.store.load(this.options.docId);
        if (!loaded) continue;
        for (const n of [...this.replayed, ...this.refused]) {
          const edit = this.unsaved.get(n);
          if (edit && holdsEdit(loaded, edit.update)) this.confirm(n);
        }
        this.show();
      }
    } catch {
      // Without confirmation the tab must retain every outstanding edit.
    } finally {
      this.checking = false;
    }
  }

  receive(body: TabBody): void {
    switch (body.t) {
      case "state":
        this.generation = body.meta.generation;
        this.doc.applyUpdate(body.state, ORIGIN_LOAD);
        this.markLoaded();
        this.show();
        return;
      case "saved":
        // Older leaders could send a later receipt before an earlier write
        // committed. Only retire the numbered edit, never a whole prefix.
        if (!this.unsaved.has(body.n)) return;
        if (body.refused) this.refused.add(body.n);
        else if (this.replayed.has(body.n) || this.refused.has(body.n))
          void this.checkStore();
        else this.confirm(body.n);
        this.show();
        return;
      case "remote":
        this.coalescer.push(body.update, 0);
        if (this.coalescer.pending() === 1) this.showStatus();
        return;
      case "status":
        this.leaderStatus = body.status;
        if (body.status.saved && this.refused.size > 0) void this.checkStore();
        if (body.status.docSync === "local") this.viewers.ended();
        this.show();
        return;
      case "event": {
        const event = readEvent(body.event);
        if (event?.type === "control") this.viewers.control(event);
        if (event !== null) this.emit(event);
        return;
      }
      case "recovered":
        this.recovered.fileLeaders(body.items);
        return;
      case "replace":
        if (body.generation === this.generation) this.replace(body.state);
        else this.moved(body.state, body.generation);
        return;
      case "aw":
        for (const listener of this.awarenessListeners) listener(body.update);
        return;
      case "who":
      case "leader":
      case "open":
      case "close":
      case "edit":
      case "opened":
      case "reserve":
        return;
      default:
        body satisfies never;
    }
  }

  detach(): { doc: CrdtDoc; unsaved: UnsavedEdit[] } {
    this.unobserve();
    this.coalescer.dispose();
    return { doc: this.doc, unsaved: [...this.unsaved.values()] };
  }

  /** Server updates come through the leader and are applied as they are: set-aside text is the leader's to find. */
  private bind(doc: CrdtDoc): Coalescer {
    this.unobserve();
    this.unobserve = observeScript(doc, (report) => {
      if (report.origin === ORIGIN_LOAD || report.origin === ORIGIN_REMOTE)
        return;
      // nothing may throw into Yjs: what does is thrown again once the change is done
      try {
        this.edited({ update: report.update, elements: elementsOf(report) });
      } catch (error) {
        queueMicrotask(() => {
          throw error;
        });
      }
    });
    const { frames, clock } = this.options.ports;
    return createCoalescer({
      apply: (merged) => {
        doc.applyUpdate(merged, ORIGIN_REMOTE);
        this.show();
      },
      frames,
      clock,
    });
  }

  private edited(edit: UnsavedEdit): void {
    const n = this.options.nextEdit();
    const made = {
      ...edit,
      generation: this.generation,
      clientId: this.doc.clientId,
    };
    this.unsaved.set(n, made);
    const { docId } = this.options;
    this.options.post({ t: "edit", docId, n, ...made });
    this.show();
  }

  /** A recovery replaced the leader's document: this tab loads it under a client ID of its own, never the old one. */
  private replace(state: Uint8Array): void {
    const previous = this.load(state);
    const touched = new Set(
      [...this.unsaved.values()].flatMap((edit) => edit.elements),
    );
    this.recovered.fileUnsaved(previous, this.doc, touched);
    this.unsaved.clear();
    this.refused.clear();
    this.replayed.clear();
    this.announce();
    this.show();
    this.emit({ type: "replaced", reason: "rejected" });
  }

  /**
   * A move replaced the leader's document. The edits this tab made in the old
   * one are the leader's to carry over, so they wait for `saved` as before.
   */
  private moved(state: Uint8Array, generation: number): void {
    this.load(state);
    this.generation = generation;
    const { docId } = this.options;
    const { clientId } = this.doc;
    this.options.post({ t: "opened", docId, generation, clientId });
    this.show();
    this.emit({ type: "replaced", reason: "generation" });
  }

  /** The leader's document, bound in place of this tab's under a client ID of its own; returns the one it replaced. */
  private load(state: Uint8Array): CrdtDoc {
    const clientId = this.freshClientId();
    this.coalescer.dispose();
    const previous = this.doc;
    this.doc = loadDoc(state, { clientId });
    this.coalescer = this.bind(this.doc);
    return previous;
  }

  /** A client ID other than the one this tab writes under. */
  private freshClientId(): number {
    const { random } = this.options.ports;
    let clientId = random.clientId();
    while (clientId === this.doc.clientId) clientId = random.clientId();
    return clientId;
  }

  private show(): void {
    this.showStatus();
    this.settings.set(scriptSettings(this.doc).entries());
  }

  /** A following window can be a frame behind the leader, even with no cloud connection. */
  private showStatus(): void {
    const base = this.leaderStatus;
    const side: SideState[] =
      this.refused.size > 0
        ? [...new Set([...base.side, "not_saved" as const])]
        : [...base.side];
    const pending = this.coalescer.pending() > 0;
    this.status.set({
      ...base,
      saved: base.saved && this.unsaved.size === 0,
      synced: base.synced && !pending,
      docSync: pending && base.synced ? "syncing" : base.docSync,
      ...(pending && base.nodeReady ? { nodeReady: false } : {}),
      side,
    });
  }

  private emit(event: DocEvent): void {
    for (const listener of this.listeners) listener(event);
  }

  private handleOf(writeSchema: number): DocHandle {
    const { docId } = this.options;
    const post = this.options.post;
    return {
      docId,
      doc: () => this.doc,
      status: this.status,
      recovered: this.recovered.view,
      settings: this.settings,
      writeSchema: createSubscribable(writeSchema),
      readOnly: createSubscribable<ViewHandle | null>(null),
      upstream: createSubscribable<UpstreamStatus | null>(null),
      viewers: this.viewers.value,
      on: (listener) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
      },
      setSetting: () => {
        throw new RangeError(
          "a setting is requested from the tab that leads, and the tab protocol carries no request",
        );
      },
      holdRemote: () => this.coalescer.hold(),
      releaseRemote: () => this.coalescer.release(),
      sendAwareness: (update) => post({ t: "aw", docId, update }),
      onAwareness: (listener) => {
        this.awarenessListeners.add(listener);
        return () => this.awarenessListeners.delete(listener);
      },
      saveVersion: () => Promise.reject(new RangeError(BY_LEADER.versions)),
      nameVersion: () => Promise.reject(new RangeError(BY_LEADER.versions)),
      restoreLocally: () => Promise.reject(new RangeError(BY_LEADER.versions)),
      deviceVersions: () => Promise.reject(new RangeError(BY_LEADER.versions)),
      lastServerSeq: () => null,
      adoptClientIds: () => {
        throw new RangeError(
          "client IDs are adopted by the tab that leads, which holds the store",
        );
      },
      reserveClientId: () => {
        const clientId = this.freshClientId();
        post({ t: "reserve", docId, clientId });
        return Promise.resolve(clientId);
      },
      close: async () => {
        post({ t: "close", docId });
        this.detach();
        this.options.closed();
      },
    };
  }
}

export function createFollower(options: FollowerOptions): Follower {
  return new TabFollower(options);
}
