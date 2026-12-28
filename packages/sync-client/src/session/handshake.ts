// One document's exchange with the server on the current connection: the subscription and
// the server's two steps, the outbox in flight, and what each ERROR ends.
import { CrdtUpdateError, readStateVector, updateMeta } from "@manent/crdt";
import { CODE } from "@manent/sync-protocol";
import type { DocumentMessage, Message } from "@manent/sync-protocol";
import type { ServerGate } from "../link/gate.ts";
import type { OutboxItem } from "../outbox/plan.ts";
import {
  ACK_TIMEOUT_MS,
  HANDSHAKE_TIMEOUT_MS,
  IN_FLIGHT,
} from "../ports/defaults.ts";
import type { Clock } from "../ports/ports.ts";
import { endingOf, notSubscribed, readRefusal } from "./refusals.ts";
import type { Ending } from "./refusals.ts";

type Subscribed = Extract<DocumentMessage, { type: "SUBSCRIBED" }>;
type ErrorMessage = Extract<Message, { type: "ERROR" }>;

/** What the exchange asks of its session. */
export interface HandshakeHost {
  /** What SUBSCRIBE and the client's step 1 carry. */
  subscription(): {
    generation: number;
    clientIds: number[];
    lastServerSeq: number;
    vector: Uint8Array;
  };
  /** The waiting entries after `afterSeq` that may be sent now, as items. */
  outbox(afterSeq: number): OutboxItem[];
  subscribed(message: Subscribed): void;
  /** A heal precedes the outbox. Its sequence cannot acknowledge waiting settings
   * or unsent entries, and is 0 when a setting is first. Null when no heal is due. */
  heal(
    serverVector: Uint8Array,
  ): { clientSeq: number; update: Uint8Array } | null;
  stepTwo(update: Uint8Array): void;
  update(update: Uint8Array): void;
  acknowledged(clientSeq: number, serverSeq: number): void;
  /** A setting refused for good; the subscription goes on. */
  refused(clientSeq: number, message: string): void;
  ended(ending: Ending): void;
  awareness(update: Uint8Array): void;
  probeConnection(): void;
  replaceConnection(reason: string): void;
}

/**
 * `subscribed`: SUBSCRIBED came on this connection. `merged`: step 2 arrived too.
 */
export interface Handshake {
  connect(send: (message: Message) => void, gate: ServerGate): void;
  disconnect(): void;
  subscribe(): void;
  /** Refresh an active subscription only. A pending creation will include all client IDs when it finishes. */
  resubscribe(): void;
  /** For a whole-state read, replace the connection if another SUBSCRIBE could still answer. */
  subscribeAfresh(): void;
  stop(): void;
  resume(): void;
  receive(message: DocumentMessage): void;
  error(message: ErrorMessage): void;
  /** The decoder skipped a frame of this document. */
  skipped(): void;
  /** Sends what the in-flight limit allows of the outbox. */
  pump(): void;
  sendAwareness(update: Uint8Array): void;
  /** Withdraw an outstanding or confirmed subscription, then stop. */
  close(): void;
  subscribed(): boolean;
  merged(): boolean;
}

const UTF8 = new TextEncoder();

/** False for bytes `read` refuses as not a whole update or state vector. */
function isWhole(
  bytes: Uint8Array,
  read: (bytes: Uint8Array) => unknown,
): boolean {
  try {
    read(bytes);
    return true;
  } catch (error) {
    if (error instanceof CrdtUpdateError) return false;
    throw error;
  }
}

type RetryReason = "skipped" | "timeout";
type Phase = "off" | "idle" | "handshake" | "live";

class Exchange implements Handshake {
  private send: ((message: Message) => void) | null = null;
  private gate: ServerGate = "ok";
  private phase: Phase = "off";
  private stopped = false;
  private generation = 0;
  private gotSubscribed = false;
  private retryReason: RetryReason | null = null;
  /** SUBSCRIBEs sent on this connection beyond the SUBSCRIBEDs received; an ERROR or GENERATION_MOVED may come unasked, so neither counts as an answer. */
  private unanswered = 0;
  /** The `clientSeq` of each push and setting sent and not yet answered, oldest first. */
  private inFlight: number[] = [];
  private sentThrough = 0;
  /** The server's step 1 on this subscription. */
  private serverVector: Uint8Array | null = null;
  /** The last presence asked to be sent: sent again whenever the subscription goes live, so a page opened before is seen. */
  private presence: Uint8Array | null = null;
  private cancel: (() => void) | null = null;
  private readonly docId: string;
  private readonly clock: Clock;
  private readonly host: HandshakeHost;

