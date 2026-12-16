// One document's meta and stored entries, kept in memory and written through to the store. A
// refused write leaves the session working in memory, and one refused because another tab now
// leads gives the lead up.
import { updateMeta } from "@manent/crdt";
import { planOutbox } from "../outbox/plan.ts";
import type { OutboxItem } from "../outbox/plan.ts";
import { WaitingChanges } from "../outbox/waiting.ts";
import { LOCAL_CHECKPOINT_EVERY } from "../ports/defaults.ts";
import { StoreError } from "../ports/ports.ts";
import type {
  DeviceVersion,
  DocMeta,
  LoadedDocument,
  LocalStore,
  Random,
  RecoveredItem,
  StoredEntry,
  StoredSetting,
  StoredUpdate,
} from "../ports/ports.ts";
import { offerVersions } from "../recovery/versions.ts";
import type { UnsavedEdit } from "./edits.ts";
import { openingMeta, serverEntry, settingEntry } from "./journal-meta.ts";
import { JournalWrites } from "./journal-writes.ts";
import type { SendDelay } from "./journal-writes.ts";

/**
 * Entries stay ordered until acknowledged and applied. A refusing store keeps
 * work in memory. Only settled writes are sent, in order.
 */
export interface Journal {
  readonly meta: DocMeta;
  readonly entries: readonly StoredEntry[];
  readonly storeRefusing: boolean;
  readonly memoryOnly: boolean;
  /** Stores a new document (`loaded` null), or takes the store's refusal to load one. */
  open(loaded: LoadedDocument | StoreError | null): Promise<void>;
  /** The Recovered text the store holds; none when it refuses to give it. */
  loadRecovered(): Promise<RecoveredItem[]>;
  /** Settles once every write started so far has. */
  written(): Promise<unknown>;
  /** A Yjs client ID this device never used for the document, and not `taken`. */
  freshClientId(taken: number | null, random: Random): number;
  patch(patch: Partial<DocMeta>): void;
  /** As `patch`, taken in only once the store holds it; false when the store refused it or nothing is written. */
  commit(patch: Partial<DocMeta>): Promise<boolean>;
  /** An own edit; resolves once its write has settled. */
  appendOwn(edit: UnsavedEdit): Promise<void>;
  /** A server update, `applied` when it is in the document already; returns its local sequence. */
  appendServer(update: Uint8Array, applied: boolean): number;
  /** A setting requested here; `value` is JSON text. */
  appendSetting(key: string, value: string): StoredSetting;
  scheduleRelay?: SendDelay;
  /** The entries up to `clientSeq` are acknowledged; the meta notes it in the same write, with `syncedAt` unless null. */
  acknowledge(
    clientSeq: number,
    serverSeq: number,
    syncedAt: number | null,
  ): void;
  /** During recovery only the settings covered by the acknowledgement can be retired. */
  acknowledgeSettings(through: number): void;
  /** Removes one settled setting, without notifying the caller's listeners. */
  refuse(clientSeq: number): StoredSetting | null;
  /** Every server update up to `through` is in the document; true when any was still unapplied. */
  applied(through: number): boolean;
  /** Stores `items` as Recovered text, with the server entries up to `through` marked applied. */
  markApplied(through: number, items: RecoveredItem[]): void;
  /** A recovery's new start: `state` and `meta` replace what is stored, `items` are filed, and only waiting settings stay. */
  reset(state: Uint8Array, meta: DocMeta, items: RecoveredItem[]): void;
  /** Background snapshots may ignore a refusal. Explicit saves must check it. */
  addVersion(version: DeviceVersion): Promise<void | StoreError>;
  /** Offers every device version not yet uploaded. */
  offer(upload: (version: DeviceVersion) => Promise<boolean>): void;
  /** The `clientSeq` a heal push takes now: below every waiting setting and every entry whose write has not settled. */
  healSeq(): number;
  /** The waiting entries after `afterSeq` that may be sent now, as items. */
  outbox(afterSeq: number): OutboxItem[];
  waiting(): number;
  /** The own updates not yet acknowledged, by `localSeq`. */
  waitingUpdates(): StoredUpdate[];
  /** Own entries and settings whose write has not settled. */
  unsavedWrites(): number;
  prune(): void;
  /** The tab no longer leads: nothing more is written, and the own edits whose write never settled are given back. */
  detach(): UnsavedEdit[];
}

interface JournalOptions {
  relayPause?(): DocMeta["relayPause"];
  docId: string;
  store: LocalStore;
  loaded: LoadedDocument | null;
  create: DocMeta["create"];
  stored(update: Uint8Array): void;
  changed(): void;
  sendable(): void;
  lostLead(): void;
  checkpoint(): { state: Uint8Array; synced: boolean };
  append(entry: StoredEntry): Promise<void>;
}

