// The node's records: its signing key, the people chosen on this device, the documents it relays, and their hand-offs.
import type { HandoffRefusal, RecoveredItem } from "@manent/sync-client";

/** `handing_off`: the first sync has a key and a snapshot and has not been answered. `synced`: the server holds it. */
export type NodeDocState = "handing_off" | "synced";

export interface Handoff {
  docId: string;
  key: string;
  kind: string;
  home: string;
  workspaceId: string | null;
  snapshot: Uint8Array;
  startedAt: number;
  refused: HandoffRefusal | null;
}

/** A window's setting request kept until the first transfer is resolved. */
export interface HandoffSetting {
  docId: string;
  userId: string;
  deviceId: string;
  clientSeq: number;
  key: string;
  /** The request's JSON text, exactly as received. */
  value: string;
}

export interface Person {
  userId: string;
  name: string;
  wantsCloud: boolean;
  cloudToken: string | null;
  chosenAt: number;
}

export interface NodeRecords {
  /** 32 bytes, made once. */
  secret(): Uint8Array;
  person(userId: string): Person | null;
  savePerson(person: Person): void;
  people(): Person[];
  current(): { userId: string; nodeToken: string } | null;
  setCurrent(userId: string, nodeToken: string): void;
  docState(
    docId: string,
  ): { userId: string; state: NodeDocState; generation: number } | null;
  setDocState(
    docId: string,
    userId: string,
    state: NodeDocState,
    generation: number,
  ): void;
  /** Back to the node's own authority (a refused hand-off). */
  removeDoc(docId: string): void;
  docsOf(userId: string): { docId: string; state: NodeDocState }[];
  /** Text a follow of the server's document could not place: its overlaps and set-aside text. */
  addRecovered(
    docId: string,
    userId: string,
    items: readonly RecoveredItem[],
  ): void;
  recovered(docId: string): RecoveredItem[];
  /** The workspace a window named when it made the document on this device, kept until its hand-off starts. */
  setWorkspace(docId: string, workspaceId: string): void;
  /** Null when no window named one, or once the hand-off holds it. */
  workspaceOf(docId: string): string | null;
  hasHandoff(): boolean;
  handoff(docId: string): Handoff | null;
  /** A first sync records its owner and transfers the workspace in the snapshot transaction.
   * Only an unpaired older record can be superseded, under a fresh key. */
  startHandoff(
    handoff: Handoff,
    transfer?: { userId: string; previousKey: string | null },
  ): void;
  /** Only the active transfer's owner can add a request. An exact resend keeps its place. */
  holdSetting(item: HandoffSetting): void;
  /** Requests in arrival order, cleared with the transfer or the document's relay state. */
  heldSettings(docId: string): HandoffSetting[];
  /** Highest SET included at completion. Only consult this with a journal-scoped device ID. */
  lastHandoffSetting(docId: string, userId: string, deviceId: string): number;
  /** The window request copied to this one-based upstream journal position. */
  handoffSettingAt(
    docId: string,
    userId: string,
    upstreamSeq: number,
  ): { deviceId: string; clientSeq: number } | null;
  /** Keeps the row with its reason and removes the docs row, in one transaction. */
  refuseHandoff(docId: string, reason: HandoffRefusal): void;
  /** Removes the row and sets state "synced" with the server's generation, in one transaction. */
  finishHandoff(docId: string, generation: number): void;
  /** A raw store starts at its source. The node clears this active ID when the demo stops. */
  seedId(): string | null;
  /** The last known source of the desk, also while demo tracking is off. */
  sourceSeed(): string | null;
  /** Attach the runtime to its source or clear its active ID without deleting that source. */
  followSeed(active: boolean): void;
  /** Remember a confirmed source, or explicitly forget it with null. */
  setSeedId(seedId: string | null): void;
  demoDismissed(): boolean;
  setDemoDismissed(dismissed: boolean): void;
  close(): void;
}