  constructor(options: { docId: string; clock: Clock; host: HandshakeHost }) {
    this.docId = options.docId;
    this.clock = options.clock;
    this.host = options.host;
  }

  connect(send: (message: Message) => void, gate: ServerGate): void {
    this.send = send;
    this.gate = gate;
    this.unanswered = 0;
    this.retryReason = null;
    this.phase = "idle";
  }

  disconnect(): void {
    this.send = null;
    this.end();
  }

  subscribe(): void {
    if (this.send === null || this.stopped) return;
    const { generation, vector, ...details } = this.host.subscription();
    const doc = { docId: this.docId, generation };
    this.generation = generation;
    this.gotSubscribed = false;
    this.serverVector = null;
    this.inFlight = [];
    this.sentThrough = 0;
    this.phase = "handshake";
    this.unanswered += 1;
    this.send({ type: "SUBSCRIBE", ...doc, mode: "edit", ...details });
    this.send({ type: "SYNC", ...doc, step: "step1", data: vector });
    this.arm(HANDSHAKE_TIMEOUT_MS, () => this.retryHandshake("timeout"));
  }

  resubscribe(): void {
    if (this.phase === "handshake" || this.phase === "live") this.restart();
  }

  private restart(): void {
    this.unsubscribe();
    this.subscribe();
  }

  subscribeAfresh(): void {
    if (this.unanswered > 0)
      this.host.replaceConnection("subscribe_unanswered");
    else this.restart();
  }

  stop(): void {
    this.stopped = true;
    this.end();
  }

  resume(): void {
    this.stopped = false;
  }

  receive(m: DocumentMessage): void {
    switch (m.type) {
      case "SUBSCRIBED":
        if (this.unanswered === 0) return;
        this.unanswered -= 1;
        if (this.phase !== "handshake") return;
        this.gotSubscribed = true;
        this.generation = m.generation;
        this.host.subscribed(m);
        this.arm(HANDSHAKE_TIMEOUT_MS, () => this.retryHandshake("timeout"));
        return;
      case "SYNC":
        this.sync(m);
        return;
      case "ACK":
        this.answered((clientSeq) => clientSeq <= m.clientSeq);
        this.host.acknowledged(m.clientSeq, m.serverSeq);
        this.pump();
        return;
      case "GENERATION_MOVED":
        this.end();
        this.host.ended({ type: "moved", newGeneration: m.newGeneration });
        return;
      case "AWARENESS":
        this.host.awareness(m.update);
        return;
      case "CONTROL": {
        const refusal =
          m.kind === "upstream_refused" ? readRefusal(m.data) : null;
        if (refusal !== null) this.refuse(refusal.clientSeq, refusal.message);
        return;
      }
      case "SUBSCRIBE":
      case "UNSUBSCRIBE":
      case "PUSH":
      case "SET":
      case "VIEW_SNAPSHOT":
      case "VIEW_PATCH":
        return;
      default:
        m satisfies never;
    }
  }

  error(m: ErrorMessage): void {
    if (m.code === CODE.SETTING_REFUSED && m.clientSeq !== null) {
      this.refuse(m.clientSeq, m.message);
      return;
    }
    // Step 1 follows SUBSCRIBE on the wire. Its refusal cannot shorten the server's retry delay.
    if (this.phase === "idle" && notSubscribed(m)) return;
    this.end();
    const ending = endingOf(m, this.gate);
    if (ending === null)
      this.arm(m.retryAfterMs ?? 1_000, () => this.subscribe());
    else this.host.ended(ending);
  }

  skipped(): void {
    if (this.phase === "handshake") this.retryHandshake("skipped");
  }

  pump(): void {
    if (this.phase !== "live" || this.stopped) return;
    for (const item of this.host.outbox(this.sentThrough)) {
      if (this.inFlight.length >= IN_FLIGHT) return;
      this.sendItem(item);
    }
  }

  sendAwareness(update: Uint8Array): void {
    this.presence = update;
    const { docId, generation } = this;
    if (this.phase === "live")
      this.send?.({ type: "AWARENESS", docId, generation, update });
  }

  close(): void {
    if (this.gotSubscribed || this.phase === "handshake") this.unsubscribe();
    this.stop();
  }

  subscribed(): boolean {
    return this.gotSubscribed;
  }