class StoreJournal implements Journal {
  meta: DocMeta;
  entries: StoredEntry[];
  storeRefusing = false;
  memoryOnly = false;
  private nextLocalSeq: number;
  /** Own entries and settings whose store write has not settled: nothing after the first is sent. */
  private readonly unsettled = new Set<number>();
  private leadLost = false;
  private readonly writes = new JournalWrites((error) => this.failed(error));
  private sinceCheckpoint = 0;
  private readonly changes = new WaitingChanges();
  private firstUnapplied: number | null = null;
  private readonly docId: string;
  private readonly store: LocalStore;
  private readonly options: JournalOptions;

  constructor(options: JournalOptions) {
    const { docId, loaded } = options;
    this.options = options;
    this.docId = docId;
    this.store = options.store;
    this.meta = openingMeta(docId, options.create, loaded?.meta);
    this.entries = loaded?.entries ?? [];
    let maxSeq = loaded?.checkpoint?.throughLocalSeq ?? 0;
    for (const e of this.entries) {
      if (e.localSeq > maxSeq) maxSeq = e.localSeq;
      this.track(e);
    }
    this.nextLocalSeq = maxSeq + 1;
  }

  async open(loaded: LoadedDocument | StoreError | null): Promise<void> {
    if (loaded instanceof StoreError) this.failed(loaded);
    this.memoryOnly = this.storeRefusing;
    if (loaded === null) await this.persist(() => this.store.create(this.meta));
    else if (
      !(loaded instanceof StoreError) &&
      loaded.meta.create !== this.meta.create
    )
      await this.persist(() =>
        this.store.patchMeta(this.docId, { create: this.meta.create }),
      );
    // a document the store could not create takes no writes: it lives in memory
    this.memoryOnly = this.storeRefusing;
  }

  loadRecovered(): Promise<RecoveredItem[]> {
    return this.store.recovered(this.docId).catch((error: unknown) => {
      this.failed(error);
      return [];
    });
  }

  written(): Promise<unknown> {
    return this.writes.written();
  }

  freshClientId(taken: number | null, random: Random): number {
    const used = new Set([...this.meta.clientIds, taken]);
    let clientId = random.clientId();
    while (used.has(clientId)) clientId = random.clientId();
    return clientId;
  }

  patch(patch: Partial<DocMeta>): void {
    this.meta = { ...this.meta, ...patch };
    void this.persist(() => this.store.patchMeta(this.docId, patch));
    this.options.changed();
  }

  async commit(patch: Partial<DocMeta>): Promise<boolean> {
    const refusal = await this.persist(() =>
      this.store.patchMeta(this.docId, patch),
    );
    if (refusal !== undefined) return false;
    this.meta = { ...this.meta, ...patch };
    this.options.changed();
    return true;
  }

  appendOwn(edit: UnsavedEdit): Promise<void> {
    return this.append({
      kind: "update",
      localSeq: this.nextLocalSeq++,
      update: edit.update,
      own: true,
      acked: false,
      applied: true,
      elements: edit.elements,
    });
  }

  appendServer(update: Uint8Array, applied: boolean): number {
    const localSeq = this.nextLocalSeq++;
    this.append(serverEntry(localSeq, update, applied));
    return localSeq;
  }

  scheduleRelay?: SendDelay;
  appendSetting(key: string, value: string): StoredSetting {
    const entry = settingEntry(this.nextLocalSeq++, key, value);
    this.append(entry);
    return entry;
  }

  acknowledge(
    clientSeq: number,
    serverSeq: number,
    syncedAt: number | null,
  ): void {
    const isNew = (e: StoredEntry): boolean =>
      !e.acked && e.localSeq <= clientSeq;
    const ackedClocks = { ...this.meta.ackedClocks };
    for (const e of this.entries)
      if (e.kind === "update" && e.own && isNew(e))
        for (const { clientId, toClock } of updateMeta(e.update))
          ackedClocks[clientId] = Math.max(ackedClocks[clientId] ?? 0, toClock);
    this.entries = this.entries.map((e) => {
      if (!isNew(e)) return e;
      this.changes.remove(e);
      return { ...e, acked: true };
    });
    this.prune();
    const patch: Partial<DocMeta> = {
      lastServerSeq: Math.max(this.meta.lastServerSeq, serverSeq),
      ackedClocks,
      neverSynced: false,
      ...(syncedAt === null ? {} : { lastSyncedAt: syncedAt }),
    };
    this.meta = { ...this.meta, ...patch };
    void this.persist(() =>
      this.store.acknowledge(this.docId, clientSeq, patch),
    );
  }

  acknowledgeSettings(through: number): void {
    for (const e of this.entries)
      if (e.kind === "set" && !e.acked && e.localSeq <= through)
        this.refuse(e.localSeq);
  }

  refuse(clientSeq: number): StoredSetting | null {
    const entry = this.entries.find(
      (e): e is StoredSetting => e.kind === "set" && e.localSeq === clientSeq,
    );
    if (entry === undefined) return null;
    this.entries = this.entries.filter((e) => e !== entry);
    this.changes.remove(entry);
    void this.persist(() => this.store.refuse(this.docId, clientSeq));
    return entry;
  }

