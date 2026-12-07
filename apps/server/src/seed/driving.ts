// What every action of the seed driver reaches the server with: a person's routes, socket, ids and keys.
import { ORIGIN_REMOTE, createDoc, mergeUpdates } from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import { SeedDriverError } from "@manent/demo";
import type { SeedCapability } from "@manent/demo";
import type { Clock } from "@manent/server-core";
import { seedCapabilities } from "./capabilities.ts";
import type { LiveTarget } from "./driver.ts";
import { isFields, openSeamLink } from "./link.ts";
import type { SeamLink } from "./link.ts";
import { callRoute } from "./server.ts";
import type { SeedClock, SeedServer } from "./server.ts";

export type Route = { method: "GET" | "POST"; path: string; body?: unknown };

/** What every action of the driver reaches the server with. */
export interface Driving {
  readonly target: SeedServer | LiveTarget;
  readonly capabilities: ReadonlySet<SeedCapability>;
  /** A route as `userId`: the body of its 200 answer; any other answer is refused. */
  call(userId: string, route: Route): Promise<unknown>;
  /** The person's one socket, opened on first use. */
  link(userId: string): Promise<SeamLink>;
  bytes(count: number): Uint8Array;
  /** A Yjs client id: an unsigned 32-bit integer above 0. */
  clientId(): number;
  /** A request key: 32 lower-case hex characters. */
  key(): string;
  /** Runs the seed clock's due timers; nothing on the live server, whose timers run by themselves. */
  runDue(): Promise<void>;
}

const KEY_BYTES = 16;
const UINT32 = 4_294_967_296;

export const isSeedClock = (clock: Clock): clock is SeedClock =>
  "set" in clock && "runDue" in clock;

const hex = (byte: number): string => byte.toString(16).padStart(2, "0");

/** Subscribes `userId` to `docId`, runs `fn` capturing its CRDT update, pushes it, and unsubscribes. */
export async function pushDoc<T>(
  d: Driving,
  userId: string,
  docId: string,
  fn: (doc: CrdtDoc) => T,
): Promise<T> {
  const link = await d.link(userId);
  const doc = createDoc({ clientId: d.clientId() });
  let subscribed = false;
  try {
    const { state } = await link.subscribe(docId, doc.clientId);
    subscribed = true;
    doc.applyUpdate(state, ORIGIN_REMOTE);
    const made: Uint8Array[] = [];
    const stop = doc.subscribe((update) => made.push(update));
    let result: T;
    try {
      result = fn(doc);
    } finally {
      stop();
    }
    if (made.length > 0) await link.push(docId, mergeUpdates(made));
    return result;
  } finally {
    if (subscribed) await link.unsubscribe(docId);
    doc.destroy();
    await d.runDue();
  }
}

export function createDriving(
  target: SeedServer | LiveTarget,
  random: () => number,
  onMutate?: () => void,
): Driving {
  const tokens = new Map<string, string>();
  const links = new Map<string, Promise<SeamLink>>();
  const bytes = (count: number) =>
    Uint8Array.from({ length: count }, () => Math.floor(random() * 256));
  const tokenOf = (userId: string): string => {
    const token = tokens.get(userId) ?? target.sessions.issue(userId);
    tokens.set(userId, token);
    return token;
  };
  return {
    target,
    capabilities: seedCapabilities(target),
    async call(userId, route) {
      if (route.method !== "GET") onMutate?.();
      const answer = await callRoute(target.server, tokenOf(userId), route);
      const body: unknown = await answer.json().catch(() => null);
      if (answer.status === 200) return body;
      const code = isFields(body) ? String(body.error) : "no code";
      const what = `${route.method} ${route.path} as ${userId}`;
      throw new SeedDriverError("refused", `${what}: ${answer.status} ${code}`);
    },
    link(userId) {
      const link = links.get(userId) ?? openSeamLink(target, userId);
      links.set(userId, link);
      return link;
    },
    bytes,
    clientId: () => Math.floor(random() * (UINT32 - 1)) + 1,
    key: () => Array.from(bytes(KEY_BYTES), hex).join(""),
    async runDue() {
      if (isSeedClock(target.clock)) await target.clock.runDue();
    },
  };
}

export interface SeedVersionRow {
  readonly id: string;
  readonly kind: string;
  readonly name: string | null;
}

/** Every version of `docId`, newest first, page after page. */
export async function listSeedVersions(
  d: Driving,
  userId: string,
  docId: string,
): Promise<SeedVersionRow[]> {
  const found: SeedVersionRow[] = [];
  let cursor: string | null = null;
  do {
    const query = new URLSearchParams({ docId });
    if (cursor !== null) query.set("cursor", cursor);
    const path = `/api/versions?${query}`;
    const body = await d.call(userId, { method: "GET", path });
    if (!isFields(body) || !Array.isArray(body.versions))
      throw new SeedDriverError("unavailable", `${path} is not a list`);
    for (const item of body.versions)
      if (
        isFields(item) &&
        typeof item.id === "string" &&
        typeof item.kind === "string" &&
        (item.name === null || typeof item.name === "string")
      )
        found.push({ id: item.id, kind: item.kind, name: item.name });
    cursor = typeof body.next === "string" ? body.next : null;
  } while (cursor !== null);
  return found;
}