  merged(): boolean {
    return this.phase === "live";
  }

  private sync(m: Extract<DocumentMessage, { type: "SYNC" }>): void {
    if (!this.gotSubscribed) {
      if (this.phase !== "handshake" || this.generation !== 0) return;
      // The first exchange ended without permission to send. Retry once.
      // After a timeout, only a new step 1 distinguishes a retry from late data.
      const first = this.retryReason === null && this.unanswered === 1;
      const retried = this.retryReason === "timeout" && this.unanswered > 1;
      if ((m.step === "step2" && first) || (m.step === "step1" && retried))
        this.retryHandshake("skipped");
      return;
    }
    if (!isWhole(m.data, m.step === "step1" ? readStateVector : updateMeta)) {
      this.host.replaceConnection("bad_update");
      return;
    }
    if (m.step === "step1") {
      if (this.phase !== "handshake") return;
      this.serverVector = m.data;
      this.arm(HANDSHAKE_TIMEOUT_MS, () => this.retryHandshake("timeout"));
      return;
    }
    if (m.step === "update" || this.phase === "live") {
      // a step 2 while live answers a later SUBSCRIBE, and is merged as one, apart from the updates before it
      if (m.step === "update") this.host.update(m.data);
      else if (m.generation === this.generation) this.host.stepTwo(m.data);
      return;
    }
    if (this.phase !== "handshake") return;
    this.disarm();
    this.phase = "live";
    this.retryReason = null;
    const heal =
      this.serverVector === null ? null : this.host.heal(this.serverVector);
    // the outbox goes on after it in order; the pushes it resends are duplicates
    if (heal !== null)
      this.sendEntry({
        type: "PUSH",
        docId: this.docId,
        generation: this.generation,
        ...heal,
        heal: true,
      });
    this.host.stepTwo(m.data);
    this.pump();
    if (this.presence !== null) this.sendAwareness(this.presence);
  }

  /** Sends a push or a setting, and waits for its answer. */
  private sendEntry(message: Extract<Message, { type: "PUSH" | "SET" }>): void {
    this.send?.(message);
    this.inFlight.push(message.clientSeq);
    this.sentThrough = message.clientSeq;
    if (this.inFlight.length === 1) this.armAck();
  }

  private sendItem(item: OutboxItem): void {
    const { docId, generation } = this;
    const { clientSeq } = item;
    if (item.kind === "push")
      this.sendEntry({
        type: "PUSH",
        docId,
        generation,
        clientSeq,
        update: item.update,
        heal: false,
      });
    else
      this.sendEntry({
        type: "SET",
        docId,
        generation,
        clientSeq,
        key: item.key,
        value: UTF8.encode(item.value),
      });
  }

  /** A second missed frame replaces the link even if it answers the first probe. */
  private retryHandshake(reason: RetryReason): void {
    if (this.retryReason !== null) {
      this.disarm();
      this.host.replaceConnection("handshake_timeout");
      return;
    }
    this.retryReason = reason;
    this.restart();
    if (reason === "timeout") this.host.probeConnection();
  }

  private unsubscribe(): void {
    const { docId, generation } = this;
    this.send?.({ type: "UNSUBSCRIBE", docId, generation });
  }

  private refuse(clientSeq: number, message: string): void {
    this.answered((s) => s === clientSeq);
    this.host.refused(clientSeq, message);
  }

  /** Drops the answered entries from those in flight; the ACK timeout follows the oldest. */
  private answered(isAnswered: (clientSeq: number) => boolean): void {
    const oldest = this.inFlight[0];
    this.inFlight = this.inFlight.filter((clientSeq) => !isAnswered(clientSeq));
    if (this.inFlight[0] !== oldest) this.armAck();
  }

  private armAck(): void {
    if (this.inFlight.length === 0) this.disarm();
    else this.arm(ACK_TIMEOUT_MS, () => this.subscribe());
  }

  private arm(delayMs: number, fn: () => void): void {
    this.cancel?.();
    this.cancel = this.clock.schedule(fn, delayMs);
  }

  private disarm(): void {
    this.cancel?.();
    this.cancel = null;
  }

  private end(): void {
    this.disarm();
    this.inFlight = [];
    this.gotSubscribed = false;
    this.phase = this.send === null ? "off" : "idle";
  }
}

export function createHandshake(options: {
  docId: string;
  clock: Clock;
  host: HandshakeHost;
}): Handshake {
  return new Exchange(options);
}