  applied(through: number): boolean {
    if (this.firstUnapplied === null || this.firstUnapplied > through)
      return false;
    this.firstUnapplied = null;
    let changed = false;
    this.entries = this.entries.map((e) => {
      if (e.kind !== "update" || e.applied) return e;
      if (e.own || e.localSeq > through) {
        this.firstUnapplied ??= e.localSeq;
        return e;
      }
      changed = true;
      return { ...e, applied: true };
    });
    if (changed) this.prune();
    return changed;
  }

  markApplied(through: number, items: RecoveredItem[]): void {
    if (through === 0 && items.length === 0) return;
    void this.persist(() => this.store.markApplied(this.docId, through, items));
  }

  reset(state: Uint8Array, meta: DocMeta, items: RecoveredItem[]): void {
    const pause = this.options.relayPause?.();
    if (pause) meta = { ...meta, relayPause: pause };
    this.markApplied(0, items);
    void this.persist(() => this.store.reset(this.docId, state, meta), !!pause);
    this.meta = meta;
    this.entries = this.entries.filter((e) => e.kind === "set" && !e.acked);
    this.changes.keepSettings();
    this.firstUnapplied = null;
  }

  addVersion(version: DeviceVersion): Promise<void | StoreError> {
    return this.persist(() => this.store.addVersion(version));
  }

  offer(upload: (version: DeviceVersion) => Promise<boolean>): void {
    void this.persist(() => offerVersions(this.store, this.docId, upload));
  }

  healSeq(): number {
    let first = this.writes.firstBlocked(this.unsettled, this.nextLocalSeq);
    for (const e of this.entries)
      if (e.kind === "set" && !e.acked && e.localSeq < first)
        first = e.localSeq;
    return first - 1;
  }

  outbox(afterSeq: number): OutboxItem[] {
    if (this.writes.blocked) return [];
    const first = this.writes.firstBlocked(this.unsettled);
    return planOutbox(
      this.entries.filter((e) => e.localSeq > afterSeq && e.localSeq < first),
    );
  }

  waiting(): number {
    return this.changes.count;
  }

  waitingUpdates(): StoredUpdate[] {
    return this.entries.filter(
      (e): e is StoredUpdate => e.kind === "update" && e.own && !e.acked,
    );
  }

  unsavedWrites(): number {
    return this.unsettled.size;
  }

  // acknowledged and applied entries are in the store and the document: nothing here needs them
  prune(): void {
    this.entries = this.entries.filter(
      (e) => !e.acked || (e.kind === "update" && !e.applied),
    );
  }

  detach(): UnsavedEdit[] {
    this.memoryOnly = true;
    return this.entries.flatMap((e) =>
      e.kind === "update" && e.own && this.unsettled.has(e.localSeq)
        ? [{ update: e.update, elements: e.elements }]
        : [],
    );
  }

  private track(entry: StoredEntry): void {
    this.changes.add(entry);
    if (entry.kind === "update" && !entry.applied)
      this.firstUnapplied ??= entry.localSeq;
  }

  /** Stored at once and resolved once the write has settled; every update is told to `stored`. */
  private append(entry: StoredEntry): Promise<void> {
    this.entries.push(entry);
    this.track(entry);
    if (entry.kind === "update") this.options.stored(entry.update);
    const waits = entry.kind === "set" || entry.own;
    if (waits) this.unsettled.add(entry.localSeq);
    const schedule = this.scheduleRelay;
    if (waits && schedule)
      this.writes.hold(entry.localSeq, schedule, this.options.sendable);
    const settled = this.persist(() => this.options.append(entry)).then(() => {
      if (!waits || this.leadLost) return;
      this.unsettled.delete(entry.localSeq);
      this.options.sendable();
    });
    if (++this.sinceCheckpoint < LOCAL_CHECKPOINT_EVERY) return settled;
    this.sinceCheckpoint = 0;
    // the state holds every entry up to the first server update not yet applied
    const through =
      this.firstUnapplied === null ? entry.localSeq : this.firstUnapplied - 1;
    const { state, synced } = this.options.checkpoint();
    void this.persist(() =>
      this.store.checkpoint(this.docId, state, through, synced),
    );
    return settled;
  }

  private persist(write: () => Promise<void>, replacing = false) {
    if (this.memoryOnly || this.writes.blocked)
      return Promise.resolve(new StoreError("unavailable"));
    return this.writes.add(write, replacing);
  }

  /** A refused write: work goes on in memory, and the status says it is not saved. `lost_lead`: another tab leads, and from then on no entry settles, so that each is given back when this tab follows. */
  private failed(error: unknown): StoreError {
    if (!(error instanceof StoreError)) throw error;
    this.leadLost ||= error.code === "lost_lead";
    if (this.leadLost) this.options.lostLead();
    else {
      this.storeRefusing = true;
      this.options.changed();
    }
    return error;
  }
}

export function createJournal(options: JournalOptions): Journal {
  return new StoreJournal(options);
}
