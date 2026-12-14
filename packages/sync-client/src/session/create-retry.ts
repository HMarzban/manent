// Retrying POST /api/docs on transient unreachable failures while the link stays open.
import { ConnectError } from "../ports/ports.ts";
import type { Clock, DocMeta, Transport } from "../ports/ports.ts";

const INITIAL_DELAY_MS = 500;
const MAX_DELAY_MS = 5_000;

export interface CreateRetryCallbacks {
  stillCurrent(): boolean;
  onCreated(): void;
  onRefused(reason: "deleted" | "access_removed" | "sign_in"): void;
}

/** Retries `transport.createDocument` with bounded backoff on transient unreachable errors until cancelled. */
export class CreateRetry {
  private cancelTimer: (() => void) | null = null;
  private run = 0;

  constructor(
    private readonly docId: string,
    private readonly transport: Transport,
    private readonly clock: Clock,
  ) {}

  start(
    create: NonNullable<DocMeta["create"]>,
    callbacks: CreateRetryCallbacks,
    attempt = 0,
  ): void {
    this.cancel();
    const run = this.run;
    const request = { docId: this.docId, ...create };
    this.transport.createDocument(request).then(
      (result) => {
        if (run !== this.run || !callbacks.stillCurrent()) return;
        if (result.ok) callbacks.onCreated();
        else
          callbacks.onRefused(
            result.code === "deleted" ? "deleted" : "access_removed",
          );
      },
      (error: unknown) => {
        if (!(error instanceof ConnectError)) throw error;
        if (run !== this.run || !callbacks.stillCurrent()) return;
        if (error.code === "sign_in") return callbacks.onRefused("sign_in");
        const delayMs = Math.min(MAX_DELAY_MS, INITIAL_DELAY_MS * 2 ** attempt);
        this.cancelTimer = this.clock.schedule(() => {
          this.cancelTimer = null;
          if (run === this.run && callbacks.stillCurrent())
            this.start(create, callbacks, attempt + 1);
        }, delayMs);
      },
    );
  }

  cancel(): void {
    this.run += 1;
    this.cancelTimer?.();
    this.cancelTimer = null;
  }
}
